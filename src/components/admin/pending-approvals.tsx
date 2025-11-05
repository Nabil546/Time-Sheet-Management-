"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { CheckCircle, XCircle, Clock } from "lucide-react"
import { format } from "date-fns"

interface PendingApprovalsProps {
  companyId?: string;  // Made optional with ?
  adminId: string;
}

export function PendingApprovals({ companyId, adminId }: PendingApprovalsProps) {
  const [pendingTimesheets, setPendingTimesheets] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [showRejectionForm, setShowRejectionForm] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    loadPendingTimesheets()
    
    // Listen for timesheet updates
    const handleTimesheetUpdate = () => {
      loadPendingTimesheets()
    }
    
    window.addEventListener('timesheetUpdated', handleTimesheetUpdate)
    
    // Cleanup function to remove event listener
    return () => {
      window.removeEventListener('timesheetUpdated', handleTimesheetUpdate)
    }
  }, [companyId, supabase])

  const checkRLSPolicies = async () => {
    try {
      // Check if we can access the timesheets table
      const { data, error } = await supabase
        .from('timesheets')
        .select('id')
        .limit(1);
      
      if (error) {
        console.warn('Error checking timesheets access. This might be due to RLS:', error);
        return false;
      }
      console.log('Successfully accessed timesheets table');
      return true;
    } catch (e) {
      console.warn('Error checking RLS:', e);
      return false;
    }
  };

  const loadPendingTimesheets = async () => {
    try {
      setIsLoading(true);
      
      // Temporarily bypassing company ID check for development
      // if (!companyId) {
      //   console.error('No company ID provided. Cannot load pending timesheets.');
      //   return;
      // }
      
      // Get current session
      const { data: { session } } = await supabase.auth.getSession();
      console.log('Current session:', session);
      
      if (!session || !session.user) {
        console.error('No active session found or user not authenticated');
        return;
      }
      
      // First check RLS policies
      const canAccess = await checkRLSPolicies();
      console.log('RLS Check Result:', canAccess);
      
      const mockUser = localStorage.getItem('mockUser');
      
      if (mockUser) {
        const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]');
        const pending = mockTimesheets
          .filter((ts: any) => ts.company_id === companyId && ts.status === 'submitted')
          .map((ts: any) => ({
            ...ts,
            profiles: {
              first_name: 'Test',
              last_name: 'User',
              department: 'Engineering'
            }
          }))
          .sort((a: any, b: any) => {
            const dateA = new Date(a.submitted_at || a.created_at).getTime();
            const dateB = new Date(b.submitted_at || b.created_at).getTime();
            return dateA - dateB;
          });
        
        setPendingTimesheets(pending);
      } else {
        // Skip company ID validation to allow fetching all timesheets
        // This is for development/demo purposes only
        const companyFilter = companyId ? 
          { company_id: companyId } : 
          {}; // Empty filter will return all timesheets

        console.log('Fetching pending timesheets for company:', companyId, 'adminId:', adminId);
        
        try {
          // Simplified query - just get all submitted timesheets for this company
          const { data: timesheetsData, error: timesheetsError } = await supabase
            .from('timesheets')
            .select('*')
            .eq('status', 'submitted')
            .eq('company_id', companyId)
            .order('date', { ascending: false });
          
          console.log('Timesheets query results:', { 
            data: timesheetsData, 
            error: timesheetsError,
            query: 'timesheets',
            companyId,
            adminId,
            currentUser: (await supabase.auth.getSession()).data.session?.user
          });
          
          if (timesheetsError) {
            // Log the raw error with its prototype chain
            console.error('Raw timesheets error:', {
              ...timesheetsError
            });
            
            // Create a more detailed error info object with type safety
            const errorInfo = {
              message: timesheetsError.message || 'No error message provided',
              code: 'code' in timesheetsError ? (timesheetsError as any).code : 'no-code',
              details: 'details' in timesheetsError ? (timesheetsError as any).details : 'no-details',
              hint: 'hint' in timesheetsError ? (timesheetsError as any).hint : 'no-hint',
              status: 'status' in timesheetsError ? (timesheetsError as any).status : 'no-status',
              statusCode: 'statusCode' in timesheetsError ? (timesheetsError as any).statusCode : 'no-status-code',
              response: 'response' in timesheetsError ? (timesheetsError as any).response : 'no-response',
            };
            
            console.error('Error details:', JSON.stringify(errorInfo, null, 2));
            
            // Log additional Supabase connection info
            const { data: health } = await supabase.rpc('get_health');
            console.log('Supabase health check:', health);
            
            // Check if it's a permission issue
            if (timesheetsError.message?.includes('permission denied')) {
              console.error('Permission denied. Check if the user has the correct role.');
              // Check user's role
              const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('role, company_id')
                .eq('id', session?.user?.id || '')
                .single();
              
              if (profile) {
                console.log('User profile:', profile);
                if (!['admin', 'super_admin'].includes(profile.role)) {
                  console.error('User does not have admin privileges');
                }
              } else if (profileError) {
                console.error('Error fetching user profile:', profileError);
              }
            }
            return;
          }
          
          // If no timesheets, set empty array and return
          if (!timesheetsData || timesheetsData.length === 0) {
            console.log('No submitted timesheets found for company:', companyId);
            
            // Let's check if there are any timesheets at all for this company
            const { data: allCompanyTimesheets } = await supabase
              .from('timesheets')
              .select('*')
              .eq('company_id', companyId);
            
            console.log('All timesheets for company:', allCompanyTimesheets);
            
            // Check for timesheets with different statuses
            const { data: allStatuses } = await supabase
              .from('timesheets')
              .select('status, company_id, user_id, date')
              .eq('company_id', companyId);
            
            console.log('All timesheets by status:', allStatuses);
            
            // Check if there are submitted timesheets with different company_id
            const { data: allSubmitted } = await supabase
              .from('timesheets')
              .select('*, user_id')
              .eq('status', 'submitted');
            
            console.log('All submitted timesheets (any company):', allSubmitted);
            
            setPendingTimesheets([]);
            return;
          }
          
          // Fetch user profiles for these timesheets
          console.log('Fetching user profiles for timesheets:', timesheetsData.map(ts => ts.user_id));
          
          const userIds = [...new Set(timesheetsData.map((ts: any) => ts.user_id))];
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, department')
            .in('id', userIds);
          
          if (profilesError) {
            console.error('Error fetching profiles:', profilesError);
            return;
          }
          
          // Combine the data
          const timesheetsWithProfiles = timesheetsData.map(ts => ({
            ...ts,
            profiles: profilesData?.find(p => p.id === ts.user_id) || {
              first_name: 'Unknown',
              last_name: 'User',
              department: 'Unknown'
            }
          }));
          
          console.log('Timesheets with profiles:', timesheetsWithProfiles);
          setPendingTimesheets(timesheetsWithProfiles);
        } catch (error) {
          console.error('Error in timesheets query:', error);
          throw error; // Re-throw to be caught by the outer catch
        }
      }
    } catch (error) {
      console.error('Error in loadPendingTimesheets:', error);
    } finally {
      setIsLoading(false);
    }
  }

  const handleApprove = async (timesheetId: string) => {
    setProcessingId(timesheetId)
    
    // Check if we're using mock data
    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Update mock data
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      const updatedTimesheets = mockTimesheets.map((ts: any) => {
        if (ts.id === timesheetId) {
          return {
            ...ts,
            status: 'approved',
            approved_at: new Date().toISOString(),
            approved_by: adminId
          }
        }
        return ts
      })
      
      localStorage.setItem('mockTimesheets', JSON.stringify(updatedTimesheets))
      window.dispatchEvent(new CustomEvent('timesheetUpdated'))
      await loadPendingTimesheets()
    } else {
      // Real Supabase update
      const { error } = await supabase
        .from("timesheets")
        .update({
          status: "approved",
          approved_at: new Date().toISOString(),
          approved_by: adminId,
        })
        .eq("id", timesheetId)

      if (!error) {
        await loadPendingTimesheets()
      }
    }
    setProcessingId(null)
  }

  const handleReject = async (timesheetId: string) => {
    if (!rejectionReason.trim()) return

    setProcessingId(timesheetId)
    
    // Check if we're using mock data
    const mockUser = localStorage.getItem('mockUser')
    
    if (mockUser) {
      // Update mock data
      const mockTimesheets = JSON.parse(localStorage.getItem('mockTimesheets') || '[]')
      const updatedTimesheets = mockTimesheets.map((ts: any) => {
        if (ts.id === timesheetId) {
          return {
            ...ts,
            status: 'rejected',
            rejection_reason: rejectionReason,
            approved_by: adminId
          }
        }
        return ts
      })
      
      localStorage.setItem('mockTimesheets', JSON.stringify(updatedTimesheets))
      window.dispatchEvent(new CustomEvent('timesheetUpdated'))
      await loadPendingTimesheets()
      setRejectionReason("")
      setShowRejectionForm(null)
    } else {
      // Real Supabase update
      const { error } = await supabase
        .from("timesheets")
        .update({
          status: "rejected",
          rejection_reason: rejectionReason,
          approved_by: adminId,
        })
        .eq("id", timesheetId)

      if (!error) {
        await loadPendingTimesheets()
        setRejectionReason("")
        setShowRejectionForm(null)
      }
    }
    setProcessingId(null)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Pending Approvals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Pending Approvals</CardTitle>
        <CardDescription>Review and approve submitted timesheets</CardDescription>
      </CardHeader>
      <CardContent>
        {pendingTimesheets.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No pending approvals</p>
            <p className="text-sm">All timesheets are up to date</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingTimesheets.map((timesheet) => (
              <div key={timesheet.id} className="border rounded-lg p-4 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        {`${timesheet.profiles?.first_name?.[0] || ""}${timesheet.profiles?.last_name?.[0] || ""}`}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">
                        {timesheet.profiles?.first_name} {timesheet.profiles?.last_name}
                      </p>
                      <p className="text-sm text-gray-600">{timesheet.profiles?.department}</p>
                      <p className="text-xs text-gray-500">
                        Submitted {format(new Date(timesheet.submitted_at), "MMM dd, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Date:</span>
                    <p className="font-medium">{format(new Date(timesheet.date), "MMM dd, yyyy")}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Hours:</span>
                    <p className="font-medium">{timesheet.hours_worked}h</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Break:</span>
                    <p className="font-medium">{timesheet.break_hours || 0}h</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Overtime:</span>
                    <p className="font-medium">{timesheet.overtime_hours || 0}h</p>
                  </div>
                </div>

                {timesheet.description && (
                  <div>
                    <span className="text-sm text-gray-600">Description:</span>
                    <p className="text-sm mt-1 p-2 bg-gray-50 rounded">{timesheet.description}</p>
                  </div>
                )}

                {showRejectionForm === timesheet.id ? (
                  <div className="space-y-3">
                    <Textarea
                      placeholder="Please provide a reason for rejection..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={3}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleReject(timesheet.id)}
                        disabled={!rejectionReason.trim() || processingId === timesheet.id}
                      >
                        Confirm Rejection
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowRejectionForm(null)
                          setRejectionReason("")
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleApprove(timesheet.id)}
                      disabled={processingId === timesheet.id}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setShowRejectionForm(timesheet.id)}
                      disabled={processingId === timesheet.id}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
