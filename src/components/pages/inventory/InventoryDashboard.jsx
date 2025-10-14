'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Package, TrendingUp, AlertTriangle, Search, Filter, Plus, Minus, BarChart3, Package2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

// Mock inventory data
const inventoryKPIs = [
  {
    title: "Total Items",
    value: "2,847",
    change: "+12%",
    trend: "up",
    icon: Package
  },
  {
    title: "Low Stock Alerts",
    value: "23",
    change: "-8%",
    trend: "down",
    icon: AlertTriangle
  },
  {
    title: "Out of Stock",
    value: "7",
    change: "0%",
    trend: "neutral",
    icon: Package2
  },
  {
    title: "Inventory Value",
    value: "$1.2M",
    change: "+5.2%",
    trend: "up",
    icon: BarChart3
  }
];

const inventoryItems = [
  {
    id: "INV-001",
    name: "MacBook Pro 14-inch",
    category: "Electronics",
    sku: "MBP-14-001",
    currentStock: 45,
    minStock: 10,
    maxStock: 100,
    unitPrice: 1999.99,
    totalValue: 89999.55,
    supplier: "Apple Inc",
    lastRestocked: "2024-01-15",
    status: "In Stock"
  },
  {
    id: "INV-002",
    name: "Office Chair Premium",
    category: "Furniture",
    sku: "OCH-PRE-002",
    currentStock: 8,
    minStock: 15,
    maxStock: 50,
    unitPrice: 299.99,
    totalValue: 2399.92,
    supplier: "ErgoFurniture Co",
    lastRestocked: "2024-01-10",
    status: "Low Stock"
  },
  {
    id: "INV-003",
    name: "Wireless Mouse",
    category: "Electronics",
    sku: "WM-BT-003",
    currentStock: 0,
    minStock: 25,
    maxStock: 200,
    unitPrice: 49.99,
    totalValue: 0,
    supplier: "TechParts Ltd",
    lastRestocked: "2023-12-20",
    status: "Out of Stock"
  },
  {
    id: "INV-004",
    name: "A4 Paper Ream",
    category: "Office Supplies",
    sku: "A4P-WHT-004",
    currentStock: 150,
    minStock: 50,
    maxStock: 300,
    unitPrice: 12.99,
    totalValue: 1948.50,
    supplier: "Paper Solutions",
    lastRestocked: "2024-01-18",
    status: "In Stock"
  },
  {
    id: "INV-005",
    name: "Standing Desk",
    category: "Furniture",
    sku: "SD-ADJ-005",
    currentStock: 12,
    minStock: 8,
    maxStock: 25,
    unitPrice: 599.99,
    totalValue: 7199.88,
    supplier: "WorkSpace Pro",
    lastRestocked: "2024-01-12",
    status: "In Stock"
  },
  {
    id: "INV-006",
    name: "Coffee Machine",
    category: "Appliances",
    sku: "CM-ESP-006",
    currentStock: 3,
    minStock: 5,
    maxStock: 15,
    unitPrice: 899.99,
    totalValue: 2699.97,
    supplier: "Kitchen Solutions",
    lastRestocked: "2024-01-08",
    status: "Low Stock"
  }
];

const lowStockItems = inventoryItems.filter(item => item.currentStock <= item.minStock && item.currentStock > 0);
const outOfStockItems = inventoryItems.filter(item => item.currentStock === 0);

export default function InventoryDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', ...new Set(inventoryItems.map(item => item.category))];
  
  const filteredItems = inventoryItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'In Stock':
        return <Badge className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30">In Stock</Badge>;
      case 'Low Stock':
        return <Badge className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/30">Low Stock</Badge>;
      case 'Out of Stock':
        return <Badge className="bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30">Out of Stock</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Inventory Management</h1>
        <p className="text-muted-foreground">
          Monitor stock levels, manage items, and track inventory movements
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {inventoryKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className={`text-xs ${kpi.trend === 'up' ? 'text-green-600' : kpi.trend === 'down' ? 'text-red-600' : 'text-muted-foreground'}`}>
                {kpi.change} from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Alerts Section */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Low Stock Alerts ({lowStockItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStockItems.slice(0, 3).map((item) => (
                <div key={item.id} className="flex justify-between items-center p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
                  <div>
                    <p className="font-medium text-sm text-yellow-900 dark:text-yellow-100">{item.name}</p>
                    <p className="text-xs text-yellow-700 dark:text-yellow-300">{item.currentStock} units left</p>
                  </div>
                  <Button size="sm" variant="outline" className="border-yellow-300 dark:border-yellow-600 text-yellow-800 dark:text-yellow-300 hover:bg-yellow-100 dark:hover:bg-yellow-800/20">
                    Restock
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package2 className="h-5 w-5 text-red-500" />
              Out of Stock ({outOfStockItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {outOfStockItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded">
                  <div>
                    <p className="font-medium text-sm text-red-900 dark:text-red-100">{item.name}</p>
                    <p className="text-xs text-red-700 dark:text-red-300">SKU: {item.sku}</p>
                  </div>
                  <Button size="sm" variant="outline" className="border-red-300 dark:border-red-600 text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-800/20">
                    Order
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Inventory Items</CardTitle>
              <CardDescription>Manage and track all inventory items</CardDescription>
            </div>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 border border-border rounded-md bg-background text-foreground"
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Current Stock</TableHead>
                <TableHead>Min/Max Stock</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead>Total Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-muted-foreground">Supplier: {item.supplier}</div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                  <TableCell>{item.category}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${item.currentStock <= item.minStock ? 'text-red-600' : 'text-green-600'}`}>
                      {item.currentStock}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.minStock} / {item.maxStock}
                  </TableCell>
                  <TableCell>${item.unitPrice.toFixed(2)}</TableCell>
                  <TableCell>${item.totalValue.toFixed(2)}</TableCell>
                  <TableCell>{getStatusBadge(item.status)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Minus className="h-3 w-3" />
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
