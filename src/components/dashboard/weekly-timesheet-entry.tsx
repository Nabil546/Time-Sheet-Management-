"use client"

import React, { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { format, startOfWeek, endOfWeek, addDays, parseISO, addWeeks, subWeeks } from "date-fns"
import { ChevronLeft, ChevronRight, Save, Send, Calendar, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface WeeklyTimesheetEntryProps {
  userId: string
  companyId: string
  userName: string
}

interface ProjectRow {
  id: string
  project: string
  client: string
  hours: { [key: string]: string } // date string -> hours
}

interface TimesheetData {
  id?: string
  hours_worked: number
  break_hours: number
  overtime_hours: number
  description: string | null
  status: string
  date: string
  user_id: string
  company_id: string
  project?: string
  client?: string
  submitted_at?: string | null
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const COMPANY_CLIENTS = [
  { id: 'hertz', name: 'Hertz' },
  { id: 'creospan', name: 'Creospan' }
]

export function WeeklyTimesheetEntry({ userId, companyId, userName }: WeeklyTimesheetEntryProps) {
  const supabase = createClient()
  const { toast } = useToast()
  
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 1 }) // Monday
  )
  const [projectRows, setProjectRows] = useState<ProjectRow[]>([
    { id: crypto.randomUUID(), project: '', client: 'hertz', hours: {} }
  ])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [existingTimesheets, setExistingTimesheets] = useState<{ [key: string]: TimesheetData }>({})

  const weekDates = React.useMemo(() => 
    Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i)),
    [currentWeekStart]
  )
  const weekEnd = React.useMemo(() => 
    endOfWeek(currentWeekStart, { weekStartsOn: 1 }),
    [currentWeekStart]
  )

  const loadWeekTimesheets = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const startDate = format(currentWeekStart, 'yyyy-MM-dd')
      const endDate = format(weekEnd, 'yyyy-MM-dd')

      const { data, error } = await supabase
        .from('timesheets')
        .select('*')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate)

      if (error && error.code !== 'PGRST116') {
        console.error('Supabase error:', error)
        throw error
      }

      // Organize timesheets by date and project
      const timesheetsByDate: { [key: string]: TimesheetData } = {}
      const projectsMap: { [key: string]: ProjectRow } = {}

      if (data && data.length > 0) {
        data.forEach((ts: any) => {
          // Safely access project and client fields (may not exist in old schema)
          const project = ts.project || ''
          const client = ts.client || ''
          const key = `${project || 'default'}-${client || 'default'}`
          
          if (!projectsMap[key]) {
            projectsMap[key] = {
              id: crypto.randomUUID(),
              project: project,
              client: client,
              hours: {}
            }
          }
          projectsMap[key].hours[ts.date] = ts.hours_worked?.toString() || '0'
          timesheetsByDate[`${ts.date}-${key}`] = {
            ...ts,
            project: project,
            client: client
          }
        })

        const rows = Object.values(projectsMap)
        setProjectRows(rows.length > 0 ? rows : [{ id: crypto.randomUUID(), project: '', client: '', hours: {} }])
      } else {
        setProjectRows([{ id: crypto.randomUUID(), project: '', client: '', hours: {} }])
      }

      setExistingTimesheets(timesheetsByDate)
    } catch (err: any) {
      console.error('Error loading timesheets:', err)
      
      // Set default empty row even on error
      setProjectRows([{ id: crypto.randomUUID(), project: '', client: '', hours: {} }])
    } finally {
      setIsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWeekStart, weekEnd, userId])

  useEffect(() => {
    loadWeekTimesheets()
  }, [loadWeekTimesheets])

  const addProjectRow = () => {
    setProjectRows([...projectRows, { id: crypto.randomUUID(), project: '', client: '', hours: {} }])
  }

  const removeProjectRow = (id: string) => {
    if (projectRows.length > 1) {
      setProjectRows(projectRows.filter(row => row.id !== id))
    }
  }

  const updateProjectRow = (id: string, field: 'project' | 'client', value: string) => {
    setProjectRows(projectRows.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ))
  }

  const updateHours = (rowId: string, date: string, value: string) => {
    setProjectRows(projectRows.map(row => 
      row.id === rowId ? { 
        ...row, 
        hours: { ...row.hours, [date]: value } 
      } : row
    ))
  }

  const calculateRowTotal = (row: ProjectRow): number => {
    return Object.values(row.hours).reduce((sum, hours) => {
      const parsed = parseFloat(hours) || 0
      return sum + parsed
    }, 0)
  }

  const calculateDayTotal = (date: string): number => {
    return projectRows.reduce((sum, row) => {
      const hours = parseFloat(row.hours[date] || '0') || 0
      return sum + hours
    }, 0)
  }

  const calculateWeekTotal = (): number => {
    return projectRows.reduce((sum, row) => sum + calculateRowTotal(row), 0)
  }

  const handleSave = async (submitForApproval = false) => {
    if (isSubmitting) return
    
    setIsSubmitting(true)
    
    try {
      const timesheetsToSave: any[] = []
      
      // Prepare all timesheet entries
      projectRows.forEach(row => {
        weekDates.forEach(date => {
          const dateStr = format(date, 'yyyy-MM-dd')
          const hours = parseFloat(row.hours[dateStr] || '0')
          
          // Only save if there are hours or if it's an existing entry
          if (hours > 0 || existingTimesheets[`${dateStr}-${row.project || 'default'}-${row.client || 'default'}`]) {
            const existingKey = `${dateStr}-${row.project || 'default'}-${row.client || 'default'}`
            const existing = existingTimesheets[existingKey]
            
            const timesheetData: any = {
              user_id: userId,
              company_id: companyId,
              date: dateStr,
              hours_worked: hours,
              break_hours: 0,
              overtime_hours: 0,
              description: row.project && row.client ? `${row.project} - ${row.client}` : null,
              status: submitForApproval ? 'submitted' : 'draft',
              submitted_at: submitForApproval ? new Date().toISOString() : null,
              // Use NULL for empty strings to avoid unique constraint issues
              project: row.project || null,
              client: row.client || null,
            }
            
            if (existing?.id) {
              timesheetData.id = existing.id
            }
            
            timesheetsToSave.push(timesheetData)
          }
        })
      })

      // Save all timesheets
      for (const timesheet of timesheetsToSave) {
        try {
          if (timesheet.id) {
            // Update existing
            const { id, ...updateData } = timesheet
            const { error } = await supabase
              .from('timesheets')
              .update(updateData)
              .eq('id', id)
            
            if (error) {
              console.error('Update error:', error)
              throw error
            }
          } else {
            // Create new
            const { error } = await supabase
              .from('timesheets')
              .insert([timesheet])
            
            if (error) {
              console.error('Insert error:', error)
              console.error('Failed timesheet data:', timesheet)
              throw error
            }
          }
        } catch (saveError: any) {
          console.error('Save error details:', saveError)
          
          // Check if error is due to unique constraint
          if (saveError?.code === '23505') {
            throw new Error('A timesheet entry already exists for this date and project. Please update the existing entry instead.')
          }
          
          // Check if error is due to missing columns
          if (saveError?.message?.includes('column') && (saveError?.message?.includes('project') || saveError?.message?.includes('client'))) {
            throw new Error('Database schema needs to be updated. Please run the migration script: 011_add_project_client_to_timesheets.sql')
          }
          
          throw saveError
        }
      }

      toast({
        title: submitForApproval ? 'Success' : 'Draft Saved',
        description: submitForApproval 
          ? 'Weekly timesheet submitted for approval!' 
          : 'Weekly timesheet saved as draft!',
        variant: 'default',
      })

      // Reload timesheets
      await loadWeekTimesheets()
      
      // Dispatch update event with proper data
      window.dispatchEvent(new CustomEvent('timesheet-updated', { 
        detail: { 
          user_id: userId, 
          company_id: companyId 
        } 
      }))
    } catch (err: any) {
      console.error('Error saving timesheets:', err)
      
      const errorMessage = err?.message || 'Failed to save timesheets. Please try again.'
      
      toast({
        title: 'Error Saving Timesheets',
        description: errorMessage,
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const navigateWeek = (direction: 'prev' | 'next') => {
    setCurrentWeekStart(direction === 'prev' 
      ? subWeeks(currentWeekStart, 1)
      : addWeeks(currentWeekStart, 1)
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Weekly Time Sheet
            </CardTitle>
            <CardDescription>
              Fill your timesheet for the entire week. Enter hours in decimal format (e.g., 8.5 for 8 hours 30 minutes).
            </CardDescription>
          </div>
        </div>
        
        {/* Week Navigation */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigateWeek('prev')}
            className="flex items-center gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          
          <div className="text-sm font-medium text-blue-600">
            {format(currentWeekStart, 'MMM d, yyyy')} - {format(weekEnd, 'MMM d, yyyy')}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigateWeek('next')}
            className="flex items-center gap-1"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2 font-medium text-sm bg-gray-50">Name</th>
                <th className="text-left p-2 font-medium text-sm bg-gray-50">Client</th>
                {weekDates.map((date, idx) => (
                  <th key={idx} className="text-center p-2 font-medium text-sm bg-blue-50">
                    <div className="text-blue-600">{DAYS_OF_WEEK[idx]}</div>
                    <div className="text-xs text-gray-500">{format(date, 'd')}</div>
                  </th>
                ))}
                <th className="text-center p-2 font-medium text-sm bg-gray-50">Total</th>
                <th className="text-center p-2 font-medium text-sm bg-gray-50">Action</th>
              </tr>
            </thead>
            <tbody>
              {projectRows.map((row, rowIdx) => (
                <tr key={row.id} className="border-b hover:bg-gray-50">
                  <td className="p-2">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-medium text-gray-700 whitespace-nowrap">
                        {userName} 
                      </div>
                      
                    </div>
                  </td>
                  <td className="p-2">
                    <Select
                      value={row.client}
                      onValueChange={(value) => updateProjectRow(row.id, 'client', value)}
                    >
                      <SelectTrigger className="min-w-[150px]">
                        <SelectValue placeholder="Select Client" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPANY_CLIENTS.map((company) => (
                          <SelectItem key={company.id} value={company.id}>
                            {company.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  {weekDates.map((date) => {
                    const dateStr = format(date, 'yyyy-MM-dd')
                    return (
                      <td key={dateStr} className="p-2">
                        <Input
                          type="number"
                          step="0.25"
                          min="0"
                          max="24"
                          value={row.hours[dateStr] || ''}
                          onChange={(e) => updateHours(row.id, dateStr, e.target.value)}
                          placeholder="0"
                          className="w-20 text-center"
                        />
                      </td>
                    )
                  })}
                  <td className="p-2 text-center font-medium">
                    {calculateRowTotal(row).toFixed(2)}
                  </td>
                  <td className="p-2 text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeProjectRow(row.id)}
                      disabled={projectRows.length === 1}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              
              {/* Total Row */}
              <tr className="bg-gray-50 font-medium">
                <td colSpan={2} className="p-2 text-right">Total</td>
                {weekDates.map((date) => {
                  const dateStr = format(date, 'yyyy-MM-dd')
                  const total = calculateDayTotal(dateStr)
                  return (
                    <td key={dateStr} className="p-2 text-center">
                      {total.toFixed(2)}
                    </td>
                  )
                })}
                <td className="p-2 text-center font-bold">
                  {calculateWeekTotal().toFixed(2)}
                </td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Add Project Button */}
        <div className="mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={addProjectRow}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Project Row
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center mt-6 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => handleSave(false)}
            disabled={isSubmitting}
            className="bg-orange-500 text-white hover:bg-orange-600"
          >
            <Save className="mr-2 h-4 w-4" />
            Save
          </Button>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleSave(true)}
              disabled={isSubmitting || calculateWeekTotal() === 0}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Submit for Approval
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
