'use client';

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BarChart3, Users, Package, Workflow, Settings, Activity, DollarSign, ShoppingCart, Brain, Building2 } from 'lucide-react'
import { usePrefetchQueries } from '@/lib/hooks';
import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

const mainNavigation = [
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3, prefetch: null },
  { name: 'CRM', href: '/crm', icon: Users, prefetch: 'crm' },
  { name: 'Sales', href: '/sales', icon: ShoppingCart, prefetch: 'sales' },
  { name: 'Inventory', href: '/inventory', icon: Package, prefetch: 'inventory' },
  { name: 'Finance', href: '/finance', icon: DollarSign, prefetch: 'finance' },
  { name: 'HR', href: '/hr', icon: Users, prefetch: 'hr' },
  { name: 'Forecasting', href: '/forecasting', icon: Brain, prefetch: 'forecasting' },
  { name: 'Workflows', href: '/workflows', icon: Workflow, prefetch: null },
  { name: 'Analytics', href: '/analytics', icon: Activity, prefetch: null },
];

const adminNavigation = [
  { name: 'Connector', href: '/admin/connectors', icon: Settings },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
  { name: 'Logs', href: '/admin/logs', icon: Activity },
];

function NavItem({ item }) {
  const prefetch = usePrefetchQueries();
  const Icon = item.icon;

  const handleMouseEnter = () => {
    if (item.prefetch && prefetch[item.prefetch]) {
      prefetch[item.prefetch]();
    }
  };

  return (
    <Link
      href={item.href}
      onMouseEnter={handleMouseEnter}
      className="group flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      <Icon className="h-5 w-5 group-hover:scale-110 transition-transform" />
      <span className="font-medium">{item.name}</span>
    </Link>
  );
}

export function Sidebar() {
  const [showHubSpot, setShowHubSpot] = useState(false);

  useEffect(() => {
    const checkHubSpot = async () => {
      try {
        const res = await fetch(`${API}/api/v1/hubspot/connections`);
        const json = await res.json();
        const connections = json?.data || json?.connections || [];
        const hasActive = connections.some(c => c.is_active);
        setShowHubSpot(hasActive);
      } catch (e) {
        setShowHubSpot(false);
      }
    };
    checkHubSpot();
    // Re-check every 30s in case connections change
    const interval = setInterval(checkHubSpot, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside className="w-64 bg-card border-r flex flex-col">
      <div className="p-6 border-b">
        <h1 className="text-2xl font-bold">ZettaSynk</h1>
      </div>
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">Main</p>
        {mainNavigation.map((item) => (
          <NavItem key={item.name} item={item} />
        ))}

        {showHubSpot && (
          <>
            <div className="my-3 border-t" />
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">Integrations</p>
            <Link href="/hubspot" className="group flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground">
              <Building2 className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span className="font-medium">HubSpot</span>
            </Link>
          </>
        )}

        <div className="my-3 border-t" />
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">Admin</p>
        {adminNavigation.map((item) => (
          <NavItem key={item.name} item={{ ...item, prefetch: null }} />
        ))}
      </nav>
    </aside>
  );
}

