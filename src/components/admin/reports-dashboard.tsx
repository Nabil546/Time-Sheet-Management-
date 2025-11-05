"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { Download, TrendingUp, Users, Clock, Calendar } from "lucide-react"
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns"

interface ReportsDashboardProps {
  companyId: string
}

export function ReportsDashboard({ companyId }: ReportsDashboardProps) {
  const [reportData, setReportData] = useState<any>({
    hoursOverTime: [],
    statusDistribution: [],
    departmentStats: [],
    employeeStats: [],
  })
  const [dateRange, setDateRange] = useState("month")
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadReportData()
  }, [dateRange, companyId, supabase])

  const loadReportData = async () => {
    const now = new Date()
    let startDate: Date
    let endDate: Date

    switch (dateRange) {
      case "week":
        startDate = startOfWeek(now)
        endDate = endOfWeek(now)
        break
      case "month":
        startDate = startOfMonth(now)
        endDate = endOfMonth(now)
        break
      case "quarter":
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        endDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0)
        break
      default:
        startDate = subDays(now, 30)
        endDate = now
    }

    // Check if we're using mock data
    const mockUser = typeof window !== 'undefined' ? localStorage.getItem('mockUser') : null
    let timesheets: any[] = []

    if (mockUser) {
      // Load from localStorage for mock user
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      
      // Filter by date range
      timesheets = mockTimesheets.filter((entry: any) => {
        const entryDate = new Date(entry.date)
        return entryDate >= startDate && entryDate <= endDate
      })
      
      // Add mock profile data if not present
      timesheets = timesheets.map(entry => ({
        ...entry,
        profiles: {
          first_name: 'Mock',
          last_name: 'User',
          department: 'Development'
        }
      }))
    } else {
      // Load from Supabase for real users
      const { data, error } = await supabase
        .from("timesheets")
        .select("*")
        .eq("company_id", companyId)
        .gte("date", format(startDate, "yyyy-MM-dd"))
        .lte("date", format(endDate, "yyyy-MM-dd"))
        .order("date", { ascending: true })
      
      if (error) {
        console.error("Error loading timesheets:", error)
        setReportData({
          hoursOverTime: [],
          statusDistribution: [],
          departmentStats: [],
          employeeStats: [],
        })
        setIsLoading(false)
        return
      }
      
      timesheets = data || []
      
      // If we have timesheets, try to enrich with profile data
      if (timesheets.length > 0) {
        const userIds = [...new Set(timesheets.map(t => t.user_id))]
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, first_name, last_name, department")
          .in("id", userIds)
        
        if (profiles) {
          const profileMap = new Map(profiles.map(p => [p.id, p]))
          timesheets = timesheets.map(t => ({
            ...t,
            profiles: profileMap.get(t.user_id) || null
          }))
        }
      }
    }

    if (timesheets) {
      // Process data for charts
      const hoursOverTime = processHoursOverTime(timesheets)
      const statusDistribution = processStatusDistribution(timesheets)
      const departmentStats = processDepartmentStats(timesheets)
      const employeeStats = processEmployeeStats(timesheets)

      setReportData({
        hoursOverTime,
        statusDistribution,
        departmentStats,
        employeeStats,
      })
    }

    setIsLoading(false)
  }

  const processHoursOverTime = (timesheets: any[]) => {
    const dailyHours: { [key: string]: number } = {}

    timesheets.forEach((timesheet) => {
      const date = format(new Date(timesheet.date), "MMM dd")
      dailyHours[date] = (dailyHours[date] || 0) + (timesheet.hours_worked || 0)
    })

    return Object.entries(dailyHours).map(([date, hours]) => ({
      date,
      hours: Math.round(hours * 100) / 100,
    }))
  }

  const processStatusDistribution = (timesheets: any[]) => {
    const statusCounts: { [key: string]: number } = {}

    timesheets.forEach((timesheet) => {
      statusCounts[timesheet.status] = (statusCounts[timesheet.status] || 0) + 1
    })

    const colors = {
      draft: "#6b7280",
      submitted: "#3b82f6",
      approved: "#10b981",
      rejected: "#ef4444",
    }

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count,
      color: colors[status as keyof typeof colors],
    }))
  }

  const processDepartmentStats = (timesheets: any[]) => {
    const deptStats: { [key: string]: { hours: number; count: number } } = {}

    timesheets.forEach((timesheet) => {
      const dept = timesheet.profiles?.department || "Unknown"
      if (!deptStats[dept]) {
        deptStats[dept] = { hours: 0, count: 0 }
      }
      deptStats[dept].hours += timesheet.hours_worked || 0
      deptStats[dept].count += 1
    })

    return Object.entries(deptStats).map(([department, stats]) => ({
      department,
      hours: Math.round(stats.hours * 100) / 100,
      timesheets: stats.count,
    }))
  }

  const processEmployeeStats = (timesheets: any[]) => {
    const empStats: { [key: string]: { hours: number; count: number; name: string } } = {}

    timesheets.forEach((timesheet) => {
      const empId = timesheet.user_id
      const name = `${timesheet.profiles?.first_name} ${timesheet.profiles?.last_name}`

      if (!empStats[empId]) {
        empStats[empId] = { hours: 0, count: 0, name }
      }
      empStats[empId].hours += timesheet.hours_worked || 0
      empStats[empId].count += 1
    })

    return Object.entries(empStats)
      .map(([id, stats]) => ({
        id,
        name: stats.name,
        hours: Math.round(stats.hours * 100) / 100,
        timesheets: stats.count,
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 10)
  }

  const exportReport = () => {
    const csvContent = [
      ["Report Type", "Period", "Generated"],
      ["Timesheet Analytics", dateRange, format(new Date(), "yyyy-MM-dd HH:mm")],
      [],
      ["Department Statistics"],
      ["Department", "Total Hours", "Timesheets"],
      ...reportData.departmentStats.map((dept: any) => [dept.department, dept.hours, dept.timesheets]),
      [],
      ["Top Employees by Hours"],
      ["Employee", "Total Hours", "Timesheets"],
      ...reportData.employeeStats.map((emp: any) => [emp.name, emp.hours, emp.timesheets]),
    ]
      .map((row) => row.join(","))
      .join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `timesheet-report-${format(new Date(), "yyyy-MM-dd")}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-64 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Analytics & Reports</h2>
          <p className="text-gray-600">Comprehensive timesheet analytics and insights</p>
        </div>
        <div className="flex gap-2">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportReport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hours Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Hours Over Time
            </CardTitle>
            <CardDescription>Daily hours worked across the company</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={reportData.hoursOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="hours" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Status Distribution
            </CardTitle>
            <CardDescription>Breakdown of timesheet statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={reportData.statusDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {reportData.statusDistribution.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Department Statistics
            </CardTitle>
            <CardDescription>Hours worked by department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reportData.departmentStats.map((dept: any) => (
                <div key={dept.department} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{dept.department}</p>
                    <p className="text-sm text-gray-600">{dept.timesheets} timesheets</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-blue-600">{dept.hours}h</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Employees */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Top Employees
            </CardTitle>
            <CardDescription>Employees with most hours worked</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reportData.employeeStats.slice(0, 5).map((emp: any, index: number) => (
                <div key={emp.id} className="flex items-center gap-3 p-2">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{emp.name}</p>
                    <p className="text-xs text-gray-600">{emp.timesheets} timesheets</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-blue-600">{emp.hours}h</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
