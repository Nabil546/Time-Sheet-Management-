# Weekly Timesheet Feature

## Overview
The weekly timesheet feature allows users to fill out timesheets for an entire week at once, making it much more efficient than filling out individual daily entries. This feature matches the design pattern shown in the reference image.

## Key Features

### 1. **Weekly View**
- Display 7 days (Monday through Sunday) in a single table view
- Navigate between weeks using Previous/Next buttons
- Shows the date range for the current week

### 2. **Project-Based Entry**
- Multiple project rows can be added to track time across different projects
- Each project row includes:
  - **Project Name**: Free text input for project identification
  - **Client**: Dropdown selector for client assignment
  - **Daily Hours**: Input fields for each day of the week
  - **Row Total**: Automatic calculation of total hours per project

### 3. **Dynamic Row Management**
- Add new project rows with the "Add Project Row" button
- Remove project rows (minimum of 1 row must remain)
- Each row is independent and can track different projects/clients

### 4. **Automatic Calculations**
- **Row Totals**: Automatically calculates total hours per project for the week
- **Daily Totals**: Shows total hours across all projects for each day
- **Week Total**: Grand total of all hours for the entire week

### 5. **Data Persistence**
- **Save Draft**: Save timesheet data without submitting for approval
- **Submit for Approval**: Submit the entire week's timesheet for manager review
- Loads existing timesheet data when navigating to different weeks

## Database Schema Updates

A new migration script has been created: `011_add_project_client_to_timesheets.sql`

### Changes:
1. Added `project` column (TEXT) to timesheets table
2. Added `client` column (TEXT) to timesheets table
3. Updated unique constraint to include project and client fields
4. Added indexes for better query performance

### To Apply:
Run the migration script in your Supabase SQL editor:
```bash
psql -U your_user -d your_database -f src/scripts/011_add_project_client_to_timesheets.sql
```

Or execute the SQL directly in Supabase Dashboard > SQL Editor.

## Component Structure

### Main Component: `WeeklyTimesheetEntry`
**Location**: `src/components/dashboard/weekly-timesheet-entry.tsx`

**Props**:
- `userId`: string - The authenticated user's ID
- `companyId`: string - The user's company ID

**Features**:
- Week navigation (previous/next)
- Dynamic project row management
- Real-time calculations
- Save and submit functionality
- Loading states and error handling

### Page Component: `WeeklyTimesheetPage`
**Location**: `src/app/timesheets/weekly/page.tsx`

**Features**:
- Authentication check
- Navigation between daily and weekly views
- Responsive layout
- Integration with dashboard header

## Navigation

### From Dashboard:
1. Click the "Weekly View" button in the Timesheet Entry section
2. Or navigate directly to `/timesheets/weekly`

### From Weekly View:
1. Click "Daily View" button to return to traditional daily entry
2. Click "Back to Dashboard" to return to main dashboard

## Usage Instructions

### For Users:

1. **Navigate to Weekly View**
   - From the dashboard, click "Weekly View" button

2. **Select Week**
   - Use Previous/Next buttons to navigate to the desired week
   - Current week is shown by default

3. **Add Projects**
   - Enter project name in the "Project" column
   - Select client from the dropdown
   - Enter hours for each day of the week (0-24 hours)
   - Use decimal format (e.g., 6.5 for 6 hours 30 minutes)

4. **Add Multiple Projects**
   - Click "Add Project Row" to track time for multiple projects
   - Each project can have a different client

5. **Save or Submit**
   - Click "Save" (orange button) to save as draft
   - Click "Submit for Approval" (blue button) to submit for manager review
   - Submission is disabled if no hours are entered

### For Administrators:

The weekly timesheet data integrates with the existing approval workflow:
- Submitted timesheets appear in the admin timesheet management interface
- Approval/rejection process remains the same
- Each day's entry is stored separately but submitted as a batch

## Technical Details

### Data Storage:
- Each day/project combination is stored as a separate timesheet record
- Records are linked by user_id, date, project, and client
- Unique constraint ensures no duplicate entries for the same day/project/client combination

### Time Format:
- Input accepts decimal format (e.g., 8.5)
- Stored as DECIMAL(4,2) in database
- Displayed with 2 decimal places

### Client Options:
Currently hardcoded options:
- Client A
- Client B
- Client C
- Internal

**To customize**: Edit the SelectContent in `weekly-timesheet-entry.tsx` (lines 360-367)

## Future Enhancements

Potential improvements for future versions:
1. Dynamic client list from database
2. Project templates/favorites
3. Copy previous week functionality
4. Bulk edit capabilities
5. Export to CSV/Excel
6. Time entry validation rules
7. Project color coding
8. Mobile-responsive improvements

## Troubleshooting

### Issue: Can't see weekly view button
**Solution**: Clear browser cache and refresh the page

### Issue: Database constraint error when saving
**Solution**: Ensure the migration script has been run to add project/client columns

### Issue: Timesheets not loading
**Solution**: Check browser console for errors and verify Supabase connection

### Issue: Can't submit timesheet
**Solution**: Ensure at least one hour is entered for the week

## Files Modified/Created

### New Files:
1. `src/components/dashboard/weekly-timesheet-entry.tsx` - Main component
2. `src/app/timesheets/weekly/page.tsx` - Weekly view page
3. `src/scripts/011_add_project_client_to_timesheets.sql` - Database migration
4. `WEEKLY_TIMESHEET_FEATURE.md` - This documentation

### Modified Files:
1. `src/app/dashboard/page.tsx` - Added view toggle buttons

## Support

For issues or questions:
1. Check the browser console for error messages
2. Verify database migrations have been applied
3. Ensure user has proper authentication and permissions
4. Review Supabase logs for backend errors
