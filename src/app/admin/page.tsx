'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { AdminStats } from '@/components/admin/admin-stats'
import { PendingApprovals } from '@/components/admin/pending-approvals'
import { EmployeeOverview } from '@/components/admin/employee-overview'
import { RecentActivity } from '@/components/admin/recent-activity'
import { createClient } from '@/lib/supabase/client'
import { subscribeToTimesheets, subscribeToProfiles } from '@/lib/realtime'

export default function AdminPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)

  const fetchData = useCallback(async (companyId: string) => {
    const supabase = createClient()
    
    // Fetch initial data
    const [timesheetsRes, profilesRes] = await Promise.all([
      supabase
        .from('timesheets')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false }),
      
      supabase
        .from('profiles')
        .select('*')
        .eq('company_id', companyId)
    ])

    if (timesheetsRes.data) {
      // Update any state that depends on timesheets
    }

    if (profilesRes.data) {
      // Update any state that depends on profiles
    }

    setIsLoading(false)
  }, [])

  useEffect(() => {
    // Check for mock user in localStorage
    const mockUser = localStorage.getItem('mockUser')
    const mockProfile = localStorage.getItem('mockProfile')

    if (mockUser && mockProfile) {
      const parsedProfile = JSON.parse(mockProfile)
      // Verify admin access for mock user
      if (parsedProfile.role === 'admin' || parsedProfile.role === 'super_admin') {
        const userData = JSON.parse(mockUser)
        setUser(userData)
        setProfile(parsedProfile)
        
        // Set up mock data updates
        const interval = setInterval(() => {
          // Simulate data updates for demo purposes
          console.log('Simulating real-time update...')
          // In a real app, this would be handled by the real-time subscription
        }, 10000)
        
        setIsLoading(false)
        
        return () => clearInterval(interval)
      } else {
        router.push('/dashboard')
      }
    } else {
      // Handle real authentication
      const checkAuth = async () => {
        const supabase = createClient()
        
        const { data: { user }, error } = await supabase.auth.getUser()
        
        if (error || !user) {
          router.push('/auth/login')
          return
        }

        // Get user profile
        const { data: profile } = await supabase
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

        if (!profile || !['admin', 'super_admin'].includes(profile.role)) {
          router.push('/dashboard')
          return
        }

        setUser(user)
        setProfile(profile)
        
        // Initial data fetch
        await fetchData(profile.company_id)
        
        // Set up real-time subscriptions
        const unsubscribeTimesheets = subscribeToTimesheets(profile.company_id, (payload) => {
          console.log('Timesheet update:', payload)
          // Update UI based on the change
          fetchData(profile.company_id)
        })
        
        const unsubscribeProfiles = subscribeToProfiles(profile.company_id, (payload) => {
          console.log('Profile update:', payload)
          // Update UI based on the change
          fetchData(profile.company_id)
        })

        return () => {
          unsubscribeTimesheets()
          unsubscribeProfiles()
        }
      }

      const cleanup = checkAuth()
      return () => {
        cleanup.then(fn => fn && fn())
      }
    }
  }, [router, fetchData])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (!user || !profile) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader user={user} profile={profile} />

      <main className="container mx-auto px-4 py-8">
        <div className="space-y-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
            <p className="text-gray-600">Welcome to the admin dashboard, {profile.first_name}!</p>
          </div>

          <AdminStats companyId={profile.company_id} />

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <PendingApprovals companyId={profile.company_id} adminId={user.id} />
              <RecentActivity companyId={profile.company_id} />
            </div>

            <div className="space-y-8">
              <EmployeeOverview companyId={profile.company_id} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
