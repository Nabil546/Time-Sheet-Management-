-- Create leave_requests table if it doesn't exist
CREATE TABLE IF NOT EXISTS leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL,
  leave_type VARCHAR(50) NOT NULL, -- 'sick', 'vacation', 'personal', 'unpaid'
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days DECIMAL(4,1) NOT NULL,
  reason TEXT,
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON leave_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_company_id ON leave_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);

-- Enable Row Level Security
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own leave requests
CREATE POLICY "Users can view own leave requests" ON leave_requests
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own leave requests
CREATE POLICY "Users can create own leave requests" ON leave_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending leave requests
CREATE POLICY "Users can update own pending leave requests" ON leave_requests
  FOR UPDATE USING (auth.uid() = user_id AND status = 'pending');

-- Admins can view all leave requests in their company
CREATE POLICY "Admins can view company leave requests" ON leave_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = leave_requests.company_id
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Admins can update leave requests in their company
CREATE POLICY "Admins can update company leave requests" ON leave_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.company_id = leave_requests.company_id
      AND profiles.role IN ('admin', 'super_admin')
    )
  );

-- Create a function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_leave_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_leave_requests_updated_at_trigger ON leave_requests;
CREATE TRIGGER update_leave_requests_updated_at_trigger
  BEFORE UPDATE ON leave_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_leave_requests_updated_at();
