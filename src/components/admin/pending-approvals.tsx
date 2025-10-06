"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { CheckCircle, XCircle, Clock } from "lucide-react"
import { format } from "date-fns"

interface PendingApprovalsProps {
  companyId: string
  adminId: string
}

export function PendingApprovals({ companyId, adminId }: PendingApprovalsProps) {
  const [pendingTimesheets, setPendingTimesheets] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [showRejectionForm, setShowRejectionForm] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    loadPendingTimesheets()
    
    // Listen for timesheet updates
    const handleTimesheetUpdate = () => {
      loadPendingTimesheets()
    }
    
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
    }
  }, [companyId, supabase])

  const loadPendingTimesheets = async () => {
    // Check if we're using mock data
    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Load from localStorage for mock user
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      
      // Filter for submitted timesheets in this company
      const pending = mockTimesheets
        .filter((ts: any) => ts.company_id === companyId && ts.status === 'submitted')
        .map((ts: any) => ({
          ...ts,
          profiles: {
            first_name: 'Test',
            last_name: 'User',
            department: 'Engineering'
          }
        }))
        .sort((a: any, b: any) => {
          const dateA = new Date(a.submitted_at || a.created_at).getTime()
          const dateB = new Date(b.submitted_at || b.created_at).getTime()
          return dateA - dateB
        })
      
      setPendingTimesheets(pending)
      setIsLoading(false)
    } else {
      // Real Supabase query
      const { data } = await supabase
        .from("timesheets")
        .select(`
          *,
          profiles (
            first_name,
            last_name,
            department
          )
        `)
        .eq("company_id", companyId)
        .eq("status", "submitted")
        .order("submitted_at", { ascending: true })

      if (data) {
        setPendingTimesheets(data)
      }
      setIsLoading(false)
    }
  }

  const handleApprove = async (timesheetId: string) => {
    setProcessingId(timesheetId)
    
    // Check if we're using mock data
    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Update mock data
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      const updatedTimesheets = mockTimesheets.map((ts: any) => {
        if (ts.id === timesheetId) {
          return {
            ...ts,
            status: 'approved',
            approved_at: new Date().toISOString(),
            approved_by: adminId
          }
        }
        return ts
      })
      
      localStorage.setItem('mockTimesheets', JSON.stringify(updatedTimesheets))
      window.dispatchEvent(new CustomEvent('timesheetUpdated'))
      await loadPendingTimesheets()
    } else {
      // Real Supabase update
      const { error } = await supabase
        .from("timesheets")
        .update({
          status: "approved",
          approved_at: new Date().toISOString(),
          approved_by: adminId,
        })
        .eq("id", timesheetId)

      if (!error) {
        await loadPendingTimesheets()
      }
    }
    setProcessingId(null)
  }

  const handleReject = async (timesheetId: string) => {
    if (!rejectionReason.trim()) return

    setProcessingId(timesheetId)
    
    // Check if we're using mock data
    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Update mock data
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      const updatedTimesheets = mockTimesheets.map((ts: any) => {
        if (ts.id === timesheetId) {
          return {
            ...ts,
            status: 'rejected',
            rejection_reason: rejectionReason,
            approved_by: adminId
          }
        }
        return ts
      })
      
      localStorage.setItem('mockTimesheets', JSON.stringify(updatedTimesheets))
      window.dispatchEvent(new CustomEvent('timesheetUpdated'))
      await loadPendingTimesheets()
      setRejectionReason("")
      setShowRejectionForm(null)
    } else {
      // Real Supabase update
      const { error } = await supabase
        .from("timesheets")
        .update({
          status: "rejected",
          rejection_reason: rejectionReason,
          approved_by: adminId,
        })
        .eq("id", timesheetId)

      if (!error) {
        await loadPendingTimesheets()
        setRejectionReason("")
        setShowRejectionForm(null)
      }
    }
    setProcessingId(null)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Pending Approvals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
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
          <Clock className="w-5 h-5" />
          Pending Approvals
        </CardTitle>
        <CardDescription>
          {pendingTimesheets.length} timesheet{pendingTimesheets.length !== 1 ? "s" : ""} awaiting approval
        </CardDescription>
      </CardHeader>
      <CardContent>
        {pendingTimesheets.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No pending approvals</p>
            <p className="text-sm">All timesheets are up to date</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingTimesheets.map((timesheet) => (
              <div key={timesheet.id} className="border rounded-lg p-4 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        {`${timesheet.profiles?.first_name?.[0] || ""}${timesheet.profiles?.last_name?.[0] || ""}`}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">
                        {timesheet.profiles?.first_name} {timesheet.profiles?.last_name}
                      </p>
                      <p className="text-sm text-gray-600">{timesheet.profiles?.department}</p>
                      <p className="text-xs text-gray-500">
                        Submitted {format(new Date(timesheet.submitted_at), "MMM dd, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Date:</span>
                    <p className="font-medium">{format(new Date(timesheet.date), "MMM dd, yyyy")}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Hours:</span>
                    <p className="font-medium">{timesheet.hours_worked}h</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Break:</span>
                    <p className="font-medium">{timesheet.break_hours || 0}h</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Overtime:</span>
                    <p className="font-medium">{timesheet.overtime_hours || 0}h</p>
                  </div>
                </div>

                {timesheet.description && (
                  <div>
                    <span className="text-sm text-gray-600">Description:</span>
                    <p className="text-sm mt-1 p-2 bg-gray-50 rounded">{timesheet.description}</p>
                  </div>
                )}

                {showRejectionForm === timesheet.id ? (
                  <div className="space-y-3">
                    <Textarea
                      placeholder="Please provide a reason for rejection..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={3}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleReject(timesheet.id)}
                        disabled={!rejectionReason.trim() || processingId === timesheet.id}
                      >
                        Confirm Rejection
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowRejectionForm(null)
                          setRejectionReason("")
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleApprove(timesheet.id)}
                      disabled={processingId === timesheet.id}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setShowRejectionForm(timesheet.id)}
                      disabled={processingId === timesheet.id}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
