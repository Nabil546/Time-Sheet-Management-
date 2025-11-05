# 🏖️ Leave Management System - Setup Guide

## ✅ What Was Created

### 1. **Database Schema**
**File**: `create-leave-tables.sql`

Run this SQL in your Supabase SQL Editor to create:
- `leave_requests` table with all necessary fields
- Indexes for performance
- Row Level Security (RLS) policies
- Automatic timestamp updates

### 2. **Employee Pages**
**Route**: `/leave`

**Components**:
- `src/app/leave/page.tsx` - Main leave page
- `src/components/leave/leave-request-form.tsx` - Form to submit leave requests
- `src/components/leave/leave-request-list.tsx` - View own leave requests

**Features**:
- ✅ Submit leave requests (Vacation, Sick, Personal, Unpaid)
- ✅ Select date range with automatic business days calculation
- ✅ Add optional reason
- ✅ View all submitted requests
- ✅ Cancel pending requests
- ✅ Status badges (Pending, Approved, Rejected)

### 3. **Admin Pages**
**Route**: `/admin/leave-requests`

**Components**:
- `src/app/admin/leave-requests/page.tsx` - Admin leave management page
- `src/components/admin/admin-leave-management.tsx` - Leave approval interface

**Features**:
- ✅ View all company leave requests
- ✅ Filter by status (All, Pending, Approved, Rejected)
- ✅ Statistics dashboard
- ✅ Approve requests with one click
- ✅ Reject requests with reason
- ✅ Employee details with avatars
- ✅ Real-time updates

---

## 🚀 Setup Instructions

### Step 1: Create Database Table

1. Open Supabase Dashboard
2. Go to **SQL Editor**
3. Copy and paste the contents of `create-leave-tables.sql`
4. Click **Run**

This creates the `leave_requests` table with proper security policies.

### Step 2: Verify Installation

The files are already created. Just restart your dev server:

```bash
npm run dev
```

### Step 3: Test Employee Flow

1. Login as an employee
2. Navigate to `/leave`
3. Fill out the leave request form:
   - Select leave type
   - Choose start and end dates
   - Add optional reason
   - Click "Submit Request"
4. View your request in the list below

### Step 4: Test Admin Flow

1. Login as an admin
2. Navigate to `/admin/leave-requests`
3. See all pending leave requests
4. Click **Approve** or **Reject**
5. For rejection, provide a reason

---

## 📊 Features Overview

### Employee Features

| Feature | Description |
|---------|-------------|
| **Request Leave** | Submit new leave requests with date range |
| **Leave Types** | Vacation, Sick Leave, Personal, Unpaid |
| **Business Days** | Automatic calculation of business days |
| **View History** | See all past and current requests |
| **Cancel Pending** | Cancel requests before approval |
| **Status Tracking** | Real-time status updates |

### Admin Features

| Feature | Description |
|---------|-------------|
| **Dashboard Stats** | Total, Pending, Approved, Rejected counts |
| **Filter Requests** | Filter by status |
| **Employee Info** | See who submitted each request |
| **Quick Actions** | Approve/Reject with one click |
| **Rejection Reasons** | Provide feedback when rejecting |
| **Real-time Updates** | Automatic refresh on changes |

---

## 🎨 UI Components

### Leave Request Form
- Clean, modern design
- Date pickers with validation
- Business days calculator
- Leave type selector with 4 options
- Optional reason textarea

### Leave Request List
- Card-based layout
- Color-coded status badges
- Date range display
- Cancel button for pending requests
- Empty state with helpful message

### Admin Dashboard
- Statistics cards with icons
- Filter buttons
- Employee avatars
- Approve/Reject buttons
- Rejection dialog with reason input

---

## 🔐 Security

### Row Level Security (RLS)

✅ **Employees can**:
- View only their own leave requests
- Create their own leave requests
- Update only their pending requests
- Delete only their pending requests

✅ **Admins can**:
- View all leave requests in their company
- Approve/reject any request in their company
- Cannot see requests from other companies

---

## 🔄 Real-time Updates

Both employee and admin pages listen for updates:

```typescript
window.addEventListener('leave-request-updated', handleUpdate)
```

When a leave request is:
- Submitted by employee → Admin sees it immediately
- Approved/Rejected by admin → Employee sees update immediately

---

## 📱 Responsive Design

All pages are fully responsive:
- ✅ Mobile-friendly forms
- ✅ Tablet-optimized layouts
- ✅ Desktop multi-column grids

---

## 🎯 Next Steps

### Optional Enhancements

1. **Email Notifications**
   - Notify admin when employee submits request
   - Notify employee when request is approved/rejected

2. **Leave Balance**
   - Track remaining vacation days
   - Show balance in the form

3. **Calendar Integration**
   - Show leave requests in the calendar view
   - Visual date picker

4. **Bulk Actions**
   - Approve multiple requests at once
   - Export leave reports

5. **Leave Policies**
   - Configure company leave policies
   - Automatic validation against policies

---

## 🐛 Troubleshooting

### Issue: "Table doesn't exist"
**Solution**: Run the SQL script in Supabase SQL Editor

### Issue: "Permission denied"
**Solution**: Check RLS policies are created correctly

### Issue: "Can't see leave requests"
**Solution**: Verify both users have the same `company_id`

### Issue: TypeScript errors
**Solution**: Restart your IDE or run `npm run dev` again

---

## 📝 Database Schema

```sql
leave_requests
├── id (UUID, Primary Key)
├── user_id (UUID, Foreign Key → auth.users)
├── company_id (UUID)
├── leave_type (VARCHAR: vacation, sick, personal, unpaid)
├── start_date (DATE)
├── end_date (DATE)
├── total_days (DECIMAL)
├── reason (TEXT, Optional)
├── status (VARCHAR: pending, approved, rejected)
├── approved_by (UUID, Foreign Key → auth.users)
├── approved_at (TIMESTAMP)
├── rejection_reason (TEXT, Optional)
├── created_at (TIMESTAMP)
└── updated_at (TIMESTAMP)
```

---

## ✨ Summary

You now have a complete leave management system with:

✅ Employee leave request submission
✅ Admin approval/rejection workflow
✅ Real-time updates
✅ Secure RLS policies
✅ Beautiful, responsive UI
✅ Business days calculation
✅ Status tracking
✅ Rejection reasons

**Employee URL**: `http://localhost:3000/leave`
**Admin URL**: `http://localhost:3000/admin/leave-requests`

🎉 **Ready to use!**
