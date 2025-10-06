import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AdminHeader } from "@/components/admin/admin-header"
import { ReportsDashboard } from "@/components/admin/reports-dashboard"

export default async function AdminReportsPage() {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  // Get user profile and verify admin access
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

  if (!profile || !["admin", "super_admin"].includes(profile.role)) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader user={data.user} profile={profile} />

      <main className="container mx-auto px-4 py-8">
        <ReportsDashboard companyId={profile.company_id} />
      </main>
    </div>
  )
}
