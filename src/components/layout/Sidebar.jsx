'use client';

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BarChart3, Users, Package, Workflow, Settings, Activity, DollarSign, ShoppingCart, Brain } from 'lucide-react'
import { usePrefetchQueries } from '@/lib/hooks';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3, prefetch: null },
  { name: 'CRM', href: '/crm', icon: Users, prefetch: 'crm' },
  { name: 'Sales', href: '/sales', icon: ShoppingCart, prefetch: 'sales' },
  { name: 'Inventory', href: '/inventory', icon: Package, prefetch: 'inventory' },
  { name: 'Finance', href: '/finance', icon: DollarSign, prefetch: 'finance' },
  { name: 'HR', href: '/hr', icon: Users, prefetch: 'hr' },
  { name: 'Forecasting', href: '/forecasting', icon: Brain, prefetch: 'forecasting' },
  { name: 'Workflows', href: '/workflows', icon: Workflow, prefetch: null },
  { name: 'Analytics', href: '/analytics', icon: Activity, prefetch: null },
  { name: 'Settings', href: '/admin/settings', icon: Settings, prefetch: null },
]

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
  return (
    <aside className="w-64 bg-card border-r flex flex-col">
      <div className="p-6 border-b">
        <h1 className="text-2xl font-bold">ZettaSynk</h1>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => (
          <NavItem key={item.name} item={item} />
        ))}
      </nav>
    </aside>
  );
}

