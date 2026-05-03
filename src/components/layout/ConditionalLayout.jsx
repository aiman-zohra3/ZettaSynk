'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { MainLayout } from './MainLayout';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from '@/components/ui/loading';

const AUTH_PAGES   = ['/login', '/signup'];
const PUBLIC_PAGES = ['/', ...AUTH_PAGES];

export function ConditionalLayout({ children }) {
  const pathname = usePathname();
  const router   = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const isPublic = PUBLIC_PAGES.includes(pathname);
    const isAuth   = AUTH_PAGES.includes(pathname);

    if (!user && !isPublic) {
      router.replace('/login');
    } else if (user && isAuth) {
      router.replace('/dashboard');
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (AUTH_PAGES.includes(pathname) || pathname === '/') {
    return <>{children}</>;
  }

  if (user) {
    return <MainLayout>{children}</MainLayout>;
  }

  return null; // redirect in flight
}
