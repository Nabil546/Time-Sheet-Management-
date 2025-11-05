'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function DebugPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadDebugData = async () => {
      const supabase = createClient()
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setData({ error: 'Not authenticated' })
        setLoading(false)
        return
      }

      // Get current user's profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      // Get all profiles in the same company
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('*')
        .eq('company_id', profile?.company_id)

      // Get all timesheets for this company
      const { data: timesheets } = await supabase
        .from('timesheets')
        .select('*')
        .eq('company_id', profile?.company_id)

      setData({
        currentUser: {
          id: user.id,
          email: user.email
        },
        currentProfile: profile,
        allProfiles: allProfiles,
        timesheets: timesheets,
        summary: {
          totalProfiles: allProfiles?.length || 0,
          totalTimesheets: timesheets?.length || 0,
          companyId: profile?.company_id
        }
      })
      setLoading(false)
    }

    loadDebugData()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Debug Information</h1>

        {/* Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p><strong>Company ID:</strong> {data?.summary?.companyId}</p>
              <p><strong>Total Profiles:</strong> {data?.summary?.totalProfiles}</p>
              <p><strong>Total Timesheets:</strong> {data?.summary?.totalTimesheets}</p>
            </div>
          </CardContent>
        </Card>

        {/* Current User */}
        <Card>
          <CardHeader>
            <CardTitle>Current User</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify(data?.currentUser, null, 2)}
            </pre>
          </CardContent>
        </Card>

        {/* Current Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Current Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify(data?.currentProfile, null, 2)}
            </pre>
          </CardContent>
        </Card>

        {/* All Profiles */}
        <Card>
          <CardHeader>
            <CardTitle>All Profiles in Company</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96">
              {JSON.stringify(data?.allProfiles, null, 2)}
            </pre>
          </CardContent>
        </Card>

        {/* Timesheets */}
        <Card>
          <CardHeader>
            <CardTitle>All Timesheets in Company</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96">
              {JSON.stringify(data?.timesheets, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
