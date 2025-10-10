'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Building, Users, Star, TrendingUp, Phone, Mail, MapPin, Plus, Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';

// Mock suppliers data
const supplierKPIs = [
  {
    title: "Total Suppliers",
    value: "127",
    change: "+8%",
    trend: "up",
    icon: Building
  },
  {
    title: "Active Suppliers",
    value: "89",
    change: "+12%",
    trend: "up",
    icon: Users
  },
  {
    title: "Avg Rating",
    value: "4.2",
    change: "+0.3",
    trend: "up",
    icon: Star
  },
  {
    title: "Performance Score",
    value: "87%",
    change: "+5%",
    trend: "up",
    icon: TrendingUp
  }
];

const suppliersData = [
  {
    id: "SUP-001",
    name: "Apple Inc",
    category: "Electronics",
    contact: {
      email: "procurement@apple.com",
      phone: "+1-408-996-1010",
      address: "1 Apple Park Way, Cupertino, CA"
    },
    rating: 4.8,
    totalOrders: 45,
    totalValue: 2150000,
    onTimeDelivery: 96,
    qualityScore: 98,
    status: "Active",
    lastOrder: "2024-01-20",
    paymentTerms: "Net 30",
    contractEnd: "2024-12-31"
  },
  {
    id: "SUP-002",
    name: "ErgoFurniture Co",
    category: "Furniture",
    contact: {
      email: "sales@ergofurniture.com",
      phone: "+1-555-0123",
      address: "456 Business Blvd, Austin, TX"
    },
    rating: 4.2,
    totalOrders: 28,
    totalValue: 485000,
    onTimeDelivery: 88,
    qualityScore: 92,
    status: "Active",
    lastOrder: "2024-01-18",
    paymentTerms: "Net 45",
    contractEnd: "2025-06-30"
  },
  {
    id: "SUP-003",
    name: "TechParts Ltd",
    category: "Electronics",
    contact: {
      email: "orders@techparts.com",
      phone: "+1-555-0456",
      address: "789 Tech Park, San Jose, CA"
    },
    rating: 3.9,
    totalOrders: 67,
    totalValue: 320000,
    onTimeDelivery: 82,
    qualityScore: 85,
    status: "Under Review",
    lastOrder: "2024-01-15",
    paymentTerms: "Net 15",
    contractEnd: "2024-08-15"
  },
  {
    id: "SUP-004",
    name: "Paper Solutions",
    category: "Office Supplies",
    contact: {
      email: "support@papersolutions.com",
      phone: "+1-555-0789",
      address: "321 Industrial Way, Phoenix, AZ"
    },
    rating: 4.5,
    totalOrders: 89,
    totalValue: 125000,
    onTimeDelivery: 94,
    qualityScore: 96,
    status: "Active",
    lastOrder: "2024-01-22",
    paymentTerms: "Net 30",
    contractEnd: "2025-03-31"
  },
  {
    id: "SUP-005",
    name: "WorkSpace Pro",
    category: "Furniture",
    contact: {
      email: "info@workspacepro.com",
      phone: "+1-555-0321",
      address: "654 Design District, Denver, CO"
    },
    rating: 4.3,
    totalOrders: 34,
    totalValue: 780000,
    onTimeDelivery: 91,
    qualityScore: 89,
    status: "Active",
    lastOrder: "2024-01-19",
    paymentTerms: "Net 60",
    contractEnd: "2024-11-30"
  },
  {
    id: "SUP-006",
    name: "Kitchen Solutions",
    category: "Appliances",
    contact: {
      email: "orders@kitchensolutions.com",
      phone: "+1-555-0654",
      address: "987 Appliance Ave, Chicago, IL"
    },
    rating: 4.1,
    totalOrders: 12,
    totalValue: 95000,
    onTimeDelivery: 87,
    qualityScore: 93,
    status: "Inactive",
    lastOrder: "2023-12-10",
    paymentTerms: "Net 30",
    contractEnd: "2024-05-15"
  }
];

const topPerformers = suppliersData
  .filter(supplier => supplier.status === 'Active')
  .sort((a, b) => b.rating - a.rating)
  .slice(0, 3);

export default function SupplierDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const categories = ['All', ...new Set(suppliersData.map(supplier => supplier.category))];
  const statuses = ['All', ...new Set(suppliersData.map(supplier => supplier.status))];
  
  const filteredSuppliers = suppliersData.filter(supplier => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         supplier.contact.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || supplier.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || supplier.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'Inactive':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Inactive</Badge>;
      case 'Under Review':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Under Review</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getRatingStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < Math.floor(rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
      />
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Suppliers Management</h1>
        <p className="text-muted-foreground">
          Manage supplier relationships, track performance, and optimize procurement
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {supplierKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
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

      {/* Top Performers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-500" />
            Top Performing Suppliers
          </CardTitle>
          <CardDescription>
            Suppliers with highest ratings and performance scores
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {topPerformers.map((supplier) => (
              <div key={supplier.id} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{supplier.name}</h3>
                  <div className="flex items-center gap-1">
                    {getRatingStars(supplier.rating)}
                    <span className="text-sm text-muted-foreground ml-1">{supplier.rating}</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-2">{supplier.category}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">On-time: </span>
                    <span className="font-medium">{supplier.onTimeDelivery}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Quality: </span>
                    <span className="font-medium">{supplier.qualityScore}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Orders: </span>
                    <span className="font-medium">{supplier.totalOrders}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Value: </span>
                    <span className="font-medium">${(supplier.totalValue / 1000).toFixed(0)}k</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Suppliers Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>All Suppliers</CardTitle>
              <CardDescription>Manage and track all supplier relationships</CardDescription>
            </div>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Supplier
            </Button>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search suppliers..."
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
                <TableHead>Supplier</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead>Total Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSuppliers.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{supplier.name}</div>
                      <div className="text-sm text-muted-foreground">{supplier.category}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <Mail className="h-3 w-3" />
                        {supplier.contact.email}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Phone className="h-3 w-3" />
                        {supplier.contact.phone}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {getRatingStars(supplier.rating)}
                      <span className="text-sm ml-1">{supplier.rating}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs space-y-1">
                      <div>On-time: {supplier.onTimeDelivery}%</div>
                      <div>Quality: {supplier.qualityScore}%</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">{supplier.totalOrders}</TableCell>
                  <TableCell>${supplier.totalValue.toLocaleString()}</TableCell>
                  <TableCell>{getStatusBadge(supplier.status)}</TableCell>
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
