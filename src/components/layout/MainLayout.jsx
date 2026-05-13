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
  Activity,
  ShoppingCart,
  Zap,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/roles';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

const ALL_NAVIGATION = [
    { name: 'Dashboard', href: '/dashboard', icon: BarChart3, category: 'main', permission: 'dashboard' },
    { name: 'Sales', href: '/sales', icon: ShoppingCart, category: 'main', permission: 'sales' },
    { name: 'Inventory', href: '/inventory', icon: Package, category: 'main', permission: 'inventory' },
    { name: 'Workflows', href: '/workflows', icon: Zap, category: 'main', permission: 'workflows' },
    { name: 'Forecasting', href: '/forecasting', icon: TrendingUp, category: 'main', permission: 'forecasting' },
    { name: 'Finance', href: '/finance', icon: DollarSign, category: 'main', permission: 'finance' },
    { name: 'HR', href: '/hr', icon: UserCheck, category: 'main', permission: 'hr' },
    { name: 'Analytics', href: '/analytics', icon: BarChart3, category: 'main', permission: 'analytics' },
];

const ALL_ADMIN_NAVIGATION = [
  { name: 'Connector', href: '/admin/connectors', icon: Settings, permission: 'connector' },
  { name: 'Users', href: '/admin/users', icon: Users, permission: 'users' },
  { name: 'Settings', href: '/admin/settings', icon: Shield, permission: 'settings' },
  { name: 'Logs', href: '/admin/logs', icon: Activity, permission: 'logs' },
];

