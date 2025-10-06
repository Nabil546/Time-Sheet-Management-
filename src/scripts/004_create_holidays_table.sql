-- Create holidays and special events table
CREATE TABLE IF NOT EXISTS public.holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date DATE NOT NULL,
  type TEXT NOT NULL DEFAULT 'holiday' CHECK (type IN ('holiday', 'company_event', 'training')),
  is_working_day BOOLEAN DEFAULT false,
  description TEXT,
  color TEXT DEFAULT '#ef4444', -- Default red color
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;

-- Holiday policies
CREATE POLICY "Company users can view holidays" ON public.holidays 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.company_id = holidays.company_id
    )
  );

-- Only admins can manage holidays
CREATE POLICY "Admins can manage holidays" ON public.holidays 
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.company_id = holidays.company_id 
      AND p.role IN ('admin', 'super_admin')
    )
  );
