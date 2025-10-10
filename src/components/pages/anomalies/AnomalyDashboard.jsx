'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Shield, Activity, TrendingDown, Search, Filter, Eye, CheckCircle, XCircle, Clock, Zap, BarChart3, Settings } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ScatterChart, Scatter } from 'recharts';

// Mock anomalies data
const anomalyKPIs = [
  {
    title: "Total Anomalies",
    value: "47",
    change: "-12%",
    trend: "down",
    icon: AlertTriangle,
    color: "text-red-600"
  },
  {
    title: "Critical Alerts",
    value: "8",
    change: "-3",
    trend: "down",
    icon: Shield,
    color: "text-orange-600"
  },
  {
    title: "Detection Rate",
    value: "97.3%",
    change: "+2.1%",
    trend: "up",
    icon: BarChart3,
    color: "text-green-600"
  },
  {
    title: "Avg Response Time",
    value: "4.2m",
    change: "-1.8m",
    trend: "down",
    icon: Clock,
    color: "text-blue-600"
  }
];

const anomalies = [
  {
    id: "ANO-001",
    title: "Unusual Transaction Volume",
    description: "Transaction volume exceeded 3 standard deviations from the norm",
    category: "Financial",
    severity: "High",
    confidence: 94.2,
    detectedAt: "2024-01-22T10:15:00Z",
    status: "Investigating",
    affectedSystem: "Payment Processing",
    threshold: 1000,
    actualValue: 3420,
    assignedTo: "Security Team"
  },
  {
    id: "ANO-002",
    title: "Server Response Time Spike",
    description: "API response time increased by 450% compared to baseline",
    category: "Performance",
    severity: "Medium",
    confidence: 87.6,
    detectedAt: "2024-01-22T09:30:00Z",
    status: "Resolved",
    affectedSystem: "User API",
    threshold: 200,
    actualValue: 1100,
    assignedTo: "DevOps Team"
  },
  {
    id: "ANO-003",
    title: "Inventory Depletion Pattern",
    description: "Unusual inventory consumption rate detected in electronics category",
    category: "Inventory",
    severity: "Low",
    confidence: 78.3,
    detectedAt: "2024-01-22T08:45:00Z",
    status: "Acknowledged",
    affectedSystem: "Inventory Management",
    threshold: 50,
    actualValue: 180,
    assignedTo: "Inventory Team"
  },
  {
    id: "ANO-004",
    title: "Login Attempt Surge",
    description: "Failed login attempts increased by 800% from multiple IP addresses",
    category: "Security",
    severity: "Critical",
    confidence: 98.7,
    detectedAt: "2024-01-22T11:20:00Z",
    status: "Active",
    affectedSystem: "Authentication Service",
    threshold: 10,
    actualValue: 890,
    assignedTo: "Security Team"
  },
  {
    id: "ANO-005",
    title: "Sales Conversion Drop",
    description: "Conversion rate dropped below expected range for premium products",
    category: "Business",
    severity: "Medium",
    confidence: 82.1,
    detectedAt: "2024-01-22T07:00:00Z",
    status: "Under Review",
    affectedSystem: "E-commerce Platform",
    threshold: 15,
    actualValue: 8.2,
    assignedTo: "Sales Team"
  },
  {
    id: "ANO-006",
    title: "Database Query Performance",
    description: "Query execution time anomaly detected in user analytics database",
    category: "Performance",
    severity: "Low",
    confidence: 73.4,
    detectedAt: "2024-01-21T23:15:00Z",
    status: "Resolved",
    affectedSystem: "Analytics Database",
    threshold: 500,
    actualValue: 1250,
    assignedTo: "Database Team"
  }
];

const detectionData = [
  { hour: '00:00', anomalies: 2, confidence: 85 },
  { hour: '02:00', anomalies: 1, confidence: 92 },
  { hour: '04:00', anomalies: 0, confidence: 88 },
  { hour: '06:00', anomalies: 3, confidence: 91 },
  { hour: '08:00', anomalies: 5, confidence: 87 },
  { hour: '10:00', anomalies: 8, confidence: 94 },
  { hour: '12:00', anomalies: 6, confidence: 89 },
  { hour: '14:00', anomalies: 4, confidence: 93 },
  { hour: '16:00', anomalies: 7, confidence: 90 },
  { hour: '18:00', anomalies: 5, confidence: 86 },
  { hour: '20:00', anomalies: 3, confidence: 88 },
  { hour: '22:00', anomalies: 2, confidence: 95 }
];

const categoryData = [
  { category: 'Security', count: 15, resolved: 8 },
  { category: 'Performance', count: 12, resolved: 9 },
  { category: 'Financial', count: 8, resolved: 5 },
  { category: 'Business', count: 7, resolved: 4 },
  { category: 'Inventory', count: 5, resolved: 3 }
];

