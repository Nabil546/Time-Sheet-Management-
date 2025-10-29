# Database Migration Guide - Weekly Timesheet Feature

## Issue
You're seeing the error: `Error loading timesheets: {}`

This is because the weekly timesheet component requires two new columns (`project` and `client`) in the `timesheets` table that don't exist yet in your database.

## Solution

### Option 1: Using Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://supabase.com
   - Navigate to your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Paste the Migration Script**
   ```sql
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
   ```

4. **Run the Script**
   - Click the "Run" button (or press Ctrl+Enter / Cmd+Enter)
   - You should see "Success. No rows returned"

5. **Verify the Changes**
   - Go to "Table Editor" in the left sidebar
   - Select the "timesheets" table
   - You should now see `project` and `client` columns

### Option 2: Using psql Command Line

If you have direct database access:

```bash
psql -U your_username -d your_database_name -f src/scripts/011_add_project_client_to_timesheets.sql
```

### Option 3: Using Supabase CLI

If you have Supabase CLI installed:

```bash
supabase db push
```

## After Migration

1. **Refresh Your Browser**
   - Clear cache (Ctrl+Shift+R / Cmd+Shift+R)
   - Or do a hard refresh

2. **Test the Weekly View**
   - Navigate to the weekly timesheet page
   - The error should be gone
   - You should be able to:
     - Add project names
     - Select clients
     - Enter hours for the week
     - Save and submit timesheets

## Verification

To verify the migration was successful, run this query in SQL Editor:

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'timesheets' 
AND column_name IN ('project', 'client');
```

You should see:
```
column_name | data_type
------------|----------
project     | text
client      | text
```

## Rollback (If Needed)

If you need to rollback the changes:

```sql
-- Remove the new constraint
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_project_client_key;

-- Restore the old constraint
ALTER TABLE public.timesheets 
ADD CONSTRAINT timesheets_user_id_date_key 
UNIQUE(user_id, date);

-- Drop the new columns
ALTER TABLE public.timesheets 
DROP COLUMN IF EXISTS project,
DROP COLUMN IF EXISTS client;

-- Drop the indexes
DROP INDEX IF EXISTS idx_timesheets_project;
DROP INDEX IF EXISTS idx_timesheets_client;
DROP INDEX IF EXISTS idx_timesheets_user_date;
```

## Troubleshooting

### Error: "permission denied for table timesheets"
**Solution**: Make sure you're logged in as a user with ALTER TABLE permissions (usually the database owner or admin).

### Error: "constraint already exists"
**Solution**: The migration may have already been partially applied. Check existing constraints:
```sql
SELECT constraint_name 
FROM information_schema.table_constraints 
WHERE table_name = 'timesheets';
```

### Error: "column already exists"
**Solution**: The columns may already exist. Check with:
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'timesheets';
```

### Still seeing the error after migration?
1. Check browser console for specific error messages
2. Verify the migration ran successfully
3. Clear browser cache completely
4. Check Supabase logs for any backend errors
5. Ensure RLS (Row Level Security) policies are still working

## Impact on Existing Data

- ✅ **Safe**: This migration is non-destructive
- ✅ **Backward Compatible**: Existing timesheets will continue to work
- ✅ **NULL Values**: Existing records will have NULL for project/client (which is fine)
- ✅ **No Data Loss**: All existing timesheet data remains intact

## Next Steps After Migration

1. The weekly timesheet view will work fully
2. You can start tracking projects and clients
3. Consider customizing the client dropdown list in the component
4. Optionally create a separate `projects` and `clients` table for better data management

## Need Help?

If you encounter any issues:
1. Check the browser console (F12) for detailed error messages
2. Check Supabase logs in the dashboard
3. Verify your database connection is working
4. Ensure you have proper permissions

## File Locations

- Migration Script: `src/scripts/011_add_project_client_to_timesheets.sql`
- Component: `src/components/dashboard/weekly-timesheet-entry.tsx`
- Page: `src/app/timesheets/weekly/page.tsx`
