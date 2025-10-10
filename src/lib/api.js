import { delay } from './utils';

// Mock data
const customers = [
  { id: 1, name: 'Acme Corp', email: 'contact@acme.com', status: 'active', revenue: 125000, joinDate: '2024-01-15' },
  { id: 2, name: 'Tech Solutions Inc', email: 'info@techsol.com', status: 'active', revenue: 89000, joinDate: '2024-02-20' },
  { id: 3, name: 'Global Enterprises', email: 'hello@global.com', status: 'inactive', revenue: 156000, joinDate: '2023-11-10' },
  { id: 4, name: 'Innovation Labs', email: 'contact@innovate.com', status: 'active', revenue: 203000, joinDate: '2024-03-05' },
  { id: 5, name: 'Future Systems', email: 'info@future.com', status: 'pending', revenue: 67000, joinDate: '2024-04-12' },
];

const products = [
  { id: 1, name: 'Enterprise Software License', sku: 'ESL-001', currentStock: 45, reorderLevel: 20, price: 2500, category: 'Software' },
  { id: 2, name: 'Professional Services Package', sku: 'PSP-002', currentStock: 12, reorderLevel: 10, price: 5000, category: 'Services' },
  { id: 3, name: 'Cloud Infrastructure Setup', sku: 'CIS-003', currentStock: 8, reorderLevel: 15, price: 8000, category: 'Infrastructure' },
  { id: 4, name: 'Data Analytics Platform', sku: 'DAP-004', currentStock: 23, reorderLevel: 25, price: 3200, category: 'Analytics' },
  { id: 5, name: 'Security Audit Service', sku: 'SAS-005', currentStock: 5, reorderLevel: 10, price: 4500, category: 'Security' },
];

const suppliers = [
  { id: 1, name: 'TechVendor Solutions', contact: 'John Smith', email: 'john@techvendor.com', productsSupplied: ['Software', 'Hardware'], status: 'active' },
  { id: 2, name: 'Global Supply Chain', contact: 'Sarah Johnson', email: 'sarah@globalsupply.com', productsSupplied: ['Infrastructure', 'Services'], status: 'active' },
  { id: 3, name: 'Innovation Partners', contact: 'Mike Chen', email: 'mike@innovation.com', productsSupplied: ['Analytics', 'Security'], status: 'pending' },
  { id: 4, name: 'Enterprise Resources', contact: 'Lisa Wong', email: 'lisa@enterprise.com', productsSupplied: ['Software', 'Services'], status: 'active' },
];

const transactions = [
  { id: 1, customerId: 1, amount: 25000, date: '2024-10-08', type: 'sale', status: 'completed' },
  { id: 2, customerId: 2, amount: 15000, date: '2024-10-07', type: 'sale', status: 'completed' },
  { id: 3, customerId: 4, amount: 35000, date: '2024-10-06', type: 'sale', status: 'pending' },
  { id: 4, customerId: 1, amount: 12000, date: '2024-10-05', type: 'sale', status: 'completed' },
  { id: 5, customerId: 3, amount: 28000, date: '2024-10-04', type: 'sale', status: 'failed' },
];

const employees = [
  { id: 1, name: 'Alice Johnson', department: 'Sales', position: 'Sales Manager', email: 'alice@company.com', startDate: '2023-01-15' },
  { id: 2, name: 'Bob Smith', department: 'Engineering', position: 'Senior Developer', email: 'bob@company.com', startDate: '2023-03-20' },
  { id: 3, name: 'Carol Davis', department: 'HR', position: 'HR Specialist', email: 'carol@company.com', startDate: '2023-02-10' },
  { id: 4, name: 'David Wilson', department: 'Finance', position: 'Financial Analyst', email: 'david@company.com', startDate: '2023-04-05' },
];

const activities = [
  { id: 1, type: 'sale', description: 'New sale completed - $25,000', timestamp: '2024-10-10T10:30:00Z', user: 'Alice Johnson' },
  { id: 2, type: 'inventory', description: 'Low stock alert for ESL-001', timestamp: '2024-10-10T09:15:00Z', user: 'System' },
  { id: 3, type: 'customer', description: 'New customer registered - Innovation Labs', timestamp: '2024-10-10T08:45:00Z', user: 'Bob Smith' },
  { id: 4, type: 'anomaly', description: 'Unusual spike in server usage detected', timestamp: '2024-10-10T07:30:00Z', user: 'System' },
];

const anomalies = [
  { id: 1, type: 'revenue', severity: 'high', description: 'Revenue drop of 15% compared to last week', detected: '2024-10-10T08:00:00Z', status: 'open' },
  { id: 2, type: 'inventory', severity: 'medium', description: 'Unusual inventory depletion pattern detected', detected: '2024-10-09T14:30:00Z', status: 'investigating' },
  { id: 3, type: 'customer', severity: 'low', description: 'Customer churn rate slightly above normal', detected: '2024-10-08T12:15:00Z', status: 'resolved' },
];

// Generate time series data for charts
const generateTimeSeriesData = (days, baseValue, variance) => {
  const data = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const value = baseValue + (Math.random() - 0.5) * variance;
    data.push({
      date: date.toISOString().split('T')[0],
      value: Math.max(0, Math.round(value)),
    });
  }
  
  return data;
};

