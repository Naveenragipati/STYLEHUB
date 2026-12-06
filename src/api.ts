import type { CartItem, CatalogFilters, Category, Order, Product, Review, User } from './types';

// In-memory guest identifier and Bearer tokens (never persisted in localStorage/sessionStorage)
const clientSessionId =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `guest-${Math.random().toString(36).slice(2, 12)}`;

let customerToken: string | null = null;
let adminToken: string | null = null;

export function setCustomerToken(token: string | null): void {
  customerToken = token;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getCustomerToken(): string | null {
  return customerToken;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function apiFetch<T>(
  url: string,
  options: RequestInit & { useAdminToken?: boolean } = {}
): Promise<T> {
  const { useAdminToken, headers, ...rest } = options;
  const token = useAdminToken ? adminToken : customerToken;
  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Client-Id': clientSessionId,
    ...(headers as Record<string, string> | undefined),
  };
  if (token) {
    mergedHeaders['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...rest, headers: mergedHeaders });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getCategories: () => apiFetch<{ categories: Category[] }>('/api/categories'),

  getProducts: (filters: Partial<CatalogFilters> & { includeUnavailable?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.department && filters.department !== 'All') params.set('department', filters.department);
    if (filters.category && filters.category !== 'All') params.set('category', filters.category);
    if (filters.brand && filters.brand !== 'All') params.set('brand', filters.brand);
    if (filters.size && filters.size !== 'All') params.set('size', filters.size);
    if (filters.color && filters.color !== 'All') params.set('color', filters.color);
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.tag) params.set('tag', filters.tag);
    if (filters.collection) params.set('collection', filters.collection);
    if (filters.includeUnavailable) params.set('includeUnavailable', '1');
    const qs = params.toString();
    return apiFetch<{ products: Product[]; brands: string[] }>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  getProductDetail: (id: number) =>
    apiFetch<{ product: Product; relatedProducts: Product[]; reviews: Review[] }>(`/api/products/${id}`),

  addReview: (productId: number, payload: { authorName: string; rating: number; comment: string }) =>
    apiFetch<{ reviews: Review[] }>(`/api/products/${productId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getHomepageReviews: () => apiFetch<{ reviews: Review[] }>('/api/reviews'),

  subscribeNewsletter: (email: string) =>
    apiFetch<{ ok: boolean; message: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  // Cart
  getCart: () => apiFetch<{ items: CartItem[] }>('/api/cart'),
  addToCart: (payload: { productId: number; size: string; color: string; quantity?: number }) =>
    apiFetch<{ ok: boolean }>('/api/cart', { method: 'POST', body: JSON.stringify(payload) }),
  updateCartQty: (cartId: number, quantity: number) =>
    apiFetch<{ ok: boolean }>(`/api/cart/${cartId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  removeCartItem: (cartId: number) => apiFetch<{ ok: boolean }>(`/api/cart/${cartId}`, { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => apiFetch<{ items: Product[] }>('/api/wishlist'),
  toggleWishlist: (productId: number) =>
    apiFetch<{ saved: boolean }>('/api/wishlist/toggle', { method: 'POST', body: JSON.stringify({ productId }) }),

  // Checkout & Orders
  checkout: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
    paymentMethod: string;
    testCardNumber?: string;
    testUpiId?: string;
  }) => apiFetch<{ order: Order; items: NonNullable<Order['items']> }>('/api/checkout', { method: 'POST', body: JSON.stringify(payload) }),

  getMyOrders: () => apiFetch<{ orders: Order[] }>('/api/orders'),
  lookupOrder: (orderNumber: string, email: string) =>
    apiFetch<{ orders: Order[] }>(
      `/api/orders?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`
    ),

  // Customer Auth
  register: (payload: { name: string; email: string; password: string; phone?: string }) =>
    apiFetch<{ token: string; user: User }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload: { name: string; phone: string; address: string; city: string; postalCode: string }) =>
    apiFetch<{ user: User }>('/api/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),

  // Admin Portal
  getAdminStatus: () =>
    apiFetch<{ needsClaim: boolean; envConfigured: boolean; isAuthenticated: boolean }>('/api/admin/status', {
      useAdminToken: true,
    }),
  claimAdmin: (passcode: string) =>
    apiFetch<{ token: string; isAdmin: boolean }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  loginAdmin: (passcode: string) =>
    apiFetch<{ token: string; isAdmin: boolean }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  getAdminOverview: () =>
    apiFetch<{
      totalRevenue: number;
      totalOrders: number;
      totalProducts: number;
      lowStockCount: number;
      totalCustomers: number;
      totalSubscribers: number;
      deptBreakdown: Array<{ department: string; product_count: number; total_units: number }>;
    }>('/api/admin/overview', { useAdminToken: true }),

  adminCreateProduct: (payload: Record<string, unknown>) =>
    apiFetch<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
      useAdminToken: true,
    }),
  adminUpdateProduct: (id: number, payload: Record<string, unknown>) =>
    apiFetch<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      useAdminToken: true,
    }),
  adminDeleteProduct: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE', useAdminToken: true }),

  getAdminOrders: () => apiFetch<{ orders: Order[] }>('/api/admin/orders', { useAdminToken: true }),
  updateAdminOrder: (id: number, payload: { orderStatus?: string; paymentStatus?: string }) =>
    apiFetch<{ order: Order }>(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      useAdminToken: true,
    }),

  getAdminCustomers: () =>
    apiFetch<{
      customers: Array<{
        id: number;
        name: string;
        email: string;
        phone: string;
        city: string;
        created_at: string;
        order_count: number;
        total_spent: number;
      }>;
    }>('/api/admin/customers', { useAdminToken: true }),
};
