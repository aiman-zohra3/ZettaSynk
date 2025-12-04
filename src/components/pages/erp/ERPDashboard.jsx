'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ModuleCardSkeleton, StatsCardSkeleton } from '@/components/ui/shimmer';
import { 
  Building2, 
  Calculator, 
  ShoppingCart, 
  FileText, 
  Users, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  Receipt,
  CreditCard,
  FileSpreadsheet,
  PenTool,
  UserPlus,
  Calendar,
  Award,
  RefreshCw,
  Car,
  Package,
  Factory,
  ClipboardList,
  ShoppingBag,
  Wrench,
  CheckSquare,
  Globe,
  Store,
  MessageSquare,
  BookOpen,
  GraduationCap,
  Briefcase,
  Timer,
  Settings,
  Headphones,
  CalendarClock,
  MapPin,
  Share2,
  Mail,
  MessageCircle,
  CalendarDays,
  Target,
  BarChart3,
  PhoneCall,
  Lightbulb,
  BookMarked,
  Zap
} from 'lucide-react';

// Icon mapping for modules (maps module names to their icons)
const iconMapping = {
  // FINANCE
  'Accounting': Calculator,
  'Invoicing': Receipt,
  'Expenses': CreditCard,
  'Spreadsheet (BI)': FileSpreadsheet,
  'Documents': FileText,
  'Sign': PenTool,
  // SALES
  'CRM': Users,
  'Sales': TrendingUp,
  'POS Shop': Store,
  'POS Restaurant': ShoppingBag,
  'Subscriptions': RefreshCw,
  'Rental': Calendar,
  // WEBSITES
  'Website Builder': Globe,
  'eCommerce': ShoppingCart,
  'Blog': BookOpen,
  'Forum': MessageSquare,
  'Live Chat': MessageCircle,
  'eLearning': GraduationCap,
  // SUPPLY CHAIN
  'Inventory': Package,
  'Manufacturing': Factory,
  'PLM': Settings,
  'Purchase': ShoppingCart,
  'Maintenance': Wrench,
  'Quality': CheckSquare,
  // HUMAN RESOURCES
  'Employees': Users,
  'Recruitment': UserPlus,
  'Time Off': Calendar,
  'Appraisals': Award,
  'Referrals': Share2,
  'Fleet': Car,
  // MARKETING
  'Social Marketing': Share2,
  'Email Marketing': Mail,
  'SMS Marketing': MessageCircle,
  'Events': CalendarDays,
  'Marketing Automation': Zap,
  'Surveys': ClipboardList,
  // SERVICES
  'Project': Briefcase,
  'Timesheets': Timer,
  'Field Service': MapPin,
  'Helpdesk': Headphones,
  'Planning': CalendarClock,
  'Appointments': CalendarDays,
  // PRODUCTIVITY
  'Discuss': MessageSquare,
  'Approvals': CheckCircle,
  'IoT': Zap,
  'VoIP': PhoneCall,
  'Knowledge': BookMarked,
  'WhatsApp': MessageCircle,
};

// Color mapping by category
const categoryColors = {
  'FINANCE': 'text-emerald-600',
  'SALES': 'text-rose-600',
  'WEBSITES': 'text-purple-600',
  'SUPPLY CHAIN': 'text-amber-600',
  'HUMAN RESOURCES': 'text-indigo-600',
  'MARKETING': 'text-pink-600',
  'SERVICES': 'text-cyan-600',
  'PRODUCTIVITY': 'text-teal-600',
};

// Featured modules that are currently available (from the Odoo screenshot)
const featuredModuleNames = [
  'Blog',
  'Sales',
  'Accounting',
  'Project',
  'Appointments',
  'Inventory',
  'Email Marketing',
  'Employees',
  'Time Off',
  'Recruitment'
];

