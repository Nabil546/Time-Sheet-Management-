"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { CalendarIcon, Clock, Save, Send } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface TimesheetEntryProps {
  userId: string
  companyId: string
}

export function TimesheetEntry({ userId, companyId }: TimesheetEntryProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [hoursWorked, setHoursWorked] = useState("")
  const [breakHours, setBreakHours] = useState("")
  const [overtimeHours, setOvertimeHours] = useState("")
  const [description, setDescription] = useState("")
  const [status, setStatus] = useState("draft")
  const [isLoading, setIsLoading] = useState(false)
  const [existingEntry, setExistingEntry] = useState<any>(null)
  const supabase = createClient()

  // Mock timesheet data storage key - using a shared key for all users in mock mode
  const MOCK_TIMESHEET_KEY = 'mockTimesheets'

  // Load existing timesheet for selected date
  useEffect(() => {
    const loadTimesheet = async () => {
      try {
        // Check if we're using mock data
        const mockUser = localStorage.getItem('mockUser')
        
        if (mockUser) {
          // Load from localStorage for mock user
          const mockTimesheets = JSON.parse(localStorage.getItem(MOCK_TIMESHEET_KEY) || '[]')
          const dateStr = format(selectedDate, "yyyy-MM-dd")
          
          // Find entries for current user and selected date
          const userEntry = mockTimesheets.find(
            (entry: any) => 
              entry.user_id === userId && 
              entry.date === dateStr
          )

          if (userEntry) {
            setExistingEntry(userEntry)
            setHoursWorked(userEntry.hours_worked?.toString() || "")
            setBreakHours(userEntry.break_hours?.toString() || "")
            setOvertimeHours(userEntry.overtime_hours?.toString() || "")
            setDescription(userEntry.description || "")
            setStatus(userEntry.status)
          } else {
            // Reset form if no entry found
            setExistingEntry(null)
            setHoursWorked("")
            setBreakHours("")
            setOvertimeHours("")
            setDescription("")
            setStatus("draft")
          }
        } else {
          // Real Supabase call
          const { data, error } = await supabase
            .from("timesheets")
            .select("*")
            .eq("user_id", userId)
            .eq("date", format(selectedDate, "yyyy-MM-dd"))
            .single()

          if (error) throw error
          
          if (data) {
            setExistingEntry(data)
            setHoursWorked(data.hours_worked?.toString() || "")
            setBreakHours(data.break_hours?.toString() || "")
            setOvertimeHours(data.overtime_hours?.toString() || "")
            setDescription(data.description || "")
            setStatus(data.status)
            return
          }
        }
      } catch (error) {
        console.error("Error loading timesheet:", error)
      }
      
      // Reset to default if no entry found
      setExistingEntry(null)
      setHoursWorked("")
      setBreakHours("")
      setOvertimeHours("")
      setDescription("")
      setStatus("draft")
    }

    loadTimesheet()
  }, [selectedDate, userId, supabase, MOCK_TIMESHEET_KEY])

  const handleSave = async (submitForApproval = false) => {
    setIsLoading(true)

    const timesheetData = {
      id: existingEntry?.id || crypto.randomUUID(),
      user_id: userId,
      company_id: companyId,
      date: format(selectedDate, "yyyy-MM-dd"),
      hours_worked: Number.parseFloat(hoursWorked) || 0,
      break_hours: Number.parseFloat(breakHours) || 0,
      overtime_hours: Number.parseFloat(overtimeHours) || 0,
      description,
      status: submitForApproval ? "submitted" : "draft",
      submitted_at: submitForApproval ? new Date().toISOString() : null,
      created_at: existingEntry?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    try {
      // Check if we're using mock data
      const mockUser = localStorage.getItem('mockUser')
      
      if (mockUser) {
        // Handle mock data storage
        const mockTimesheets = JSON.parse(localStorage.getItem(MOCK_TIMESHEET_KEY) || '[]')
        
        // Remove any existing entry for this user and date
        const updatedTimesheets = mockTimesheets.filter(
          (entry: any) => 
            !(entry.user_id === userId && entry.date === timesheetData.date)
        )
        
        // Add the new/updated entry
        updatedTimesheets.push(timesheetData)
        localStorage.setItem(MOCK_TIMESHEET_KEY, JSON.stringify(updatedTimesheets))
        
        // Update local state
        setExistingEntry(timesheetData)
        setStatus(timesheetData.status)
        
        // Trigger a custom event to notify other components
        window.dispatchEvent(new CustomEvent('timesheetUpdated', {
          detail: timesheetData
        }))
      } else {
        // Real Supabase operations
        if (existingEntry) {
          const { error } = await supabase
            .from("timesheets")
            .update(timesheetData)
            .eq("id", existingEntry.id)
          
          if (error) throw error
        } else {
          const { error } = await supabase.from("timesheets").insert(timesheetData)
          if (error) throw error
        }

        // Reload the entry
        const { data, error } = await supabase
          .from("timesheets")
          .select("*")
          .eq("user_id", userId)
          .eq("date", format(selectedDate, "yyyy-MM-dd"))
          .single()

        if (error) throw error
        
        if (data) {
          setExistingEntry(data)
          setStatus(data.status)
        }
      }
      
      // Show success message
      console.log("Timesheet saved successfully")
      
    } catch (error: any) {
      console.error("Error saving timesheet:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
        error: error.toString()
      })
      
      // Show error to user (you might want to use a toast notification here)
      alert(`Failed to save timesheet: ${error.message || 'Unknown error'}`)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: "secondary",
      submitted: "default",
      approved: "default",
      rejected: "destructive",
    } as const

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

  const canEdit = status === "draft" || status === "rejected"

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Timesheet Entry
            </CardTitle>
            <CardDescription>Record your daily work hours and activities</CardDescription>
          </div>
          {existingEntry && getStatusBadge(status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Date Selection */}
        <div className="space-y-2">
          <Label>Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn("w-full justify-start text-left font-normal", !selectedDate && "text-muted-foreground")}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                initialFocus                                                                                        
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Time Inputs */}
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="hoursWorked">Hours Worked</Label>
            <Input
              id="hoursWorked"
              type="number"
              step="0.25"
              min="0"
              max="24"
              value={hoursWorked}
              onChange={(e) => setHoursWorked(e.target.value)}
              disabled={!canEdit}
              placeholder="8.00"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="breakHours">Break Hours</Label>
            <Input
              id="breakHours"
              type="number"
              step="0.25"
              min="0"
              max="8"
              value={breakHours}
              onChange={(e) => setBreakHours(e.target.value)}
              disabled={!canEdit}
              placeholder="1.00"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="overtimeHours">Overtime Hours</Label>
            <Input
              id="overtimeHours"
              type="number"
              step="0.25"
              min="0"
              max="12"
              value={overtimeHours}
              onChange={(e) => setOvertimeHours(e.target.value)}
              disabled={!canEdit}
              placeholder="0.00"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Work Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!canEdit}
            placeholder="Describe your work activities for the day..."
            rows={3}
          />
        </div>

        {/* Action Buttons */}
        {canEdit && (
          <div className="flex gap-3">
            <Button onClick={() => handleSave(false)} disabled={isLoading} variant="outline" className="flex-1">
              <Save className="w-4 h-4 mr-2" />
              Save Draft
            </Button>
            <Button onClick={() => handleSave(true)} disabled={isLoading || !hoursWorked} className="flex-1">
              <Send className="w-4 h-4 mr-2" />
              Submit for Approval
            </Button>
          </div>
        )}

        {status === "rejected" && existingEntry?.rejection_reason && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">
              <strong>Rejection Reason:</strong> {existingEntry.rejection_reason}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
