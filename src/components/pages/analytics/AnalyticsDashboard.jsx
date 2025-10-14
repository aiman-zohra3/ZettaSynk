'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { TrendingUp, BarChart3, Target, Zap, Users, DollarSign, ShoppingCart, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Mock analytics data
const analyticsKPIs = [
  {
    title: "Revenue Growth",
    value: "+23.5%",
    change: "+4.2%",
    trend: "up",
    icon: TrendingUp,
    color: "text-green-600"
  },
  {
    title: "Customer Acquisition",
    value: "1,247",
    change: "+18%",
    trend: "up",
    icon: Users,
    color: "text-blue-600"
  },
  {
    title: "Conversion Rate",
    value: "3.24%",
    change: "+0.8%",
    trend: "up",
    icon: Target,
    color: "text-purple-600"
  },
  {
    title: "Avg Order Value",
    value: "$156.78",
    change: "+12.3%",
    trend: "up",
    icon: DollarSign,
    color: "text-orange-600"
  }
];

const revenueData = [
  { month: 'Jan', revenue: 45000, target: 50000, growth: 12 },
  { month: 'Feb', revenue: 52000, target: 55000, growth: 15 },
  { month: 'Mar', revenue: 48000, target: 52000, growth: 8 },
  { month: 'Apr', revenue: 61000, target: 58000, growth: 22 },
  { month: 'May', revenue: 55000, target: 60000, growth: 18 },
  { month: 'Jun', revenue: 67000, target: 65000, growth: 25 },
  { month: 'Jul', revenue: 72000, target: 70000, growth: 28 },
  { month: 'Aug', revenue: 69000, target: 68000, growth: 24 },
  { month: 'Sep', revenue: 74000, target: 72000, growth: 30 },
  { month: 'Oct', revenue: 78000, target: 75000, growth: 32 },
  { month: 'Nov', revenue: 82000, target: 80000, growth: 35 },
  { month: 'Dec', revenue: 89000, target: 85000, growth: 38 }
];

const customerData = [
  { week: 'W1', new: 120, returning: 180, churn: 15 },
  { week: 'W2', new: 135, returning: 195, churn: 12 },
  { week: 'W3', new: 145, returning: 210, churn: 18 },
  { week: 'W4', new: 160, returning: 225, churn: 10 },
  { week: 'W5', new: 155, returning: 240, churn: 14 },
  { week: 'W6', new: 170, returning: 255, churn: 11 }
];

const channelData = [
  { name: 'Organic Search', value: 35, color: '#8884d8' },
  { name: 'Paid Ads', value: 28, color: '#82ca9d' },
  { name: 'Social Media', value: 20, color: '#ffc658' },
  { name: 'Email', value: 12, color: '#ff7300' },
  { name: 'Direct', value: 5, color: '#0088fe' }
];

const productPerformance = [
  { name: 'MacBook Pro', sales: 145, revenue: 289500, margin: 22, trend: 'up' },
  { name: 'Office Chair', sales: 89, revenue: 26700, margin: 35, trend: 'up' },
  { name: 'Standing Desk', sales: 67, revenue: 40200, margin: 28, trend: 'down' },
  { name: 'Monitor 4K', sales: 234, revenue: 140400, margin: 18, trend: 'up' },
  { name: 'Keyboard', sales: 312, revenue: 24960, margin: 42, trend: 'up' }
];

const forecastData = [
  { month: 'Jan', actual: 45000, forecast: 47000, confidence: 85 },
  { month: 'Feb', actual: 52000, forecast: 54000, confidence: 88 },
  { month: 'Mar', actual: 48000, forecast: 51000, confidence: 82 },
  { month: 'Apr', actual: 61000, forecast: 58000, confidence: 90 },
  { month: 'May', actual: 55000, forecast: 57000, confidence: 87 },
  { month: 'Jun', actual: null, forecast: 62000, confidence: 78 },
  { month: 'Jul', actual: null, forecast: 68000, confidence: 75 },
  { month: 'Aug', actual: null, forecast: 71000, confidence: 73 }
];

