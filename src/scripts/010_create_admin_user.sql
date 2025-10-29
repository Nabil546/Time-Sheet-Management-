-- Create admin user function
CREATE OR REPLACE FUNCTION public.create_admin_user(
  email text,
  password text,
  first_name text,
  last_name text,
  company_name text
) 
RETURNS uuid 
LANGUAGE plpgsql 
SECURITY DEFINER
AS $$
DECLARE
  user_id uuid;
  company_id uuid;
  admin_user_id uuid;
BEGIN
  -- Check if user already exists
  SELECT id INTO user_id FROM auth.users WHERE email = $1;
  
  -- If user doesn't exist, create them
  IF user_id IS NULL THEN
    user_id := extensions.uuid_generate_v4();
    
    -- Create auth user
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      user_id,
      'authenticated',
      'authenticated',
      email,
      crypt(password, gen_salt('bf')),
      NOW(),
      NOW(),
      NOW(),
      NOW(),
      NOW(),
      '',
      '',
      '',
      ''
    );
  END IF;
  
  -- Check if company exists, if not create it
  SELECT id INTO company_id FROM public.companies WHERE name = company_name;
  
  IF company_id IS NULL THEN
    company_id := extensions.uuid_generate_v4();
    
    INSERT INTO public.companies (
      id,
      name,
      created_at,
      updated_at
    ) VALUES (
      company_id,
      company_name,
      NOW(),
      NOW()
    );
  END IF;
  
  -- Create or update profile with admin role
  INSERT INTO public.profiles (
    id,
    company_id,
    first_name,
    last_name,
    email,
    role,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    user_id,
    company_id,
    first_name,
    last_name,
    email,
    'admin',
    true,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) 
  DO UPDATE SET
    role = 'admin',
    updated_at = NOW();
  
  RETURN user_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_admin_user(text, text, text, text, text) TO authenticated;

-- Example usage (uncomment and run with your admin details):
SELECT public.create_admin_user(
  'Sham@hour-rush.com',  -- admin email
  'Nair2001?',  -- admin password
  'Sham',             -- first name
  'Syeth',              -- last name
  'HourRush'      -- company name
);
