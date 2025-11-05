"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, CheckCircle, XCircle, Send } from "lucide-react"
import { format } from "date-fns"

interface RecentActivityProps {
  companyId: string
}

export function RecentActivity({ companyId }: RecentActivityProps) {
  const [activities, setActivities] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const loadRecentActivity = async () => {
      // Check if we're using mock data
      const mockUser = localStorage.getItem('mockUser')
      
      if (mockUser) {
        // Load from localStorage for mock user
        const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
        
        // Filter and enrich timesheets for this company
        const companyActivities = mockTimesheets
          .filter((ts: any) => ts.company_id === companyId)
          .map((ts: any) => ({
            ...ts,
            profiles: {
              first_name: 'Test',
              last_name: 'User'
            }
          }))
          .sort((a: any, b: any) => {
            const dateA = new Date(a.updated_at || a.created_at).getTime()
            const dateB = new Date(b.updated_at || b.created_at).getTime()
            return dateB - dateA
          })
          .slice(0, 10)
        
        setActivities(companyActivities)
        setIsLoading(false)
      } else {
        // Get recent timesheet activities
        const { data, error } = await supabase
          .from("timesheets")
          .select("*")
          .eq("company_id", companyId)
          .order("updated_at", { ascending: false })
          .limit(10)

        if (error) {
          console.error("Error loading recent activity:", error)
          setIsLoading(false)
          return
        }

        let activities = data || []

        // Enrich with profile data if available
        if (activities.length > 0) {
          const userIds = [...new Set(activities.map(t => t.user_id))]
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, first_name, last_name")
            .in("id", userIds)
          
          if (profiles) {
            const profileMap = new Map(profiles.map(p => [p.id, p]))
            activities = activities.map(t => ({
              ...t,
              profiles: profileMap.get(t.user_id) || null
            }))
          }
        }

        setActivities(activities)
        setIsLoading(false)
      }
    }

    loadRecentActivity()
    
    // Listen for timesheet updates
    const handleTimesheetUpdate = () => {
      loadRecentActivity()
    }
    
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
    }
  }, [companyId, supabase])

  const getActivityIcon = (status: string) => {
    switch (status) {
      case "submitted":
        return <Send className="w-4 h-4 text-blue-600" />
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-600" />
      case "rejected":
        return <XCircle className="w-4 h-4 text-red-600" />
      default:
        return <Activity className="w-4 h-4 text-gray-600" />
    }
  }

  const getActivityMessage = (activity: any) => {
    switch (activity.status) {
      case "submitted":
        return "submitted timesheet for approval"
      case "approved":
        return "timesheet was approved"
      case "rejected":
        return "timesheet was rejected"
      default:
        return "updated timesheet"
    }
  }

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
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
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
          <Activity className="w-5 h-5" />
          Recent Activity
        </CardTitle>
        <CardDescription>Latest timesheet updates across your company</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No recent activity</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 p-3 border rounded-lg">
                <div className="mt-1">{getActivityIcon(activity.status)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium truncate">
                      {activity.profiles?.first_name} {activity.profiles?.last_name}
                    </p>
                    {getStatusBadge(activity.status)}
                  </div>
                  <p className="text-xs text-gray-600 mb-1">
                    {getActivityMessage(activity)} for {format(new Date(activity.date), "MMM dd, yyyy")}
                  </p>
                  <p className="text-xs text-gray-500">{format(new Date(activity.updated_at), "MMM dd 'at' h:mm a")}</p>
                </div>
                <div className="text-right text-xs text-gray-500">{activity.hours_worked}h</div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
