-- Add project and client columns to timesheets table
ALTER TABLE public.timesheets 
ADD COLUMN IF NOT EXISTS project TEXT,
ADD COLUMN IF NOT EXISTS client TEXT;

-- Update the unique constraint to include project and client
-- First drop the existing constraint
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_key;

-- Add new unique constraint that includes project and client
ALTER TABLE public.timesheets 
ADD CONSTRAINT timesheets_user_id_date_project_client_key 
UNIQUE(user_id, date, project, client);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_timesheets_project ON public.timesheets(project);
CREATE INDEX IF NOT EXISTS idx_timesheets_client ON public.timesheets(client);
CREATE INDEX IF NOT EXISTS idx_timesheets_user_date ON public.timesheets(user_id, date);
