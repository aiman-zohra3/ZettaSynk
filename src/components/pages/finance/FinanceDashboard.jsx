'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { DollarSign, TrendingUp, CreditCard, Receipt, ArrowUp, ArrowDown, Plus, Search, Filter, FileText, Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

// Mock finance data
const financeKPIs = [
  {
    title: "Total Revenue",
    value: "$2,847,290",
    change: "+12.5%",
    trend: "up",
    icon: DollarSign,
    color: "text-green-600"
  },
  {
    title: "Total Expenses",
    value: "$1,234,567",
    change: "+8.2%",
    trend: "up",
    icon: CreditCard,
    color: "text-red-600"
  },
  {
    title: "Net Profit",
    value: "$1,612,723",
    change: "+18.7%",
    trend: "up",
    icon: TrendingUp,
    color: "text-green-600"
  },
  {
    title: "Cash Flow",
    value: "$892,345",
    change: "-3.2%",
    trend: "down",
    icon: Receipt,
    color: "text-orange-600"
  }
];

const revenueData = [
  { month: 'Jan', revenue: 245000, expenses: 180000, profit: 65000 },
  { month: 'Feb', revenue: 260000, expenses: 185000, profit: 75000 },
  { month: 'Mar', revenue: 235000, expenses: 175000, profit: 60000 },
  { month: 'Apr', revenue: 285000, expenses: 195000, profit: 90000 },
  { month: 'May', revenue: 270000, expenses: 190000, profit: 80000 },
  { month: 'Jun', revenue: 295000, expenses: 200000, profit: 95000 }
];

const expenseBreakdown = [
  { category: 'Salaries', amount: 450000, percentage: 36.5, color: '#8884d8' },
  { category: 'Operations', amount: 280000, percentage: 22.7, color: '#82ca9d' },
  { category: 'Marketing', amount: 180000, percentage: 14.6, color: '#ffc658' },
  { category: 'Technology', amount: 150000, percentage: 12.2, color: '#ff7300' },
  { category: 'Rent & Utilities', amount: 120000, percentage: 9.7, color: '#0088fe' },
  { category: 'Other', amount: 54567, percentage: 4.4, color: '#00c49f' }
];

const transactions = [
  {
    id: "TXN-001",
    date: "2024-01-22",
    description: "Apple Inc - Equipment Purchase",
    category: "Technology",
    amount: -125000,
    type: "expense",
    status: "completed",
    reference: "PO-2024-001"
  },
  {
    id: "TXN-002",
    date: "2024-01-22",
    description: "Client Payment - ABC Corp",
    category: "Revenue",
    amount: 45000,
    type: "income",
    status: "completed",
    reference: "INV-2024-156"
  },
  {
    id: "TXN-003",
    date: "2024-01-21",
    description: "Office Rent - January",
    category: "Rent & Utilities",
    amount: -12000,
    type: "expense",
    status: "completed",
    reference: "RENT-JAN-2024"
  },
  {
    id: "TXN-004",
    date: "2024-01-21",
    description: "Marketing Campaign - Google Ads",
    category: "Marketing",
    amount: -8500,
    type: "expense",
    status: "pending",
    reference: "MKT-GA-001"
  },
  {
    id: "TXN-005",
    date: "2024-01-20",
    description: "Salary Payment - Development Team",
    category: "Salaries",
    amount: -35000,
    type: "expense",
    status: "completed",
    reference: "PAY-DEV-JAN"
  },
  {
    id: "TXN-006",
    date: "2024-01-20",
    description: "Service Revenue - XYZ Ltd",
    category: "Revenue",
    amount: 28000,
    type: "income",
    status: "completed",
    reference: "INV-2024-157"
  }
];

const budgetItems = [
  { category: 'Salaries', budgeted: 50000, actual: 48500, variance: -1500, status: 'under' },
  { category: 'Operations', budgeted: 25000, actual: 27800, variance: 2800, status: 'over' },
  { category: 'Marketing', budgeted: 15000, actual: 14200, variance: -800, status: 'under' },
  { category: 'Technology', budgeted: 12000, actual: 15600, variance: 3600, status: 'over' },
  { category: 'Rent & Utilities', budgeted: 10000, actual: 10000, variance: 0, status: 'on-track' }
];

export default function FinanceDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedType, setSelectedType] = useState('All');

  const categories = ['All', ...new Set(transactions.map(t => t.category))];
  const types = ['All', 'income', 'expense'];
  
  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.reference.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || transaction.category === selectedCategory;
    const matchesType = selectedType === 'All' || transaction.type === selectedType;
    return matchesSearch && matchesCategory && matchesType;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Completed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Pending</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getBudgetStatus = (status) => {
    switch (status) {
      case 'under':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Under Budget</Badge>;
      case 'over':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Over Budget</Badge>;
      case 'on-track':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">On Track</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Finance Management</h1>
          <p className="text-muted-foreground">
            Financial reporting, accounting, and budget management
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {financeKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className={`text-xs flex items-center ${kpi.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.trend === 'up' ? <ArrowUp className="h-3 w-3 mr-1" /> : <ArrowDown className="h-3 w-3 mr-1" />}
                {kpi.change} from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue & Expense Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Expenses</CardTitle>
            <CardDescription>Monthly financial performance overview</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, '']} />
                <Bar dataKey="revenue" fill="#8884d8" name="Revenue" />
                <Bar dataKey="expenses" fill="#ff7300" name="Expenses" />
                <Bar dataKey="profit" fill="#82ca9d" name="Profit" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expense Breakdown</CardTitle>
            <CardDescription>Current month expense distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={expenseBreakdown}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="amount"
                  label={({ category, percentage }) => `${category} ${percentage}%`}
                >
                  {expenseBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, '']} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Budget vs Actual */}
      <Card>
        <CardHeader>
          <CardTitle>Budget Performance</CardTitle>
          <CardDescription>Current month budget vs actual spending</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {budgetItems.map((item, index) => (
              <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{item.category}</h3>
                    {getBudgetStatus(item.status)}
                  </div>
                  <div className="flex gap-4 text-sm text-muted-foreground mt-1">
                    <span>Budgeted: ${item.budgeted.toLocaleString()}</span>
                    <span>Actual: ${item.actual.toLocaleString()}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${item.variance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {item.variance > 0 ? '+' : ''}${item.variance.toLocaleString()}
                  </div>
                  <div className="text-sm text-muted-foreground">Variance</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest financial transactions and payments</CardDescription>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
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
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {types.map(type => (
                <option key={type} value={type}>{type === 'All' ? 'All Types' : type.charAt(0).toUpperCase() + type.slice(1)}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {new Date(transaction.date).toLocaleDateString()}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{transaction.description}</div>
                      <div className="text-sm text-muted-foreground">{transaction.id}</div>
                    </div>
                  </TableCell>
                  <TableCell>{transaction.category}</TableCell>
                  <TableCell className="font-mono text-sm">{transaction.reference}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {transaction.amount > 0 ? '+' : ''}${Math.abs(transaction.amount).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>{getStatusBadge(transaction.status)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        View
                      </Button>
                      <Button size="sm" variant="outline">
                        Edit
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
