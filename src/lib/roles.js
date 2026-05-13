/**
 * Role-based access control definitions.
 * Each role maps to a permissions object.
 * true  = full access
 * false = no access (link hidden & route guarded)
 */

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  SALES_MANAGER: 'sales_manager',
  INVENTORY_MANAGER: 'inventory_manager',
  FINANCE: 'finance',
  HR: 'hr',
  VIEWER: 'viewer',
};

export const ROLE_PERMISSIONS = {
  super_admin: {
    ALL: true,
  },

  admin: {
    dashboard: true,
    ai_assistant: true,
    crm: true,
    sales: true,
    inventory: true,
    workflows: true,
    forecasting: true,
    finance: true,
    hr: true,
    analytics: true,
    connector: true,
    users: true,
    settings: true,
    logs: true,
    hubspot: true,
  },

  manager: {
    dashboard: true,
    ai_assistant: true,
    crm: true,
    sales: true,
    inventory: true,
    workflows: true,
    forecasting: true,
    finance: true,
    hr: false,
    analytics: true,
    connector: false,
    users: false,
    settings: false,
    logs: false,
    hubspot: true,
  },

  sales_manager: {
    dashboard: true,
    ai_assistant: true,
    crm: true,
    sales: true,
    inventory: true,
    forecasting: true,
    analytics: true,
    workflows: false,
    finance: false,
    hr: false,
    connector: false,
    users: false,
    settings: false,
    logs: false,
    hubspot: true,
  },

  inventory_manager: {
    dashboard: true,
    ai_assistant: true,
    inventory: true,
    forecasting: true,
    analytics: true,
    crm: false,
    sales: false,
    workflows: false,
    finance: false,
    hr: false,
    connector: false,
    users: false,
    settings: false,
    logs: false,
    hubspot: false,
  },

  finance: {
    dashboard: true,
    ai_assistant: true,
    finance: true,
    analytics: true,
    forecasting: true,
    crm: false,
    sales: false,
    inventory: false,
    workflows: false,
    hr: false,
    connector: false,
    users: false,
    settings: false,
    logs: false,
    hubspot: false,
  },

  hr: {
    dashboard: true,
    ai_assistant: true,
    hr: true,
    finance: false,
    crm: false,
    sales: false,
    inventory: false,
    forecasting: false,
    analytics: false,
    workflows: false,
    connector: false,
    users: false,
    settings: false,
    logs: false,
    hubspot: false,
  },

  viewer: {
    dashboard: true,
    analytics: true,
    ai_assistant: false,
    crm: false,
    sales: false,
    inventory: false,
    forecasting: false,
    finance: false,
    hr: false,
    workflows: false,
    connector: false,
    users: false,
    settings: false,
    logs: false,
    hubspot: false,
  },
};

/**
 * Check if a role has access to a given permission key.
 * @param {string} role  - one of ROLES values
 * @param {string} permission - e.g. 'finance', 'crm', 'users'
 * @returns {boolean}
 */
export function hasPermission(role, permission) {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role];
  if (!perms) return false;
  if (perms.ALL === true) return true;
  return perms[permission] === true;
}

/**
 * Return a human-readable label for a role slug.
 */
export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  manager: 'Manager',
  sales_manager: 'Sales Manager',
  inventory_manager: 'Inventory Manager',
  finance: 'Finance',
  hr: 'HR',
  viewer: 'Viewer',
};
