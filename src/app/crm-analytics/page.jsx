'use client';

import { useState, useEffect } from 'react';
import { Users, Building2, DollarSign, TrendingUp, ShoppingCart, AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

const fetchCombinedCRM = async () => {
  const endpoints = {
    odooContacts: `${API}/api/v1/crm/contacts?offset=0&limit=200`,
    odooLeads: `${API}/api/v1/crm/leads?offset=0&limit=200`,
    odooCustomers: `${API}/api/v1/sales/customers?limit=200`,
    odooOrders: `${API}/api/v1/sales/orders?offset=0&limit=200`,
    hubspotContacts: `${API}/api/v1/hubspot/contacts?offset=0&limit=200`,
    hubspotCompanies: `${API}/api/v1/hubspot/companies?offset=0&limit=200`,
    hubspotDeals: `${API}/api/v1/hubspot/deals?offset=0&limit=200`,
    hubspotOrders: `${API}/api/v1/hubspot/orders?offset=0&limit=200`,
  };

  console.log('🔄 Fetching CRM Analytics from:', endpoints);

  const [
    odooContacts,
    odooLeads,
    odooCustomers,
    odooOrders,
    hubspotContacts,
    hubspotCompanies,
    hubspotDeals,
    hubspotOrders
  ] = await Promise.allSettled([
    fetch(endpoints.odooContacts).then(r => r.json()).catch(e => {
      console.warn('❌ Odoo Contacts error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.odooLeads).then(r => r.json()).catch(e => {
      console.warn('❌ Odoo Leads error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.odooCustomers).then(r => r.json()).catch(e => {
      console.warn('❌ Odoo Customers error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.odooOrders).then(r => r.json()).catch(e => {
      console.warn('❌ Odoo Orders error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.hubspotContacts).then(r => r.json()).catch(e => {
      console.warn('❌ HubSpot Contacts error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.hubspotCompanies).then(r => r.json()).catch(e => {
      console.warn('❌ HubSpot Companies error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.hubspotDeals).then(r => r.json()).catch(e => {
      console.warn('❌ HubSpot Deals error:', e.message);
      return { data: [] };
    }),
    fetch(endpoints.hubspotOrders).then(r => r.json()).catch(e => {
      console.warn('❌ HubSpot Orders error:', e.message);
      return { data: [] };
    }),
  ]);

  // Extract data from promises with proper key handling
  const getData = (result, name, expectedKey = 'data') => {
    if (result.status === 'fulfilled') {
      const response = result.value;
      // Handle different response formats
      let data = response?.data || response?.records || response?.orders || response?.customers || [];
      console.log(`✅ ${name}:`, Array.isArray(data) ? `${data.length} records` : 'No data', 'Response:', response);
      return Array.isArray(data) ? data : [];
    }
    console.warn(`⚠️ ${name}: Request failed`);
    return [];
  };

  const result = {
    odoo: {
      contacts: getData(odooContacts, 'Odoo Contacts'),
      leads: getData(odooLeads, 'Odoo Leads'),
      companies: getData(odooCustomers, 'Odoo Companies'),
      orders: getData(odooOrders, 'Odoo Orders'),
    },
    hubspot: {
      contacts: getData(hubspotContacts, 'HubSpot Contacts'),
      companies: getData(hubspotCompanies, 'HubSpot Companies'),
      deals: getData(hubspotDeals, 'HubSpot Deals'),
      orders: getData(hubspotOrders, 'HubSpot Orders'),
    },
  };

  console.log('📊 Final CRM Data:', result);
  return result;
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export default function CRMAnalyticsPage() {
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['crm-analytics'],
    queryFn: fetchCombinedCRM,
    staleTime: 30000,
    refetchOnMount: true,
  });

  const [odooStatus, setOdooStatus] = useState(null);
  const [hubspotStatus, setHubspotStatus] = useState(null);

  // Check connection statuses
  useEffect(() => {
    const checkConnections = async () => {
      try {
        const odooRes = await fetch(`${API}/api/v1/odoo/modules/stats`).then(r => r.json()).catch(() => ({ data: [] }));
        const hubspotRes = await fetch(`${API}/api/v1/hubspot/connections`).then(r => r.json()).catch(() => ({ data: [] }));
        
        console.log('🔗 Odoo connections:', odooRes);
        console.log('🔗 HubSpot connections:', hubspotRes);
        
        // Check if Odoo is available (has active modules/available status)
        const odooAvailable = odooRes?.data?.some(m => m.available !== false) || false;
        setOdooStatus(odooAvailable);
        setHubspotStatus(hubspotRes?.data?.some(c => c.is_active) || false);
      } catch (e) {
        console.error('Connection check error:', e);
      }
    };
    checkConnections();
  }, []);

  const [stats, setStats] = useState({
    totalContacts: 0,
    totalCompanies: 0,
    totalDeals: 0,
    totalOrders: 0,
    dealValue: 0,
    orderValue: 0,
    odooContacts: 0,
    hubspotContacts: 0,
    odooCompanies: 0,
    hubspotCompanies: 0,
    odooDeals: 0,
    hubspotDeals: 0,
  });

  useEffect(() => {
    if (data) {
      console.log('📊 Processing data:', data);

      // Odoo data (from dedicated API endpoints)
      const odooContacts = Array.isArray(data.odoo?.contacts) ? data.odoo.contacts.length : 0;
      const odooLeads = Array.isArray(data.odoo?.leads) ? data.odoo.leads.length : 0;
      const odooCompanies = Array.isArray(data.odoo?.companies) ? data.odoo.companies.length : 0;
      const odooOrders = Array.isArray(data.odoo?.orders) ? data.odoo.orders.length : 0;

      // HubSpot data
      const hubspotContacts = Array.isArray(data.hubspot?.contacts) ? data.hubspot.contacts.length : 0;
      const hubspotCompanies = Array.isArray(data.hubspot?.companies) ? data.hubspot.companies.length : 0;
      const hubspotDeals = Array.isArray(data.hubspot?.deals) ? data.hubspot.deals.length : 0;
      const hubspotOrders = Array.isArray(data.hubspot?.orders) ? data.hubspot.orders.length : 0;

      console.log('📈 Counts:', { odooContacts, odooLeads, odooCompanies, odooOrders, hubspotContacts, hubspotCompanies, hubspotDeals, hubspotOrders });

      // Calculate deal values with proper fallbacks
      const odooDealValue = (data.odoo?.orders || []).reduce((sum, order) => {
        const val = Number(order?.amount_total || order?.total_amount || order?.amount || 0);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);

      const hubspotDealValue = (data.hubspot?.deals || []).reduce((sum, deal) => {
        const val = Number(deal?.amount || deal?.deal_value || deal?.value || 0);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);

      const hubspotOrderValue = (data.hubspot?.orders || []).reduce((sum, order) => {
        const val = Number(order?.amount || order?.order_value || order?.total || 0);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);

      console.log('💰 Values:', { odooDealValue, hubspotDealValue, hubspotOrderValue });

      setStats({
        totalContacts: (odooContacts + odooLeads) + hubspotContacts,
        totalCompanies: odooCompanies + hubspotCompanies,
        totalDeals: odooOrders + hubspotDeals,
        totalOrders: hubspotOrders,
        dealValue: odooDealValue + hubspotDealValue,
        orderValue: hubspotOrderValue,
        odooContacts: odooContacts + odooLeads,
        hubspotContacts,
        odooCompanies,
        hubspotCompanies,
        odooDeals: odooOrders,
        hubspotDeals,
      });
    }
  }, [data]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-lg text-muted-foreground">Loading CRM Analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h3 className="text-lg font-semibold text-foreground">Failed to load CRM data</h3>
        <p className="text-muted-foreground mt-2">{error.message}</p>
        <Button onClick={() => refetch()} className="mt-4">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">CRM Analytics</h1>
          <p className="text-muted-foreground mt-1">Combined insights from Odoo and HubSpot</p>
        </div>
        <Button onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={cn('h-4 w-4 mr-2', isRefetching && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Connection Status Alert */}
      {(odooStatus === false || hubspotStatus === false) && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-amber-900">Limited Data Available</h3>
            <p className="text-sm text-amber-700 mt-1">
              {odooStatus === false && "Odoo connection not active. "}
              {hubspotStatus === false && "HubSpot connection not active. "}
              Connect integrations to see complete analytics.
            </p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalContacts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Odoo: {stats.odooContacts} | HubSpot: {stats.hubspotContacts}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Companies</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCompanies}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Odoo: {stats.odooCompanies} | HubSpot: {stats.hubspotCompanies}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Deals</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDeals}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Odoo: {stats.odooDeals} | HubSpot: {stats.hubspotDeals}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrders}</div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Deal Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{formatCurrency(stats.dealValue)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Order Value</CardTitle>
            <ShoppingCart className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{formatCurrency(stats.orderValue)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Source Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Data Source Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Contacts</span>
              <div className="flex items-center gap-4">
                <Badge variant="outline">Odoo: {stats.odooContacts}</Badge>
                <Badge variant="outline">HubSpot: {stats.hubspotContacts}</Badge>
              </div>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{ width: `${stats.totalContacts > 0 ? (stats.odooContacts / stats.totalContacts) * 100 : 0}%` }}
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <span className="text-sm font-medium">Companies</span>
              <div className="flex items-center gap-4">
                <Badge variant="outline">Odoo: {stats.odooCompanies}</Badge>
                <Badge variant="outline">HubSpot: {stats.hubspotCompanies}</Badge>
              </div>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all"
                style={{ width: `${stats.totalCompanies > 0 ? (stats.odooCompanies / stats.totalCompanies) * 100 : 0}%` }}
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <span className="text-sm font-medium">Deals</span>
              <div className="flex items-center gap-4">
                <Badge variant="outline">Odoo: {stats.odooDeals}</Badge>
                <Badge variant="outline">HubSpot: {stats.hubspotDeals}</Badge>
              </div>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all"
                style={{ width: `${stats.totalDeals > 0 ? (stats.odooDeals / stats.totalDeals) * 100 : 0}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>CRM Data Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { name: 'Contacts', Odoo: stats.odooContacts, HubSpot: stats.hubspotContacts },
                { name: 'Companies', Odoo: stats.odooCompanies, HubSpot: stats.hubspotCompanies },
                { name: 'Deals', Odoo: stats.odooDeals, HubSpot: stats.hubspotDeals },
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Odoo" fill="#8884d8" />
                <Bar dataKey="HubSpot" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Deal Value Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Odoo', value: (data.odoo?.orders || []).reduce((sum, order) => sum + Number(order?.amount_total || 0), 0) },
                    { name: 'HubSpot', value: (data.hubspot?.deals || []).reduce((sum, deal) => sum + Number(deal?.amount || 0), 0) },
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  <Cell key="cell-0" fill={COLORS[0]} />
                  <Cell key="cell-1" fill={COLORS[1]} />
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