// Hardcoded modules removed - will be fetched from backend
const erpModulesStatic = [
  // FINANCE
  {
    name: 'Accounting',
    description: 'General ledger, journal entries, financial reporting',
    icon: Calculator,
    status: 'active',
    records: '1,234',
    color: 'text-emerald-600',
    category: 'FINANCE'
  },
  {
    name: 'Invoicing',
    description: 'Invoice creation, billing, payment tracking',
    icon: Receipt,
    status: 'active',
    records: '892',
    color: 'text-emerald-600',
    category: 'FINANCE'
  },
  {
    name: 'Expenses',
    description: 'Expense management, reimbursements, approvals',
    icon: CreditCard,
    status: 'active',
    records: '456',
    color: 'text-emerald-600',
    category: 'FINANCE'
  },
  {
    name: 'Spreadsheet (BI)',
    description: 'Business intelligence, data analysis, reporting',
    icon: FileSpreadsheet,
    status: 'active',
    records: '145',
    color: 'text-emerald-600',
    category: 'FINANCE'
  },
  {
    name: 'Documents',
    description: 'Document management, file storage, version control',
    icon: FileText,
    status: 'active',
    records: '2,341',
    color: 'text-emerald-600',
    category: 'FINANCE'
  },
  {
    name: 'Sign',
    description: 'Digital signatures, document signing, approvals',
    icon: PenTool,
    status: 'active',
    records: '89',
    color: 'text-emerald-600',
    category: 'FINANCE'
  },

  // SALES
  {
    name: 'CRM',
    description: 'Customer relationship management, leads, opportunities',
    icon: Users,
    status: 'active',
    records: '1,567',
    color: 'text-rose-600',
    category: 'SALES'
  },
  {
    name: 'Sales',
    description: 'Sales orders, quotations, pricing management',
    icon: TrendingUp,
    status: 'active',
    records: '892',
    color: 'text-rose-600',
    category: 'SALES'
  },
  {
    name: 'POS Shop',
    description: 'Point of sale for retail, shop management',
    icon: Store,
    status: 'active',
    records: '234',
    color: 'text-rose-600',
    category: 'SALES'
  },
  {
    name: 'POS Restaurant',
    description: 'Restaurant POS, table management, orders',
    icon: ShoppingBag,
    status: 'active',
    records: '156',
    color: 'text-rose-600',
    category: 'SALES'
  },
  {
    name: 'Subscriptions',
    description: 'Recurring billing, subscription management',
    icon: RefreshCw,
    status: 'active',
    records: '423',
    color: 'text-rose-600',
    category: 'SALES'
  },
  {
    name: 'Rental',
    description: 'Equipment rental, booking management',
    icon: Calendar,
    status: 'active',
    records: '78',
    color: 'text-rose-600',
    category: 'SALES'
  },

  // WEBSITES
  {
    name: 'Website Builder',
    description: 'Build and manage company websites',
    icon: Globe,
    status: 'active',
    records: '12',
    color: 'text-purple-600',
    category: 'WEBSITES'
  },
  {
    name: 'eCommerce',
    description: 'Online store, product catalog, shopping cart',
    icon: ShoppingCart,
    status: 'active',
    records: '456',
    color: 'text-purple-600',
    category: 'WEBSITES'
  },
  {
    name: 'Blog',
    description: 'Content management, blog posts, articles',
    icon: BookOpen,
    status: 'active',
    records: '234',
    color: 'text-purple-600',
    category: 'WEBSITES'
  },
  {
    name: 'Forum',
    description: 'Community forums, discussions, Q&A',
    icon: MessageSquare,
    status: 'active',
    records: '567',
    color: 'text-purple-600',
    category: 'WEBSITES'
  },
  {
    name: 'Live Chat',
    description: 'Real-time customer support chat',
    icon: MessageCircle,
    status: 'active',
    records: '1,234',
    color: 'text-purple-600',
    category: 'WEBSITES'
  },
  {
    name: 'eLearning',
    description: 'Online courses, training, certification',
    icon: GraduationCap,
    status: 'active',
    records: '89',
    color: 'text-purple-600',
    category: 'WEBSITES'
  },

  // SUPPLY CHAIN
  {
    name: 'Inventory',
    description: 'Stock management, warehousing, tracking',
    icon: Package,
    status: 'active',
    records: '2,145',
    color: 'text-amber-600',
    category: 'SUPPLY CHAIN'
  },
  {
    name: 'Manufacturing',
    description: 'Production orders, BOM, work orders',
    icon: Factory,
    status: 'active',
    records: '345',
    color: 'text-amber-600',
    category: 'SUPPLY CHAIN'
  },
  {
    name: 'PLM',
    description: 'Product lifecycle management, engineering changes',
    icon: Settings,
    status: 'active',
    records: '178',
    color: 'text-amber-600',
    category: 'SUPPLY CHAIN'
  },
  {
    name: 'Purchase',
    description: 'Purchase orders, vendor management, requisitions',
    icon: ShoppingCart,
    status: 'active',
    records: '678',
    color: 'text-amber-600',
    category: 'SUPPLY CHAIN'
  },
  {
    name: 'Maintenance',
    description: 'Equipment maintenance, preventive maintenance',
    icon: Wrench,
    status: 'active',
    records: '234',
    color: 'text-amber-600',
    category: 'SUPPLY CHAIN'
  },
  {
    name: 'Quality',
    description: 'Quality control, inspections, quality alerts',
    icon: CheckSquare,
    status: 'active',
    records: '456',
    color: 'text-amber-600',
    category: 'SUPPLY CHAIN'
  },

  // HUMAN RESOURCES
  {
    name: 'Employees',
    description: 'Employee database, organizational chart',
    icon: Users,
    status: 'active',
    records: '342',
    color: 'text-indigo-600',
    category: 'HUMAN RESOURCES'
  },
  {
    name: 'Recruitment',
    description: 'Job postings, applications, hiring pipeline',
    icon: UserPlus,
    status: 'active',
    records: '89',
    color: 'text-indigo-600',
    category: 'HUMAN RESOURCES'
  },
  {
    name: 'Time Off',
    description: 'Leave management, vacation requests, approvals',
    icon: Calendar,
    status: 'active',
    records: '567',
    color: 'text-indigo-600',
    category: 'HUMAN RESOURCES'
  },
  {
    name: 'Appraisals',
    description: 'Performance reviews, employee evaluations',
    icon: Award,
    status: 'active',
    records: '234',
    color: 'text-indigo-600',
    category: 'HUMAN RESOURCES'
  },
  {
    name: 'Referrals',
    description: 'Employee referral program management',
    icon: Share2,
    status: 'active',
    records: '45',
    color: 'text-indigo-600',
    category: 'HUMAN RESOURCES'
  },
  {
    name: 'Fleet',
    description: 'Vehicle management, maintenance, assignments',
    icon: Car,
    status: 'active',
    records: '67',
    color: 'text-indigo-600',
    category: 'HUMAN RESOURCES'
  },

  // MARKETING
  {
    name: 'Social Marketing',
    description: 'Social media campaigns, post scheduling',
    icon: Share2,
    status: 'active',
    records: '345',
    color: 'text-pink-600',
    category: 'MARKETING'
  },
  {
    name: 'Email Marketing',
    description: 'Email campaigns, newsletters, automation',
    icon: Mail,
    status: 'active',
    records: '1,234',
    color: 'text-pink-600',
    category: 'MARKETING'
  },
  {
    name: 'SMS Marketing',
    description: 'SMS campaigns, bulk messaging',
    icon: MessageCircle,
    status: 'active',
    records: '567',
    color: 'text-pink-600',
    category: 'MARKETING'
  },
  {
    name: 'Events',
    description: 'Event management, registrations, ticketing',
    icon: CalendarDays,
    status: 'active',
    records: '89',
    color: 'text-pink-600',
    category: 'MARKETING'
  },
  {
    name: 'Marketing Automation',
    description: 'Automated workflows, lead nurturing',
    icon: Zap,
    status: 'active',
    records: '234',
    color: 'text-pink-600',
    category: 'MARKETING'
  },
  {
    name: 'Surveys',
    description: 'Customer surveys, feedback collection',
    icon: ClipboardList,
    status: 'active',
    records: '145',
    color: 'text-pink-600',
    category: 'MARKETING'
  },

  // SERVICES
  {
    name: 'Project',
    description: 'Project management, tasks, milestones',
    icon: Briefcase,
    status: 'active',
    records: '234',
    color: 'text-cyan-600',
    category: 'SERVICES'
  },
  {
    name: 'Timesheets',
    description: 'Time tracking, timesheet management',
    icon: Timer,
    status: 'active',
    records: '1,456',
    color: 'text-cyan-600',
    category: 'SERVICES'
  },
  {
    name: 'Field Service',
    description: 'On-site service management, work orders',
    icon: MapPin,
    status: 'active',
    records: '345',
    color: 'text-cyan-600',
    category: 'SERVICES'
  },
  {
    name: 'Helpdesk',
    description: 'Ticket management, customer support',
    icon: Headphones,
    status: 'active',
    records: '892',
    color: 'text-cyan-600',
    category: 'SERVICES'
  },
  {
    name: 'Planning',
    description: 'Resource planning, capacity management',
    icon: CalendarClock,
    status: 'active',
    records: '167',
    color: 'text-cyan-600',
    category: 'SERVICES'
  },
  {
    name: 'Appointments',
    description: 'Appointment scheduling, calendar management',
    icon: CalendarDays,
    status: 'active',
    records: '678',
    color: 'text-cyan-600',
    category: 'SERVICES'
  },

  // PRODUCTIVITY
  {
    name: 'Discuss',
    description: 'Internal messaging, team collaboration',
    icon: MessageSquare,
    status: 'active',
    records: '2,345',
    color: 'text-teal-600',
    category: 'PRODUCTIVITY'
  },
  {
    name: 'Approvals',
    description: 'Approval workflows, request management',
    icon: CheckCircle,
    status: 'active',
    records: '456',
    color: 'text-teal-600',
    category: 'PRODUCTIVITY'
  },
  {
    name: 'IoT',
    description: 'Internet of Things device management',
    icon: Zap,
    status: 'active',
    records: '89',
    color: 'text-teal-600',
    category: 'PRODUCTIVITY'
  },
  {
    name: 'VoIP',
    description: 'Voice over IP, phone system integration',
    icon: PhoneCall,
    status: 'active',
    records: '234',
    color: 'text-teal-600',
    category: 'PRODUCTIVITY'
  },
  {
    name: 'Knowledge',
    description: 'Knowledge base, documentation, wikis',
    icon: BookMarked,
    status: 'active',
    records: '567',
    color: 'text-teal-600',
    category: 'PRODUCTIVITY'
  },
  {
    name: 'WhatsApp',
    description: 'WhatsApp Business integration',
    icon: MessageCircle,
    status: 'active',
    records: '1,234',
    color: 'text-teal-600',
    category: 'PRODUCTIVITY'
  },
];

