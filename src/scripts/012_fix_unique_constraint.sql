-- Fix the unique constraint to handle NULL values properly
-- PostgreSQL treats NULL as distinct, so multiple NULL values should be allowed

-- Drop the existing constraint if it exists
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_project_client_key;

-- Recreate the constraint with proper NULL handling
-- This allows multiple entries with NULL project/client for the same user/date
ALTER TABLE public.timesheets 
ADD CONSTRAINT timesheets_user_id_date_project_client_key 
UNIQUE NULLS NOT DISTINCT (user_id, date, project, client);

-- Alternative: If the above doesn't work in your PostgreSQL version, use this instead:
-- CREATE UNIQUE INDEX timesheets_user_date_project_client_idx 
-- ON public.timesheets (user_id, date, COALESCE(project, ''), COALESCE(client, ''));
