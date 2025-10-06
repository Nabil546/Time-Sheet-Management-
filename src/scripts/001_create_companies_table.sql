-- Create companies table for multi-tenant support
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  domain TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

-- Companies policies - only authenticated users can view companies
CREATE POLICY "Allow authenticated users to view companies" ON public.companies 
  FOR SELECT USING (auth.role() = 'authenticated');

-- Only allow company admins to update company info (we'll handle this in app logic)
CREATE POLICY "Allow company updates" ON public.companies 
  FOR UPDATE USING (true);

CREATE POLICY "Allow company creation" ON public.companies 
  FOR INSERT WITH CHECK (true);
