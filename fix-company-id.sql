-- Fix company_id for all timesheets
-- This ensures all timesheets have the correct Hertz company_id

-- First, let's see what we're working with
SELECT 
  'Before Update' as status,
  user_id,
  company_id,
  COUNT(*) as timesheet_count
FROM timesheets
GROUP BY user_id, company_id;

-- Update all timesheets to have the correct Hertz company_id
UPDATE timesheets 
SET company_id = '7a26a9d2-93b6-4518-9d0a-1da67aee0f85'
WHERE user_id IN (
  SELECT id FROM profiles 
  WHERE email IN ('drakevoid42@gmail.com', 'nabil.syeth@creospan.com')
);

-- Verify the update
SELECT 
  'After Update' as status,
  p.email,
  p.company_id as profile_company_id,
  t.company_id as timesheet_company_id,
  COUNT(*) as timesheet_count
FROM timesheets t
JOIN profiles p ON t.user_id = p.id
WHERE p.email IN ('drakevoid42@gmail.com', 'nabil.syeth@creospan.com')
GROUP BY p.email, p.company_id, t.company_id;

-- Summary
SELECT 
  'Summary' as info,
  COUNT(DISTINCT user_id) as total_users,
  COUNT(*) as total_timesheets,
  company_id
FROM timesheets
WHERE company_id = '7a26a9d2-93b6-4518-9d0a-1da67aee0f85'
GROUP BY company_id;
