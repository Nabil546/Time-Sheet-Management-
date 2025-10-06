-- Create timesheets table
CREATE TABLE IF NOT EXISTS public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  hours_worked DECIMAL(4,2) DEFAULT 0,
  break_hours DECIMAL(4,2) DEFAULT 0,
  overtime_hours DECIMAL(4,2) DEFAULT 0,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  submitted_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  approved_by UUID REFERENCES auth.users(id),
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Enable RLS
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;

-- Timesheet policies
CREATE POLICY "Users can view their own timesheets" ON public.timesheets 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own timesheets" ON public.timesheets 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own draft timesheets" ON public.timesheets 
  FOR UPDATE USING (auth.uid() = user_id AND status = 'draft');

-- Admins can view all timesheets in their company
CREATE POLICY "Admins can view company timesheets" ON public.timesheets 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.company_id = timesheets.company_id 
      AND p.role IN ('admin', 'super_admin')
    )
  );

-- Admins can update timesheet status
CREATE POLICY "Admins can update timesheet status" ON public.timesheets 
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.company_id = timesheets.company_id 
      AND p.role IN ('admin', 'super_admin')
    )
  );