export function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hubSpotConnected, setHubSpotConnected] = useState(null);
  const [odooConnected, setOdooConnected] = useState(null);
  const [crmExpanded, setCrmExpanded] = useState(true);
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { profile, signOut, can } = useAuth();

  // Check HubSpot connection status
  useEffect(() => {
    let mounted = true;
    const checkHubSpot = async () => {
      try {
        const res = await fetch(`${API}/api/v1/hubspot/connections`);
        const json = await res.json();
        const connections = json?.data || json?.connections || [];
        if (mounted) setHubSpotConnected(connections.some(c => c.is_active));
      } catch (e) {
        console.warn('HubSpot connection check failed:', e);
        if (mounted) setHubSpotConnected(false);
      }
    };
    checkHubSpot();
    const interval = setInterval(checkHubSpot, 30000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  // Check Odoo connection status
  useEffect(() => {
    let mounted = true;
    const checkOdoo = async () => {
      try {
        const res = await fetch(`${API}/api/v1/odoo/connections`);
        const json = await res.json();
        const connections = json?.data || json?.connections || [];
        if (mounted) setOdooConnected(connections.some(c => c.is_active));
      } catch (e) {
        console.warn('Odoo connection check failed:', e);
        if (mounted) setOdooConnected(false);
      }
    };
    checkOdoo();
    const interval = setInterval(checkOdoo, 30000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  // Auto-expand CRM section if both are connected
  useEffect(() => {
    if (hubSpotConnected === true && odooConnected === true) {
      setCrmExpanded(true);
    }
  }, [hubSpotConnected, odooConnected]);

  // Build dynamic navigation based on permissions
  const buildNavigation = () => {
    const nav = [];
    const hasOdooPerm = can('crm');
    const hasHubSpotPerm = can('hubspot');
    const hasBoth = hasOdooPerm && hasHubSpotPerm;

    // Add non-CRM items
    for (const item of ALL_NAVIGATION) {
      if (can(item.permission)) {
        nav.push(item);
      }
    }

    // Insert CRM at the right position (after Dashboard)
    const dashboardIndex = nav.findIndex(i => i.name === 'Dashboard');
    const insertIndex = dashboardIndex >= 0 ? dashboardIndex + 1 : 0;

    if (hasBoth) {
      // Both permissions: show CRM as parent with sub-items
      nav.splice(insertIndex, 0, {
        name: 'CRM',
        icon: Building2,
        category: 'main',
        isParent: true,
        children: [
          { name: 'Odoo CRM', href: '/crm', icon: Building2, permission: 'crm' },
          { name: 'HubSpot CRM', href: '/hubspot', icon: Database, permission: 'hubspot' },
          { name: 'CRM Analytics', href: '/crm-analytics', icon: BarChart3, permission: 'analytics' },
        ],
      });
    } else if (hasOdooPerm) {
      // Only Odoo permission: show Odoo CRM directly
      nav.splice(insertIndex, 0, {
        name: 'Odoo CRM',
        href: '/crm',
        icon: Building2,
        category: 'main',
        permission: 'crm',
      });
    } else if (hasHubSpotPerm) {
      // Only HubSpot permission: show HubSpot CRM directly
      nav.splice(insertIndex, 0, {
        name: 'HubSpot CRM',
        href: '/hubspot',
        icon: Database,
        category: 'main',
        permission: 'hubspot',
      });
    }

    return nav;
  };

  const navigation = buildNavigation();
  const adminNavigation = ALL_ADMIN_NAVIGATION.filter(item => can(item.permission));

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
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

  // Render a navigation item (handles both regular and parent items)
  const renderNavItem = (item) => {
    if (item.isParent) {
      const Icon = item.icon;
      const isAnyChildActive = item.children.some(child => 
        pathname === child.href || pathname.startsWith(child.href + '/')
      );

      return (
        <div key={item.name}>
          <button
            onClick={() => setCrmExpanded(!crmExpanded)}
            className={cn(
              'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
              isAnyChildActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            )}
          >
            <Icon className="mr-3 h-5 w-5" />
            {item.name}
            <span className="ml-auto">
              {crmExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </span>
          </button>
          {crmExpanded && (
            <div className="ml-4 mt-1 space-y-1 border-l border-border pl-3">
              {item.children.map((child) => {
                const ChildIcon = child.icon;
                const isChildActive = pathname === child.href || pathname.startsWith(child.href + '/');
                return (
                  <button
                    key={child.name}
                    onClick={() => {
                      router.push(child.href);
                      setSidebarOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center px-3 py-1.5 text-sm rounded-md transition-colors',
                      isChildActive
                        ? 'bg-primary/20 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    )}
                  >
                    <ChildIcon className="mr-2 h-4 w-4" />
                    {child.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // Regular item
    const Icon = item.icon;
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
    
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
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
        )}
      >
        <Icon className="mr-3 h-5 w-5" />
        {item.name}
      </button>
    );
  };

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
        'fixed inset-y-0 left-0 z-50 w-64 bg-card text-card-foreground border-r border-border shadow-xl transform transition-transform duration-300 ease-in-out lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-border">
            <Image
              src={theme === 'dark' ? '/logos/logo-dark.svg' : '/logos/logo-light.svg'}
              alt="ZettaSynk"
              width={200}
              height={76}
              priority
              className="object-contain"
            />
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
          <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">

            {/* ── AI Assistant — prominent hero button ── */}
            {can('ai_assistant') && (() => {
              const isActive = pathname === '/ai-assistant' || pathname.startsWith('/ai-assistant/');
              return (
                <button
                  onClick={() => { router.push('/ai-assistant'); setSidebarOpen(false); }}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-1.5 rounded-xl font-semibold text-sm transition-all',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                      : 'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20'
                  )}
                >
                  <span className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-lg shrink-0',
                    isActive ? 'bg-primary-foreground/20' : 'bg-primary/15'
                  )}>
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <span>AI Assistant</span>
                  {!isActive && (
                    <span className="ml-auto text-[10px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">
                      NEW
                    </span>
                  )}
                </button>
              );
            })()}

            {/* Main Navigation */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Main
              </h3>
              <div className="space-y-1">
                {groupedNavigation.main?.map((item) => renderNavItem(item))}
              </div>
            </div>

            {/* Integrations */}
            {groupedNavigation.integrations?.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                  Integrations
                </h3>
                <div className="space-y-1">
                  {groupedNavigation.integrations.map((item) => renderNavItem(item))}
                </div>
              </div>
            )}

            {/* Admin */}
            {adminNavigation.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                  Admin
                </h3>
                <div className="space-y-1">
                  {adminNavigation.map((item) => renderNavItem(item))}
                </div>
              </div>
            )}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-card-foreground truncate">{profile?.full_name || 'User'}</p>
                  <p className="text-xs text-muted-foreground">{ROLE_LABELS[profile?.role] || profile?.role || 'Viewer'}</p>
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
        {/* Mobile menu button - now in main content area */}
        <div className="lg:hidden fixed top-4 right-4 z-30">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        {/* Page content */}
        <main className="p-6 bg-background text-foreground min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
}
