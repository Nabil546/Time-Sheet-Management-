'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar, Clock, XCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'

interface LeaveRequestListProps {
  userId: string
  companyId: string
  isAdmin: boolean
}

interface LeaveRequest {
  id: string
  user_id: string
  leave_type: string
  start_date: string
  end_date: string
  total_days: number
  reason: string
  status: string
  created_at: string
  profiles?: {
    first_name: string
    last_name: string
    email: string
  }
}

export function LeaveRequestList({ userId, companyId, isAdmin }: LeaveRequestListProps) {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadLeaveRequests()

    // Listen for updates
    const handleUpdate = () => loadLeaveRequests()
    window.addEventListener('leave-request-updated', handleUpdate)

    return () => {
      window.removeEventListener('leave-request-updated', handleUpdate)
    }
  }, [userId, companyId])

  const loadLeaveRequests = async () => {
    try {
      let query = supabase
        .from('leave_requests')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      const { data, error } = await query

      if (error) throw error

      setLeaveRequests(data || [])
    } catch (error) {
      console.error('Error loading leave requests:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = async (requestId: string) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return

    try {
      const { error } = await supabase
        .from('leave_requests')
        .delete()
        .eq('id', requestId)
        .eq('user_id', userId)

      if (error) throw error

      window.dispatchEvent(new CustomEvent('leave-request-updated'))
    } catch (error) {
      console.error('Error canceling leave request:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    }
    return <Badge className={styles[status as keyof typeof styles] || 'bg-gray-100'}>{status}</Badge>
  }

  const getLeaveTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      vacation: 'Vacation',
      sick: 'Sick Leave',
      personal: 'Personal',
      unpaid: 'Unpaid Leave'
    }
    return labels[type] || type
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Leave Requests</CardTitle>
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
        <CardTitle>Your Leave Requests</CardTitle>
        <CardDescription>
          {leaveRequests.length} request{leaveRequests.length !== 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {leaveRequests.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No leave requests yet</p>
            <p className="text-sm text-gray-500 mt-1">Submit a request to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {leaveRequests.map((request) => (
              <div
                key={request.id}
                className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-gray-900">
                        {getLeaveTypeLabel(request.leave_type)}
                      </h3>
                      {getStatusBadge(request.status)}
                    </div>
                    
                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {format(parseISO(request.start_date), 'MMM dd, yyyy')} - {' '}
                          {format(parseISO(request.end_date), 'MMM dd, yyyy')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{request.total_days} business day{request.total_days !== 1 ? 's' : ''}</span>
                      </div>
                      {request.reason && (
                        <p className="mt-2 text-gray-700">{request.reason}</p>
                      )}
                    </div>

                    <p className="text-xs text-gray-500 mt-2">
                      Submitted {format(parseISO(request.created_at), 'MMM dd, yyyy')}
                    </p>
                  </div>

                  {request.status === 'pending' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCancel(request.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