export default function AnalyticsDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState('Last 30 Days');
  const periods = ['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'Last Year'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Business Analytics</h1>
          <p className="text-muted-foreground">
            Advanced analytics and business intelligence insights
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-border rounded-md bg-background text-foreground"
          >
            {periods.map(period => (
              <option key={period} value={period}>{period}</option>
            ))}
          </select>
          <Button variant="outline">Export Report</Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {analyticsKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className={`text-xs ${kpi.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.change} from last period
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Target</CardTitle>
            <CardDescription>Monthly revenue performance against targets</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" className="text-muted-foreground" />
                <YAxis className="text-muted-foreground" />
                <Tooltip 
                  formatter={(value) => [`$${value.toLocaleString()}`, '']}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--card-foreground))'
                  }}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" name="Revenue" />
                <Bar dataKey="target" fill="hsl(var(--muted))" name="Target" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Acquisition</CardTitle>
            <CardDescription>New vs returning customers over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={customerData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="week" className="text-muted-foreground" />
                <YAxis className="text-muted-foreground" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--card-foreground))'
                  }}
                />
                <Area type="monotone" dataKey="new" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.6} name="New Customers" />
                <Area type="monotone" dataKey="returning" stackId="2" stroke="hsl(var(--secondary))" fill="hsl(var(--secondary))" fillOpacity={0.6} name="Returning Customers" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Traffic Sources & Forecast */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Traffic Sources</CardTitle>
            <CardDescription>Customer acquisition channels breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={channelData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="hsl(var(--primary))"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelStyle={{ fill: 'hsl(var(--foreground))' }}
                >
                  {channelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--card-foreground))'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Forecast</CardTitle>
            <CardDescription>Predictive revenue analysis with confidence intervals</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" className="text-muted-foreground" />
                <YAxis className="text-muted-foreground" />
                <Tooltip 
                  formatter={(value) => [`$${value?.toLocaleString()}`, '']}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--card-foreground))'
                  }}
                />
                <Line type="monotone" dataKey="actual" stroke="hsl(var(--primary))" strokeWidth={2} name="Actual" />
                <Line type="monotone" dataKey="forecast" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" strokeWidth={2} name="Forecast" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Product Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Product Performance Analysis</CardTitle>
          <CardDescription>Top performing products by sales and revenue</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {productPerformance.map((product, index) => (
              <div key={index} className="flex items-center justify-between p-4 border border-border rounded-lg bg-card">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{product.name}</h3>
                    <Badge variant={product.trend === 'up' ? 'default' : 'secondary'}>
                      {product.trend === 'up' ? '↗️' : '↘️'} {product.trend}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {product.sales} units sold • ${product.revenue.toLocaleString()} revenue
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{product.margin}%</div>
                  <div className="text-sm text-muted-foreground">Margin</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Insights & Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-yellow-500" />
            AI-Powered Insights
          </CardTitle>
          <CardDescription>Automated business intelligence recommendations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-400 rounded">
              <h4 className="font-semibold text-green-800 dark:text-green-400">Revenue Opportunity</h4>
              <p className="text-sm text-green-700 dark:text-green-300">
                Customer acquisition cost has decreased by 15% while lifetime value increased by 23%. 
                Consider increasing marketing spend by 20% to capitalize on this efficiency.
              </p>
            </div>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400 rounded">
              <h4 className="font-semibold text-blue-800 dark:text-blue-400">Product Optimization</h4>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                MacBook Pro shows 22% margin with high demand. Consider bundling with accessories 
                to increase average order value by an estimated $45 per transaction.
              </p>
            </div>
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 rounded">
              <h4 className="font-semibold text-yellow-800 dark:text-yellow-400">Seasonal Trend Alert</h4>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                Historical data suggests 35% revenue spike in Q4. Prepare inventory levels 
                and consider pre-season promotional campaigns starting in September.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