export default function AnomalyDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSeverity, setSelectedSeverity] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const categories = ['All', ...new Set(anomalies.map(anomaly => anomaly.category))];
  const severities = ['All', 'Critical', 'High', 'Medium', 'Low'];
  const statuses = ['All', ...new Set(anomalies.map(anomaly => anomaly.status))];
  
  const filteredAnomalies = anomalies.filter(anomaly => {
    const matchesSearch = anomaly.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         anomaly.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         anomaly.affectedSystem.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || anomaly.category === selectedCategory;
    const matchesSeverity = selectedSeverity === 'All' || anomaly.severity === selectedSeverity;
    const matchesStatus = selectedStatus === 'All' || anomaly.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesSeverity && matchesStatus;
  });

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'Critical':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Critical</Badge>;
      case 'High':
        return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">High</Badge>;
      case 'Medium':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Medium</Badge>;
      case 'Low':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Low</Badge>;
      default:
        return <Badge variant="secondary">{severity}</Badge>;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Active</Badge>;
      case 'Investigating':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Investigating</Badge>;
      case 'Under Review':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Under Review</Badge>;
      case 'Acknowledged':
        return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100">Acknowledged</Badge>;
      case 'Resolved':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Resolved</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 90) return 'text-green-600';
    if (confidence >= 80) return 'text-blue-600';
    if (confidence >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const formatTimeAgo = (dateString) => {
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
          <h1 className="text-3xl font-bold tracking-tight">Anomaly Detection</h1>
          <p className="text-muted-foreground">
            AI-powered anomaly detection and intelligent monitoring system
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Settings className="h-4 w-4 mr-2" />
            Configure Rules
          </Button>
          <Button>
            <Zap className="h-4 w-4 mr-2" />
            Run Analysis
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {anomalyKPIs.map((kpi, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className={`text-xs ${kpi.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.change} from last 24h
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detection Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Anomaly Detection Timeline</CardTitle>
            <CardDescription>Hourly anomaly detection patterns</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={detectionData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="anomalies" stroke="#8884d8" strokeWidth={2} name="Anomalies Detected" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
            <CardDescription>Anomalies by category and resolution status</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8884d8" name="Total" />
                <Bar dataKey="resolved" fill="#82ca9d" name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Critical Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Critical & High Priority Anomalies
          </CardTitle>
          <CardDescription>Anomalies requiring immediate attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {anomalies
              .filter(anomaly => anomaly.severity === 'Critical' || anomaly.severity === 'High')
              .slice(0, 3)
              .map((anomaly) => (
              <div key={anomaly.id} className="p-4 border-l-4 border-red-400 bg-red-50 rounded">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-red-800">{anomaly.title}</h3>
                      {getSeverityBadge(anomaly.severity)}
                      <Badge variant="outline" className="text-xs">
                        {anomaly.confidence}% confidence
                      </Badge>
                    </div>
                    <p className="text-sm text-red-700 mb-2">{anomaly.description}</p>
                    <div className="flex gap-4 text-xs text-red-600">
                      <span>System: {anomaly.affectedSystem}</span>
                      <span>Detected: {formatTimeAgo(anomaly.detectedAt)}</span>
                      <span>Assigned: {anomaly.assignedTo}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="text-red-700 border-red-300">
                      <Eye className="h-3 w-3 mr-1" />
                      Investigate
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-700 border-red-300">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Acknowledge
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* All Anomalies Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>All Detected Anomalies</CardTitle>
              <CardDescription>Complete list of anomalies with filtering and search</CardDescription>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search anomalies..."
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
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {severities.map(severity => (
                <option key={severity} value={severity}>{severity}</option>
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
                <TableHead>Anomaly</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>System</TableHead>
                <TableHead>Detected</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAnomalies.map((anomaly) => (
                <TableRow key={anomaly.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{anomaly.title}</div>
                      <div className="text-sm text-muted-foreground">{anomaly.id}</div>
                    </div>
                  </TableCell>
                  <TableCell>{anomaly.category}</TableCell>
                  <TableCell>{getSeverityBadge(anomaly.severity)}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${getConfidenceColor(anomaly.confidence)}`}>
                      {anomaly.confidence}%
                    </span>
                  </TableCell>
                  <TableCell>{anomaly.affectedSystem}</TableCell>
                  <TableCell>{formatTimeAgo(anomaly.detectedAt)}</TableCell>
                  <TableCell>{getStatusBadge(anomaly.status)}</TableCell>
                  <TableCell>{anomaly.assignedTo}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Eye className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <CheckCircle className="h-3 w-3" />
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
