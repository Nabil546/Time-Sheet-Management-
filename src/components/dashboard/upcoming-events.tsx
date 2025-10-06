"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, MapPin } from "lucide-react"
import { format, isToday, isTomorrow, addDays } from "date-fns"

interface UpcomingEventsProps {
  companyId: string
}

export function UpcomingEvents({ companyId }: UpcomingEventsProps) {
  const [events, setEvents] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const loadUpcomingEvents = async () => {
      const today = new Date()
      const nextMonth = addDays(today, 30)

      const { data } = await supabase
        .from("holidays")
        .select("*")
        .eq("company_id", companyId)
        .gte("date", today.toISOString().split("T")[0])
        .lte("date", nextMonth.toISOString().split("T")[0])
        .order("date", { ascending: true })
        .limit(5)

      if (data) {
        setEvents(data)
      }
      setIsLoading(false)
    }

    loadUpcomingEvents()
  }, [companyId, supabase])

  const getEventBadge = (type: string) => {
    const colors = {
      holiday: "bg-red-100 text-red-800",
      company_event: "bg-green-100 text-green-800",
      training: "bg-blue-100 text-blue-800",
    }

    return (
      <Badge className={colors[type as keyof typeof colors]}>
        {type.replace("_", " ").charAt(0).toUpperCase() + type.replace("_", " ").slice(1)}
      </Badge>
    )
  }

  const getDateLabel = (date: Date) => {
    if (isToday(date)) return "Today"
    if (isTomorrow(date)) return "Tomorrow"
    return format(date, "MMM dd")
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Upcoming Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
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
          <Calendar className="w-5 h-5" />
          Upcoming Events
        </CardTitle>
        <CardDescription>Company holidays and events</CardDescription>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No upcoming events</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex items-start gap-3 p-3 border rounded-lg"
                style={{ borderLeftColor: event.color, borderLeftWidth: "4px" }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{event.name}</span>
                    {getEventBadge(event.type)}
                  </div>
                  <div className="text-xs text-gray-600 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {getDateLabel(new Date(event.date))}
                  </div>
                  {event.description && <p className="text-xs text-gray-500 mt-1">{event.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
