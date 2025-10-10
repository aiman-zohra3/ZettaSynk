'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Workflow, Play, Pause, Settings, Plus, Search, Filter, Clock, CheckCircle, XCircle, AlertCircle, BarChart3, Zap, GitBranch } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

// Mock workflows data
const workflowKPIs = [
  {
    title: "Active Workflows",
    value: "23",
    change: "+3",
    trend: "up",
    icon: Workflow,
    color: "text-blue-600"
  },
  {
    title: "Total Executions",
    value: "1,247",
    change: "+18%",
    trend: "up",
    icon: Play,
    color: "text-green-600"
  },
  {
    title: "Success Rate",
    value: "96.8%",
    change: "+2.1%",
    trend: "up",
    icon: CheckCircle,
    color: "text-green-600"
  },
  {
    title: "Avg Execution Time",
    value: "2.3s",
    change: "-0.5s",
    trend: "down",
    icon: Clock,
    color: "text-purple-600"
  }
];

const workflows = [
  {
    id: "WF-001",
    name: "Order Processing Automation",
    description: "Automatically process new orders and update inventory",
    category: "E-commerce",
    status: "Active",
    trigger: "Order Created",
    lastRun: "2024-01-22T11:30:00Z",
    executions: 145,
    successRate: 98.6,
    avgDuration: 2.1,
    owner: "Sales Team",
    steps: 8,
    enabled: true
  },
  {
    id: "WF-002",
    name: "Customer Onboarding Flow",
    description: "Welcome new customers and setup their accounts",
    category: "CRM",
    status: "Active",
    trigger: "User Registration",
    lastRun: "2024-01-22T10:45:00Z",
    executions: 89,
    successRate: 95.5,
    avgDuration: 4.2,
    owner: "Customer Success",
    steps: 12,
    enabled: true
  },
  {
    id: "WF-003",
    name: "Invoice Generation & Delivery",
    description: "Generate invoices and send to customers automatically",
    category: "Finance",
    status: "Active",
    trigger: "Order Completed",
    lastRun: "2024-01-22T09:15:00Z",
    executions: 203,
    successRate: 99.2,
    avgDuration: 1.8,
    owner: "Finance Team",
    steps: 6,
    enabled: true
  },
  {
    id: "WF-004",
    name: "Inventory Restock Alert",
    description: "Alert when inventory falls below threshold",
    category: "Inventory",
    status: "Paused",
    trigger: "Stock Level Check",
    lastRun: "2024-01-21T18:00:00Z",
    executions: 67,
    successRate: 92.5,
    avgDuration: 0.8,
    owner: "Inventory Team",
    steps: 4,
    enabled: false
  },
  {
    id: "WF-005",
    name: "Employee Approval Process",
    description: "Route employee requests through approval hierarchy",
    category: "HR",
    status: "Active",
    trigger: "Request Submitted",
    lastRun: "2024-01-22T08:30:00Z",
    executions: 34,
    successRate: 88.2,
    avgDuration: 12.5,
    owner: "HR Team",
    steps: 15,
    enabled: true
  }
];

const executionData = [
  { day: 'Mon', executions: 145, success: 140, failed: 5 },
  { day: 'Tue', executions: 167, success: 162, failed: 5 },
  { day: 'Wed', executions: 189, success: 181, failed: 8 },
  { day: 'Thu', executions: 156, success: 149, failed: 7 },
  { day: 'Fri', executions: 203, success: 198, failed: 5 },
  { day: 'Sat', executions: 89, success: 86, failed: 3 },
  { day: 'Sun', executions: 67, success: 64, failed: 3 }
];

const categoryData = [
  { name: 'E-commerce', count: 8, color: '#8884d8' },
  { name: 'CRM', count: 6, color: '#82ca9d' },
  { name: 'Finance', count: 4, color: '#ffc658' },
  { name: 'HR', count: 3, color: '#ff7300' },
  { name: 'Marketing', count: 2, color: '#0088fe' }
];

export default function WorkflowsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const categories = ['All', ...new Set(workflows.map(workflow => workflow.category))];
  const statuses = ['All', ...new Set(workflows.map(workflow => workflow.status))];
  
  const filteredWorkflows = workflows.filter(workflow => {
    const matchesSearch = workflow.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         workflow.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || workflow.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || workflow.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'Paused':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Paused</Badge>;
      case 'Draft':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Draft</Badge>;
      case 'Error':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Error</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Never';
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workflow Automation</h1>
          <p className="text-muted-foreground">
            Design, manage, and monitor automated business workflows
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Workflow
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {workflowKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className={`text-xs ${kpi.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.change} from last week
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Execution Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Execution Overview</CardTitle>
            <CardDescription>Daily workflow executions and success rates</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={executionData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="success" fill="#82ca9d" name="Successful" />
                <Bar dataKey="failed" fill="#ff7300" name="Failed" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workflows by Category</CardTitle>
            <CardDescription>Distribution of workflows across categories</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                  label={({ name, count }) => `${name} (${count})`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Workflows Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>All Workflows</CardTitle>
              <CardDescription>Manage and monitor all automated workflows</CardDescription>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search workflows..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {statuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Workflow</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Executions</TableHead>
                <TableHead>Success Rate</TableHead>
                <TableHead>Last Run</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredWorkflows.map((workflow) => (
                <TableRow key={workflow.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{workflow.name}</div>
                      <div className="text-sm text-muted-foreground">{workflow.description}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {workflow.steps} steps • Owner: {workflow.owner}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{workflow.category}</TableCell>
                  <TableCell>{workflow.trigger}</TableCell>
                  <TableCell className="text-center">{workflow.executions}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full" 
                          style={{ width: `${workflow.successRate}%` }}
                        ></div>
                      </div>
                      <span className="text-sm">{workflow.successRate}%</span>
                    </div>
                  </TableCell>
                  <TableCell>{formatTimeAgo(workflow.lastRun)}</TableCell>
                  <TableCell>{getStatusBadge(workflow.status)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        {workflow.enabled ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      </Button>
                      <Button size="sm" variant="outline">
                        <Settings className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
