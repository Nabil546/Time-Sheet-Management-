import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { CalendarHeader } from "@/components/calander/calendar-header"
import { CalendarView } from "@/components/calander/calendar-view"
import { CalendarLegend } from "@/components/calander/calendar-legend"

export default async function CalendarPage() {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  // Get user profile with company info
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
      <CalendarHeader user={data.user} profile={profile} />

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            <CalendarView
              userId={data.user.id}
              companyId={profile.company_id}
              isAdmin={["admin", "super_admin"].includes(profile.role)}
            />
          </div>
          <div>
            <CalendarLegend />
          </div>
        </div>
      </main>
    </div>
  )
}
