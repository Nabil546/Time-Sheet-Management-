"use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { CheckCircle, XCircle, Search, Download, Clock, Users, FileText } from "lucide-react"
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns"

interface TimesheetDashboardProps {
  companyId: string
  adminId: string
}

export function TimesheetDashboard({ companyId, adminId }: TimesheetDashboardProps) {
  const [timesheets, setTimesheets] = useState<any[]>([])
  const [filteredTimesheets, setFilteredTimesheets] = useState<any[]>([])
  const [selectedTimesheets, setSelectedTimesheets] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState("all")
  const [showBulkActions, setShowBulkActions] = useState(false)
  const [bulkAction, setBulkAction] = useState("")
  const [bulkReason, setBulkReason] = useState("")
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    draft: 0,
  })
  const supabase = createClient()

  const MOCK_TIMESHEET_KEY = 'mockTimesheets'

  // Load timesheets
  const loadTimesheets = useCallback(async () => {
    try {
      const mockUser = localStorage.getItem('mockUser')

      if (mockUser) {
        const mockTimesheets = JSON.parse(localStorage.getItem(MOCK_TIMESHEET_KEY) || '[]')
        const enriched = mockTimesheets.map((t: any) => ({
          ...t,
          profiles: {
            first_name: "Test",
            last_name: "User",
            department: "Engineering",
            employee_id: "EMP001"
          }
        }))
        setTimesheets(enriched)
        calculateStats(enriched)
      } else {
        const { data, error } = await supabase
          .from("timesheets")
          .select("*")
          .eq("company_id", companyId)
          .order("date", { ascending: false })

        if (error) throw error
        
        let timesheets = data || []
        
        // Enrich with profile data if available
        if (timesheets.length > 0) {
          const userIds = [...new Set(timesheets.map(t => t.user_id))]
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, first_name, last_name, department, employee_id")
            .in("id", userIds)
          
          if (profiles) {
            const profileMap = new Map(profiles.map(p => [p.id, p]))
            timesheets = timesheets.map(t => ({
              ...t,
              profiles: profileMap.get(t.user_id) || null
            }))
          }
        }
        
        setTimesheets(timesheets)
        calculateStats(timesheets)
      }
    } catch (error) {
      console.error("Error loading timesheets:", error)
    } finally {
      setIsLoading(false)
    }
  }, [companyId, supabase])

  // Initial load
  useEffect(() => {
    loadTimesheets()
  }, [loadTimesheets])

  // Real-time subscription
  useEffect(() => {
    const mockUser = localStorage.getItem('mockUser')
    if (mockUser) return // Skip real-time for mock

    const channel = supabase
      .channel('timesheets-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'timesheets',
          filter: `company_id=eq.${companyId}`
        },
        () => {
          loadTimesheets()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [companyId, supabase, loadTimesheets])

  // Listen to custom event from employee submit
  useEffect(() => {
    const handleUpdate = () => loadTimesheets()
    window.addEventListener('timesheet-updated', handleUpdate)
    return () => window.removeEventListener('timesheet-updated', handleUpdate)
  }, [loadTimesheets])

  // Filters
  useEffect(() => {
    applyFilters()
  }, [timesheets, searchTerm, statusFilter, dateFilter])

  const calculateStats = (data: any[]) => {
    const stats = {
      total: data.length,
      pending: data.filter((t) => t.status === "submitted").length,
      approved: data.filter((t) => t.status === "approved").length,
      rejected: data.filter((t) => t.status === "rejected").length,
      draft: data.filter((t) => t.status === "draft").length,
    }
    setStats(stats)
  }

  const applyFilters = () => {
    let filtered = [...timesheets]

    if (searchTerm) {
      filtered = filtered.filter(
        (t) =>
          `${t.profiles?.first_name} ${t.profiles?.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.profiles?.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((t) => t.status === statusFilter)
    }

    if (dateFilter !== "all") {
      const now = new Date()
      let startDate: Date, endDate: Date
      switch (dateFilter) {
        case "today": startDate = endDate = now; break
        case "week": startDate = startOfWeek(now); endDate = endOfWeek(now); break
        case "month": startDate = startOfMonth(now); endDate = endOfMonth(now); break
        default: startDate = new Date(0); endDate = new Date()
      }
      filtered = filtered.filter((t) => {
        const d = new Date(t.date)
        return d >= startDate && d <= endDate
      })
    }

    setFilteredTimesheets(filtered)
  }

  const handleSelectTimesheet = (id: string, checked: boolean) => {
    setSelectedTimesheets(prev =>
      checked ? [...prev, id] : prev.filter(x => x !== id)
    )
  }

  const handleSelectAll = (checked: boolean) => {
    setSelectedTimesheets(checked ? filteredTimesheets.map(t => t.id) : [])
  }

  const handleBulkAction = async () => {
    if (!bulkAction || selectedTimesheets.length === 0) return

    const updates: any = { approved_by: adminId }
    if (bulkAction === "approve") {
      updates.status = "approved"
      updates.approved_at = new Date().toISOString()
    } else if (bulkAction === "reject") {
      updates.status = "rejected"
      updates.rejection_reason = bulkReason
    }

    try {
      const mockUser = localStorage.getItem('mockUser')
      if (mockUser) {
        const mockData = JSON.parse(localStorage.getItem(MOCK_TIMESHEET_KEY) || '[]')
        const updated = mockData.map((t: any) =>
          selectedTimesheets.includes(t.id) ? { ...t, ...updates } : t
        )
        localStorage.setItem(MOCK_TIMESHEET_KEY, JSON.stringify(updated))
        window.dispatchEvent(new CustomEvent('timesheet-updated'))
      } else {
        const { error } = await supabase
          .from("timesheets")
          .update(updates)
          .in("id", selectedTimesheets)
        if (error) throw error
      }

      loadTimesheets()
      setSelectedTimesheets([])
      setShowBulkActions(false)
      setBulkAction("")
      setBulkReason("")
    } catch (error) {
      console.error("Bulk action failed:", error)
    }
  }

  const exportTimesheets = () => {
    const csv = [
      ["Employee", "Date", "Hours", "Overtime", "Status", "Department", "Description"].join(","),
      ...filteredTimesheets.map(t => [
        `"${t.profiles?.first_name} ${t.profiles?.last_name}"`,
        t.date,
        t.hours_worked,
        t.overtime_hours || 0,
        t.status,
        `"${t.profiles?.department || ""}"`,
        `"${t.description || ""}"`
      ].join(","))
    ].join("\n")

    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `timesheets-${format(new Date(), "yyyy-MM-dd")}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      draft: "bg-gray-100 text-gray-800",
      submitted: "bg-blue-100 text-blue-800",
      approved: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
    }
    return <Badge className={colors[status] || "bg-gray-100"}>{status}</Badge>
  }

  if (isLoading) {
    return <div className="space-y-6"><div className="h-96 bg-gray-100 rounded-lg animate-pulse" /></div>
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {[
          { label: "Total", value: stats.total, icon: FileText },
          { label: "Pending", value: stats.pending, icon: Clock, color: "text-blue-600" },
          { label: "Approved", value: stats.approved, icon: CheckCircle, color: "text-green-600" },
          { label: "Rejected", value: stats.rejected, icon: XCircle, color: "text-red-600" },
          { label: "Draft", value: stats.draft, icon: Users },
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className={`text-2xl font-bold ${stat.color || ""}`}>{stat.value}</p>
                </div>
                <stat.icon className="w-8 h-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Card */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Timesheet Management</CardTitle>
              <CardDescription>Review and approve employee timesheets</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button onClick={exportTimesheets} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" /> Export
              </Button>
              {selectedTimesheets.length > 0 && (
                <Button onClick={() => setShowBulkActions(true)} size="sm">
                  Bulk Actions ({selectedTimesheets.length})
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search employees, ID, description..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b flex items-center gap-4">
              <Checkbox
                checked={selectedTimesheets.length === filteredTimesheets.length && filteredTimesheets.length > 0}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm font-medium">
                {filteredTimesheets.length} timesheet{filteredTimesheets.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="divide-y max-h-96 overflow-y-auto">
              {filteredTimesheets.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">No timesheets found</p>
                  <p className="text-sm">Try adjusting filters</p>
                </div>
              ) : (
                filteredTimesheets.map(t => (
                  <div key={t.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      <Checkbox
                        checked={selectedTimesheets.includes(t.id)}
                        onCheckedChange={c => handleSelectTimesheet(t.id, c as boolean)}
                      />
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {`${t.profiles?.first_name?.[0] || ""}${t.profiles?.last_name?.[0] || ""}`}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <p className="font-medium">{t.profiles?.first_name} {t.profiles?.last_name}</p>
                          {getStatusBadge(t.status)}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>{format(new Date(t.date), "MMM dd, yyyy")}</span>
                          <span>{t.hours_worked}h</span>
                          {t.overtime_hours > 0 && <span className="text-orange-600">+{t.overtime_hours}h OT</span>}
                          <span>{t.profiles?.department}</span>
                        </div>
                        {t.description && <p className="text-xs text-gray-500 mt-1 truncate">{t.description}</p>}
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        {t.submitted_at && <p>Submitted {format(new Date(t.submitted_at), "MMM dd")}</p>}
                        {t.approved_at && <p>Approved {format(new Date(t.approved_at), "MMM dd")}</p>}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Dialog */}
      <Dialog open={showBulkActions} onOpenChange={setShowBulkActions}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Actions</DialogTitle>
            <DialogDescription>
              Apply to {selectedTimesheets.length} timesheet{selectedTimesheets.length > 1 ? "s" : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={bulkAction} onValueChange={setBulkAction}>
              <SelectTrigger><SelectValue placeholder="Choose action" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="approve">Approve</SelectItem>
                <SelectItem value="reject">Reject</SelectItem>
              </SelectContent>
            </Select>
            {bulkAction === "reject" && (
              <Textarea
                placeholder="Reason for rejection..."
                value={bulkReason}
                onChange={e => setBulkReason(e.target.value)}
                rows={3}
              />
            )}
            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setShowBulkActions(false)} className="flex-1">Cancel</Button>
              <Button
                onClick={handleBulkAction}
                disabled={!bulkAction || (bulkAction === "reject" && !bulkReason.trim())}
                className="flex-1"
              >
                Apply
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}