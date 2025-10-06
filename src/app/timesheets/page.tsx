'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { format, subDays } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { subscribeToTimesheets } from '@/lib/realtime'

type TimesheetEntry = {
  id: string
  date: string
  hours_worked: number
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
  description?: string
  break_hours?: number
  overtime_hours?: number
  user_id?: string
  company_id?: string
  submitted_at?: string | null
  created_at?: string
  updated_at?: string
}

export default function TimesheetsPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([])

  const fetchTimesheets = useCallback(async (userId: string, companyId: string) => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('timesheets')
      .select('*')
      .or(`user_id.eq.${userId},company_id.eq.${companyId}`)
      .order('date', { ascending: false })
    
    if (!error && data) {
      setTimesheets(data)
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    // Check for mock user in localStorage
    const mockUser = localStorage.getItem('mockUser')
    const mockProfile = localStorage.getItem('mockProfile')

    if (mockUser && mockProfile) {
      const parsedUser = JSON.parse(mockUser)
      const parsedProfile = JSON.parse(mockProfile)
      
      setUser(parsedUser)
      setProfile(parsedProfile)
      
      // Load actual mock timesheet data from localStorage
      const loadMockTimesheets = () => {
        const storedTimesheets = localStorage.getItem('mockTimesheets')
        if (storedTimesheets) {
          const allTimesheets = JSON.parse(storedTimesheets)
          // Filter timesheets for current user
          const userTimesheets = allTimesheets.filter((ts: any) => ts.user_id === parsedUser.id)
          setTimesheets(userTimesheets)
        } else {
          setTimesheets([])
        }
        setIsLoading(false)
      }
      
      loadMockTimesheets()
      
      // Listen for timesheet updates
      const handleTimesheetUpdate = () => {
        loadMockTimesheets()
      }
      
      window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
      
      return () => {
        window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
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
          .select('*')
          .eq('id', user.id)
          .single()

        if (!profile) {
          router.push('/auth/login')
          return
        }

        setUser(user)
        setProfile(profile)
        
        // Initial fetch
        await fetchTimesheets(user.id, profile.company_id)
        
        // Set up real-time subscription
        const unsubscribe = subscribeToTimesheets(profile.company_id, (payload) => {
          console.log('Timesheet change received:', payload)
          fetchTimesheets(user.id, profile.company_id)
        })

        return () => {
          unsubscribe()
        }
      }

      const cleanup = checkAuth()
      return () => {
        cleanup.then(fn => fn && fn())
      }
    }
  }, [router, fetchTimesheets])

  const getStatusBadge = (status: string) => {
    const statusClasses = {
      draft: 'bg-yellow-100 text-yellow-800',
      submitted: 'bg-blue-100 text-blue-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    }
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[status as keyof typeof statusClasses] || 'bg-gray-100 text-gray-800'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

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
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">My Timesheets</h1>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Add New Timesheet
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hours Worked</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {timesheets.map((timesheet) => (
                  <tr key={timesheet.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {format(new Date(timesheet.date), 'MMM d, yyyy')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {format(new Date(timesheet.date), 'EEEE')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {timesheet.hours_worked}h worked
                        {timesheet.overtime_hours && timesheet.overtime_hours > 0 && (
                          <span className="text-orange-600 ml-2">+{timesheet.overtime_hours}h overtime</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 line-clamp-2">
                        {timesheet.description || 'No description'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(timesheet.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {timesheet.status === 'draft' && (
                        <button 
                          onClick={() => router.push('/dashboard')}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          Edit
                        </button>
                      )}
                      {timesheet.status !== 'draft' && (
                        <span className="text-gray-400 text-xs">View only</span>
                      )}
                    </td>
                  </tr>
                ))}
                
                {timesheets.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                      No timesheets found. <button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:text-blue-800">Create your first timesheet</button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
