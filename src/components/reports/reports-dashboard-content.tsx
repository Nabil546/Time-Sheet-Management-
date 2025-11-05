"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts"
import { Download, FileText, Clock, TrendingUp, Calendar, AlertCircle, Briefcase } from "lucide-react"
import { format, startOfMonth, endOfMonth, subMonths, eachDayOfInterval, parseISO } from "date-fns"

interface ReportsDashboardContentProps {
  userId: string
  companyId: string
}

export function ReportsDashboardContent({ userId, companyId }: ReportsDashboardContentProps) {
  const [monthlyData, setMonthlyData] = useState<any>(null)
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"))
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadReportData()
  }, [selectedMonth, userId, companyId])

  const loadReportData = async () => {
    setIsLoading(true)
    try {
      const monthDate = parseISO(selectedMonth + "-01")
      const startDate = startOfMonth(monthDate)
      const endDate = endOfMonth(monthDate)

      console.log("Loading reports for:", {
        userId,
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd")
      })

      // Try to load timesheets with profiles, fallback to just timesheets if profiles relation fails
      let timesheets: any[] = []
      
      const { data, error } = await supabase
        .from("timesheets")
        .select("*")
        .eq("user_id", userId)
        .gte("date", format(startDate, "yyyy-MM-dd"))
        .lte("date", format(endDate, "yyyy-MM-dd"))
        .order("date", { ascending: true })

      if (error) {
        console.error("Error loading timesheets:", error)
        setMonthlyData(null)
        return
      }

      timesheets = data || []
      console.log(`Loaded ${timesheets.length} timesheets`)

      const processedData = processTimesheetData(timesheets || [], startDate, endDate)
      setMonthlyData(processedData)
    } catch (err) {
      console.error("Error in loadReportData:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const processTimesheetData = (timesheets: any[], startDate: Date, endDate: Date) => {
    // Monthly Summary
    const totalHours = timesheets.reduce((sum, t) => sum + (t.hours_worked || 0), 0)
    const totalOvertime = timesheets.reduce((sum, t) => sum + (t.overtime_hours || 0), 0)
    const totalBreakHours = timesheets.reduce((sum, t) => sum + (t.break_hours || 0), 0)
    const submittedCount = timesheets.filter(t => t.status === "submitted" || t.status === "approved").length
    const approvedCount = timesheets.filter(t => t.status === "approved").length

    // Daily hours for line chart
    const allDays = eachDayOfInterval({ start: startDate, end: endDate })
    const dailyHours = allDays.map(day => {
      const dateStr = format(day, "yyyy-MM-dd")
      const dayTimesheets = timesheets.filter(t => t.date === dateStr)
      const hours = dayTimesheets.reduce((sum, t) => sum + (t.hours_worked || 0), 0)
      const overtime = dayTimesheets.reduce((sum, t) => sum + (t.overtime_hours || 0), 0)
      return {
        date: format(day, "MMM dd"),
        hours: Math.round(hours * 100) / 100,
        overtime: Math.round(overtime * 100) / 100
      }
    })

    // Project allocation
    const projectStats: { [key: string]: { hours: number; count: number } } = {}
    timesheets.forEach(t => {
      const project = t.project || "Unassigned"
      if (!projectStats[project]) {
        projectStats[project] = { hours: 0, count: 0 }
      }
      projectStats[project].hours += t.hours_worked || 0
      projectStats[project].count += 1
    })

    const projectAllocation = Object.entries(projectStats).map(([project, stats]) => ({
      project,
      hours: Math.round(stats.hours * 100) / 100,
      count: stats.count,
      percentage: Math.round((stats.hours / totalHours) * 100)
    })).sort((a, b) => b.hours - a.hours)

    // Weekly breakdown
    const weeklyStats: { [key: string]: { hours: number; overtime: number } } = {}
    timesheets.forEach(t => {
      const date = parseISO(t.date)
      const weekKey = format(date, "'Week' w")
      if (!weeklyStats[weekKey]) {
        weeklyStats[weekKey] = { hours: 0, overtime: 0 }
      }
      weeklyStats[weekKey].hours += t.hours_worked || 0
      weeklyStats[weekKey].overtime += t.overtime_hours || 0
    })

    const weeklyBreakdown = Object.entries(weeklyStats).map(([week, stats]) => ({
      week,
      hours: Math.round(stats.hours * 100) / 100,
      overtime: Math.round(stats.overtime * 100) / 100
    }))

    // Status distribution
    const statusCounts: { [key: string]: number } = {}
    timesheets.forEach(t => {
      statusCounts[t.status] = (statusCounts[t.status] || 0) + 1
    })

    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      status: status.charAt(0).toUpperCase() + status.slice(1),
      count,
      color: getStatusColor(status)
    }))

    // Overtime analysis
    const overtimeByWeek = Object.entries(weeklyStats).map(([week, stats]) => ({
      week,
      overtime: Math.round(stats.overtime * 100) / 100,
      regularHours: Math.round((stats.hours - stats.overtime) * 100) / 100
    }))

    return {
      summary: {
        totalHours: Math.round(totalHours * 100) / 100,
        totalOvertime: Math.round(totalOvertime * 100) / 100,
        totalBreakHours: Math.round(totalBreakHours * 100) / 100,
        submittedCount,
        approvedCount,
        totalEntries: timesheets.length,
        avgHoursPerDay: Math.round((totalHours / allDays.length) * 100) / 100
      },
      dailyHours,
      projectAllocation,
      weeklyBreakdown,
      statusDistribution,
      overtimeByWeek
    }
  }

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      draft: "#6b7280",
      submitted: "#3b82f6",
      approved: "#10b981",
      rejected: "#ef4444"
    }
    return colors[status] || "#6b7280"
  }

  const exportReport = (reportType: string) => {
    if (!monthlyData) return

    let csvContent = ""
    const monthName = format(parseISO(selectedMonth + "-01"), "MMMM yyyy")

    switch (reportType) {
      case "summary":
        csvContent = [
          ["Monthly Timesheet Summary", monthName],
          [],
          ["Metric", "Value"],
          ["Total Hours", monthlyData.summary.totalHours],
          ["Total Overtime", monthlyData.summary.totalOvertime],
          ["Total Break Hours", monthlyData.summary.totalBreakHours],
          ["Total Entries", monthlyData.summary.totalEntries],
          ["Submitted Entries", monthlyData.summary.submittedCount],
          ["Approved Entries", monthlyData.summary.approvedCount],
          ["Average Hours/Day", monthlyData.summary.avgHoursPerDay]
        ].map(row => row.join(",")).join("\n")
        break

      case "hours":
        csvContent = [
          ["Monthly Hours Report", monthName],
          [],
          ["Date", "Hours", "Overtime"],
          ...monthlyData.dailyHours.map((d: any) => [d.date, d.hours, d.overtime])
        ].map(row => row.join(",")).join("\n")
        break

      case "overtime":
        csvContent = [
          ["Overtime Analysis", monthName],
          [],
          ["Week", "Regular Hours", "Overtime Hours"],
          ...monthlyData.overtimeByWeek.map((w: any) => [w.week, w.regularHours, w.overtime])
        ].map(row => row.join(",")).join("\n")
        break

      case "projects":
        csvContent = [
          ["Project Time Allocation", monthName],
          [],
          ["Project", "Hours", "Entries", "Percentage"],
          ...monthlyData.projectAllocation.map((p: any) => [p.project, p.hours, p.count, p.percentage + "%"])
        ].map(row => row.join(",")).join("\n")
        break
    }

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${reportType}-report-${selectedMonth}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const generateMonthOptions = () => {
    const options = []
    for (let i = 0; i < 12; i++) {
      const date = subMonths(new Date(), i)
      options.push({
        value: format(date, "yyyy-MM"),
        label: format(date, "MMMM yyyy")
      })
    }
    return options
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-96 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    )
  }

  if (!monthlyData || monthlyData.summary.totalEntries === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reports Dashboard</h1>
            <p className="text-gray-600 mt-1">Comprehensive timesheet analytics and insights</p>
          </div>
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {generateMonthOptions().map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <Card className="p-12">
          <div className="text-center">
            <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Timesheet Data</h2>
            <p className="text-gray-600 mb-4">
              No timesheets found for {format(parseISO(selectedMonth + "-01"), "MMMM yyyy")}
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Submit some timesheets to see your reports and analytics here.
            </p>
            <Button 
              onClick={() => window.location.href = '/timesheets/weekly'}
              className="mx-auto"
            >
              Go to Weekly Timesheet
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports Dashboard</h1>
          <p className="text-gray-600 mt-1">Comprehensive timesheet analytics and insights</p>
        </div>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {generateMonthOptions().map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{monthlyData.summary.totalHours}h</div>
            <p className="text-xs text-muted-foreground">
              Avg {monthlyData.summary.avgHoursPerDay}h/day
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overtime Hours</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{monthlyData.summary.totalOvertime}h</div>
            <p className="text-xs text-muted-foreground">
              {Math.round((monthlyData.summary.totalOvertime / monthlyData.summary.totalHours) * 100)}% of total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Entries</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{monthlyData.summary.totalEntries}</div>
            <p className="text-xs text-muted-foreground">
              {monthlyData.summary.approvedCount} approved
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Projects</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{monthlyData.projectAllocation.length}</div>
            <p className="text-xs text-muted-foreground">
              Active projects
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Different Reports */}
      <Tabs defaultValue="summary" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="summary">Monthly Summary</TabsTrigger>
          <TabsTrigger value="hours">Hours Report</TabsTrigger>
          <TabsTrigger value="overtime">Overtime Analysis</TabsTrigger>
          <TabsTrigger value="projects">Project Allocation</TabsTrigger>
        </TabsList>

        {/* Monthly Timesheet Summary */}
        <TabsContent value="summary" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Monthly Timesheet Summary</CardTitle>
                <CardDescription>Overview of your timesheet activity this month</CardDescription>
              </div>
              <Button onClick={() => exportReport("summary")} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Status Distribution */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Status Distribution</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={monthlyData.statusDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                        label={({ status, count }) => `${status}: ${count}`}
                      >
                        {monthlyData.statusDistribution.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Summary Stats */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Key Metrics</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium">Total Working Hours</span>
                      <span className="text-lg font-bold text-blue-600">{monthlyData.summary.totalHours}h</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                      <span className="text-sm font-medium">Overtime Hours</span>
                      <span className="text-lg font-bold text-orange-600">{monthlyData.summary.totalOvertime}h</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium">Break Hours</span>
                      <span className="text-lg font-bold text-gray-600">{monthlyData.summary.totalBreakHours}h</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="text-sm font-medium">Approved Entries</span>
                      <span className="text-lg font-bold text-green-600">{monthlyData.summary.approvedCount}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Weekly Breakdown */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Weekly Breakdown</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyData.weeklyBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="hours" fill="#3b82f6" name="Regular Hours" />
                    <Bar dataKey="overtime" fill="#f97316" name="Overtime" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monthly Hours Report */}
        <TabsContent value="hours" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Monthly Hours Report</CardTitle>
                <CardDescription>Daily breakdown of hours worked throughout the month</CardDescription>
              </div>
              <Button onClick={() => exportReport("hours")} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={monthlyData.dailyHours}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="hours" stroke="#3b82f6" strokeWidth={2} name="Regular Hours" />
                  <Line type="monotone" dataKey="overtime" stroke="#f97316" strokeWidth={2} name="Overtime" />
                </LineChart>
              </ResponsiveContainer>

              {/* Daily Stats Table */}
              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-4">Daily Statistics</h3>
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left">Date</th>
                        <th className="px-4 py-2 text-right">Regular Hours</th>
                        <th className="px-4 py-2 text-right">Overtime</th>
                        <th className="px-4 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyData.dailyHours.filter((d: any) => d.hours > 0 || d.overtime > 0).map((day: any, index: number) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-2">{day.date}</td>
                          <td className="px-4 py-2 text-right">{day.hours}h</td>
                          <td className="px-4 py-2 text-right text-orange-600">{day.overtime}h</td>
                          <td className="px-4 py-2 text-right font-semibold">{day.hours + day.overtime}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Overtime Analysis */}
        <TabsContent value="overtime" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Overtime Analysis</CardTitle>
                <CardDescription>Detailed breakdown of overtime hours</CardDescription>
              </div>
              <Button onClick={() => exportReport("overtime")} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Overtime Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-orange-50 rounded-lg">
                  <p className="text-sm text-gray-600">Total Overtime</p>
                  <p className="text-2xl font-bold text-orange-600">{monthlyData.summary.totalOvertime}h</p>
                </div>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-gray-600">Regular Hours</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {(monthlyData.summary.totalHours - monthlyData.summary.totalOvertime).toFixed(2)}h
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <p className="text-sm text-gray-600">Overtime Ratio</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {Math.round((monthlyData.summary.totalOvertime / monthlyData.summary.totalHours) * 100)}%
                  </p>
                </div>
              </div>

              {/* Overtime by Week */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Weekly Overtime Comparison</h3>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={monthlyData.overtimeByWeek}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="regularHours" stackId="a" fill="#3b82f6" name="Regular Hours" />
                    <Bar dataKey="overtime" stackId="a" fill="#f97316" name="Overtime Hours" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Overtime Table */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Weekly Breakdown</h3>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left">Week</th>
                      <th className="px-4 py-2 text-right">Regular Hours</th>
                      <th className="px-4 py-2 text-right">Overtime Hours</th>
                      <th className="px-4 py-2 text-right">Total Hours</th>
                      <th className="px-4 py-2 text-right">OT %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.overtimeByWeek.map((week: any, index: number) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2">{week.week}</td>
                        <td className="px-4 py-2 text-right">{week.regularHours}h</td>
                        <td className="px-4 py-2 text-right text-orange-600 font-semibold">{week.overtime}h</td>
                        <td className="px-4 py-2 text-right font-bold">{week.regularHours + week.overtime}h</td>
                        <td className="px-4 py-2 text-right">
                          {Math.round((week.overtime / (week.regularHours + week.overtime)) * 100)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Project Time Allocation */}
        <TabsContent value="projects" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Project Time Allocation</CardTitle>
                <CardDescription>How your time is distributed across projects</CardDescription>
              </div>
              <Button onClick={() => exportReport("projects")} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Project Distribution Pie Chart */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Time Distribution</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={monthlyData.projectAllocation}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="hours"
                        label={({ project, percentage }) => `${project}: ${percentage}%`}
                      >
                        {monthlyData.projectAllocation.map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 50%)`} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Project Hours Bar Chart */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Hours by Project</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthlyData.projectAllocation} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="project" type="category" width={100} />
                      <Tooltip />
                      <Bar dataKey="hours" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Project Details Table */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Project Details</h3>
                <div className="space-y-3">
                  {monthlyData.projectAllocation.map((project: any, index: number) => (
                    <div key={index} className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-4 h-4 rounded-full" 
                            style={{ backgroundColor: `hsl(${index * 45}, 70%, 50%)` }}
                          />
                          <h4 className="font-semibold text-lg">{project.project}</h4>
                        </div>
                        <span className="text-2xl font-bold text-blue-600">{project.hours}h</span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-600">
                        <span>{project.count} entries</span>
                        <span className="font-semibold">{project.percentage}% of total time</span>
                      </div>
                      <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all" 
                          style={{ width: `${project.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
