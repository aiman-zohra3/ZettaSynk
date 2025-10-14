'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Database, Cloud, Server, Zap, Plus, Search, Settings, Play, Pause, AlertCircle } from 'lucide-react';

// Mock connector data
const connectors = [
  {
    id: 'conn-001',
    name: 'Salesforce CRM',
    type: 'CRM',
    status: 'Active',
    lastSync: '2024-01-22T10:30:00Z',
    recordsProcessed: 15420,
    icon: Database,
    health: 'Healthy',
    syncFrequency: 'Every 15 minutes'
  },
  {
    id: 'conn-002',
    name: 'AWS S3 Storage',
    type: 'Storage',
    status: 'Active',
    lastSync: '2024-01-22T10:15:00Z',
    recordsProcessed: 8900,
    icon: Cloud,
    health: 'Healthy',
    syncFrequency: 'Every hour'
  },
  {
    id: 'conn-003',
    name: 'PostgreSQL Database',
    type: 'Database',
    status: 'Warning',
    lastSync: '2024-01-22T09:45:00Z',
    recordsProcessed: 23100,
    icon: Server,
    health: 'Warning',
    syncFrequency: 'Every 5 minutes'
  },
  {
    id: 'conn-004',
    name: 'Slack Notifications',
    type: 'Communication',
    status: 'Inactive',
    lastSync: '2024-01-21T18:20:00Z',
    recordsProcessed: 342,
    icon: Zap,
    health: 'Disconnected',
    syncFrequency: 'Real-time'
  },
  {
    id: 'conn-005',
    name: 'Microsoft Teams',
    type: 'Communication',
    status: 'Active',
    lastSync: '2024-01-22T10:25:00Z',
    recordsProcessed: 1280,
    icon: Zap,
    health: 'Healthy',
    syncFrequency: 'Real-time'
  }
];

const stats = [
  { title: 'Total Connectors', value: '12', change: '+2', icon: Database },
  { title: 'Active Connections', value: '9', change: '+1', icon: Zap },
  { title: 'Data Processed Today', value: '127.3K', change: '+15%', icon: Server },
  { title: 'Sync Errors', value: '3', change: '-2', icon: AlertCircle }
];

export function ConnectorManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  const types = ['All', ...new Set(connectors.map(c => c.type))];
  
  const filteredConnectors = connectors.filter(connector => {
    const matchesSearch = connector.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'All' || connector.type === selectedType;
    return matchesSearch && matchesType;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Active</Badge>;
      case 'Warning':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Warning</Badge>;
      case 'Inactive':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Inactive</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getHealthIndicator = (health) => {
    switch (health) {
      case 'Healthy':
        return <span className="flex items-center text-green-600"><div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>Healthy</span>;
      case 'Warning':
        return <span className="flex items-center text-yellow-600"><div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>Warning</span>;
      case 'Disconnected':
        return <span className="flex items-center text-red-600"><div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>Disconnected</span>;
      default:
        return <span className="flex items-center text-gray-600"><div className="w-2 h-2 bg-gray-500 rounded-full mr-2"></div>{health}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Connector Management</h1>
          <p className="text-muted-foreground">
            Manage your system integrations and data connectors
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Connector
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.change} from yesterday
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Connectors Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>System Connectors</CardTitle>
              <CardDescription>Manage and monitor your data connections</CardDescription>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search connectors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {types.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Connector</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Health</TableHead>
                <TableHead>Last Sync</TableHead>
                <TableHead>Records</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredConnectors.map((connector) => {
                const Icon = connector.icon;
                return (
                  <TableRow key={connector.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Icon className="h-8 w-8 p-1 bg-muted rounded" />
                        <div>
                          <div className="font-medium">{connector.name}</div>
                          <div className="text-sm text-muted-foreground">{connector.id}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{connector.type}</TableCell>
                    <TableCell>{getStatusBadge(connector.status)}</TableCell>
                    <TableCell>{getHealthIndicator(connector.health)}</TableCell>
                    <TableCell>
                      {new Date(connector.lastSync).toLocaleString()}
                    </TableCell>
                    <TableCell>{connector.recordsProcessed.toLocaleString()}</TableCell>
                    <TableCell>{connector.syncFrequency}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          {connector.status === 'Active' ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        </Button>
                        <Button size="sm" variant="outline">
                          <Settings className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
