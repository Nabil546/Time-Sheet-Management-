'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Calendar, Clock, CheckCircle, XCircle, Users, AlertCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'

interface AdminLeaveManagementProps {
  companyId: string
  adminId: string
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
    department: string
  }
}

export function AdminLeaveManagement({ companyId, adminId }: AdminLeaveManagementProps) {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [showRejectionDialog, setShowRejectionDialog] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  })
  const supabase = createClient()

  useEffect(() => {
    loadLeaveRequests()

    // Listen for updates
    const handleUpdate = () => loadLeaveRequests()
    window.addEventListener('leave-request-updated', handleUpdate)

    return () => {
      window.removeEventListener('leave-request-updated', handleUpdate)
    }
  }, [companyId])

  useEffect(() => {
    applyFilters()
  }, [leaveRequests, statusFilter])

  const loadLeaveRequests = async () => {
    try {
      // Get all leave requests for the company
      const { data: requests, error } = await supabase
        .from('leave_requests')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Get user profiles
      if (requests && requests.length > 0) {
        const userIds = [...new Set(requests.map(r => r.user_id))]
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, email, department')
          .in('id', userIds)

        if (profiles) {
          const profileMap = new Map(profiles.map(p => [p.id, p]))
          const enrichedRequests = requests.map(r => ({
            ...r,
            profiles: profileMap.get(r.user_id)
          }))
          setLeaveRequests(enrichedRequests)
          calculateStats(enrichedRequests)
        }
      } else {
        setLeaveRequests([])
        calculateStats([])
      }
    } catch (error) {
      console.error('Error loading leave requests:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = (requests: LeaveRequest[]) => {
    setStats({
      total: requests.length,
      pending: requests.filter(r => r.status === 'pending').length,
      approved: requests.filter(r => r.status === 'approved').length,
      rejected: requests.filter(r => r.status === 'rejected').length
    })
  }

  const applyFilters = () => {
    let filtered = [...leaveRequests]
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(r => r.status === statusFilter)
    }

    setFilteredRequests(filtered)
  }

  const handleApprove = async (requestId: string) => {
    setProcessingId(requestId)

    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'approved',
          approved_by: adminId,
          approved_at: new Date().toISOString()
        })
        .eq('id', requestId)

      if (error) throw error

      window.dispatchEvent(new CustomEvent('leave-request-updated'))
    } catch (error) {
      console.error('Error approving leave request:', error)
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async () => {
    if (!selectedRequest) return

    setProcessingId(selectedRequest.id)

    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'rejected',
          approved_by: adminId,
          approved_at: new Date().toISOString(),
          rejection_reason: rejectionReason
        })
        .eq('id', selectedRequest.id)

      if (error) throw error

      setShowRejectionDialog(false)
      setSelectedRequest(null)
      setRejectionReason('')
      window.dispatchEvent(new CustomEvent('leave-request-updated'))
    } catch (error) {
      console.error('Error rejecting leave request:', error)
    } finally {
      setProcessingId(null)
    }
  }

  const openRejectionDialog = (request: LeaveRequest) => {
    setSelectedRequest(request)
    setShowRejectionDialog(true)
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
      <div className="space-y-6">
        <div className="h-32 bg-gray-100 rounded-lg animate-pulse" />
        <div className="h-96 bg-gray-100 rounded-lg animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Requests', value: stats.total, icon: Users, color: 'text-blue-600' },
          { label: 'Pending', value: stats.pending, icon: AlertCircle, color: 'text-yellow-600' },
          { label: 'Approved', value: stats.approved, icon: CheckCircle, color: 'text-green-600' },
          { label: 'Rejected', value: stats.rejected, icon: XCircle, color: 'text-red-600' }
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                </div>
                <stat.icon className={`w-8 h-8 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Leave Requests</CardTitle>
          <CardDescription>Review and manage employee leave requests</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-6">
            {['all', 'pending', 'approved', 'rejected'].map(status => (
              <Button
                key={status}
                variant={statusFilter === status ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(status)}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Button>
            ))}
          </div>

          {filteredRequests.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No {statusFilter !== 'all' ? statusFilter : ''} leave requests</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request) => (
                <div
                  key={request.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {request.profiles?.first_name?.[0]}{request.profiles?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">
                            {request.profiles?.first_name} {request.profiles?.last_name}
                          </h3>
                          {getStatusBadge(request.status)}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2">
                          {request.profiles?.email} • {request.profiles?.department}
                        </p>

                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2 text-gray-700">
                            <span className="font-medium">{getLeaveTypeLabel(request.leave_type)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {format(parseISO(request.start_date), 'MMM dd, yyyy')} - {' '}
                              {format(parseISO(request.end_date), 'MMM dd, yyyy')}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Clock className="w-4 h-4" />
                            <span>{request.total_days} business day{request.total_days !== 1 ? 's' : ''}</span>
                          </div>
                          {request.reason && (
                            <p className="mt-2 text-gray-700 bg-gray-50 p-2 rounded">
                              <strong>Reason:</strong> {request.reason}
                            </p>
                          )}
                        </div>

                        <p className="text-xs text-gray-500 mt-2">
                          Submitted {format(parseISO(request.created_at), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>

                    {request.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApprove(request.id)}
                          disabled={processingId === request.id}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openRejectionDialog(request)}
                          disabled={processingId === request.id}
                          className="text-red-600 border-red-600 hover:bg-red-50"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rejection Dialog */}
      <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this leave request
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={4}
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRejectionDialog(false)
                  setRejectionReason('')
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleReject}
                disabled={!rejectionReason.trim() || processingId === selectedRequest?.id}
                className="bg-red-600 hover:bg-red-700"
              >
                Reject Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