const revenueData = generateTimeSeriesData(30, 50000, 20000);
const salesData = [
  { category: 'Software', value: 450000 },
  { category: 'Services', value: 320000 },
  { category: 'Infrastructure', value: 280000 },
  { category: 'Analytics', value: 180000 },
  { category: 'Security', value: 150000 },
];

// API Functions
export const authService = {
  async login(email, password) {
    await delay(1000);
    if (email === 'admin@zettasynk.com' && password === 'admin123') {
      const user = { id: 1, name: 'John Doe', email, role: 'admin' };
      localStorage.setItem('user', JSON.stringify(user));
      return { success: true, user };
    }
    throw new Error('Invalid credentials');
  },

  async signup(userData) {
    await delay(1000);
    const user = { ...userData, id: Date.now(), role: 'user' };
    localStorage.setItem('user', JSON.stringify(user));
    return { success: true, user };
  },

  async logout() {
    await delay(500);
    localStorage.removeItem('user');
    return { success: true };
  },

  getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
};

export const dashboardService = {
  async getKPIs() {
    await delay(800);
    return {
      totalRevenue: 1380000,
      activeCustomers: customers.filter(c => c.status === 'active').length,
      pendingOrders: transactions.filter(t => t.status === 'pending').length,
      inventoryAlerts: products.filter(p => p.currentStock <= p.reorderLevel).length,
    };
  },

  async getRevenueData() {
    await delay(600);
    return revenueData;
  },

  async getSalesData() {
    await delay(500);
    return salesData;
  },

  async getRecentActivities() {
    await delay(400);
    return activities.slice(0, 5);
  },
};

export const inventoryService = {
  async getProducts() {
    await delay(700);
    return products;
  },

  async addProduct(product) {
    await delay(800);
    const newProduct = { ...product, id: Date.now() };
    products.push(newProduct);
    return newProduct;
  },

  async updateProduct(id, updates) {
    await delay(600);
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
      products[index] = { ...products[index], ...updates };
      return products[index];
    }
    throw new Error('Product not found');
  },

  async deleteProduct(id) {
    await delay(500);
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
      products.splice(index, 1);
      return { success: true };
    }
    throw new Error('Product not found');
  },
};

export const supplierService = {
  async getSuppliers() {
    await delay(600);
    return suppliers;
  },

  async addSupplier(supplier) {
    await delay(800);
    const newSupplier = { ...supplier, id: Date.now() };
    suppliers.push(newSupplier);
    return newSupplier;
  },

  async updateSupplier(id, updates) {
    await delay(600);
    const index = suppliers.findIndex(s => s.id === id);
    if (index !== -1) {
      suppliers[index] = { ...suppliers[index], ...updates };
      return suppliers[index];
    }
    throw new Error('Supplier not found');
  },
};

export const analyticsService = {
  async getForecastData() {
    await delay(1000);
    return generateTimeSeriesData(90, 60000, 25000);
  },

  async getChurnPrediction() {
    await delay(800);
    return {
      riskScore: 23,
      trend: 'decreasing',
      predictions: generateTimeSeriesData(30, 15, 8),
    };
  },

  async getAnomalies() {
    await delay(600);
    return anomalies;
  },

  async resolveAnomaly(id) {
    await delay(500);
    const index = anomalies.findIndex(a => a.id === id);
    if (index !== -1) {
      anomalies[index].status = 'resolved';
      return anomalies[index];
    }
    throw new Error('Anomaly not found');
  },
};

export const chatService = {
  async sendMessage(message) {
    await delay(1200);
    
    // Simple response logic based on message content
    let response = "I'm analyzing your request...";
    
    if (message.toLowerCase().includes('sales') || message.toLowerCase().includes('revenue')) {
      response = `Based on current data, total revenue is $${dashboardService.getKPIs().then(kpis => kpis.totalRevenue.toLocaleString())}. Sales are trending upward with Software category leading at $450,000.`;
    } else if (message.toLowerCase().includes('inventory') || message.toLowerCase().includes('stock')) {
      response = `Current inventory status: ${products.filter(p => p.currentStock <= p.reorderLevel).length} items need reordering. ESL-001 and SAS-005 are running low.`;
    } else if (message.toLowerCase().includes('customer')) {
      response = `We have ${customers.filter(c => c.status === 'active').length} active customers. Innovation Labs is our highest revenue customer at $203,000.`;
    } else if (message.toLowerCase().includes('anomaly') || message.toLowerCase().includes('alert')) {
      response = `There are ${anomalies.filter(a => a.status === 'open').length} open anomalies requiring attention. High priority: Revenue drop of 15% detected.`;
    }
    
    return {
      id: Date.now(),
      message: response,
      timestamp: new Date().toISOString(),
      type: 'assistant',
    };
  },
};

export const queryService = {
  async executeQuery(filters) {
    await delay(1000);
    
    // Mock query execution based on filters
    let results = [];
    
    if (filters.metric === 'revenue') {
      results = revenueData.slice(-30);
    } else if (filters.metric === 'sales') {
      results = salesData;
    } else if (filters.metric === 'customers') {
      results = customers.map(c => ({
        name: c.name,
        revenue: c.revenue,
        status: c.status,
      }));
    }
    
    return {
      data: results,
      summary: {
        totalRecords: results.length,
        avgValue: results.reduce((sum, item) => sum + (item.value || item.revenue || 0), 0) / results.length,
      },
    };
  },
};
