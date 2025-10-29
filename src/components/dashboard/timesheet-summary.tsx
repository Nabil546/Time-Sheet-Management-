"use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Clock, TrendingUp, Calendar, RefreshCw } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"

interface TimesheetSummaryProps {
  userId: string
  companyId?: string
}

export function TimesheetSummary({ userId, companyId }: TimesheetSummaryProps) {
  const [summary, setSummary] = useState({
    thisWeekHours: 0,
    thisMonthHours: 0,
    pendingEntries: 0,
    approvedEntries: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()
  const { toast } = useToast()

  const loadSummary = useCallback(async () => {
    setIsLoading(true)
    try {
      const now = new Date()
      const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay())
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const startOfWeekStr = startOfWeek.toISOString().split('T')[0]
      const startOfMonthStr = startOfMonth.toISOString().split('T')[0]
      
      console.log('Loading timesheet summary for:', { userId, companyId, startOfWeekStr, startOfMonthStr })
      
      let timesheets: any[] = [];
      
      // Fetch user's timesheets
      const { data: userTimesheets, error: userError } = await supabase
        .from("timesheets")
        .select("*")
        .eq('user_id', userId)
        .order('date', { ascending: false });
      
      if (userError) throw userError;
      timesheets = userTimesheets || [];

      // If no timesheets found and companyId is provided, try fetching by company
      if (companyId && timesheets.length === 0) {
        const { data: companyTimesheets, error: companyError } = await supabase
          .from("timesheets")
          .select("*")
          .eq('company_id', companyId)
          .order('date', { ascending: false });
        
        if (companyError) throw companyError;
        timesheets = companyTimesheets || [];
      }
      
      console.log('Fetched timesheets:', timesheets.map(ts => ({ id: ts.id, date: ts.date, status: ts.status, hours_worked: ts.hours_worked })))
      
      // Filter for current week and month
      const thisWeekTimesheets = timesheets.filter(
        (ts: any) => new Date(ts.date).getTime() >= startOfWeek.getTime()
      )
      
      const thisMonthTimesheets = timesheets.filter(
        (ts: any) => new Date(ts.date).getTime() >= startOfMonth.getTime()
      )
      
      // Calculate totals
      const thisWeekHours = thisWeekTimesheets.reduce(
        (sum: number, entry: any) => sum + (Number(entry.hours_worked) || 0), 0
      )
      
      const thisMonthHours = thisMonthTimesheets.reduce(
        (sum: number, entry: any) => sum + (Number(entry.hours_worked) || 0), 0
      )
      
      const pendingEntries = timesheets.filter(
        (ts: any) => ts.status === 'submitted'
      ).length
      
      const approvedEntries = timesheets.filter(
        (ts: any) => ts.status === 'approved'
      ).length
      
      console.log('Calculated summary:', {
        thisWeekHours,
        thisMonthHours,
        pendingEntries,
        approvedEntries,
      })
      
setSummary({
        thisWeekHours,
        thisMonthHours,
        pendingEntries,
        approvedEntries,
      });
    } catch (error) {
      console.error('Error loading timesheet summary:', error)
    } finally {
      setIsLoading(false)
    }
  }, [userId, companyId, supabase])

  const handleRefresh = useCallback(async () => {
    await loadSummary();
    toast({
      title: 'Refreshed',
      description: 'Timesheet summary has been updated',
    });
  }, [loadSummary, toast]);

  // Set up real-time subscription
  useEffect(() => {
    // Listen for timesheet updates
    const handleTimesheetUpdate = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.log('Timesheet update received:', customEvent.detail);
      loadSummary();
    };
    
    window.addEventListener('timesheet-updated', handleTimesheetUpdate);
    
    // Set up Supabase real-time subscription
    const channel = supabase
      .channel('timesheets-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'timesheets',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log('Supabase real-time update:', payload);
          loadSummary();
        }
      )
      .subscribe();
    
    // Initial load
    loadSummary();
    
    return () => {
      window.removeEventListener('timesheet-updated', handleTimesheetUpdate);
      supabase.removeChannel(channel);
    };
  }, [userId, supabase, loadSummary]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-sm font-medium">Timesheet Summary</CardTitle>
          <CardDescription>
            {isLoading 
              ? 'Loading your timesheet data...' 
              : summary.thisWeekHours >= 40 
                ? 'Weekly goal reached! 🎉' 
                : `${(40 - summary.thisWeekHours).toFixed(1)} hours remaining to reach weekly goal`}
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={loadSummary}
          disabled={isLoading}
          className="h-8 w-8"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-blue-500" />
              <span>This Week</span>
            </div>
            <p className="text-2xl font-bold">
              {isLoading ? '...' : `${summary.thisWeekHours.toFixed(1)}h`}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-amber-500" />
              <span>Pending</span>
            </div>
            <p className="text-2xl font-bold">
              {isLoading ? '...' : summary.pendingEntries}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-green-500" />
              <span>Approved</span>
            </div>
            <p className="text-2xl font-bold">
              {isLoading ? '...' : summary.approvedEntries}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}