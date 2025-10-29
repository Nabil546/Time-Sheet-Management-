-- Allow users to view timesheets from their company
CREATE POLICY "Users can view company timesheets"
  ON public.timesheets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = timesheets.company_id
    )
  );

-- Add comment
COMMENT ON POLICY "Users can view company timesheets" ON public.timesheets IS 'Allows users to view timesheets from their company';
