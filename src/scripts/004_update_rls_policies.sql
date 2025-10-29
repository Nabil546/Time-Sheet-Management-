-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can insert their own timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can update their own timesheets if draft or rejected" ON public.timesheets;

-- New policies
-- Allow users to view their own timesheets
CREATE POLICY "Users can view their own timesheets"
  ON public.timesheets
  FOR SELECT
  USING (auth.uid() = user_id);

-- Allow admins to view all timesheets for their company
CREATE POLICY "Admins can view all company timesheets"
  ON public.timesheets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
      AND profiles.company_id = timesheets.company_id
    )
  );

-- Allow users to insert their own timesheets
CREATE POLICY "Users can insert their own timesheets"
  ON public.timesheets
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own timesheets if draft or rejected
CREATE POLICY "Users can update their own timesheets if draft or rejected"
  ON public.timesheets
  FOR UPDATE
  USING (auth.uid() = user_id AND (status = 'draft' OR status = 'rejected'));

-- Allow admins to update any timesheet in their company
CREATE POLICY "Admins can update company timesheets"
  ON public.timesheets
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'super_admin')
      AND profiles.company_id = timesheets.company_id
    )
  );

-- Add comments
COMMENT ON POLICY "Admins can view all company timesheets" ON public.timesheets IS 'Allows admins to view all timesheets in their company';
COMMENT ON POLICY "Admins can update company timesheets" ON public.timesheets IS 'Allows admins to update any timesheet in their company';
