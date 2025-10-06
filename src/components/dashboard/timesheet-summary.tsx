"use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Clock, TrendingUp, Calendar } from "lucide-react"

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

  const loadSummary = async () => {
    setIsLoading(true)
    const now = new Date()
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay())
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfWeekStr = startOfWeek.toISOString().split('T')[0]
    const startOfMonthStr = startOfMonth.toISOString().split('T')[0]

    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Load from localStorage for mock user
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      
      const userTimesheets = mockTimesheets.filter((ts: any) => ts.user_id === userId)
      const thisWeekTimesheets = userTimesheets.filter(
        (ts: any) => ts.date >= startOfWeekStr
      )
      const thisMonthTimesheets = userTimesheets.filter(
        (ts: any) => ts.date >= startOfMonthStr
      )
      
      const thisWeekHours = thisWeekTimesheets.reduce(
        (sum: number, entry: any) => sum + (entry.hours_worked || 0), 0
      )
      
      const thisMonthHours = thisMonthTimesheets.reduce(
        (sum: number, entry: any) => sum + (entry.hours_worked || 0), 0
      )
      
      const pendingEntries = thisMonthTimesheets.filter(
        (ts: any) => ts.status === 'submitted'
      ).length
      
      const approvedEntries = thisMonthTimesheets.filter(
        (ts: any) => ts.status === 'approved'
      ).length
      
      setSummary({
        thisWeekHours,
        thisMonthHours,
        pendingEntries,
        approvedEntries,
      })
    } else if (companyId) {
      // Real Supabase queries
      const [
        { data: weekData },
        { data: monthData },
        { data: statusData }
      ] = await Promise.all([
        supabase
          .from("timesheets")
          .select("hours_worked")
          .or(`user_id.eq.${userId},company_id.eq.${companyId}`)
          .gte("date", startOfWeekStr),
        supabase
          .from("timesheets")
          .select("hours_worked")
          .or(`user_id.eq.${userId},company_id.eq.${companyId}`)
          .gte("date", startOfMonthStr),
        supabase
          .from("timesheets")
          .select("status")
          .or(`user_id.eq.${userId},company_id.eq.${companyId}`)
          .gte("date", startOfMonthStr)
      ])

      const thisWeekHours = weekData?.reduce((sum, entry) => sum + (entry.hours_worked || 0), 0) || 0
      const thisMonthHours = monthData?.reduce((sum, entry) => sum + (entry.hours_worked || 0), 0) || 0
      const pendingEntries = statusData?.filter(entry => entry.status === 'submitted').length || 0
      const approvedEntries = statusData?.filter(entry => entry.status === 'approved').length || 0

      setSummary({
        thisWeekHours,
        thisMonthHours,
        pendingEntries,
        approvedEntries,
      })
    }
    setIsLoading(false)
  }

  // Handle timesheet updates
  const handleTimesheetUpdate = useCallback(() => {
    loadSummary()
  }, [userId, companyId])

  useEffect(() => {
    loadSummary()
    
    // Listen for timesheet updates
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
    }
  }, [handleTimesheetUpdate])

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Timesheet Summary</CardTitle>
          <CardDescription>Loading your timesheet data...</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <div className="h-4 bg-gray-100 rounded w-3/4 animate-pulse"></div>
            <div className="h-2 bg-gray-100 rounded w-full"></div>
            <div className="h-2 bg-gray-100 rounded w-1/2"></div>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                <div className="h-6 bg-gray-100 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Timesheet Summary</CardTitle>
            <CardDescription>Your weekly and monthly work hours</CardDescription>
          </div>
          <button 
            onClick={loadSummary}
            className="text-sm text-blue-600 hover:text-blue-800"
            disabled={isLoading}
          >
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">This Week</span>
            <span className="text-sm font-medium">{summary.thisWeekHours.toFixed(1)} hours</span>
          </div>
          <Progress 
            value={Math.min((summary.thisWeekHours / 40) * 100, 100)} 
            className="h-2" 
          />
          <p className="text-xs text-muted-foreground mt-1">
            {summary.thisWeekHours >= 40 
              ? 'Weekly goal reached! 🎉' 
              : `${(40 - summary.thisWeekHours).toFixed(1)} hours remaining to reach weekly goal`}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-blue-500" />
              <span>This Month</span>
            </div>
            <p className="text-2xl font-bold">{summary.thisMonthHours.toFixed(1)}h</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-amber-500" />
              <span>Pending</span>
            </div>
            <p className="text-2xl font-bold">{summary.pendingEntries}</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-green-500" />
              <span>Approved</span>
            </div>
            <p className="text-2xl font-bold">{summary.approvedEntries}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