const statusConfig = {
  active: { variant: 'success', icon: CheckCircle, label: 'Active' },
  warning: { variant: 'warning', icon: AlertCircle, label: 'Warning' },
  inactive: { variant: 'secondary', icon: Clock, label: 'Inactive' },
};

export function ERPDashboard() {
  const [selectedCategory, setSelectedCategory] = React.useState('ALL');
  const [displayComingSoonCount, setDisplayComingSoonCount] = React.useState(8);
  const [loading, setLoading] = React.useState(true);
  const [allModules, setAllModules] = React.useState([]);
  const [error, setError] = React.useState(null);
  
  const categories = ['ALL', 'FINANCE', 'SALES', 'WEBSITES', 'SUPPLY CHAIN', 'HUMAN RESOURCES', 'MARKETING', 'SERVICES', 'PRODUCTIVITY'];
  
  // Fetch Odoo module data on component mount
  React.useEffect(() => {
    const fetchOdooData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/odoo/modules');
        const result = await response.json();
        
        if (result.success && result.data) {
          // Map backend data to frontend module structure
          const fetchedModules = result.data.map(module => ({
            name: module.name,
            description: module.description || `Manage ${module.name.toLowerCase()} operations`,
            icon: iconMapping[module.name] || Building2,
            status: module.status || 'active',
            records: module.records || '0',
            color: categoryColors[module.category] || 'text-gray-600',
            category: module.category || 'PRODUCTIVITY',
            available: module.available !== undefined ? module.available : true
          }));
          
          // Merge with static modules - update static ones with fetched data
          const mergedModules = erpModulesStatic.map(staticModule => {
            const fetchedModule = fetchedModules.find(fm => fm.name === staticModule.name);
            if (fetchedModule) {
              // Use fetched data but keep static icon, description, color if not provided
              return {
                ...staticModule,
                records: fetchedModule.records,
                status: fetchedModule.status,
                available: fetchedModule.available
              };
            }
            return staticModule;
          });
          
          setAllModules(mergedModules);
        } else {
          // If fetch fails, use static modules
          console.warn('Failed to fetch modules, using static data:', result.message);
          setAllModules(erpModulesStatic);
        }
      } catch (err) {
        console.error('Error fetching Odoo data, using static data:', err);
        setError(err.message);
        // Fallback to static modules
        setAllModules(erpModulesStatic);
      } finally {
        setLoading(false);
      }
    };
    
    fetchOdooData();
  }, []);
  
  // Use merged modules
  const modulesToUse = allModules;
  
  // Separate featured and coming soon modules
  const featuredModules = modulesToUse.filter(module => 
    featuredModuleNames.includes(module.name)
  );
  
  const comingSoonModules = modulesToUse.filter(module => 
    !featuredModuleNames.includes(module.name)
  );
  
  // Filter by category
  const filteredFeaturedModules = selectedCategory === 'ALL' 
    ? featuredModules 
    : featuredModules.filter(module => module.category === selectedCategory);
  
  const filteredComingSoonModules = selectedCategory === 'ALL' 
    ? comingSoonModules 
    : comingSoonModules.filter(module => module.category === selectedCategory);
  
  const visibleComingSoonModules = filteredComingSoonModules.slice(0, displayComingSoonCount);
  
  const hasMoreComingSoon = displayComingSoonCount < filteredComingSoonModules.length;
  
  const activeModules = modulesToUse.filter(m => m.status === 'active').length;
  const totalRecords = modulesToUse.reduce((sum, m) => sum + parseInt(m.records.replace(/,/g, '')), 0);
  
  const handleLoadMore = () => {
    setDisplayComingSoonCount(prev => prev + 8);
  };
  
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setDisplayComingSoonCount(8); // Reset display count when changing category
  };

  const router = useRouter();

  const handleViewDetails = (moduleName) => {
    // Convert module name to URL-friendly format
    const moduleSlug = moduleName.toLowerCase().replace(/ /g, '-');
    router.push(`/erp/${moduleSlug}`);
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">ERP System (Odoo)</h1>
            <p className="text-muted-foreground">
              Enterprise Resource Planning - Complete suite of integrated business applications
            </p>
          </div>
          {loading && (
            <Badge variant="secondary" className="flex items-center gap-2">
              <div className="animate-spin h-3 w-3 border-2 border-current border-t-transparent rounded-full" />
              Loading data...
            </Badge>
          )}
          {error && (
            <Badge variant="destructive">
              Connection Error
            </Badge>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <StatsCardSkeleton />
            <StatsCardSkeleton />
            <StatsCardSkeleton />
            <StatsCardSkeleton />
          </>
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Modules</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{featuredModules.length}</div>
                <p className="text-xs text-muted-foreground">
                  Available now ({comingSoonModules.length} coming soon)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Modules</CardTitle>
                <FileText className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{allModules.length}</div>
                <p className="text-xs text-muted-foreground">
                  Complete ERP suite
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Categories</CardTitle>
                <Building2 className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">8</div>
                <p className="text-xs text-muted-foreground">
                  Module categories
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Data Sync</CardTitle>
                <TrendingUp className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {error ? '0%' : '99.9%'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {error ? 'Connection error' : 'Uptime this month'}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Category Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Module Categories</CardTitle>
          <CardDescription>
            Filter modules by category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => handleCategoryChange(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Featured Modules - Available Now */}
      <div>
        <h2 className="text-xl font-semibold mb-4">
          {selectedCategory === 'ALL' ? 'Available Modules' : `${selectedCategory} - Available`}
          {!loading && (
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({filteredFeaturedModules.length} modules)
            </span>
          )}
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading ? (
            <>
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
              <ModuleCardSkeleton />
            </>
          ) : filteredFeaturedModules.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Modules Found</h3>
              <p className="text-muted-foreground">
                {error ? 'Failed to load modules. Please try again later.' : 'No modules available in this category.'}
              </p>
            </div>
          ) : (
            filteredFeaturedModules.map((module) => {
            const Icon = module.icon;
            const statusInfo = statusConfig[module.status];
            const StatusIcon = statusInfo.icon;

            return (
              <Card key={module.name} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Icon className={`h-8 w-8 ${module.color}`} />
                      <div>
                        <CardTitle className="text-lg">{module.name}</CardTitle>
                      </div>
                    </div>
                    <Badge variant={statusInfo.variant} className="flex items-center gap-1">
                      <StatusIcon className="h-3 w-3" />
                      {statusInfo.label}
                    </Badge>
                  </div>
                  <CardDescription className="mt-2">
                    {module.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold">{module.records}</p>
                      <p className="text-xs text-muted-foreground">Records</p>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleViewDetails(module.name)}
                    >
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
            })
          )}
        </div>
      </div>

      {/* Coming Soon Modules */}
      {!loading && filteredComingSoonModules.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span>Coming Soon</span>
            <Badge variant="secondary" className="text-xs">
              {filteredComingSoonModules.length} modules
            </Badge>
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            These modules are currently in development and will be available soon.
          </p>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleComingSoonModules.map((module) => {
              const Icon = module.icon;
              const statusInfo = statusConfig[module.status];
              const StatusIcon = statusInfo.icon;

              return (
                <Card key={module.name} className="hover:shadow-md transition-shadow opacity-60">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Icon className={`h-8 w-8 ${module.color}`} />
                        <div>
                          <CardTitle className="text-lg">{module.name}</CardTitle>
                        </div>
                      </div>
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Coming Soon
                      </Badge>
                    </div>
                    <CardDescription className="mt-2">
                      {module.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">In Development</p>
                      </div>
                      <Button variant="outline" size="sm" disabled>
                        Coming Soon
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {/* Load More Coming Soon Button */}
          {hasMoreComingSoon && (
            <div className="flex justify-center mt-8">
              <Button 
                onClick={handleLoadMore}
                variant="outline"
                size="lg"
                className="min-w-[200px]"
              >
                Load More Modules
                <span className="ml-2 text-xs text-muted-foreground">
                  ({filteredComingSoonModules.length - displayComingSoonCount} remaining)
                </span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent ERP Activities</CardTitle>
          <CardDescription>
            Latest system activities and updates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Financial data sync completed</p>
                <p className="text-xs text-muted-foreground">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Project Management module needs attention</p>
                <p className="text-xs text-muted-foreground">15 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">New procurement orders processed</p>
                <p className="text-xs text-muted-foreground">1 hour ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">HR payroll calculation completed</p>
                <p className="text-xs text-muted-foreground">3 hours ago</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Integration Status */}
      <Card>
        <CardHeader>
          <CardTitle>System Integrations</CardTitle>
          <CardDescription>
            Connected ERP systems and their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { name: 'SAP ECC', status: 'Connected', lastSync: '2 mins ago', color: 'text-green-600' },
              { name: 'Oracle ERP', status: 'Connected', lastSync: '5 mins ago', color: 'text-green-600' },
              { name: 'Microsoft Dynamics', status: 'Syncing', lastSync: 'In progress', color: 'text-blue-600' },
              { name: 'NetSuite', status: 'Connected', lastSync: '1 hour ago', color: 'text-green-600' },
            ].map((integration, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <Building2 className={`h-5 w-5 ${integration.color}`} />
                  <div>
                    <p className="font-medium">{integration.name}</p>
                    <p className="text-xs text-muted-foreground">Last sync: {integration.lastSync}</p>
                  </div>
                </div>
                <Badge variant={integration.status === 'Connected' ? 'success' : 'default'}>
                  {integration.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
