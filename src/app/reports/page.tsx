'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'

export default function ReportsPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)

  useEffect(() => {
    // Check for mock user in localStorage
    const mockUser = localStorage.getItem('mockUser')
    const mockProfile = localStorage.getItem('mockProfile')

    if (mockUser && mockProfile) {
      setUser(JSON.parse(mockUser))
      setProfile(JSON.parse(mockProfile))
      setIsLoading(false)
    } else {
      // Handle real authentication
      const checkAuth = async () => {
        const { createClient } = await import('@/lib/supabase/client')
        const supabase = createClient()
        
        const { data: { user }, error } = await supabase.auth.getUser()
        
        if (error || !user) {
          router.push('/auth/login')
          return
        }

        // Get user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (!profile) {
          router.push('/auth/login')
          return
        }

        setUser(user)
        setProfile(profile)
        setIsLoading(false)
      }

      checkAuth()
    }
  }, [router])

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
      <DashboardHeader user={user} profile={profile} />

      <main className="container mx-auto px-4 py-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h1 className="text-2xl font-bold mb-6">Reports</h1>
          <p className="text-gray-600">Reports dashboard will be available here.</p>
          
          <div className="mt-6 p-4 border rounded-lg bg-gray-50">
            <h2 className="text-lg font-semibold mb-2">Available Reports</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Weekly Timesheet Summary</li>
              <li>Monthly Hours Report</li>
              <li>Overtime Analysis</li>
              <li>Project Time Allocation</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  )
}
