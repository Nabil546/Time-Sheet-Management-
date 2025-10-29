-- This is a temporary policy to bypass company checks for admin users
-- WARNING: This should only be used for development/demo purposes
-- In production, you should always filter by company_id for security

-- Drop existing admin view policy
DROP POLICY IF EXISTS "Admins can view company timesheets" ON public.timesheets;

-- Create new policy that allows admins to view all timesheets
CREATE POLICY "Admins can view all timesheets" ON public.timesheets 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.role IN ('admin', 'super_admin')
    )
  );

-- Also update the update policy to not require company match
DROP POLICY IF EXISTS "Admins can update timesheet status" ON public.timesheets;

CREATE POLICY "Admins can update any timesheet status" ON public.timesheets 
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.role IN ('admin', 'super_admin')
    )
  );
