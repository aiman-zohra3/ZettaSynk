'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Filter, Download, RefreshCw, AlertCircle, Info, CheckCircle, XCircle } from 'lucide-react';

// Mock log data
const logs = [
  {
    id: 'log-001',
    timestamp: '2024-01-22T10:30:15Z',
    level: 'INFO',
    service: 'Auth Service',
    message: 'User john.smith@company.com logged in successfully',
    source: 'authentication.js:142',
    userId: 'usr-001',
    ipAddress: '192.168.1.101'
  },
  {
    id: 'log-002',
    timestamp: '2024-01-22T10:29:45Z',
    level: 'ERROR',
    service: 'Database',
    message: 'Connection timeout to primary database server',
    source: 'database.js:67',
    userId: null,
    ipAddress: '10.0.0.5'
  },
  {
    id: 'log-003',
    timestamp: '2024-01-22T10:28:30Z',
    level: 'WARNING',
    service: 'API Gateway',
    message: 'Rate limit approaching for user api-key-123',
    source: 'ratelimiter.js:89',
    userId: 'usr-045',
    ipAddress: '203.0.113.42'
  },
  {
    id: 'log-004',
    timestamp: '2024-01-22T10:27:22Z',
    level: 'INFO',
    service: 'Data Sync',
    message: 'Successfully synchronized 1,247 records from Salesforce',
    source: 'salesforce-connector.js:203',
    userId: 'system',
    ipAddress: null
  },
  {
    id: 'log-005',
    timestamp: '2024-01-22T10:26:18Z',
    level: 'ERROR',
    service: 'Payment Gateway',
    message: 'Payment processing failed for transaction txn-5678',
    source: 'payment-processor.js:156',
    userId: 'usr-089',
    ipAddress: '198.51.100.23'
  },
  {
    id: 'log-006',
    timestamp: '2024-01-22T10:25:55Z',
    level: 'INFO',
    service: 'File Storage',
    message: 'File uploaded successfully: document-2024-01-22.pdf',
    source: 'file-handler.js:78',
    userId: 'usr-034',
    ipAddress: '192.168.1.105'
  },
  {
    id: 'log-007',
    timestamp: '2024-01-22T10:24:41Z',
    level: 'WARNING',
    service: 'Cache Service',
    message: 'Cache memory usage at 85% capacity',
    source: 'cache-manager.js:45',
    userId: null,
    ipAddress: '10.0.0.12'
  },
  {
    id: 'log-008',
    timestamp: '2024-01-22T10:23:33Z',
    level: 'INFO',
    service: 'Backup Service',
    message: 'Daily backup completed successfully (2.3GB)',
    source: 'backup-scheduler.js:112',
    userId: 'system',
    ipAddress: null
  }
];

const logLevels = ['All', 'ERROR', 'WARNING', 'INFO'];
const services = ['All', ...new Set(logs.map(log => log.service))];

const stats = [
  { title: 'Total Logs Today', value: '12,847', change: '+1,234', icon: Info },
  { title: 'Error Logs', value: '23', change: '-5', icon: XCircle },
  { title: 'Warning Logs', value: '156', change: '+12', icon: AlertCircle },
  { title: 'Services Active', value: '28', change: '+2', icon: CheckCircle }
];

export default function LogsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [selectedService, setSelectedService] = useState('All');

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.source.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = selectedLevel === 'All' || log.level === selectedLevel;
    const matchesService = selectedService === 'All' || log.service === selectedService;
    return matchesSearch && matchesLevel && matchesService;
  });

  const getLevelBadge = (level) => {
    switch (level) {
      case 'ERROR':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">ERROR</Badge>;
      case 'WARNING':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">WARNING</Badge>;
      case 'INFO':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">INFO</Badge>;
      default:
        return <Badge variant="secondary">{level}</Badge>;
    }
  };

  const getLevelIcon = (level) => {
    switch (level) {
      case 'ERROR':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'WARNING':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'INFO':
        return <Info className="h-4 w-4 text-blue-500" />;
      default:
        return <Info className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString()
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Logs</h1>
          <p className="text-muted-foreground">
            View and monitor system logs and activities
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Logs
          </Button>
          <Button variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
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

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>System Activity Logs</CardTitle>
              <CardDescription>Real-time system logs and events</CardDescription>
            </div>
          </div>
          
          {/* Filters */}
          <div className="flex gap-4 mt-4 flex-wrap">
            <div className="relative flex-1 min-w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {logLevels.map(level => (
                <option key={level} value={level}>{level} Level</option>
              ))}
            </select>
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              {services.map(service => (
                <option key={service} value={service}>{service} Service</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>User/IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => {
                const timestamp = formatTimestamp(log.timestamp);
                return (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="text-sm">
                        <div>{timestamp.date}</div>
                        <div className="text-muted-foreground">{timestamp.time}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getLevelIcon(log.level)}
                        {getLevelBadge(log.level)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.service}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-md">
                        <p className="text-sm">{log.message}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-1 py-0.5 rounded">
                        {log.source}
                      </code>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {log.userId && (
                          <div className="font-medium">{log.userId}</div>
                        )}
                        {log.ipAddress && (
                          <div className="text-muted-foreground">{log.ipAddress}</div>
                        )}
                        {!log.userId && !log.ipAddress && (
                          <span className="text-muted-foreground">System</span>
                        )}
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
