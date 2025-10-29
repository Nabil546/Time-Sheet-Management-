"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { History, Eye } from "lucide-react"
import { format } from "date-fns"

interface RecentTimesheetsProps {
  userId: string
  companyId?: string
}

export function RecentTimesheets({ userId, companyId }: RecentTimesheetsProps) {
  const [timesheets, setTimesheets] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  const loadRecentTimesheets = async () => {
    console.log('Loading recent timesheets for user:', userId, 'company:', companyId);
    try {
      setIsLoading(true)
      
      // First, try to get user's own timesheets
      const { data: userData, error: userError } = await supabase
        .from("timesheets")
        .select("*")
        .eq('user_id', userId)
        .order("date", { ascending: false })
        .limit(5)
      
      if (userError) {
        console.error('Error loading user timesheets:', userError);
        throw userError;
      }
      
      console.log('User timesheets:', userData);
      
      // Then try to get company timesheets if companyId is provided
      let companyTimesheets = [];
      if (companyId) {
        const { data: companyData, error: companyError } = await supabase
          .from("timesheets")
          .select("*")
          .eq('company_id', companyId)
          .order("date", { ascending: false })
          .limit(5)
        
        if (companyError) {
          console.error('Error loading company timesheets:', companyError);
          // Don't throw here, we'll continue with user's timesheets
        } else {
          console.log('Company timesheets:', companyData);
          companyTimesheets = companyData || [];
        }
      }
      
      // Combine and deduplicate timesheets
      const allTimesheets = [...(userData || []), ...companyTimesheets];
      const uniqueTimesheets = Array.from(new Map(
        allTimesheets.map(timesheet => [timesheet.id, timesheet])
      ).values());
      
      console.log('All unique timesheets:', uniqueTimesheets);
      setTimesheets(uniqueTimesheets)
    } catch (error) {
      console.error('Error loading timesheets:', error)
      // Optionally handle error state here
    } finally {
      setIsLoading(false)
    }
  }

  // Handle timesheet updates
  const handleTimesheetUpdate = (event: Event) => {
    try {
      const customEvent = event as CustomEvent
      const updatedTimesheet = customEvent.detail
      
      console.log('Timesheet update received:', updatedTimesheet)
      
      // If no detail provided, just refresh the list
      if (!updatedTimesheet) {
        console.log('Refreshing timesheets list (no detail provided)...')
        loadRecentTimesheets()
        return
      }
      
      // If the update is from the current user or from the same company, refresh the list
      if (updatedTimesheet.user_id === userId || 
          (companyId && updatedTimesheet.company_id === companyId)) {
        console.log('Refreshing timesheets list due to update...')
        loadRecentTimesheets()
      }
    } catch (error) {
      console.error('Error handling timesheet update:', error)
    }
  }

  useEffect(() => {
    loadRecentTimesheets()
    
    // Listen for timesheet updates with the correct event name
    window.addEventListener('timesheet-updated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheet-updated', handleTimesheetUpdate)
    }
  }, [userId, companyId])

  const getStatusBadge = (status: string) => {
    const colors = {
      draft: "bg-gray-100 text-gray-800",
      submitted: "bg-blue-100 text-blue-800",
      approved: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
    }

    return (
      <Badge className={colors[status as keyof typeof colors]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-gray-500" />
              Recent Timesheets
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={loadRecentTimesheets}
              disabled={isLoading}
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="w-5 h-5" />
          Recent Timesheets
        </CardTitle>
        <CardDescription>Your latest timesheet entries</CardDescription>
      </CardHeader>
      <CardContent>
        {timesheets.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No timesheets found</p>
            <p className="text-sm">Start by creating your first timesheet entry</p>
          </div>
        ) : (
          <div className="space-y-3">
            {timesheets.map((timesheet) => (
              <div
                key={timesheet.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-medium">{format(new Date(timesheet.date), "MMM dd, yyyy")}</span>
                    {getStatusBadge(timesheet.status)}
                  </div>
                  <div className="text-sm text-gray-600">
                    {timesheet.hours_worked}h worked
                    {timesheet.overtime_hours > 0 && (
                      <span className="text-orange-600 ml-2">+{timesheet.overtime_hours}h overtime</span>
                    )}
                  </div>
                  {timesheet.description && (
                    <p className="text-xs text-gray-500 mt-1 truncate">{timesheet.description}</p>
                  )}
                </div>
                <Button variant="ghost" size="sm">
                  <Eye className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
