-- Insert sample company
INSERT INTO public.companies (id, name, domain) 
VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Acme Corporation', 'acme.com')
ON CONFLICT (domain) DO NOTHING;

-- Insert sample holidays for 2024
INSERT INTO public.holidays (company_id, name, date, type, color) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'New Year''s Day', '2024-01-01', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Martin Luther King Jr. Day', '2024-01-15', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Presidents Day', '2024-02-19', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Memorial Day', '2024-05-27', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Independence Day', '2024-07-04', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Labor Day', '2024-09-02', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Columbus Day', '2024-10-14', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Veterans Day', '2024-11-11', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Thanksgiving', '2024-11-28', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Christmas Day', '2024-12-25', 'holiday', '#ef4444'),
('550e8400-e29b-41d4-a716-446655440000', 'Company Training Day', '2024-03-15', 'training', '#3b82f6'),
('550e8400-e29b-41d4-a716-446655440000', 'Annual Company Picnic', '2024-06-15', 'company_event', '#10b981')
ON CONFLICT DO NOTHING;
