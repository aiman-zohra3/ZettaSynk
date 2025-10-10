'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Users, UserPlus, Phone, Mail, Plus, Search, Filter, DollarSign, Target, TrendingUp, Activity, Calendar, MessageSquare } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

// Mock CRM data
const crmKPIs = [
  {
    title: "Total Customers",
    value: "1,247",
    change: "+18",
    trend: "up",
    icon: Users,
    color: "text-blue-600"
  },
  {
    title: "Active Deals",
    value: "89",
    change: "+12",
    trend: "up",
    icon: Target,
    color: "text-green-600"
  },
  {
    title: "Pipeline Value",
    value: "$2.4M",
    change: "+25%",
    trend: "up",
    icon: DollarSign,
    color: "text-purple-600"
  },
  {
    title: "Conversion Rate",
    value: "24.8%",
    change: "+3.2%",
    trend: "up",
    icon: TrendingUp,
    color: "text-orange-600"
  }
];

const customers = [
  {
    id: "CUS-001",
    name: "Acme Corporation",
    contact: "John Smith",
    email: "john.smith@acme.com",
    phone: "+1-555-0123",
    industry: "Technology",
    size: "Enterprise",
    value: 125000,
    status: "Active",
    lastContact: "2024-01-20",
    deals: 3,
    source: "Website"
  },
  {
    id: "CUS-002",
    name: "Global Solutions Inc",
    contact: "Sarah Wilson",
    email: "sarah.wilson@globalsolutions.com",
    phone: "+1-555-0456",
    industry: "Finance",
    size: "Mid-Market",
    value: 89000,
    status: "Prospect",
    lastContact: "2024-01-18",
    deals: 1,
    source: "Referral"
  },
  {
    id: "CUS-003",
    name: "Tech Innovations LLC",
    contact: "Michael Chen",
    email: "michael.chen@techinnovations.com",
    phone: "+1-555-0789",
    industry: "Software",
    size: "SMB",
    value: 45000,
    status: "Active",
    lastContact: "2024-01-22",
    deals: 2,
    source: "LinkedIn"
  },
  {
    id: "CUS-004",
    name: "Manufacturing Plus",
    contact: "Emily Rodriguez",
    email: "emily.rodriguez@mfgplus.com",
    phone: "+1-555-0321",
    industry: "Manufacturing",
    size: "Enterprise",
    value: 220000,
    status: "Negotiation",
    lastContact: "2024-01-21",
    deals: 1,
    source: "Trade Show"
  },
  {
    id: "CUS-005",
    name: "Retail Dynamics",
    contact: "David Brown",
    email: "david.brown@retaildynamics.com",
    phone: "+1-555-0654",
    industry: "Retail",
    size: "Mid-Market",
    value: 67000,
    status: "Active",
    lastContact: "2024-01-19",
    deals: 4,
    source: "Cold Call"
  }
];

const deals = [
  {
    id: "DEAL-001",
    title: "Enterprise Software License",
    customer: "Acme Corporation",
    value: 125000,
    stage: "Proposal",
    probability: 75,
    expectedClose: "2024-02-15",
    owner: "Alice Johnson",
    source: "Website"
  },
  {
    id: "DEAL-002",
    title: "Financial Analytics Platform",
    customer: "Global Solutions Inc",
    value: 89000,
    stage: "Discovery",
    probability: 35,
    expectedClose: "2024-03-01",
    owner: "Bob Smith",
    source: "Referral"
  },
  {
    id: "DEAL-003",
    title: "Custom Development Project",
    customer: "Tech Innovations LLC",
    value: 45000,
    stage: "Negotiation",
    probability: 85,
    expectedClose: "2024-01-30",
    owner: "Carol Davis",
    source: "LinkedIn"
  },
  {
    id: "DEAL-004",
    title: "Manufacturing ERP System",
    customer: "Manufacturing Plus",
    value: 220000,
    stage: "Proposal",
    probability: 65,
    expectedClose: "2024-02-28",
    owner: "Dave Wilson",
    source: "Trade Show"
  }
];

const pipelineData = [
  { stage: 'Lead', count: 45, value: 450000 },
  { stage: 'Qualified', count: 32, value: 780000 },
  { stage: 'Discovery', count: 18, value: 920000 },
  { stage: 'Proposal', count: 12, value: 1200000 },
  { stage: 'Negotiation', count: 8, value: 850000 },
  { stage: 'Closed Won', count: 15, value: 1150000 }
];

const industryData = [
  { name: 'Technology', count: 45, percentage: 36, color: '#8884d8' },
  { name: 'Finance', count: 32, percentage: 26, color: '#82ca9d' },
  { name: 'Manufacturing', count: 28, percentage: 22, color: '#ffc658' },
  { name: 'Retail', count: 20, percentage: 16, color: '#ff7300' }
];

const salesData = [
  { month: 'Jan', leads: 120, conversions: 25, revenue: 350000 },
  { month: 'Feb', leads: 135, conversions: 32, revenue: 420000 },
  { month: 'Mar', leads: 145, conversions: 28, revenue: 380000 },
  { month: 'Apr', leads: 160, conversions: 35, revenue: 480000 },
  { month: 'May', leads: 155, conversions: 38, revenue: 520000 },
  { month: 'Jun', leads: 170, conversions: 42, revenue: 580000 }
];

