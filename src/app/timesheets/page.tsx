'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { format } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { subscribeToTimesheets } from '@/lib/realtime'

type TimesheetEntry = {
  id: string;
  date: string;
  hours_worked: number;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  description?: string;
  break_hours?: number;
  overtime_hours?: number;
  user_id?: string;
  company_id?: string;
};

export default function TimesheetsPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);


  const fetchTimesheets = useCallback(async (userId: string, companyId: string) => {
    console.log('Fetching timesheets for userId:', userId, 'companyId:', companyId);
    
    // Load from Supabase
    const supabase = createClient()
    try {
      // First try to get timesheets for the user
      let { data, error } = await supabase
        .from('timesheets')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });
      
      // If no timesheets found for user and companyId is provided, try getting by company
      if ((!data || data.length === 0) && companyId) {
        console.log('No timesheets found for user, trying company ID:', companyId);
        const companyResponse = await supabase
          .from('timesheets')
          .select('*')
          .eq('company_id', companyId)
          .order('date', { ascending: false });
        
        if (companyResponse.data) {
          data = companyResponse.data;
          error = companyResponse.error;
        }
      }
      
      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      console.log('Fetched timesheets:', data);
      setTimesheets(data || []);
    } catch (err) {
      console.error('Error in fetchTimesheets:', err);
      setTimesheets([]);
    } finally {
      setIsLoading(false);
    }
  }, [])

  useEffect(() => {
    let mounted = true;
    let channel: any = null;

    const checkAuth = async () => {
      const supabase = createClient();
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error || !user) {
        router.push('/auth/login');
        return;
      }

      try {
        // Get user profile
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profileError || !profile) {
          router.push('/auth/login');
          return;
        }

        if (!mounted) return;

        console.log('Using real user:', user);
        console.log('Using real profile:', profile);

        setUser(user);
        setProfile(profile);
        
        // Initial fetch
        await fetchTimesheets(user.id, profile.company_id);
        
        // Set up real-time subscription
        channel = supabase
          .channel('timesheets-page-changes')
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'timesheets',
            filter: `user_id=eq.${user.id}`,
          }, (payload) => {
            console.log('Timesheet change received:', payload);
            fetchTimesheets(user.id, profile.company_id);
          })
          .subscribe();

      } catch (err) {
        console.error('Error in auth check:', err);
        if (mounted) {
          router.push('/auth/login');
        }
      }
    };

    checkAuth();

    // Cleanup function
    return () => {
      mounted = false;
      if (channel) {
        const supabase = createClient();
        supabase.removeChannel(channel);
      }
    };
  }, [router, fetchTimesheets]);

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
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p>Please log in to view timesheets.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} profile={profile} />
      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Timesheets</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Fill Weekly Timesheet
          </button>
        </div>
        
        {timesheets.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <p className="text-gray-500">No timesheets found. Create your first timesheet to get started.</p>
            <button
              onClick={() => router.push('/dashboard')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Fill Weekly Timesheet
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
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
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{timesheet.hours_worked || 0} hours</div>
                        {timesheet.overtime_hours ? (
                          <div className="text-xs text-gray-500">+{timesheet.overtime_hours} overtime</div>
                        ) : null}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(timesheet.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => router.push(`/timesheets/${timesheet.id}`)}
                          className="text-blue-600 hover:text-blue-900 mr-4"
                        >
                          View
                        </button>
                        <button
                          onClick={() => router.push(`/timesheets/${timesheet.id}/edit`)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}