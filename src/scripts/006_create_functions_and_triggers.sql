-- Function to find or create a default company
CREATE OR REPLACE FUNCTION public.ensure_default_company()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_company_id uuid;
BEGIN
  -- Try to find an existing default company
  SELECT id INTO default_company_id 
  FROM public.companies 
  WHERE is_default = TRUE 
  LIMIT 1;
  
  -- If no default company exists, create one
  IF default_company_id IS NULL THEN
    INSERT INTO public.companies (name, domain, is_default, created_at, updated_at)
    VALUES ('Default Company', 'example.com', TRUE, NOW(), NOW())
    RETURNING id INTO default_company_id;
  END IF;
  
  RETURN default_company_id;
END;
$$;

-- Function to create a user profile with company association
CREATE OR REPLACE FUNCTION public.create_user_profile(
  p_user_id uuid,
  p_first_name text,
  p_last_name text,
  p_email text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_company_id uuid;
BEGIN
  -- Get or create default company
  SELECT public.ensure_default_company() INTO default_company_id;
  
  -- Insert the profile
  INSERT INTO public.profiles (
    id,
    email,
    first_name,
    last_name,
    role,
    is_active,
    company_id,
    created_at,
    updated_at
  ) VALUES (
    p_user_id,
    p_email,
    p_first_name,
    p_last_name,
    'employee',
    TRUE,
    default_company_id,
    NOW(),
    NOW()
  );
  
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating user profile: %', SQLERRM;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.ensure_default_company() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text, text) TO authenticated;

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.create_user_profile(
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', '')
  );
  RETURN NEW;
END;
$$;

-- Trigger to create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Add updated_at triggers to all tables
-- First drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_companies_updated_at ON public.companies;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_timesheets_updated_at ON public.timesheets;
DROP TRIGGER IF EXISTS update_holidays_updated_at ON public.holidays;
DROP TRIGGER IF EXISTS update_leave_requests_updated_at ON public.leave_requests;

-- Now create the triggers
CREATE TRIGGER update_companies_updated_at 
  BEFORE UPDATE ON public.companies
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at 
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timesheets_updated_at 
  BEFORE UPDATE ON public.timesheets
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_holidays_updated_at 
  BEFORE UPDATE ON public.holidays
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_leave_requests_updated_at 
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();