const recentActivities = [
  {
    type: "Call",
    description: "Follow-up call with Acme Corporation",
    customer: "Acme Corporation",
    date: "2024-01-22",
    owner: "Alice Johnson"
  },
  {
    type: "Email",
    description: "Proposal sent to Manufacturing Plus",
    customer: "Manufacturing Plus",
    date: "2024-01-21",
    owner: "Dave Wilson"
  },
  {
    type: "Meeting",
    description: "Discovery meeting with Global Solutions",
    customer: "Global Solutions Inc",
    date: "2024-01-20",
    owner: "Bob Smith"
  },
  {
    type: "Demo",
    description: "Product demo for Tech Innovations",
    customer: "Tech Innovations LLC",
    date: "2024-01-19",
    owner: "Carol Davis"
  }
];

export default function CRMDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [activeTab, setActiveTab] = useState('customers');

  const industries = ['All', ...new Set(customers.map(customer => customer.industry))];
  const statuses = ['All', ...new Set(customers.map(customer => customer.status))];
  
  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.contact.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesIndustry = selectedIndustry === 'All' || customer.industry === selectedIndustry;
    const matchesStatus = selectedStatus === 'All' || customer.status === selectedStatus;
    return matchesSearch && matchesIndustry && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'Prospect':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Prospect</Badge>;
      case 'Negotiation':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Negotiation</Badge>;
      case 'Inactive':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Inactive</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getStageBadge = (stage) => {
    const colors = {
      'Lead': 'bg-gray-100 text-gray-800',
      'Qualified': 'bg-blue-100 text-blue-800',
      'Discovery': 'bg-purple-100 text-purple-800',
      'Proposal': 'bg-yellow-100 text-yellow-800',
      'Negotiation': 'bg-orange-100 text-orange-800',
      'Closed Won': 'bg-green-100 text-green-800'
    };
    return <Badge className={`${colors[stage]} hover:${colors[stage]}`}>{stage}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customer Relationship Management</h1>
          <p className="text-muted-foreground">
            Manage customer relationships, sales pipeline, and revenue opportunities
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Call
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {crmKPIs.map((kpi, index) => (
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
            <CardTitle>Sales Pipeline</CardTitle>
            <CardDescription>Deals by stage and value</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={pipelineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="stage" />
                <YAxis />
                <Tooltip formatter={(value, name) => 
                  name === 'value' ? [`$${value.toLocaleString()}`, 'Value'] : [value, 'Count']
                } />
                <Bar dataKey="count" fill="#8884d8" name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Industry Distribution</CardTitle>
            <CardDescription>Customers by industry sector</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={industryData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                  label={({ name, percentage }) => `${name} ${percentage}%`}
                >
                  {industryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Sales Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Performance</CardTitle>
          <CardDescription>Monthly lead generation and conversion trends</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="leads" stroke="#8884d8" strokeWidth={2} name="Leads" />
              <Line type="monotone" dataKey="conversions" stroke="#82ca9d" strokeWidth={2} name="Conversions" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activities
          </CardTitle>
          <CardDescription>Latest customer interactions and updates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivities.map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    activity.type === 'Call' ? 'bg-blue-100' :
                    activity.type === 'Email' ? 'bg-green-100' :
                    activity.type === 'Meeting' ? 'bg-purple-100' : 'bg-orange-100'
                  }`}>
                    {activity.type === 'Call' && <Phone className="h-4 w-4" />}
                    {activity.type === 'Email' && <Mail className="h-4 w-4" />}
                    {activity.type === 'Meeting' && <Users className="h-4 w-4" />}
                    {activity.type === 'Demo' && <Target className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="font-medium">{activity.description}</p>
                    <p className="text-sm text-muted-foreground">{activity.customer} • {activity.owner}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">{new Date(activity.date).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Customers & Deals Tabs */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="flex gap-4">
              <button
                onClick={() => setActiveTab('customers')}
                className={`px-4 py-2 rounded-md ${activeTab === 'customers' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Customers
              </button>
              <button
                onClick={() => setActiveTab('deals')}
                className={`px-4 py-2 rounded-md ${activeTab === 'deals' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Active Deals
              </button>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            {activeTab === 'customers' && (
              <>
                <select
                  value={selectedIndustry}
                  onChange={(e) => setSelectedIndustry(e.target.value)}
                  className="px-3 py-2 border rounded-md"
                >
                  {industries.map(industry => (
                    <option key={industry} value={industry}>{industry}</option>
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
              </>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {activeTab === 'customers' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Deals</TableHead>
                  <TableHead>Last Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{customer.name}</div>
                        <div className="text-sm text-muted-foreground">{customer.id}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{customer.contact}</div>
                        <div className="text-sm text-muted-foreground">{customer.email}</div>
                        <div className="text-sm text-muted-foreground">{customer.phone}</div>
                      </div>
                    </TableCell>
                    <TableCell>{customer.industry}</TableCell>
                    <TableCell>{customer.size}</TableCell>
                    <TableCell>${customer.value.toLocaleString()}</TableCell>
                    <TableCell className="text-center">{customer.deals}</TableCell>
                    <TableCell>{new Date(customer.lastContact).toLocaleDateString()}</TableCell>
                    <TableCell>{getStatusBadge(customer.status)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Phone className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <Mail className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deal</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Probability</TableHead>
                  <TableHead>Expected Close</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deals.map((deal) => (
                  <TableRow key={deal.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{deal.title}</div>
                        <div className="text-sm text-muted-foreground">{deal.id}</div>
                      </div>
                    </TableCell>
                    <TableCell>{deal.customer}</TableCell>
                    <TableCell>${deal.value.toLocaleString()}</TableCell>
                    <TableCell>{getStageBadge(deal.stage)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${deal.probability}%` }}
                          ></div>
                        </div>
                        <span className="text-sm">{deal.probability}%</span>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(deal.expectedClose).toLocaleDateString()}</TableCell>
                    <TableCell>{deal.owner}</TableCell>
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
