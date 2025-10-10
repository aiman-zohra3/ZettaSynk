// ERP Mock Data
export const erpModules = [
  {
    id: 1,
    name: 'Accounting & Finance',
    description: 'General ledger, accounts payable/receivable, financial reporting',
    status: 'active',
    records: 1234,
    lastUpdated: '2024-10-10T10:00:00Z',
    integration: 'SAP ECC',
    version: '6.0'
  },
  {
    id: 2,
    name: 'Procurement',
    description: 'Purchase orders, vendor management, contract tracking',
    status: 'active',
    records: 456,
    lastUpdated: '2024-10-10T09:30:00Z',
    integration: 'Oracle ERP',
    version: '12c'
  },
  {
    id: 3,
    name: 'Project Management',
    description: 'Project tracking, resource allocation, milestone management',
    status: 'warning',
    records: 89,
    lastUpdated: '2024-10-10T08:15:00Z',
    integration: 'Microsoft Dynamics',
    version: '365'
  },
  {
    id: 4,
    name: 'Human Capital',
    description: 'Employee records, payroll, performance management',
    status: 'active',
    records: 234,
    lastUpdated: '2024-10-10T11:20:00Z',
    integration: 'Workday',
    version: '2024.1'
  },
  {
    id: 5,
    name: 'Sales & Distribution',
    description: 'Order management, customer tracking, sales analytics',
    status: 'active',
    records: 567,
    lastUpdated: '2024-10-10T10:45:00Z',
    integration: 'Salesforce',
    version: 'Lightning'
  },
  {
    id: 6,
    name: 'Manufacturing',
    description: 'Production planning, quality control, inventory management',
    status: 'inactive',
    records: 0,
    lastUpdated: '2024-10-09T15:30:00Z',
    integration: 'None',
    version: 'N/A'
  }
];

export const erpTransactions = [
  {
    id: 1,
    type: 'Purchase Order',
    amount: 15000,
    vendor: 'TechSupply Corp',
    date: '2024-10-10T09:00:00Z',
    status: 'approved',
    module: 'Procurement'
  },
  {
    id: 2,
    type: 'Invoice',
    amount: 8500,
    customer: 'Acme Industries',
    date: '2024-10-10T08:30:00Z',
    status: 'paid',
    module: 'Accounting'
  },
  {
    id: 3,
    type: 'Payroll',
    amount: 45000,
    department: 'Engineering',
    date: '2024-10-10T07:00:00Z',
    status: 'processed',
    module: 'Human Capital'
  },
  {
    id: 4,
    type: 'Sales Order',
    amount: 25000,
    customer: 'Global Solutions',
    date: '2024-10-09T16:45:00Z',
    status: 'shipped',
    module: 'Sales & Distribution'
  }
];

export const erpIntegrations = [
  {
    id: 1,
    name: 'SAP ECC',
    type: 'ERP Core',
    status: 'connected',
    lastSync: '2024-10-10T11:58:00Z',
    recordCount: 12547,
    health: 99.9
  },
  {
    id: 2,
    name: 'Oracle ERP Cloud',
    type: 'Financial Management',
    status: 'connected',
    lastSync: '2024-10-10T11:55:00Z',
    recordCount: 8934,
    health: 98.7
  },
  {
    id: 3,
    name: 'Microsoft Dynamics 365',
    type: 'Customer Engagement',
    status: 'syncing',
    lastSync: '2024-10-10T11:50:00Z',
    recordCount: 5673,
    health: 97.2
  },
  {
    id: 4,
    name: 'NetSuite',
    type: 'Cloud ERP',
    status: 'connected',
    lastSync: '2024-10-10T10:45:00Z',
    recordCount: 3421,
    health: 99.1
  },
  {
    id: 5,
    name: 'Workday',
    type: 'Human Capital Management',
    status: 'connected',
    lastSync: '2024-10-10T11:30:00Z',
    recordCount: 1876,
    health: 99.5
  }
];

export const erpActivities = [
  {
    id: 1,
    type: 'sync',
    description: 'Financial data sync completed from SAP ECC',
    timestamp: '2024-10-10T11:58:00Z',
    user: 'System',
    status: 'success'
  },
  {
    id: 2,
    type: 'alert',
    description: 'Project Management module requires attention - data validation error',
    timestamp: '2024-10-10T11:45:00Z',
    user: 'System',
    status: 'warning'
  },
  {
    id: 3,
    type: 'transaction',
    description: 'New procurement orders processed - 15 orders totaling $125,000',
    timestamp: '2024-10-10T11:00:00Z',
    user: 'John Smith',
    status: 'success'
  },
  {
    id: 4,
    type: 'sync',
    description: 'HR payroll calculation completed for October 2024',
    timestamp: '2024-10-10T08:00:00Z',
    user: 'System',
    status: 'success'
  },
  {
    id: 5,
    type: 'integration',
    description: 'New integration established with Workday HCM',
    timestamp: '2024-10-09T14:30:00Z',
    user: 'Admin',
    status: 'success'
  }
];
