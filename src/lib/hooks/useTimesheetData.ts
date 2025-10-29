import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useTimesheetData(userId: string, date: Date) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const supabase = createClient();
        
        const dateStr = date.toISOString().split('T')[0];
        
        const { data: timesheetData, error: fetchError } = await supabase
          .from('timesheets')
          .select('*')
          .eq('user_id', userId)
          .eq('date', dateStr)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
          throw fetchError;
        }

        setData(timesheetData || null);
      } catch (err) {
        setError(err as Error);
        console.error('Error fetching timesheet data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchData();
    }
  }, [userId, date]);

  return { data, loading, error };
}
