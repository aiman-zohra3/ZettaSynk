import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BarChart3, Users, Package, Workflow, Settings, Activity } from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3 },
  { name: 'CRM', href: '/crm', icon: Users },
  { name: 'Inventory', href: '/inventory', icon: Package },
  { name: 'Workflows', href: '/workflows', icon: Workflow },
  { name: 'Analytics', href: '/analytics', icon: Activity },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
]

export function Sidebar() {
  return (
    <aside className="w-64 bg-card border-r flex flex-col">
      <div className="p-6 border-b">
        <h1 className="text-2xl font-bold">ZettaSynk</h1>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => (
          <Link href={item.href} key={item.name} className="group flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground">
            <item.icon className="h-5 w-5 group-hover:scale-110 transition-transform" />
            <span className="font-medium">{item.name}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}

