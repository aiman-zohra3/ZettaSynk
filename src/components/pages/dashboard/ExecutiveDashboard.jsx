'use client';

import { KPICards } from './KPICards';
import { RevenueChart } from './RevenueChart';
import { SalesByCategory } from './SalesByCategory';
import { RecentActivities } from './RecentActivities';
import { QuickActions } from './QuickActions';

// Hardcoded data
const kpisData = {
  totalRevenue: 1380000,
  activeCustomers: 245,
  pendingOrders: 23,
  inventoryAlerts: 5,
};

const revenueData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  value: Math.floor(Math.random() * 50000) + 30000
}));

const salesData = [
  { category: 'Software', value: 450000 },
  { category: 'Services', value: 320000 },
  { category: 'Infrastructure', value: 280000 },
  { category: 'Analytics', value: 180000 },
  { category: 'Security', value: 150000 },
];

const activitiesData = [
  { id: 1, type: 'sale', description: 'New sale completed - $25,000', timestamp: '2024-10-10T10:30:00Z', user: 'Alice Johnson' },
  { id: 2, type: 'inventory', description: 'Low stock alert for ESL-001', timestamp: '2024-10-10T09:15:00Z', user: 'System' },
  { id: 3, type: 'customer', description: 'New customer registered - Innovation Labs', timestamp: '2024-10-10T08:45:00Z', user: 'Bob Smith' },
  { id: 4, type: 'anomaly', description: 'Unusual spike in server usage detected', timestamp: '2024-10-10T07:30:00Z', user: 'System' },
];

export function ExecutiveDashboard() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Executive Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your business performance and key metrics
        </p>
      </div>

      {/* KPI Cards */}
      <KPICards data={kpisData} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Revenue Chart - spans 2 columns */}
        <div className="lg:col-span-2">
          <RevenueChart data={revenueData} />
        </div>

        {/* Quick Actions */}
        <div>
          <QuickActions />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sales by Category */}
        <div>
          <SalesByCategory data={salesData} />
        </div>

        {/* Recent Activities */}
        <div>
          <RecentActivities data={activitiesData} />
        </div>
      </div>
    </div>
  );
}
