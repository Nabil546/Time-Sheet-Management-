import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { TimesheetEntry } from "@/components/dashboard/timesheet-entry"
import { TimesheetSummary } from "@/components/dashboard/timesheet-summary"
import { RecentTimesheets } from "@/components/dashboard/recent-timesheets"
import { UpcomingEvents } from "@/components/dashboard/upcoming-events"
import { createClient } from "@/lib/supabase/client"
import { redirect } from "next/navigation"

 export default async function DashboardPage() {
//   console.log("[v0] Dashboard accessed without authentication - using mock data")

//   const mockUser = {
//     id: "00000000-0000-0000-0000-000000000001",
//     email: "test@example.com",
//     user_metadata: {
//       first_name: "Test",
//       last_name: "User",
//     },
//   }

//   const mockProfile = {
//     id: "00000000-0000-0000-0000-000000000001",
//     first_name: "Test",
//     last_name: "User",
//     email: "test@example.com",
//     role: "admin",
//     company_id: "00000000-0000-0000-0000-000000000002",
//     companies: {
//       name: "Test Company",
//       domain: "example.com",
//     },
//   }

  // COMMENTED OUT - Original authentication logic
  
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(`
      *,
      companies (
        name,
        domain
      )
    `)
    .eq("id", data.user.id)
    .single()

  if (!profile) {
    redirect("/auth/login")
  }
  

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={data.user} profile={profile} />

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <TimesheetEntry userId={profile.id} companyId={profile.company_id} />
            <RecentTimesheets userId={profile.id} />
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <TimesheetSummary userId={profile.id} />
            <UpcomingEvents companyId={profile.company_id} />
          </div>
        </div>
      </main>
    </div>
  )
 }
