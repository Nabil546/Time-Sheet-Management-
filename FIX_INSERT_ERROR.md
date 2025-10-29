# Fix Insert Error - Database Constraint Issue

## Problem
Getting "Insert error: {}" when trying to save timesheets, even though the `project` and `client` columns exist in the database.

## Root Cause
The unique constraint `timesheets_user_id_date_project_client_key` is causing issues when trying to insert multiple entries with NULL or empty project/client values for the same user and date.

## Solution

### Option 1: Update the Unique Constraint (Recommended)

Run this SQL in Supabase SQL Editor:

```sql
-- Drop the existing constraint
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_project_client_key;

-- Recreate with proper NULL handling
-- This allows multiple entries with NULL project/client for the same user/date
ALTER TABLE public.timesheets 
ADD CONSTRAINT timesheets_user_id_date_project_client_key 
UNIQUE NULLS NOT DISTINCT (user_id, date, project, client);
```

**Note**: `NULLS NOT DISTINCT` requires PostgreSQL 15+. If you're on an older version, use Option 2.

### Option 2: For Older PostgreSQL Versions

If Option 1 doesn't work, use this approach:

```sql
-- Drop the existing constraint
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_project_client_key;

-- Create a unique index that treats empty strings as the same
CREATE UNIQUE INDEX timesheets_user_date_project_client_idx 
ON public.timesheets (user_id, date, COALESCE(project, ''), COALESCE(client, ''));
```

### Option 3: Simplify - Remove Project/Client from Constraint

If you want to allow multiple projects per day without constraints:

```sql
-- Drop the existing constraint
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_project_client_key;

-- Add back the simple constraint (one entry per user per date, regardless of project)
-- Only use this if you want to enforce one timesheet entry per day total
-- ALTER TABLE public.timesheets 
-- ADD CONSTRAINT timesheets_user_id_date_key 
-- UNIQUE(user_id, date);

-- OR completely remove the constraint to allow multiple entries per day
-- (No constraint needed if you want full flexibility)
```

## What Changed in the Code

### 1. Fixed Empty String Handling
**File**: `src/components/dashboard/weekly-timesheet-entry.tsx`

**Before**:
```typescript
if (row.project) timesheetData.project = row.project
if (row.client) timesheetData.client = row.client
```

**After**:
```typescript
project: row.project || null,
client: row.client || null,
```

Now empty strings are converted to NULL, which PostgreSQL handles better.

### 2. Improved Error Logging
Added detailed error logging to see exactly what's failing:
```typescript
console.error('Insert error:', error)
console.error('Failed timesheet data:', timesheet)
```

### 3. Better Error Messages
Added specific handling for unique constraint violations:
```typescript
if (saveError?.code === '23505') {
  throw new Error('A timesheet entry already exists for this date and project.')
}
```

## How to Apply the Fix

### Step 1: Choose Your Approach
- **Option 1**: Best for PostgreSQL 15+ (allows multiple NULL entries)
- **Option 2**: Works on older PostgreSQL versions
- **Option 3**: Simplest - removes the constraint entirely

### Step 2: Run the SQL
1. Open Supabase Dashboard → SQL Editor
2. Copy the SQL from your chosen option
3. Click "Run"

### Step 3: Test
1. Refresh your application
2. Try saving a timesheet
3. Check browser console for any errors

## Verification

After applying the fix, test these scenarios:

1. ✅ **Empty project/client**: Should save successfully
2. ✅ **Same project multiple times**: Should update existing entry
3. ✅ **Different projects same day**: Should create separate entries
4. ✅ **Multiple days**: Should save all entries

## Expected Behavior

### With Option 1 or 2:
- Can have multiple timesheet entries per day
- Each entry must have a unique combination of (user, date, project, client)
- Empty project/client values are treated as NULL and handled properly

### With Option 3:
- Complete flexibility - no constraints on multiple entries
- User can create as many timesheet entries as needed per day

## Troubleshooting

### Still getting errors?
1. Check the browser console for the actual error message
2. Look for "Failed timesheet data:" in console to see what data is being sent
3. Verify the constraint was actually dropped:
   ```sql
   SELECT constraint_name 
   FROM information_schema.table_constraints 
   WHERE table_name = 'timesheets';
   ```

### Error: "constraint does not exist"
This is fine - it means the constraint was already dropped or never existed.

### Error: "syntax error near NULLS"
Your PostgreSQL version doesn't support `NULLS NOT DISTINCT`. Use Option 2 instead.

## Recommended Solution

For most use cases, I recommend **Option 2** as it:
- ✅ Works on all PostgreSQL versions
- ✅ Allows multiple projects per day
- ✅ Prevents true duplicates
- ✅ Handles empty values properly

Run this:
```sql
ALTER TABLE public.timesheets 
DROP CONSTRAINT IF EXISTS timesheets_user_id_date_project_client_key;

CREATE UNIQUE INDEX timesheets_user_date_project_client_idx 
ON public.timesheets (user_id, date, COALESCE(project, ''), COALESCE(client, ''));
```

Then refresh your app and try saving again!
