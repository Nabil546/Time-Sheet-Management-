'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { WeeklyTimesheetEntry } from '@/components/dashboard/weekly-timesheet-entry'
import { createClient } from '@/lib/supabase/client'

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

export default function WeeklyTimesheetPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error || !user) {
        router.push('/auth/login')
        return
      }

      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select(`
            *,
            companies (
              name,
              domain
            )
          `)
          .eq('id', user.id)
          .single()

        if (profileError || !profileData) {
          console.error('Profile fetch error:', profileError)
          router.push('/auth/login')
          return
        }

        setUser(user)
        setProfile(profileData as Profile)
      } catch (err) {
        console.error('Error in auth check:', err)
        router.push('/auth/login')
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  // Not authenticated
  if (!user || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">Please log in to view timesheets.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} profile={profile} />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Weekly Timesheet</h1>
          <p className="text-gray-600 mt-1">Fill your timesheet for the entire week</p>
        </div>
        
        {/* THIS IS THE KEY: userName={profile.email} */}
        <WeeklyTimesheetEntry 
          userId={profile.id} 
          companyId={profile.company_id}
          userName={profile.email}   // DYNAMIC: "Syeth" from "nabil.syeth@creospan.com"
        />
      </main>
    </div>
  )
}