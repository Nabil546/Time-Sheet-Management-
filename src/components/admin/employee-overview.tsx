"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface Timesheet {
  id: string;
  hours_worked: number;
  status: string;
  date: string;
  // Add other timesheet fields as needed
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  status: string;
  timesheets?: Timesheet[];
  // Add other employee fields as needed
}

interface EmployeeWithStats extends Employee {
  recentHours: number;
  pendingTimesheets: number;
  lastSubmission: string | null;
}
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Users, Clock } from "lucide-react"

interface EmployeeOverviewProps {
  companyId: string
}

export function EmployeeOverview({ companyId }: EmployeeOverviewProps) {
  const [employees, setEmployees] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const loadEmployees = async () => {
      // Check if we're using mock data
      const mockUser = localStorage.getItem('mockUser')
      
      if (mockUser) {
        // Load mock data
        const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
        const parsedUser = JSON.parse(mockUser)
        
        // Create mock employee with stats
        const userTimesheets = mockTimesheets.filter((ts: any) => ts.user_id === parsedUser.id)
        const recentTimesheets = userTimesheets.slice(-7)
        const totalHours = recentTimesheets.reduce((sum: number, ts: any) => sum + (ts.hours_worked || 0), 0)
        const pendingCount = recentTimesheets.filter((ts: any) => ts.status === 'submitted').length
        
        const mockEmployee = {
          id: parsedUser.id,
          first_name: 'Test',
          last_name: 'User',
          email: parsedUser.email,
          status: 'active',
          recentHours: totalHours,
          pendingTimesheets: pendingCount,
          lastSubmission: recentTimesheets.length > 0 ? recentTimesheets[recentTimesheets.length - 1].date : null
        }
        
        setEmployees([mockEmployee])
        setIsLoading(false)
      } else {
        console.log("Loading employees for company_id:", companyId)
        
        // Get all employees for this company
        const { data: employeesData, error: employeesError } = await supabase
          .from("profiles")
          .select("*")
          .eq("company_id", companyId)

        if (employeesError) {
          console.error("Error loading employees:", employeesError)
          setIsLoading(false)
          return
        }

        console.log(`Found ${employeesData?.length || 0} employees:`, employeesData)

        if (employeesData && employeesData.length > 0) {
          // Get timesheets for all employees
          const employeeIds = employeesData.map(e => e.id)
          const { data: timesheetsData } = await supabase
            .from("timesheets")
            .select("*")
            .in("user_id", employeeIds)
            .order("date", { ascending: false })

          console.log(`Found ${timesheetsData?.length || 0} timesheets`)

          // Map timesheets to employees
          const employeesWithStats = employeesData.map((employee) => {
            const employeeTimesheets = timesheetsData?.filter(ts => ts.user_id === employee.id) || []
            const recentTimesheets = employeeTimesheets.slice(0, 7)
            const totalHours = recentTimesheets.reduce((sum, ts) => sum + (ts.hours_worked || 0), 0)
            const pendingCount = recentTimesheets.filter(ts => ts.status === "submitted").length

            return {
              ...employee,
              recentHours: totalHours,
              pendingTimesheets: pendingCount,
              lastSubmission: recentTimesheets.length > 0 ? recentTimesheets[0].date : null,
            } as EmployeeWithStats
          })

          setEmployees(employeesWithStats)
        }
        setIsLoading(false)
      }
    }

    loadEmployees()
  }, [companyId, supabase])

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Employee Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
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
          <Users className="w-5 h-5" />
          Employee Overview
        </CardTitle>
        <CardDescription>{employees.length} employees</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {employees.map((employee) => (
            <div key={employee.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-blue-100 text-blue-600">
                    {`${employee.first_name?.[0] || ""}${employee.last_name?.[0] || ""}`}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">
                    {employee.first_name} {employee.last_name}
                  </p>
                  <p className="text-xs text-gray-600">{employee.department}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      {employee.recentHours}h this week
                    </div>
                    {employee.pendingTimesheets > 0 && (
                      <Badge className="bg-yellow-100 text-yellow-800 text-xs">
                        {employee.pendingTimesheets} pending
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className={`w-3 h-3 rounded-full ${employee.is_active ? "bg-green-500" : "bg-gray-300"}`} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
