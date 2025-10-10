'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Building2, 
  Calculator, 
  ShoppingCart, 
  FileText, 
  Users, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';

const erpModules = [
  {
    name: 'Accounting & Finance',
    description: 'General ledger, accounts payable/receivable, financial reporting',
    icon: Calculator,
    status: 'active',
    records: '1,234',
    color: 'text-green-600'
  },
  {
    name: 'Procurement',
    description: 'Purchase orders, vendor management, contract tracking',
    icon: ShoppingCart,
    status: 'active',
    records: '456',
    color: 'text-blue-600'
  },
  {
    name: 'Project Management',
    description: 'Project tracking, resource allocation, milestone management',
    icon: FileText,
    status: 'warning',
    records: '89',
    color: 'text-orange-600'
  },
  {
    name: 'Human Capital',
    description: 'Employee records, payroll, performance management',
    icon: Users,
    status: 'active',
    records: '234',
    color: 'text-purple-600'
  },
  {
    name: 'Sales & Distribution',
    description: 'Order management, customer tracking, sales analytics',
    icon: TrendingUp,
    status: 'active',
    records: '567',
    color: 'text-indigo-600'
  },
  {
    name: 'Manufacturing',
    description: 'Production planning, quality control, inventory management',
    icon: Building2,
    status: 'inactive',
    records: '0',
    color: 'text-gray-600'
  },
];

const statusConfig = {
  active: { variant: 'success', icon: CheckCircle, label: 'Active' },
  warning: { variant: 'warning', icon: AlertCircle, label: 'Warning' },
  inactive: { variant: 'secondary', icon: Clock, label: 'Inactive' },
};

export function ERPDashboard() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">ERP System</h1>
        <p className="text-muted-foreground">
          Enterprise Resource Planning - Integrated business process management
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Modules</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4</div>
            <p className="text-xs text-muted-foreground">
              +1 from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2,580</div>
            <p className="text-xs text-muted-foreground">
              +12% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Integrations</CardTitle>
            <Building2 className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">
              Connected systems
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Data Sync</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">99.9%</div>
            <p className="text-xs text-muted-foreground">
              Uptime this month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ERP Modules Grid */}
      <div>
        <h2 className="text-xl font-semibold mb-4">ERP Modules</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {erpModules.map((module) => {
            const Icon = module.icon;
            const statusInfo = statusConfig[module.status];
            const StatusIcon = statusInfo.icon;

            return (
              <Card key={module.name} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Icon className={`h-8 w-8 ${module.color}`} />
                      <div>
                        <CardTitle className="text-lg">{module.name}</CardTitle>
                      </div>
                    </div>
                    <Badge variant={statusInfo.variant} className="flex items-center gap-1">
                      <StatusIcon className="h-3 w-3" />
                      {statusInfo.label}
                    </Badge>
                  </div>
                  <CardDescription className="mt-2">
                    {module.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold">{module.records}</p>
                      <p className="text-xs text-muted-foreground">Records</p>
                    </div>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent ERP Activities</CardTitle>
          <CardDescription>
            Latest system activities and updates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Financial data sync completed</p>
                <p className="text-xs text-muted-foreground">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Project Management module needs attention</p>
                <p className="text-xs text-muted-foreground">15 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">New procurement orders processed</p>
                <p className="text-xs text-muted-foreground">1 hour ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">HR payroll calculation completed</p>
                <p className="text-xs text-muted-foreground">3 hours ago</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Integration Status */}
      <Card>
        <CardHeader>
          <CardTitle>System Integrations</CardTitle>
          <CardDescription>
            Connected ERP systems and their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { name: 'SAP ECC', status: 'Connected', lastSync: '2 mins ago', color: 'text-green-600' },
              { name: 'Oracle ERP', status: 'Connected', lastSync: '5 mins ago', color: 'text-green-600' },
              { name: 'Microsoft Dynamics', status: 'Syncing', lastSync: 'In progress', color: 'text-blue-600' },
              { name: 'NetSuite', status: 'Connected', lastSync: '1 hour ago', color: 'text-green-600' },
            ].map((integration, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <Building2 className={`h-5 w-5 ${integration.color}`} />
                  <div>
                    <p className="font-medium">{integration.name}</p>
                    <p className="text-xs text-muted-foreground">Last sync: {integration.lastSync}</p>
                  </div>
                </div>
                <Badge variant={integration.status === 'Connected' ? 'success' : 'default'}>
                  {integration.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
