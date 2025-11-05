'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react'

const HERTZ_COMPANY_ID = '7a26a9d2-93b6-4518-9d0a-1da67aee0f85'

export default function FixDataPage() {
  const [isFixing, setIsFixing] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [logs, setLogs] = useState<string[]>([])

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  const fixCompanyIds = async () => {
    setIsFixing(true)
    setResult(null)
    setLogs([])
    
    const supabase = createClient()
    
    try {
      addLog('🔧 Starting company_id fix...')
      
      // Step 1: Get both user profiles
      addLog('📋 Fetching user profiles...')
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, company_id, first_name, last_name')
        .in('email', ['drakevoid42@gmail.com', 'nabil.syeth@creospan.com'])
      
      if (profileError) {
        addLog(`❌ Error fetching profiles: ${profileError.message}`)
        setResult({ success: false, error: profileError.message })
        return
      }
      
      addLog(`✅ Found ${profiles?.length || 0} profiles`)
      profiles?.forEach(p => {
        addLog(`   - ${p.email} (${p.first_name} ${p.last_name}) - company_id: ${p.company_id}`)
      })
      
      if (!profiles || profiles.length === 0) {
        addLog('❌ No profiles found')
        setResult({ success: false, error: 'No profiles found' })
        return
      }
      
      // Step 2: Check current timesheet status
      const userIds = profiles.map(p => p.id)
      addLog('📊 Checking current timesheets...')
      
      const { data: beforeTimesheets } = await supabase
        .from('timesheets')
        .select('id, user_id, company_id, date, status')
        .in('user_id', userIds)
      
      addLog(`📊 Found ${beforeTimesheets?.length || 0} timesheets`)
      
      // Group by company_id
      const grouped = beforeTimesheets?.reduce((acc: any, ts: any) => {
        const key = ts.company_id || 'null'
        acc[key] = (acc[key] || 0) + 1
        return acc
      }, {})
      
      addLog('📊 Timesheets by company_id (before):')
      Object.entries(grouped || {}).forEach(([companyId, count]) => {
        addLog(`   - ${companyId}: ${count} timesheets`)
      })
      
      // Step 3: Update all timesheets
      addLog(`🔄 Updating timesheets to company_id: ${HERTZ_COMPANY_ID}`)
      
      const { data: updateResult, error: updateError } = await supabase
        .from('timesheets')
        .update({ company_id: HERTZ_COMPANY_ID })
        .in('user_id', userIds)
        .select()
      
      if (updateError) {
        addLog(`❌ Error updating timesheets: ${updateError.message}`)
        setResult({ success: false, error: updateError.message })
        return
      }
      
      addLog(`✅ Updated ${updateResult?.length || 0} timesheets`)
      
      // Step 4: Verify the update
      addLog('🔍 Verifying update...')
      const { data: afterTimesheets } = await supabase
        .from('timesheets')
        .select('id, user_id, company_id, date, status')
        .in('user_id', userIds)
      
      const afterGrouped = afterTimesheets?.reduce((acc: any, ts: any) => {
        const key = ts.company_id || 'null'
        acc[key] = (acc[key] || 0) + 1
        return acc
      }, {})
      
      addLog('📊 Timesheets by company_id (after):')
      Object.entries(afterGrouped || {}).forEach(([companyId, count]) => {
        addLog(`   - ${companyId}: ${count} timesheets`)
      })
      
      // Step 5: Summary
      addLog('\n✅ Fix completed successfully!')
      addLog(`📈 Total timesheets updated: ${updateResult?.length || 0}`)
      addLog(`📈 Users affected: ${profiles.length}`)
      
      setResult({
        success: true,
        timesheetsUpdated: updateResult?.length || 0,
        profiles: profiles,
        before: grouped,
        after: afterGrouped
      })
      
    } catch (error: any) {
      addLog(`❌ Unexpected error: ${error.message}`)
      setResult({ success: false, error: error.message })
    } finally {
      setIsFixing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Fix Company IDs</h1>
          <p className="text-gray-600 mt-2">
            This tool updates all timesheets to have the correct Hertz company_id
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Company ID Fix Tool</CardTitle>
            <CardDescription>
              Updates all timesheets for drakevoid42@gmail.com and nabil.syeth@creospan.com 
              to use company_id: {HERTZ_COMPANY_ID}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={fixCompanyIds} 
              disabled={isFixing}
              className="w-full"
              size="lg"
            >
              {isFixing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Fixing...
                </>
              ) : (
                'Fix Company IDs'
              )}
            </Button>

            {result && (
              <div className={`p-4 rounded-lg ${result.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {result.success ? (
                    <>
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-semibold text-green-900">Success!</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-5 h-5 text-red-600" />
                      <span className="font-semibold text-red-900">Error</span>
                    </>
                  )}
                </div>
                {result.success ? (
                  <div className="text-sm text-green-800">
                    <p>Updated {result.timesheetsUpdated} timesheets for {result.profiles?.length} users</p>
                  </div>
                ) : (
                  <p className="text-sm text-red-800">{result.error}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {logs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Execution Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
                {logs.map((log, index) => (
                  <div key={index}>{log}</div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>What This Does</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-gray-600">
            <p>1. Fetches profiles for both users (drakevoid42@gmail.com and nabil.syeth@creospan.com)</p>
            <p>2. Finds all timesheets created by these users</p>
            <p>3. Updates all timesheets to have the correct Hertz company_id</p>
            <p>4. Verifies the update was successful</p>
            <p className="mt-4 text-blue-600 font-semibold">
              After running this, refresh your admin dashboard to see all pending timesheets!
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
