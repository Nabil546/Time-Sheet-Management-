'use client'

import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { WeeklyTimesheetEntry } from "@/components/dashboard/weekly-timesheet-entry"
import { TimesheetSummary } from "@/components/dashboard/timesheet-summary"
import { RecentTimesheets } from "@/components/dashboard/recent-timesheets"
import { UpcomingEvents } from "@/components/dashboard/upcoming-events"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

type Profile = {
  id: string
  company_id: string
  first_name: string | null
  last_name: string | null
  email: string
  companies: {
    name: string
    domain: string
  } | null
}

export default function DashboardPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      
      try {
        // Get the current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError || !session) {
          console.log('No active session, redirecting to login')
          router.push('/auth/login')
          return
        }

        // Get the user
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        
        if (userError || !user) {
          console.error('Failed to get user:', userError)
          router.push('/auth/login')
          return
        }

        // Get the profile with company information
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select(`
            *,
            companies (
              name,
              domain
            )
          `)
          .eq("id", user.id)
          .single()

        if (profileError || !profile) {
          console.error('Failed to get profile:', profileError)
          router.push('/auth/login')
          return
        }

        setUser(user)
        setProfile(profile as Profile)
      } catch (error) {
        console.error('Error in dashboard auth check:', error)
        router.push('/auth/login')
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (!user || !profile) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} profile={profile} />
      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <WeeklyTimesheetEntry 
              userId={profile.id} 
              companyId={profile.company_id} 
              userName={`${profile.first_name} ${profile.last_name}`} 
            />
            <RecentTimesheets userId={profile.id} />
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <TimesheetSummary userId={profile.id} companyId={profile.company_id} />
            <UpcomingEvents companyId={profile.company_id} />
          </div>
        </div>
      </main>
    </div>
  )
}
