import { NextResponse } from 'next/server';

export async function GET() {
  // Mock dashboard data
  const dashboardData = {
    kpis: {
      totalRevenue: 1380000,
      activeCustomers: 245,
      pendingOrders: 23,
      inventoryAlerts: 5
    },
    revenueData: Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      value: Math.floor(Math.random() * 50000) + 30000
    })),
    salesData: [
      { category: 'Software', value: 450000 },
      { category: 'Services', value: 320000 },
      { category: 'Infrastructure', value: 280000 },
      { category: 'Analytics', value: 180000 },
      { category: 'Security', value: 150000 }
    ]
  };

  return NextResponse.json(dashboardData);
}
