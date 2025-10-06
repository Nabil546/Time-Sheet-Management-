-- Drop the existing trigger and function to avoid conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Recreate the function with correct parameter order
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.create_user_profile(
    NEW.id,
    NEW.email,  -- Pass email as second parameter
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', '')
  );
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update the create_user_profile function to ensure it has the correct parameter order
CREATE OR REPLACE FUNCTION public.create_user_profile(
  p_user_id uuid,
  p_email text,
  p_first_name text,
  p_last_name text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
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
    'employee',  -- Default role
    TRUE,       -- Active by default
    default_company_id,
    NOW(),
    NOW()
  );
  
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'Error creating user profile: %', SQLERRM;
END;
$$;
