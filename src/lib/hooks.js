import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const API = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
const BASE = `${API}/api/v1`;

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
const fetchJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

/* ═══════════════════════════════════════════════════════════════════════════
   DASHBOARD (Executive)
   ═══════════════════════════════════════════════════════════════════════════ */
export function useDashboardStats(options = {}) {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const [crm, sales, inv, finance, hr] = await Promise.all([
        fetchJson(`${BASE}/crm/stats`).catch(() => null),
        fetchJson(`${BASE}/sales/stats`).catch(() => null),
        fetchJson(`${BASE}/inventory/stats`).catch(() => null),
        fetchJson(`${BASE}/accounting/dashboard`).catch(() => null),
        fetchJson(`${BASE}/hr/stats`).catch(() => null),
      ]);
      return { crm, sales, inv, finance, hr };
    },
    staleTime: 60_000,
    gcTime: 30 * 60_000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
    ...options,
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   CRM
   ═══════════════════════════════════════════════════════════════════════════ */
export function useCrmStats(options = {}) {
  return useQuery({
    queryKey: ['crm-stats'],
    queryFn: () => fetchJson(`${BASE}/crm/stats`),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useCrmStages(options = {}) {
  return useQuery({
    queryKey: ['crm-stages'],
    queryFn: () => fetchJson(`${BASE}/crm/stages`),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useCrmLeads(params = {}, options = {}) {
  const { search = '', stage_id = '', lead_type = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['crm-leads', { search, stage_id, lead_type, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      if (stage_id) qs.set('stage_id', stage_id);
      if (lead_type) qs.set('lead_type', lead_type);
      return fetchJson(`${BASE}/crm/leads?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useCrmContacts(params = {}, options = {}) {
  const { search = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['crm-contacts', { search, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      return fetchJson(`${BASE}/crm/contacts?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useCrmPipeline(limitPerStage = 30, options = {}) {
  return useQuery({
    queryKey: ['crm-pipeline', limitPerStage],
    queryFn: () => fetchJson(`${BASE}/crm/pipeline?limit_per_stage=${limitPerStage}`),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useCrmLeadMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['crm'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${BASE}/crm/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${BASE}/crm/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${BASE}/crm/leads/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const moveStage = useMutation({
    mutationFn: ({ id, stageId }) => fetch(`${BASE}/crm/leads/${id}/stage?stage_id=${stageId}`, {
      method: 'PUT',
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove, moveStage };
}

/* ═══════════════════════════════════════════════════════════════════════════
   SALES
   ═══════════════════════════════════════════════════════════════════════════ */
export function useSalesStats(options = {}) {
  return useQuery({
    queryKey: ['sales-stats'],
    queryFn: () => fetchJson(`${BASE}/sales/stats`),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useSalesOrders(params = {}, options = {}) {
  const { search = '', state = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['sales-orders', { search, state, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      if (state) qs.set('state', state);
      return fetchJson(`${BASE}/sales/orders?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useSalesOrder(orderId, options = {}) {
  return useQuery({
    queryKey: ['sales-order', orderId],
    queryFn: () => fetchJson(`${BASE}/sales/orders/${orderId}`),
    enabled: !!orderId,
    staleTime: 5 * 60_000,
    ...options,
  });
}

export function useSalesProducts(params = {}, options = {}) {
  const { search = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['sales-products', { search, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      return fetchJson(`${BASE}/sales/products?${qs}`);
    },
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useSalesCustomers(search = '', options = {}) {
  return useQuery({
    queryKey: ['sales-customers', search],
    queryFn: () => fetchJson(`${BASE}/sales/customers?limit=100${search ? `&search=${search}` : ''}`),
    staleTime: 10 * 60_000,
    ...options,
  });
}

export function useSalesOrderMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['sales'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${BASE}/sales/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${BASE}/sales/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${BASE}/sales/orders/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

export function useSalesProductMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['sales'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${BASE}/sales/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${BASE}/sales/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${BASE}/sales/products/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

/* ═══════════════════════════════════════════════════════════════════════════
   INVENTORY
   ═══════════════════════════════════════════════════════════════════════════ */
export function useInventoryStats(options = {}) {
  return useQuery({
    queryKey: ['inventory-stats'],
    queryFn: () => fetchJson(`${BASE}/inventory/stats`),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    ...options,
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   HR
   ═══════════════════════════════════════════════════════════════════════════ */
export function useHrStats(options = {}) {
  return useQuery({
    queryKey: ['hr-stats'],
    queryFn: () => fetchJson(`${BASE}/hr/stats`),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   ACCOUNTING
   ═══════════════════════════════════════════════════════════════════════════ */
export function useAccountingDashboard(options = {}) {
  return useQuery({
    queryKey: ['accounting-dashboard'],
    queryFn: () => fetchJson(`${BASE}/accounting/dashboard`),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   FORECASTING
   ═══════════════════════════════════════════════════════════════════════════ */
export function useForecastingDashboard(options = {}) {
  return useQuery({
    queryKey: ['forecasting-dashboard'],
    queryFn: () => fetchJson(`${BASE}/forecasting/dashboard`),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   HUBSPOT CRM
   ═══════════════════════════════════════════════════════════════════════════ */
const HUBSPOT = `${BASE}/hubspot`;

export function useHubspotStats(options = {}) {
  return useQuery({
    queryKey: ['hubspot-stats'],
    queryFn: () => fetchJson(`${HUBSPOT}/stats`),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotContacts(params = {}, options = {}) {
  const { search = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['hubspot-contacts', { search, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      return fetchJson(`${HUBSPOT}/contacts?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotCompanies(params = {}, options = {}) {
  const { search = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['hubspot-companies', { search, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      return fetchJson(`${HUBSPOT}/companies?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotDeals(params = {}, options = {}) {
  const { search = '', stage_id = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['hubspot-deals', { search, stage_id, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      if (stage_id) qs.set('stage_id', stage_id);
      return fetchJson(`${HUBSPOT}/deals?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotProducts(params = {}, options = {}) {
  const { search = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['hubspot-products', { search, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      return fetchJson(`${HUBSPOT}/products?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotTickets(params = {}, options = {}) {
  const { search = '', status = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['hubspot-tickets', { search, status, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      if (status) qs.set('status', status);
      return fetchJson(`${HUBSPOT}/tickets?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotOrders(params = {}, options = {}) {
  const { search = '', stage_id = '', offset = 0, limit = 20 } = params;
  return useQuery({
    queryKey: ['hubspot-orders', { search, stage_id, offset, limit }],
    queryFn: () => {
      const qs = new URLSearchParams({ offset, limit });
      if (search) qs.set('search', search);
      if (stage_id) qs.set('stage_id', stage_id);
      return fetchJson(`${HUBSPOT}/orders?${qs}`);
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: true,
    ...options,
  });
}

export function useHubspotDealPipelines(options = {}) {
  return useQuery({
    queryKey: ['hubspot-deal-pipelines'],
    queryFn: () => fetchJson(`${HUBSPOT}/pipelines/deals`),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    ...options,
  });
}

export function useHubspotOrderPipelines(options = {}) {
  return useQuery({
    queryKey: ['hubspot-order-pipelines'],
    queryFn: () => fetchJson(`${HUBSPOT}/pipelines/orders`),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    ...options,
  });
}

export function useHubspotOwners(options = {}) {
  return useQuery({
    queryKey: ['hubspot-owners'],
    queryFn: () => fetchJson(`${HUBSPOT}/owners`),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    ...options,
  });
}

export function useHubspotContactMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['hubspot'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${HUBSPOT}/contacts`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${HUBSPOT}/contacts/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${HUBSPOT}/contacts/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

export function useHubspotCompanyMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['hubspot'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${HUBSPOT}/companies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${HUBSPOT}/companies/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${HUBSPOT}/companies/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

export function useHubspotDealMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['hubspot'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${HUBSPOT}/deals`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${HUBSPOT}/deals/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${HUBSPOT}/deals/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

export function useHubspotProductMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['hubspot'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${HUBSPOT}/products`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${HUBSPOT}/products/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${HUBSPOT}/products/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

export function useHubspotTicketMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['hubspot'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${HUBSPOT}/tickets`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${HUBSPOT}/tickets/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${HUBSPOT}/tickets/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

export function useHubspotOrderMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['hubspot'] });

  const create = useMutation({
    mutationFn: (data) => fetch(`${HUBSPOT}/orders`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }) => fetch(`${HUBSPOT}/orders/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  const remove = useMutation({
    mutationFn: (id) => fetch(`${HUBSPOT}/orders/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => invalidate(),
  });

  return { create, update, remove };
}

/* ═══════════════════════════════════════════════════════════════════════════
   PREFETCH HELPERS (for nav hover)
   ═══════════════════════════════════════════════════════════════════════════ */
export function usePrefetchQueries() {
  const qc = useQueryClient();

  return {
    prefetchCrm: () => {
      qc.prefetchQuery({ queryKey: ['crm-stats'], queryFn: () => fetchJson(`${BASE}/crm/stats`), staleTime: 5 * 60_000 });
      qc.prefetchQuery({ queryKey: ['crm-stages'], queryFn: () => fetchJson(`${BASE}/crm/stages`), staleTime: 10 * 60_000 });
    },
    prefetchSales: () => {
      qc.prefetchQuery({ queryKey: ['sales-stats'], queryFn: () => fetchJson(`${BASE}/sales/stats`), staleTime: 5 * 60_000 });
      qc.prefetchQuery({ queryKey: ['sales-orders', { search: '', state: '', offset: 0, limit: 20 }], queryFn: () => fetchJson(`${BASE}/sales/orders?offset=0&limit=20`), staleTime: 5 * 60_000 });
    },
    prefetchInventory: () => {
      qc.prefetchQuery({ queryKey: ['inventory-stats'], queryFn: () => fetchJson(`${BASE}/inventory/stats`), staleTime: 5 * 60_000 });
    },
    prefetchHr: () => {
      qc.prefetchQuery({ queryKey: ['hr-stats'], queryFn: () => fetchJson(`${BASE}/hr/stats`), staleTime: 5 * 60_000 });
    },
    prefetchFinance: () => {
      qc.prefetchQuery({ queryKey: ['accounting-dashboard'], queryFn: () => fetchJson(`${BASE}/accounting/dashboard`), staleTime: 5 * 60_000 });
    },
    prefetchForecasting: () => {
      qc.prefetchQuery({ queryKey: ['forecasting-dashboard'], queryFn: () => fetchJson(`${BASE}/forecasting/dashboard`), staleTime: 10 * 60_000 });
    },
  };
}
