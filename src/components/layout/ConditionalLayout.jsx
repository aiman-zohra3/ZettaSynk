'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MainLayout } from './MainLayout';
import { authService } from '@/data/services/mockApi';
import { LoadingSpinner } from '@/components/ui/loading';

const authPages = ['/login', '/signup'];
const publicPages = ['/', ...authPages];

export function ConditionalLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const user = authService.getCurrentUser();
      setIsAuthenticated(!!user);
      setIsLoading(false);

      // Redirect to login if not authenticated and not on a public page
      if (!user && !publicPages.includes(pathname)) {
        router.push('/login');
        return;
      }

      // Redirect to dashboard if authenticated and on auth pages
      if (user && authPages.includes(pathname)) {
        router.push('/dashboard');
        return;
      }
    };

    checkAuth();
  }, [pathname, router]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't show sidebar on auth pages or root page
  if (authPages.includes(pathname) || pathname === '/') {
    return <>{children}</>;
  }
  
  // Show sidebar on all other pages (protected pages)
  if (isAuthenticated) {
    return <MainLayout>{children}</MainLayout>;
  }

  // Fallback - should not reach here due to redirect above
  return <>{children}</>;
}
