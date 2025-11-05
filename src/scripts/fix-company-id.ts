/**
 * Fix Company ID Script
 * 
 * This script updates all timesheets to have the correct Hertz company_id
 * Run this from the browser console or as a Node script
 */

import { createClient } from '@/lib/supabase/client'

const HERTZ_COMPANY_ID = '7a26a9d2-93b6-4518-9d0a-1da67aee0f85'

export async function fixCompanyIds() {
  const supabase = createClient()
  
  console.log('🔧 Starting company_id fix...')
  
  try {
    // Step 1: Get both user IDs
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, company_id')
      .in('email', ['drakevoid42@gmail.com', 'nabil.syeth@creospan.com'])
    
    if (profileError) {
      console.error('❌ Error fetching profiles:', profileError)
      return
    }
    
    console.log('✅ Found profiles:', profiles)
    
    if (!profiles || profiles.length === 0) {
      console.error('❌ No profiles found')
      return
    }
    
    // Step 2: Check current timesheet status
    const userIds = profiles.map(p => p.id)
    const { data: beforeTimesheets } = await supabase
      .from('timesheets')
      .select('id, user_id, company_id, date, status')
      .in('user_id', userIds)
    
    console.log(`📊 Found ${beforeTimesheets?.length || 0} timesheets before update`)
    
    // Group by company_id to see the issue
    const grouped = beforeTimesheets?.reduce((acc: any, ts: any) => {
      const key = ts.company_id || 'null'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {})
    
    console.log('📊 Timesheets by company_id (before):', grouped)
    
    // Step 3: Update all timesheets
    console.log(`🔄 Updating timesheets to company_id: ${HERTZ_COMPANY_ID}`)
    
    const { data: updateResult, error: updateError } = await supabase
      .from('timesheets')
      .update({ company_id: HERTZ_COMPANY_ID })
      .in('user_id', userIds)
      .select()
    
    if (updateError) {
      console.error('❌ Error updating timesheets:', updateError)
      return
    }
    
    console.log(`✅ Updated ${updateResult?.length || 0} timesheets`)
    
    // Step 4: Verify the update
    const { data: afterTimesheets } = await supabase
      .from('timesheets')
      .select('id, user_id, company_id, date, status')
      .in('user_id', userIds)
    
    const afterGrouped = afterTimesheets?.reduce((acc: any, ts: any) => {
      const key = ts.company_id || 'null'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {})
    
    console.log('📊 Timesheets by company_id (after):', afterGrouped)
    
    // Step 5: Summary
    console.log('\n✅ Fix completed successfully!')
    console.log('📈 Summary:')
    console.log(`   - Total timesheets updated: ${updateResult?.length || 0}`)
    console.log(`   - All timesheets now have company_id: ${HERTZ_COMPANY_ID}`)
    console.log(`   - Users affected: ${profiles.length}`)
    
    return {
      success: true,
      timesheetsUpdated: updateResult?.length || 0,
      profiles: profiles
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error)
    return {
      success: false,
      error
    }
  }
}

// For browser console usage
if (typeof window !== 'undefined') {
  (window as any).fixCompanyIds = fixCompanyIds
  console.log('💡 Run fixCompanyIds() in the console to fix company IDs')
}
