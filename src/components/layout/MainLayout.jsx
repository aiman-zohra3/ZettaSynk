'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  BarChart3, 
  Users, 
  Package, 
  MessageSquare, 
  TrendingUp, 
  Search, 
  AlertTriangle,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  User,
  DollarSign,
  UserCheck,
  Building2,
  Database,
  Settings,
  Shield,
  Activity
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { authService } from '@/data/services/mockApi';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3, category: 'main' },
  { name: 'AI Assistant', href: '/ai-assistant', icon: MessageSquare, category: 'main' },
  { name: 'Inventory', href: '/inventory', icon: Package, category: 'main' },
  { name: 'Suppliers', href: '/suppliers', icon: Users, category: 'main' },
  { name: 'Analytics', href: '/analytics', icon: TrendingUp, category: 'main' },
  { name: 'ERP System', href: '/erp', icon: Database, category: 'modules' },
  { name: 'Finance', href: '/finance', icon: DollarSign, category: 'modules' },
  { name: 'HR', href: '/hr', icon: UserCheck, category: 'modules' },
  { name: 'CRM', href: '/crm', icon: Building2, category: 'modules' },
  { name: 'Anomalies', href: '/anomalies', icon: AlertTriangle, category: 'monitoring' },
  { name: 'Workflows', href: '/workflows', icon: Activity, category: 'automation' },
];

const adminNavigation = [
  { name: 'Connectors', href: '/admin/connectors', icon: Settings },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Settings', href: '/admin/settings', icon: Shield },
  { name: 'Logs', href: '/admin/logs', icon: Activity },
];

export function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await authService.logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const groupedNavigation = navigation.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {});

  // Prevent page scroll when mobile sidebar is open
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          role="button"
          aria-label="Close sidebar"
          tabIndex={0}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          onKeyDown={(e) => e.key === 'Escape' && setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-50 w-64 bg-white !bg-opacity-100 lg:bg-card text-gray-900 lg:text-card-foreground border-r border-gray-200 lg:border-border shadow-xl transform transition-transform duration-300 ease-in-out lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 lg:border-border bg-white lg:bg-transparent">
            <h1 className="text-xl font-bold text-gray-900 lg:text-card-foreground">ZettaSynk</h1>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto bg-white lg:bg-transparent">
            {/* Main Navigation */}
            <div>
              <h3 className="text-xs font-semibold text-gray-600 lg:text-muted-foreground uppercase tracking-wide mb-3">
                Main
              </h3>
              <div className="space-y-1">
                {groupedNavigation.main?.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        router.push(item.href);
                        setSidebarOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-gray-700 lg:text-muted-foreground hover:bg-gray-100 lg:hover:bg-accent hover:text-gray-900 lg:hover:text-accent-foreground'
                      )}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modules */}
            <div>
              <h3 className="text-xs font-semibold text-gray-600 lg:text-muted-foreground uppercase tracking-wide mb-3">
                Modules
              </h3>
              <div className="space-y-1">
                {groupedNavigation.modules?.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        router.push(item.href);
                        setSidebarOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-gray-700 lg:text-muted-foreground hover:bg-gray-100 lg:hover:bg-accent hover:text-gray-900 lg:hover:text-accent-foreground'
                      )}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Monitoring & Automation */}
            <div>
              <h3 className="text-xs font-semibold text-gray-600 lg:text-muted-foreground uppercase tracking-wide mb-3">
                Monitoring
              </h3>
              <div className="space-y-1">
                {[...groupedNavigation.monitoring || [], ...groupedNavigation.automation || []].map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        router.push(item.href);
                        setSidebarOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-gray-700 lg:text-muted-foreground hover:bg-gray-100 lg:hover:bg-accent hover:text-gray-900 lg:hover:text-accent-foreground'
                      )}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Admin */}
            <div>
              <h3 className="text-xs font-semibold text-gray-600 lg:text-muted-foreground uppercase tracking-wide mb-3">
                Admin
              </h3>
              <div className="space-y-1">
                {adminNavigation.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        router.push(item.href);
                        setSidebarOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-gray-700 lg:text-muted-foreground hover:bg-gray-100 lg:hover:bg-accent hover:text-gray-900 lg:hover:text-accent-foreground'
                      )}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-gray-200 lg:border-border bg-white lg:bg-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 lg:text-card-foreground truncate">John Doe</p>
                  <p className="text-xs text-gray-600 lg:text-muted-foreground">Admin</p>
                </div>
              </div>
              <div className="flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleTheme}
                  className="h-8 w-8"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="h-8 w-8"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
  <div className={cn('lg:ml-64', sidebarOpen ? 'pointer-events-none' : '')}>
        {/* Header */}
        <header className="bg-card text-card-foreground border-b border-border">
          <div className="flex items-center justify-between h-16 px-6">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            
            <div className="flex-1">
              <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-card-foreground truncate">
                {[...navigation, ...adminNavigation].find(item => item.href === pathname)?.name || 'Dashboard'}
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Quick actions could go here */}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6 bg-background text-foreground min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
}
