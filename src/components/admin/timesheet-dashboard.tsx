"use client"

import { useState, useEffect } from "react"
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

  useEffect(() => {
    loadTimesheets()
    
    // Listen for timesheet updates
    const handleTimesheetUpdate = () => {
      loadTimesheets()
    }
    
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
    }
  }, [companyId])

  useEffect(() => {
    applyFilters()
  }, [timesheets, searchTerm, statusFilter, dateFilter])

  const loadTimesheets = async () => {
    try {
      // Check if we're using mock data
      const mockUser = localStorage.getItem('mockUser')
      
      if (mockUser) {
        // Load from localStorage for mock user
        const mockTimesheets = JSON.parse(localStorage.getItem(MOCK_TIMESHEET_KEY) || '[]')
        
        // For mock data, we need to add profile information
        const enrichedTimesheets = mockTimesheets.map((timesheet: any) => ({
          ...timesheet,
          profiles: {
            first_name: "Test",
            last_name: "User",
            department: "Engineering",
            employee_id: "EMP001"
          }
        }))
        
        setTimesheets(enrichedTimesheets)
        calculateStats(enrichedTimesheets)
      } else {
        // Real Supabase call
        const { data } = await supabase
          .from("timesheets")
          .select(`
            *,
            profiles (
              first_name,
              last_name,
              department,
              employee_id
            )
          `)
          .eq("company_id", companyId)
          .order("date", { ascending: false })

        if (data) {
          setTimesheets(data)
          calculateStats(data)
        }
      }
    } catch (error) {
      console.error("Error loading timesheets:", error)
    }
    
    setIsLoading(false)
  }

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

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (t) =>
          t.profiles?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.profiles?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.profiles?.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((t) => t.status === statusFilter)
    }

    // Date filter
    if (dateFilter !== "all") {
      const now = new Date()
      let startDate: Date
      let endDate: Date

      switch (dateFilter) {
        case "today":
          startDate = endDate = now
          break
        case "week":
          startDate = startOfWeek(now)
          endDate = endOfWeek(now)
          break
        case "month":
          startDate = startOfMonth(now)
          endDate = endOfMonth(now)
          break
        default:
          startDate = new Date(0)
          endDate = new Date()
      }

      filtered = filtered.filter((t) => {
        const timesheetDate = new Date(t.date)
        return timesheetDate >= startDate && timesheetDate <= endDate
      })
    }

    setFilteredTimesheets(filtered)
  }

  const handleSelectTimesheet = (timesheetId: string, checked: boolean) => {
    if (checked) {
      setSelectedTimesheets([...selectedTimesheets, timesheetId])
    } else {
      setSelectedTimesheets(selectedTimesheets.filter((id) => id !== timesheetId))
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTimesheets(filteredTimesheets.map((t) => t.id))
    } else {
      setSelectedTimesheets([])
    }
  }

  const handleBulkAction = async () => {
    if (!bulkAction || selectedTimesheets.length === 0) return

    const updates: any = {
      approved_by: adminId,
    }

    if (bulkAction === "approve") {
      updates.status = "approved"
      updates.approved_at = new Date().toISOString()
    } else if (bulkAction === "reject") {
      updates.status = "rejected"
      updates.rejection_reason = bulkReason
    }

    try {
      // Check if we're using mock data
      const mockUser = localStorage.getItem('mockUser')
      
      if (mockUser) {
        // Handle mock data updates
        const mockTimesheets = JSON.parse(localStorage.getItem(MOCK_TIMESHEET_KEY) || '[]')
        
        const updatedTimesheets = mockTimesheets.map((timesheet: any) => {
          if (selectedTimesheets.includes(timesheet.id)) {
            return { ...timesheet, ...updates }
          }
          return timesheet
        })
        
        localStorage.setItem(MOCK_TIMESHEET_KEY, JSON.stringify(updatedTimesheets))
        
        // Trigger update event
        window.dispatchEvent(new CustomEvent('timesheetUpdated'))
      } else {
        // Real Supabase update
        const { error } = await supabase.from("timesheets").update(updates).in("id", selectedTimesheets)
        
        if (error) throw error
      }

      await loadTimesheets()
      setSelectedTimesheets([])
      setShowBulkActions(false)
      setBulkAction("")
      setBulkReason("")
    } catch (error) {
      console.error("Error updating timesheets:", error)
    }
  }

  const exportTimesheets = () => {
    const csvContent = [
      ["Employee", "Date", "Hours", "Overtime", "Status", "Department", "Description"].join(","),
      ...filteredTimesheets.map((t) =>
        [
          `"${t.profiles?.first_name} ${t.profiles?.last_name}"`,
          t.date,
          t.hours_worked,
          t.overtime_hours || 0,
          t.status,
          `"${t.profiles?.department || ""}"`,
          `"${t.description || ""}"`,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `timesheets-${format(new Date(), "yyyy-MM-dd")}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const getStatusBadge = (status: string) => {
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
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-blue-600">{stats.pending}</p>
              </div>
              <Clock className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Rejected</p>
                <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Draft</p>
                <p className="text-2xl font-bold text-gray-600">{stats.draft}</p>
              </div>
              <Users className="w-8 h-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Timesheet Management</CardTitle>
              <CardDescription>Manage and approve employee timesheets</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button onClick={exportTimesheets} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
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
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search employees, ID, or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Timesheets Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <div className="flex items-center gap-4">
                <Checkbox
                  checked={selectedTimesheets.length === filteredTimesheets.length && filteredTimesheets.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm font-medium">
                  {filteredTimesheets.length} timesheet{filteredTimesheets.length !== 1 ? "s" : ""}
                </span>
              </div>
            </div>

            <div className="divide-y max-h-96 overflow-y-auto">
              {filteredTimesheets.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-lg font-medium">No timesheets found</p>
                  <p className="text-sm">Try adjusting your filters or check back later</p>
                </div>
              ) : (
                filteredTimesheets.map((timesheet) => (
                  <div key={timesheet.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      <Checkbox
                        checked={selectedTimesheets.includes(timesheet.id)}
                        onCheckedChange={(checked) => handleSelectTimesheet(timesheet.id, checked as boolean)}
                      />
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-blue-100 text-blue-600">
                          {`${timesheet.profiles?.first_name?.[0] || ""}${timesheet.profiles?.last_name?.[0] || ""}`}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <p className="font-medium">
                            {timesheet.profiles?.first_name} {timesheet.profiles?.last_name}
                          </p>
                          {getStatusBadge(timesheet.status)}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>{format(new Date(timesheet.date), "MMM dd, yyyy")}</span>
                          <span>{timesheet.hours_worked}h worked</span>
                          {timesheet.overtime_hours > 0 && (
                            <span className="text-orange-600">+{timesheet.overtime_hours}h overtime</span>
                          )}
                          <span>{timesheet.profiles?.department}</span>
                        </div>
                        {timesheet.description && (
                          <p className="text-xs text-gray-500 mt-1 truncate">{timesheet.description}</p>
                        )}
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        {timesheet.submitted_at && <p>Submitted {format(new Date(timesheet.submitted_at), "MMM dd")}</p>}
                        {timesheet.approved_at && <p>Approved {format(new Date(timesheet.approved_at), "MMM dd")}</p>}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions Dialog */}
      <Dialog open={showBulkActions} onOpenChange={setShowBulkActions}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Actions</DialogTitle>
            <DialogDescription>
              Apply actions to {selectedTimesheets.length} selected timesheet
              {selectedTimesheets.length !== 1 ? "s" : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Action</label>
              <Select value={bulkAction} onValueChange={setBulkAction}>
                <SelectTrigger>
                  <SelectValue placeholder="Select action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approve">Approve All</SelectItem>
                  <SelectItem value="reject">Reject All</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {bulkAction === "reject" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Rejection Reason</label>
                <Textarea
                  value={bulkReason}
                  onChange={(e) => setBulkReason(e.target.value)}
                  placeholder="Please provide a reason for rejection..."
                  rows={3}
                />
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setShowBulkActions(false)} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleBulkAction}
                disabled={!bulkAction || (bulkAction === "reject" && !bulkReason.trim())}
                className="flex-1"
              >
                Apply Action
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
