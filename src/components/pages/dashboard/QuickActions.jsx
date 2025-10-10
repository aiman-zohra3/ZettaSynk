import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { 
  MessageSquare, 
  Package, 
  Users, 
  TrendingUp, 
  AlertTriangle,
  Plus
} from 'lucide-react';

const quickActions = [
  {
    title: 'Ask AI Assistant',
    description: 'Get insights from your data',
    icon: MessageSquare,
    href: '/ai-assistant',
    color: 'text-blue-600',
  },
  {
    title: 'Add Product',
    description: 'Manage inventory',
    icon: Package,
    href: '/inventory',
    color: 'text-green-600',
  },
  {
    title: 'View Suppliers',
    description: 'Supplier management',
    icon: Users,
    href: '/suppliers',
    color: 'text-purple-600',
  },
  {
    title: 'Analytics',
    description: 'View detailed analytics',
    icon: TrendingUp,
    href: '/analytics',
    color: 'text-orange-600',
  },
  {
    title: 'Check Anomalies',
    description: 'Review alerts',
    icon: AlertTriangle,
    href: '/anomalies',
    color: 'text-red-600',
  },
];

export function QuickActions() {
  const router = useRouter();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          Frequently used features and shortcuts
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          
          return (
            <Button
              key={action.title}
              variant="ghost"
              className="w-full justify-start h-auto p-3"
              onClick={() => router.push(action.href)}
            >
              <Icon className={`mr-3 h-5 w-5 ${action.color}`} />
              <div className="text-left">
                <div className="font-medium">{action.title}</div>
                <div className="text-xs text-muted-foreground">
                  {action.description}
                </div>
              </div>
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}
