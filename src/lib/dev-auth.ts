// Development utility to bypass authentication
// WARNING: Only for development use

import { createClient } from './supabase/client';

const DEV_USER = {
  id: 'dev-user-123',
  email: 'dev@example.com',
  firstName: 'Dev',
  lastName: 'User',
  role: 'admin',
};

export async function setupDevAuth() {
  if (process.env.NODE_ENV !== 'development') return;
  
  const supabase = createClient();
  
  // Set a mock session with required properties
  await supabase.auth.setSession({
    access_token: 'dev-token',
    refresh_token: 'dev-refresh-token'
  });
  
  // Update the user data separately
  await supabase.auth.updateUser({
    data: {
      first_name: DEV_USER.firstName,
      last_name: DEV_USER.lastName,
      email: DEV_USER.email
    }
  });
  
  return DEV_USER;
}

export function isDevEnvironment() {
  return process.env.NODE_ENV === 'development';
}
