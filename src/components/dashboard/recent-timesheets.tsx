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
    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Load from localStorage for mock user
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      const userTimesheets = mockTimesheets
        .filter((ts: any) => ts.user_id === userId)
        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
      
      setTimesheets(userTimesheets)
      setIsLoading(false)
    } else if (companyId) {
      // Real Supabase query
      const { data, error } = await supabase
        .from("timesheets")
        .select("*")
        .or(`user_id.eq.${userId},company_id.eq.${companyId}`)
        .order("date", { ascending: false })
        .limit(5)

      if (data) {
        setTimesheets(data)
      }
      setIsLoading(false)
    }
  }

  // Handle timesheet updates
  const handleTimesheetUpdate = (event: Event) => {
    const customEvent = event as CustomEvent
    const updatedTimesheet = customEvent.detail
    
    if (updatedTimesheet.user_id === userId) {
      loadRecentTimesheets()
    }
  }

  useEffect(() => {
    loadRecentTimesheets()
    
    // Listen for timesheet updates
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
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
