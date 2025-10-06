"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday } from "date-fns"
import { AddEventDialog } from "./add-event-dialog"
import { EventDetailsDialog } from "./event-details-dialog"

interface CalendarViewProps {
  userId: string
  companyId: string
  isAdmin: boolean
}

interface CalendarEvent {
  id: string
  date: string
  type: "holiday" | "company_event" | "training" | "timesheet" | "leave"
  name: string
  color: string
  status?: string
  hours?: number
}

export function CalendarView({ userId, companyId, isAdmin }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddEvent, setShowAddEvent] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const supabase = createClient()

  useEffect(() => {
    loadCalendarData()
  }, [currentDate, userId, companyId, supabase])

  const loadCalendarData = async () => {
    const monthStart = startOfMonth(currentDate)
    const monthEnd = endOfMonth(currentDate)

    // Load holidays and company events
    const { data: holidays } = await supabase
      .from("holidays")
      .select("*")
      .eq("company_id", companyId)
      .gte("date", format(monthStart, "yyyy-MM-dd"))
      .lte("date", format(monthEnd, "yyyy-MM-dd"))

    // Load user's timesheets for the month
    const { data: timesheets } = await supabase
      .from("timesheets")
      .select("*")
      .eq("user_id", userId)
      .gte("date", format(monthStart, "yyyy-MM-dd"))
      .lte("date", format(monthEnd, "yyyy-MM-dd"))

    // Load leave requests
    const { data: leaveRequests } = await supabase
      .from("leave_requests")
      .select("*")
      .eq("user_id", userId)
      .gte("start_date", format(monthStart, "yyyy-MM-dd"))
      .lte("end_date", format(monthEnd, "yyyy-MM-dd"))

    const calendarEvents: CalendarEvent[] = []

    // Add holidays and company events
    holidays?.forEach((holiday) => {
      calendarEvents.push({
        id: holiday.id,
        date: holiday.date,
        type: holiday.type,
        name: holiday.name,
        color: holiday.color,
      })
    })

    // Add timesheets
    timesheets?.forEach((timesheet) => {
      const statusColors = {
        draft: "#6b7280",
        submitted: "#3b82f6",
        approved: "#10b981",
        rejected: "#ef4444",
      }

      calendarEvents.push({
        id: timesheet.id,
        date: timesheet.date,
        type: "timesheet",
        name: `${timesheet.hours_worked}h worked`,
        color: statusColors[timesheet.status as keyof typeof statusColors],
        status: timesheet.status,
        hours: timesheet.hours_worked,
      })
    })

    // Add leave requests (expand multi-day leaves)
    leaveRequests?.forEach((leave) => {
      const startDate = new Date(leave.start_date)
      const endDate = new Date(leave.end_date)
      const leaveDays = eachDayOfInterval({ start: startDate, end: endDate })

      leaveDays.forEach((day) => {
        if (day >= monthStart && day <= monthEnd) {
          const statusColors = {
            pending: "#f59e0b",
            approved: "#10b981",
            rejected: "#ef4444",
          }

          calendarEvents.push({
            id: `${leave.id}-${format(day, "yyyy-MM-dd")}`,
            date: format(day, "yyyy-MM-dd"),
            type: "leave",
            name: `${leave.leave_type} leave`,
            color: statusColors[leave.status as keyof typeof statusColors],
            status: leave.status,
          })
        }
      })
    })

    setEvents(calendarEvents)
    setIsLoading(false)
  }

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev)
      if (direction === "prev") {
        newDate.setMonth(prev.getMonth() - 1)
      } else {
        newDate.setMonth(prev.getMonth() + 1)
      }
      return newDate
    })
  }

  const getDaysInMonth = () => {
    const monthStart = startOfMonth(currentDate)
    const monthEnd = endOfMonth(currentDate)
    return eachDayOfInterval({ start: monthStart, end: monthEnd })
  }

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd")
    return events.filter((event) => event.date === dateStr)
  }

  const days = getDaysInMonth()
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">{format(currentDate, "MMMM yyyy")}</CardTitle>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button onClick={() => setShowAddEvent(true)} size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Event
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => navigateMonth("prev")}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                Today
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigateMonth("next")}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-96 bg-gray-100 rounded-lg animate-pulse" />
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {/* Week day headers */}
              {weekDays.map((day) => (
                <div key={day} className="p-2 text-center text-sm font-medium text-gray-600 border-b">
                  {day}
                </div>
              ))}

              {/* Calendar days */}
              {days.map((day) => {
                const dayEvents = getEventsForDate(day)
                const isCurrentMonth = isSameMonth(day, currentDate)
                const isTodayDate = isToday(day)

                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-24 p-1 border border-gray-200 ${
                      isCurrentMonth ? "bg-white" : "bg-gray-50"
                    } ${isTodayDate ? "ring-2 ring-blue-500" : ""}`}
                  >
                    <div className={`text-sm font-medium mb-1 ${isTodayDate ? "text-blue-600" : "text-gray-900"}`}>
                      {format(day, "d")}
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((event) => (
                        <div
                          key={event.id}
                          className="text-xs p-1 rounded cursor-pointer hover:opacity-80 transition-opacity"
                          style={{ backgroundColor: event.color, color: "white" }}
                          onClick={() => setSelectedEvent(event)}
                        >
                          <div className="truncate font-medium">{event.name}</div>
                          {event.status && (
                            <Badge className="text-xs mt-1" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
                              {event.status}
                            </Badge>
                          )}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-gray-500 font-medium">+{dayEvents.length - 3} more</div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {showAddEvent && (
        <AddEventDialog
          companyId={companyId}
          isOpen={showAddEvent}
          onClose={() => setShowAddEvent(false)}
          onEventAdded={loadCalendarData}
        />
      )}

      {selectedEvent && (
        <EventDetailsDialog event={selectedEvent} isOpen={!!selectedEvent} onClose={() => setSelectedEvent(null)} />
      )}
    </>
  )
}
