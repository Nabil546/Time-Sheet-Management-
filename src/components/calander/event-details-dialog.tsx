"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Tag } from "lucide-react"
import { format } from "date-fns"

interface CalendarEvent {
  id: string
  date: string
  type: "holiday" | "company_event" | "training" | "timesheet" | "leave"
  name: string
  color: string
  status?: string
  hours?: number
}

interface EventDetailsDialogProps {
  event: CalendarEvent
  isOpen: boolean
  onClose: () => void
}

export function EventDetailsDialog({ event, isOpen, onClose }: EventDetailsDialogProps) {
  const getEventTypeLabel = (type: string) => {
    const labels = {
      holiday: "Public Holiday",
      company_event: "Company Event",
      training: "Training Day",
      timesheet: "Timesheet Entry",
      leave: "Leave Request",
    }
    return labels[type as keyof typeof labels] || type
  }

  const getStatusBadge = (status?: string) => {
    if (!status) return null

    const colors = {
      draft: "bg-gray-100 text-gray-800",
      submitted: "bg-blue-100 text-blue-800",
      approved: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
      pending: "bg-yellow-100 text-yellow-800",
    }

    return (
      <Badge className={colors[status as keyof typeof colors]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: event.color }} />
            {event.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-sm">{format(new Date(event.date), "EEEE, MMMM d, yyyy")}</span>
          </div>

          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-gray-500" />
            <span className="text-sm">{getEventTypeLabel(event.type)}</span>
          </div>

          {event.hours && (
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-sm">{event.hours} hours worked</span>
            </div>
          )}

          {event.status && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Status:</span>
              {getStatusBadge(event.status)}
            </div>
          )}

          {event.type === "timesheet" && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                This is your timesheet entry for this date. You can edit it from your dashboard if it's still in draft
                status.
              </p>
            </div>
          )}

          {event.type === "leave" && (
            <div className="p-3 bg-yellow-50 rounded-lg">
              <p className="text-sm text-yellow-800">
                This is part of your leave request. Check your dashboard for full leave request details.
              </p>
            </div>
          )}

          {["holiday", "company_event", "training"].includes(event.type) && (
            <div className="p-3 bg-green-50 rounded-lg">
              <p className="text-sm text-green-800">
                This is a company-wide event. No timesheet entry is required for this date.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
