'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Users, UserCheck, Calendar, Award, Plus, Search, Mail, Phone, MapPin, Briefcase, Clock, DollarSign } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

// Mock HR data
const hrKPIs = [
  {
    title: "Total Employees",
    value: "247",
    change: "+8",
    trend: "up",
    icon: Users,
    color: "text-blue-600"
  },
  {
    title: "Active Employees",
    value: "239",
    change: "+5",
    trend: "up",
    icon: UserCheck,
    color: "text-green-600"
  },
  {
    title: "Avg Salary",
    value: "$78,500",
    change: "+5.2%",
    trend: "up",
    icon: DollarSign,
    color: "text-purple-600"
  },
  {
    title: "Retention Rate",
    value: "94.2%",
    change: "+2.1%",
    trend: "up",
    icon: Award,
    color: "text-orange-600"
  }
];

const employees = [
  {
    id: "EMP-001",
    name: "Sarah Johnson",
    position: "Senior Software Engineer",
    department: "Engineering",
    email: "sarah.johnson@company.com",
    phone: "+1-555-0123",
    hireDate: "2022-03-15",
    salary: 125000,
    status: "Active",
    manager: "John Smith",
    location: "San Francisco, CA",
    performanceRating: 4.8
  },
  {
    id: "EMP-002",
    name: "Michael Chen",
    position: "Product Manager",
    department: "Product",
    email: "michael.chen@company.com",
    phone: "+1-555-0456",
    hireDate: "2021-08-22",
    salary: 115000,
    status: "Active",
    manager: "Lisa Wong",
    location: "Austin, TX",
    performanceRating: 4.6
  },
  {
    id: "EMP-003",
    name: "Emily Rodriguez",
    position: "Marketing Specialist",
    department: "Marketing",
    email: "emily.rodriguez@company.com",
    phone: "+1-555-0789",
    hireDate: "2023-01-10",
    salary: 68000,
    status: "Active",
    manager: "David Miller",
    location: "New York, NY",
    performanceRating: 4.3
  },
  {
    id: "EMP-004",
    name: "James Wilson",
    position: "Sales Representative",
    department: "Sales",
    email: "james.wilson@company.com",
    phone: "+1-555-0321",
    hireDate: "2022-11-05",
    salary: 72000,
    status: "On Leave",
    manager: "Rachel Green",
    location: "Chicago, IL",
    performanceRating: 4.1
  },
  {
    id: "EMP-005",
    name: "Amanda Davis",
    position: "HR Business Partner",
    department: "Human Resources",
    email: "amanda.davis@company.com",
    phone: "+1-555-0654",
    hireDate: "2020-06-18",
    salary: 89000,
    status: "Active",
    manager: "Robert Taylor",
    location: "Denver, CO",
    performanceRating: 4.7
  },
  {
    id: "EMP-006",
    name: "Thomas Brown",
    position: "DevOps Engineer",
    department: "Engineering",
    email: "thomas.brown@company.com",
    phone: "+1-555-0987",
    hireDate: "2023-09-12",
    salary: 98000,
    status: "Active",
    manager: "John Smith",
    location: "Remote",
    performanceRating: 4.2
  }
];

const departmentData = [
  { name: 'Engineering', count: 89, percentage: 36, color: '#8884d8' },
  { name: 'Sales', count: 45, percentage: 18, color: '#82ca9d' },
  { name: 'Marketing', count: 32, percentage: 13, color: '#ffc658' },
  { name: 'Product', count: 28, percentage: 11, color: '#ff7300' },
  { name: 'HR', count: 18, percentage: 7, color: '#0088fe' },
  { name: 'Finance', count: 15, percentage: 6, color: '#00c49f' },
  { name: 'Operations', count: 20, percentage: 8, color: '#ffbb28' }
];

const salaryData = [
  { range: '$40k-60k', count: 45 },
  { range: '$60k-80k', count: 78 },
  { range: '$80k-100k', count: 63 },
  { range: '$100k-120k', count: 35 },
  { range: '$120k+', count: 26 }
];

