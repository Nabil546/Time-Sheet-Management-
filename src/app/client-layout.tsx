'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setupDevAuth } from '@/lib/dev-auth';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    async function initAuth() {
      if (process.env.NODE_ENV === 'development') {
        try {
          await setupDevAuth();
          // Only redirect if we're not already on the dashboard
          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/dashboard')) {
            router.replace('/dashboard');
          }
        } catch (error) {
          console.error('Error initializing development auth:', error);
        }
      }
    }
    
    initAuth();
  }, [router]);

  return <>{children}</>;
}
