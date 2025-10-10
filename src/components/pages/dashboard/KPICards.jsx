import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Users, Package, AlertTriangle } from 'lucide-react';
import { formatCurrency, formatNumber } from '@/lib/utils';

const iconMap = {
  revenue: DollarSign,
  customers: Users,
  orders: Package,
  alerts: AlertTriangle,
};

const cardConfigs = [
  {
    key: 'totalRevenue',
    title: 'Total Revenue',
    icon: 'revenue',
    formatter: formatCurrency,
    className: 'text-green-600',
  },
  {
    key: 'activeCustomers',
    title: 'Active Customers',
    icon: 'customers',
    formatter: formatNumber,
    className: 'text-blue-600',
  },
  {
    key: 'pendingOrders',
    title: 'Pending Orders',
    icon: 'orders',
    formatter: formatNumber,
    className: 'text-orange-600',
  },
  {
    key: 'inventoryAlerts',
    title: 'Inventory Alerts',
    icon: 'alerts',
    formatter: formatNumber,
    className: 'text-red-600',
  },
];

export function KPICards({ data }) {
  if (!data) return null;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cardConfigs.map((config) => {
        const Icon = iconMap[config.icon];
        const value = data[config.key];

        return (
          <Card key={config.key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {config.title}
              </CardTitle>
              <Icon className={`h-4 w-4 ${config.className}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{config.formatter(value)}</div>
              <p className="text-xs text-muted-foreground">
                +2.1% from last month
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