const performanceData = [
  { month: 'Jan', avgRating: 4.2, reviews: 45 },
  { month: 'Feb', avgRating: 4.3, reviews: 52 },
  { month: 'Mar', avgRating: 4.1, reviews: 48 },
  { month: 'Apr', avgRating: 4.4, reviews: 61 },
  { month: 'May', avgRating: 4.3, reviews: 55 },
  { month: 'Jun', avgRating: 4.5, reviews: 67 }
];

const recentActivities = [
  {
    type: "New Hire",
    description: "Thomas Brown joined as DevOps Engineer",
    date: "2024-01-20",
    status: "completed"
  },
  {
    type: "Performance Review",
    description: "Q4 2023 performance reviews completed",
    date: "2024-01-18",
    status: "completed"
  },
  {
    type: "Leave Request",
    description: "James Wilson requested medical leave",
    date: "2024-01-15",
    status: "approved"
  },
  {
    type: "Promotion",
    description: "Sarah Johnson promoted to Senior Engineer",
    date: "2024-01-12",
    status: "completed"
  }
];

export default function HRDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const departments = ['All', ...new Set(employees.map(emp => emp.department))];
  const statuses = ['All', ...new Set(employees.map(emp => emp.status))];
  
  const filteredEmployees = employees.filter(employee => {
    const matchesSearch = employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = selectedDepartment === 'All' || employee.department === selectedDepartment;
    const matchesStatus = selectedStatus === 'All' || employee.status === selectedStatus;
    return matchesSearch && matchesDepartment && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'On Leave':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">On Leave</Badge>;
      case 'Inactive':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Inactive</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getPerformanceColor = (rating) => {
    if (rating >= 4.5) return 'text-green-600';
    if (rating >= 4.0) return 'text-blue-600';
    if (rating >= 3.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Human Resources</h1>
          <p className="text-muted-foreground">
            Employee management, performance tracking, and HR operations
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Review
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {hrKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className={`text-xs ${kpi.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.change} from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Department Distribution</CardTitle>
            <CardDescription>Employee count by department</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={departmentData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                  label={({ name, percentage }) => `${name} ${percentage}%`}
                >
                  {departmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Salary Distribution</CardTitle>
            <CardDescription>Employee count by salary range</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salaryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Performance Trends */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Trends</CardTitle>
          <CardDescription>Average performance ratings over time</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis domain={[3.5, 5]} />
              <Tooltip />
              <Line type="monotone" dataKey="avgRating" stroke="#8884d8" strokeWidth={2} name="Avg Rating" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent HR Activities</CardTitle>
          <CardDescription>Latest HR events and updates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivities.map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <div>
                    <p className="font-medium">{activity.type}</p>
                    <p className="text-sm text-muted-foreground">{activity.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">{new Date(activity.date).toLocaleDateString()}</p>
                  <Badge variant="outline" className="text-xs">{activity.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Employee Directory */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Employee Directory</CardTitle>
              <CardDescription>Manage and view all employee information</CardDescription>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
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
                <TableHead>Employee</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Hire Date</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{employee.name}</div>
                      <div className="text-sm text-muted-foreground">{employee.id}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{employee.position}</div>
                      <div className="text-sm text-muted-foreground">Manager: {employee.manager}</div>
                    </div>
                  </TableCell>
                  <TableCell>{employee.department}</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <Mail className="h-3 w-3" />
                        {employee.email}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Phone className="h-3 w-3" />
                        {employee.phone}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <MapPin className="h-3 w-3" />
                        {employee.location}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{new Date(employee.hireDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${getPerformanceColor(employee.performanceRating)}`}>
                      {employee.performanceRating}/5.0
                    </span>
                  </TableCell>
                  <TableCell>${employee.salary.toLocaleString()}</TableCell>
                  <TableCell>{getStatusBadge(employee.status)}</TableCell>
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
