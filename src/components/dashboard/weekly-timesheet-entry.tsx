"use client"

import React, { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { format, startOfWeek, endOfWeek, addDays, addWeeks, subWeeks, getDay } from "date-fns"
import { ChevronLeft, ChevronRight, Save, Send, Calendar, Plus, Trash2 } from "lucide-react"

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

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const COMPANY_CLIENTS = [
  { id: "hertz", name: "Hertz" },
  { id: "creospan", name: "Creospan" },
]

/* ------------------------------------------------------------------ */
/*  Helper: colour-code cells (Sat-Sun = purple, you can add holidays) */
/* ------------------------------------------------------------------ */
const getCellClass = (date: Date) => {
  const day = getDay(date) // 0 = Sun, 6 = Sat
  if (day === 0 || day === 6) return "bg-purple-50 border-purple-200"
  return ""
}

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */
export function WeeklyTimesheetEntry({ userId, companyId, userName }: WeeklyTimesheetEntryProps) {
  const supabase = createClient()
  const { toast } = useToast()

  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  )
  const [projectRows, setProjectRows] = useState<ProjectRow[]>([
    { id: crypto.randomUUID(), project: "", client: "hertz", hours: {} },
  ])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [existingTimesheets, setExistingTimesheets] = useState<{ [key: string]: TimesheetData }>({})

  const weekDates = React.useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i)),
    [currentWeekStart]
  )
  const weekEnd = React.useMemo(
    () => endOfWeek(currentWeekStart, { weekStartsOn: 1 }),
    [currentWeekStart]
  )

  /* -------------------------- Load week --------------------------- */
  const loadWeekTimesheets = useCallback(async () => {
    setIsLoading(true)
    try {
      const startDate = format(currentWeekStart, "yyyy-MM-dd")
      const endDate = format(weekEnd, "yyyy-MM-dd")

      const { data, error } = await supabase
        .from("timesheets")
        .select("*")
        .eq("user_id", userId)
        .gte("date", startDate)
        .lte("date", endDate)

      if (error && error.code !== "PGRST116") throw error

      const timesheetsByKey: { [key: string]: TimesheetData } = {}
      const projectsMap: { [key: string]: ProjectRow } = {}

      if (data?.length) {
        data.forEach((ts: any) => {
          const project = ts.project ?? ""
          const client = ts.client ?? ""
          const key = `${project || "default"}-${client || "default"}`

          if (!projectsMap[key]) {
            projectsMap[key] = {
              id: crypto.randomUUID(),
              project,
              client,
              hours: {},
            }
          }
          projectsMap[key].hours[ts.date] = String(ts.hours_worked ?? 0)
          timesheetsByKey[`${ts.date}-${key}`] = { ...ts, project, client }
        })
        setProjectRows(Object.values(projectsMap))
      } else {
        setProjectRows([{ id: crypto.randomUUID(), project: "", client: "", hours: {} }])
      }

      setExistingTimesheets(timesheetsByKey)
    } catch (e) {
      console.error(e)
      setProjectRows([{ id: crypto.randomUUID(), project: "", client: "", hours: {} }])
    } finally {
      setIsLoading(false)
    }
  }, [currentWeekStart, weekEnd, userId, supabase])

  useEffect(() => {
    loadWeekTimesheets()
  }, [loadWeekTimesheets])

  /* -------------------------- Row helpers -------------------------- */
  const addProjectRow = () => {
    setProjectRows((prev) => [
      ...prev,
      { id: crypto.randomUUID(), project: "", client: "", hours: {} },
    ])
  }

  const removeProjectRow = (id: string) => {
    if (projectRows.length > 1) {
      setProjectRows((prev) => prev.filter((r) => r.id !== id))
    }
  }

  const updateProjectRow = (id: string, field: "project" | "client", value: string) => {
    setProjectRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    )
  }

  const updateHours = (rowId: string, date: string, value: string) => {
    setProjectRows((prev) =>
      prev.map((r) =>
        r.id === rowId ? { ...r, hours: { ...r.hours, [date]: value } } : r
      )
    )
  }

  /* -------------------------- Totals -------------------------- */
  const calculateRowTotal = (row: ProjectRow) =>
    Object.values(row.hours).reduce((s, h) => s + (parseFloat(h) || 0), 0)

  const calculateDayTotal = (date: string) =>
    projectRows.reduce((s, r) => s + (parseFloat(r.hours[date] || "0") || 0), 0)

  const calculateWeekTotal = () =>
    projectRows.reduce((s, r) => s + calculateRowTotal(r), 0)

  /* -------------------------- Save / Submit -------------------------- */
  const handleSave = async (submitForApproval = false) => {
    if (isSubmitting) return
    setIsSubmitting(true)

    try {
      const toSave: any[] = []

      projectRows.forEach((row) => {
        weekDates.forEach((date) => {
          const dateStr = format(date, "yyyy-MM-dd")
          const hours = parseFloat(row.hours[dateStr] || "0")
          const key = `${dateStr}-${row.project || "default"}-${row.client || "default"}`
          const existing = existingTimesheets[key]

          if (hours > 0 || existing) {
            const payload: any = {
              user_id: userId,
              company_id: companyId,
              date: dateStr,
              hours_worked: hours,
              break_hours: 0,
              overtime_hours: 0,
              description: row.project && row.client ? `${row.project} - ${row.client}` : null,
              status: submitForApproval ? "submitted" : "draft",
              submitted_at: submitForApproval ? new Date().toISOString() : null,
              project: row.project || null,
              client: row.client || null,
            }

            if (existing?.id) payload.id = existing.id
            toSave.push(payload)
          }
        })
      })

      // ---- MOCK MODE (localStorage) ----
      const mockUser = typeof window !== "undefined" && localStorage.getItem("mockUser")
      if (mockUser) {
        const MOCK_KEY = "mockTimesheets"
        const stored = JSON.parse(localStorage.getItem(MOCK_KEY) || "[]")
        const idMap = new Map(stored.map((t: any) => [t.id, t]))

        toSave.forEach((item) => {
          if (item.id) {
            idMap.set(item.id, { ...(idMap.get(item.id) || {}), ...item })
          } else {
            item.id = crypto.randomUUID()
            idMap.set(item.id, item)
          }
        })

        localStorage.setItem(MOCK_KEY, JSON.stringify(Array.from(idMap.values())))
      } else {
        // ---- REAL SUPABASE ----
        for (const rec of toSave) {
          if (rec.id) {
            const { id, ...upd } = rec
            const { error } = await supabase.from("timesheets").update(upd).eq("id", id)
            if (error) throw error
          } else {
            const { error } = await supabase.from("timesheets").insert([rec])
            if (error) throw error
          }
        }
      }

      toast({
        title: submitForApproval ? "Submitted" : "Saved",
        description: submitForApproval
          ? "Timesheet sent for approval"
          : "Draft saved",
      })

      await loadWeekTimesheets()

      // ---- NOTIFY ADMIN (same event name used in Admin dashboard) ----
      window.dispatchEvent(new CustomEvent("timesheet-updated"))
    } catch (e: any) {
      console.error(e)
      toast({
        title: "Error",
        description: e?.message ?? "Failed to save",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const navigateWeek = (dir: "prev" | "next") => {
    setCurrentWeekStart((d) => (dir === "prev" ? subWeeks(d, 1) : addWeeks(d, 1)))
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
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
              Enter hours in decimal (e.g., 8.5 = 8 h 30 m). Sat / Sun are highlighted.
            </CardDescription>
          </div>
        </div>

        {/* Week navigation */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <Button variant="outline" size="sm" onClick={() => navigateWeek("prev")}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <div className="text-sm font-medium text-blue-600">
            {format(currentWeekStart, "MMM d, yyyy")} – {format(weekEnd, "MMM d, yyyy")}
          </div>
          <Button variant="outline" size="sm" onClick={() => navigateWeek("next")}>
            Next <ChevronRight className="h-4 w-4" />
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
                {weekDates.map((d, i) => (
                  <th
                    key={i}
                    className={`text-center p-2 font-medium text-sm ${getCellClass(d)}`}
                  >
                    <div className="text-blue-600">{DAYS_OF_WEEK[i]}</div>
                    <div className="text-xs text-gray-500">{format(d, "d")}</div>
                  </th>
                ))}
                <th className="text-center p-2 font-medium text-sm bg-gray-50">Total</th>
                <th className="text-center p-2 font-medium text-sm bg-gray-50">Action</th>
              </tr>
            </thead>
            <tbody>
              {projectRows.map((row) => {
                const rowTotal = calculateRowTotal(row)
                return (
                  <tr key={row.id} className="border-b hover:bg-gray-50">
                    <td className="p-2">
                      <div className="text-sm font-medium text-gray-700 whitespace-nowrap">
                        {(() => {
                          if (!userName) return 'User';
                          const namePart = userName.split('@')[0].split('.').pop() || '';
                          return namePart.charAt(0).toUpperCase() + namePart.slice(1).toLowerCase();
                        })()}
                      </div>
                    </td>
                    <td className="p-2">
                      <Select
                        value={row.client}
                        onValueChange={(v) => updateProjectRow(row.id, "client", v)}
                      >
                        <SelectTrigger className="min-w-[150px]">
                          <SelectValue placeholder="Select Client" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMPANY_CLIENTS.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>

                    {weekDates.map((date) => {
                      const dateStr = format(date, "yyyy-MM-dd")
                      return (
                        <td
                          key={dateStr}
                          className={`p-2 ${getCellClass(date)}`}
                        >
                          <Input
                            type="number"
                            step="0.25"
                            min="0"
                            max="24"
                            value={row.hours[dateStr] ?? ""}
                            onChange={(e) => updateHours(row.id, dateStr, e.target.value)}
                            placeholder="0"
                            className="w-20 text-center"
                          />
                        </td>
                      )
                    })}

                    <td className="p-2 text-center font-medium">
                      {rowTotal.toFixed(2)}
                    </td>
                    <td className="p-2 text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={projectRows.length === 1}
                        onClick={() => removeProjectRow(row.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                )
              })}

              {/* ---- Totals row ---- */}
              <tr className="bg-gray-50 font-medium">
                <td colSpan={2} className="p-2 text-right">
                  Total
                </td>
                {weekDates.map((d) => {
                  const ds = format(d, "yyyy-MM-dd")
                  return (
                    <td key={ds} className={`p-2 text-center ${getCellClass(d)}`}>
                      {calculateDayTotal(ds).toFixed(2)}
                    </td>
                  )
                })}
                <td className="p-2 text-center font-bold">
                  {calculateWeekTotal().toFixed(2)}
                </td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Add row */}
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={addProjectRow}>
            <Plus className="h-4 w-4 mr-1" /> Add Project Row
          </Button>
        </div>

        {/* Save / Submit */}
        <div className="flex justify-between items-center mt-6 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => handleSave(false)}
            disabled={isSubmitting}
            className="bg-orange-500 text-white hover:bg-orange-600"
          >
            <Save className="mr-2 h-4 w-4" />
            Save Draft
          </Button>

          <Button
            onClick={() => handleSave(true)}
            disabled={isSubmitting || calculateWeekTotal() === 0}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Submitting…
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Submit for Approval
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}