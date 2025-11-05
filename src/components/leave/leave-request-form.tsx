'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '../ui/use-toast'
import { Calendar, Loader2 } from 'lucide-react'
import { differenceInBusinessDays, format, parseISO } from 'date-fns'

interface LeaveRequestFormProps {
  userId: string
  companyId: string
}

export function LeaveRequestForm({ userId, companyId }: LeaveRequestFormProps) {
  const [leaveType, setLeaveType] = useState('vacation')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  const calculateBusinessDays = () => {
    if (!startDate || !endDate) return 0
    try {
      const start = parseISO(startDate)
      const end = parseISO(endDate)
      return differenceInBusinessDays(end, start) + 1 // +1 to include both start and end dates
    } catch {
      return 0
    }
  }

  const totalDays = calculateBusinessDays()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!startDate || !endDate) {
      toast({
        title: 'Error',
        description: 'Please select start and end dates',
        variant: 'destructive'
      })
      return
    }

    if (new Date(endDate) < new Date(startDate)) {
      toast({
        title: 'Error',
        description: 'End date must be after start date',
        variant: 'destructive'
      })
      return
    }

    setIsSubmitting(true)

    try {
      const { error } = await supabase
        .from('leave_requests')
        .insert([{
          user_id: userId,
          company_id: companyId,
          leave_type: leaveType,
          start_date: startDate,
          end_date: endDate,
          total_days: totalDays,
          reason: reason,
          status: 'pending'
        }])

      if (error) throw error

      toast({
        title: 'Success',
        description: 'Leave request submitted successfully'
      })

      // Reset form
      setLeaveType('vacation')
      setStartDate('')
      setEndDate('')
      setReason('')

      // Trigger refresh
      window.dispatchEvent(new CustomEvent('leave-request-updated'))

    } catch (error: any) {
      console.error('Error submitting leave request:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit leave request',
        variant: 'destructive'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Request Leave
        </CardTitle>
        <CardDescription>Submit a new leave request for approval</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="leaveType">Leave Type *</Label>
            <Select value={leaveType} onValueChange={setLeaveType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vacation">Vacation</SelectItem>
                <SelectItem value="sick">Sick Leave</SelectItem>
                <SelectItem value="personal">Personal</SelectItem>
                <SelectItem value="unpaid">Unpaid Leave</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="startDate">Start Date *</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              min={format(new Date(), 'yyyy-MM-dd')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endDate">End Date *</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              min={startDate || format(new Date(), 'yyyy-MM-dd')}
            />
          </div>

          {totalDays > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-900">
                <strong>Total Days:</strong> {totalDays} business day{totalDays !== 1 ? 's' : ''}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional: Provide a reason for your leave request"
              rows={3}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isSubmitting || !startDate || !endDate}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Request'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
