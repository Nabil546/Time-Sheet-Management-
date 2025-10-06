import { createClient } from './supabase/client'

type Callback<T> = (payload: T) => void

export const subscribeToTimesheets = (
  companyId: string,
  callback: Callback<any>
) => {
  const supabase = createClient()
  
  const subscription = supabase
    .channel('timesheets_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'timesheets',
        filter: `company_id=eq.${companyId}`
      },
      (payload) => {
        callback(payload)
      }
    )
    .subscribe()

  return () => {
    subscription.unsubscribe()
  }
}

export const subscribeToProfiles = (
  companyId: string,
  callback: Callback<any>
) => {
  const supabase = createClient()
  
  const subscription = supabase
    .channel('profiles_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'profiles',
        filter: `company_id=eq.${companyId}`
      },
      (payload) => {
        callback(payload)
      }
    )
    .subscribe()

  return () => {
    subscription.unsubscribe()
  }
}
