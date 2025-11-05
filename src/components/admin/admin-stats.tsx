"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent } from "@/components/ui/card"
import { Users, Clock, CheckCircle, AlertCircle } from "lucide-react"

interface AdminStatsProps {
  companyId: string
}

export function AdminStats({ companyId }: AdminStatsProps) {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    pendingApprovals: 0,
    approvedThisMonth: 0,
    totalHoursThisMonth: 0,
    activeEmployees: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const loadStats = async () => {
      const now = new Date()
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      
      // Check if we're using mock data
      const mockUser = localStorage.getItem('mockUser')
      
      if (mockUser) {
        // Load from localStorage for mock user
        const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
        
        // Filter timesheets for this company
        const companyTimesheets = mockTimesheets.filter((ts: any) => ts.company_id === companyId)
        
        // Calculate stats from mock data
        const pendingApprovals = companyTimesheets.filter((ts: any) => ts.status === 'submitted').length
        
        const approvedThisMonth = companyTimesheets.filter((ts: any) => {
          if (ts.status !== 'approved') return false
          const tsDate = new Date(ts.date)
          return tsDate >= startOfMonth
        }).length
        
        const totalHoursThisMonth = companyTimesheets
          .filter((ts: any) => {
            if (ts.status !== 'approved') return false
            const tsDate = new Date(ts.date)
            return tsDate >= startOfMonth
          })
          .reduce((sum: number, ts: any) => sum + (ts.hours_worked || 0), 0)
        
        setStats({
          totalEmployees: 1, // Mock user
          pendingApprovals,
          approvedThisMonth,
          totalHoursThisMonth,
          activeEmployees: 1,
        })
        setIsLoading(false)
      } else {
        // Real Supabase queries
        console.log("Loading admin stats for company_id:", companyId)
        
        // Get total employees
        const { data: employees, error: empError } = await supabase
          .from("profiles")
          .select("id, is_active, email, first_name, last_name")
          .eq("company_id", companyId)

        if (empError) {
          console.error("Error loading employees:", empError)
        } else {
          console.log(`Found ${employees?.length || 0} employees:`, employees)
        }

        // Get pending approvals
        const { data: pending } = await supabase
          .from("timesheets")
          .select("id")
          .eq("company_id", companyId)
          .eq("status", "submitted")

        console.log(`Found ${pending?.length || 0} pending timesheets`)

        // Get approved timesheets this month
        const { data: approved } = await supabase
          .from("timesheets")
          .select("id, hours_worked")
          .eq("company_id", companyId)
          .eq("status", "approved")
          .gte("date", startOfMonth.toISOString().split("T")[0])

        const totalEmployees = employees?.length || 0
        const activeEmployees = employees?.filter((emp: any) => emp.is_active !== false).length || 0
        const pendingApprovals = pending?.length || 0
        const approvedThisMonth = approved?.length || 0
        const totalHoursThisMonth = approved?.reduce((sum: number, entry: any) => sum + (entry.hours_worked || 0), 0) || 0

        setStats({
          totalEmployees,
          pendingApprovals,
          approvedThisMonth,
          totalHoursThisMonth,
          activeEmployees,
        })
        setIsLoading(false)
      }
    }

    loadStats()
    
    // Listen for timesheet updates
    const handleTimesheetUpdate = () => {
      loadStats()
    }
    
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
    }
  }, [companyId, supabase])

  const statCards = [
    {
      title: "Total Employees",
      value: stats.totalEmployees,
      subtitle: `${stats.activeEmployees} active`,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Pending Approvals",
      value: stats.pendingApprovals,
      subtitle: "Awaiting review",
      icon: AlertCircle,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
    {
      title: "Approved This Month",
      value: stats.approvedThisMonth,
      subtitle: "Timesheets approved",
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Total Hours",
      value: `${stats.totalHoursThisMonth}h`,
      subtitle: "This month",
      icon: Clock,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-20 bg-gray-100 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statCards.map((stat, index) => (
        <Card key={index}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.subtitle}</p>
              </div>
              <div className={`p-3 rounded-full ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
