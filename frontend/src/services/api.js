/**
 * Centralized REST API Service for Smart Stationery Inventory System
 * Communicates with Core Java 21 REST backend at http://localhost:8080/api
 */

export const getBaseUrl = () => {
  // 1. Browser localStorage override for easy runtime switching on hosted platforms (e.g., Vercel)
  if (typeof window !== 'undefined' && window.localStorage?.getItem('STATIONERY_API_URL')) {
    let url = window.localStorage.getItem('STATIONERY_API_URL').trim();
    if (url.endsWith('/')) url = url.slice(0, -1);
    return url.endsWith('/api') ? url : `${url}/api`;
  }

  // 2. Environment variable (e.g., set in Vercel Project Settings or .env.production)
  if (import.meta.env?.VITE_API_BASE_URL && import.meta.env.VITE_API_BASE_URL.trim()) {
    let url = import.meta.env.VITE_API_BASE_URL.trim();
    if (url.endsWith('/')) url = url.slice(0, -1);
    return url.endsWith('/api') ? url : `${url}/api`;
  }

  if (typeof window === 'undefined') return 'http://localhost:8080/api';

  // 3. Local Vite dev server
  if (['5173', '5174', '5175', '5176', '3000'].includes(window.location.port)) {
    return 'http://localhost:8080/api';
  }

  // 4. Standalone same-origin deployment
  return `${window.location.origin}/api`;
};

export const setCustomApiUrl = (url) => {
  if (typeof window === 'undefined') return;
  if (!url || !url.trim()) {
    window.localStorage.removeItem('STATIONERY_API_URL');
  } else {
    window.localStorage.setItem('STATIONERY_API_URL', url.trim());
  }
};

export const clearCustomApiUrl = () => {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem('STATIONERY_API_URL');
  }
};

export const checkHealth = async () => {
  try {
    const res = await request('/reports/dashboard');
    return { ok: true, data: res };
  } catch (err) {
    return { ok: false, error: err.message };
  }
};

async function request(endpoint, options = {}) {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text };
    }

    if (!response.ok) {
      const errorMsg = (data && data.error) ? data.error : `Request failed with status ${response.status}`;
      throw new Error(errorMsg);
    }
    return data;
  } catch (err) {
    console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, err);
    throw err;
  }
}

// -------------------------------------------------------------
// Products API
// -------------------------------------------------------------
export const api = {
  // Products
  getProducts: (search = '', categoryId = '', stockStatus = '') => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (categoryId) params.append('category', categoryId);
    if (stockStatus && stockStatus !== 'ALL') params.append('status', stockStatus);
    const qs = params.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  getProductById: (id) => request(`/products/${id}`),
  createProduct: (product) => request('/products', { method: 'POST', body: JSON.stringify(product) }),
  updateProduct: (id, product) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(product) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => request('/categories'),
  getCategoryById: (id) => request(`/categories/${id}`),
  createCategory: (category) => request('/categories', { method: 'POST', body: JSON.stringify(category) }),
  updateCategory: (id, category) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(category) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Suppliers
  getSuppliers: () => request('/suppliers'),
  getSupplierById: (id) => request(`/suppliers/${id}`),
  createSupplier: (supplier) => request('/suppliers', { method: 'POST', body: JSON.stringify(supplier) }),
  updateSupplier: (id, supplier) => request(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(supplier) }),
  deleteSupplier: (id) => request(`/suppliers/${id}`, { method: 'DELETE' }),

  // Stock Operations
  stockInward: (productId, quantity, remarks) =>
    request('/stock/inward', { method: 'POST', body: JSON.stringify({ productId, quantity, remarks }) }),
  stockOutward: (productId, quantity, remarks) =>
    request('/stock/outward', { method: 'POST', body: JSON.stringify({ productId, quantity, remarks }) }),
  stockDamaged: (productId, quantity, remarks) =>
    request('/stock/damaged', { method: 'POST', body: JSON.stringify({ productId, quantity, remarks }) }),
  getStockHistory: () => request('/stock/history'),

  // Sales (POS)
  recordSale: (productId, quantitySold) =>
    request('/sales', { method: 'POST', body: JSON.stringify({ productId, quantitySold }) }),
  recordBatchSale: (items, customerName = '', paymentMode = 'Cash') =>
    request('/sales', { method: 'POST', body: JSON.stringify({ items, customerName, paymentMode }) }),
  getSalesHistory: () => request('/sales'),

  // Reports & Analytics
  getDashboardSummary: () => request('/reports/dashboard'),
  getLowStockReport: () => request('/reports/low-stock'),
  getValuationReport: () => request('/reports/valuation'),
  getStockMovementReport: () => request('/reports/stock-movement'),

  // Academic Events Knowledge Base (Module 5)
  getAcademicEvents: () => request('/events'),
  createAcademicEvent: (eventData) => request('/events', { method: 'POST', body: JSON.stringify(eventData) }),
  deleteAcademicEvent: (id) => request(`/events/${id}`, { method: 'DELETE' }),

  // Demand Forecasting & Risk Analysis (Module 4 & 6)
  getDemandForecasts: (categoryId = '') => {
    const qs = categoryId ? `?category=${categoryId}` : '';
    return request(`/forecast${qs}`);
  },

  // Intelligent Replenishment & 1-Click Restock (Module 7 & 8)
  getReplenishmentRecommendations: () => request('/reorder'),
  approveRestock: (productId, quantity, remarks = 'Approved Reorder') =>
    request('/reorder', { method: 'POST', body: JSON.stringify({ productId, quantity, remarks }) }),

  // What-If Scenario Analysis (Module 9)
  runWhatIfSimulation: (productId, demandMultiplier = 1.5, leadTimeDelayDays = 0, durationDays = 14) =>
    request('/simulate', {
      method: 'POST',
      body: JSON.stringify({ productId, demandMultiplier, leadTimeDelayDays, durationDays }),
    }),

  // Forecast Accuracy Evaluation (Module 10)
  getEvaluationMetrics: () => request('/evaluation'),

  // Tri-Level Alerts (Module 3 & 6)
  getAlerts: () => request('/alerts'),
};

/**
 * Client-Side CSV Export Utility (Pure JS, zero extra npm libraries)
 */
export function exportToCsv(filename, headers, rows) {
  if (!rows || !rows.length) return;

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headerRow = headers.map(h => escapeCsv(h.label)).join(',');
  const dataRows = rows.map(row => {
    return headers.map(h => escapeCsv(row[h.key])).join(',');
  });

  const csvContent = 'data:text/csv;charset=utf-8,' + [headerRow, ...dataRows].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
