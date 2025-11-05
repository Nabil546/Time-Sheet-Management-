-- Get or create Creospan company ID

-- First, check if Creospan company exists
SELECT id, name, domain, created_at 
FROM companies 
WHERE name ILIKE '%creospan%' OR domain ILIKE '%creospan%';

-- If it doesn't exist, create it
-- INSERT INTO companies (name, domain) 
-- VALUES ('Creospan', 'creospan.com')
-- RETURNING id, name, domain;

-- If you want to see all companies
SELECT id, name, domain, created_at 
FROM companies 
ORDER BY created_at DESC;
