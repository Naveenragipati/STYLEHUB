import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { BarChart3, Lock, LogOut, Package, Plus, ShoppingBag, Trash2, Users, X, Pencil } from 'lucide-react';
import { api, setAdminToken } from '../api';
import type { ActivePage, Category, Order, Product } from '../types';

interface AdminDashboardPageProps {
  categories: Category[];
  onNavigate: (page: ActivePage) => void;
  onCatalogRefresh: () => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'Men Tailoring Studio', url: '/src/assets/images/men_tailoring_studio_1796556569453.jpg' },
  { label: 'Women Atelier Studio', url: '/src/assets/images/women_atelier_studio_1796556571312.jpg' },
  { label: 'Kids Essentials Studio', url: '/src/assets/images/kids_essentials_studio_1796556571277.jpg' },
  { label: 'Streetwear & Selvedge', url: '/src/assets/images/streetwear_hoodie_denim_1796556570823.jpg' },
  { label: 'Ethnic & Heritage', url: '/src/assets/images/ethnic_wear_atelier_1796556571849.jpg' },
  { label: 'Editorial Campaign', url: '/src/assets/images/hero_editorial_fashion_1796556569798.jpg' },
];

export function AdminDashboardPage({ categories, onNavigate, onCatalogRefresh }: AdminDashboardPageProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsClaim, setNeedsClaim] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'customers'>('overview');
  const [overview, setOverview] = useState<{
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    lowStockCount: number;
    totalCustomers: number;
    totalSubscribers: number;
    deptBreakdown: Array<{ department: string; product_count: number; total_units: number }>;
  } | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<
    Array<{
      id: number;
      name: string;
      email: string;
      phone: string;
      city: string;
      created_at: string;
      order_count: number;
      total_spent: number;
    }>
  >([]);
  const [productSearch, setProductSearch] = useState('');

  // Product Form Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<number>(categories[0]?.id || 1);
  const [formBrand, setFormBrand] = useState('ATELIER NOIR');
  const [formOrigPrice, setFormOrigPrice] = useState('160');
  const [formDiscPrice, setFormDiscPrice] = useState('135');
  const [formStock, setFormStock] = useState('20');
  const [formSizes, setFormSizes] = useState('S, M, L, XL');
  const [formImage, setFormImage] = useState(IMAGE_PRESETS[0].url);
  const [formCollection, setFormCollection] = useState('Monochrome Essentials');
  const [formAvailable, setFormAvailable] = useState(true);
  const [formError, setFormError] = useState('');

  const loadDashboardData = useCallback(async () => {
    const [ov, pr, ord, cust] = await Promise.all([
      api.getAdminOverview(),
      api.getProducts({ includeUnavailable: true }),
      api.getAdminOrders(),
      api.getAdminCustomers(),
    ]);
    setOverview(ov);
    setProducts(pr.products);
    setOrders(ord.orders);
    setCustomers(cust.customers);
  }, []);

  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => {
        setNeedsClaim(res.needsClaim);
        setIsAuthed(res.isAuthenticated);
        if (res.isAuthenticated) {
          return loadDashboardData();
        }
      })
      .finally(() => setStatusLoading(false));
  }, [loadDashboardData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = needsClaim ? await api.claimAdmin(passcode) : await api.loginAdmin(passcode);
      setAdminToken(res.token);
      setIsAuthed(true);
      setNeedsClaim(false);
      setPasscode('');
      await loadDashboardData();
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormDesc('');
    setFormCategoryId(categories[0]?.id || 1);
    setFormBrand('ATELIER NOIR');
    setFormOrigPrice('150');
    setFormDiscPrice('125');
    setFormStock('25');
    setFormSizes('S, M, L, XL');
    setFormImage(IMAGE_PRESETS[0].url);
    setFormCollection('Monochrome Essentials');
    setFormAvailable(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormDesc(p.description);
    setFormCategoryId(p.categoryId);
    setFormBrand(p.brand);
    setFormOrigPrice(String(p.originalPrice));
    setFormDiscPrice(String(p.discountPrice));
    setFormStock(String(p.stockQuantity));
    setFormSizes(p.sizes.join(', '));
    setFormImage(p.images[0] || IMAGE_PRESETS[0].url);
    setFormCollection(p.seasonalCollection || 'Monochrome Essentials');
    setFormAvailable(p.isAvailable);
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const payload = {
        name: formName,
        description: formDesc,
        categoryId: Number(formCategoryId),
        brand: formBrand,
        originalPrice: Number(formOrigPrice),
        discountPrice: Number(formDiscPrice),
        stockQuantity: Number(formStock),
        sizes: formSizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: [formImage],
        seasonalCollection: formCollection,
        isAvailable: formAvailable,
      };
      if (editingProduct) {
        await api.adminUpdateProduct(editingProduct.id, payload);
      } else {
        await api.adminCreateProduct(payload);
      }
      setModalOpen(false);
      await Promise.all([loadDashboardData(), onCatalogRefresh()]);
    } catch (err) {
      setFormError((err as Error).message);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    await api.adminDeleteProduct(id);
    await Promise.all([loadDashboardData(), onCatalogRefresh()]);
  };

  const handleOrderStatusChange = async (orderId: number, orderStatus: string) => {
    await api.updateAdminOrder(orderId, { orderStatus });
    await loadDashboardData();
  };

  if (statusLoading) {
    return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#71717A]">Loading Admin Portal...</div>;
  }

  if (!isAuthed) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="border border-[#E4E4E7] rounded-lg p-8 bg-white space-y-5">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-[#111111]" />
            <h1 className="font-editorial text-3xl font-semibold text-[#111111]">
              {needsClaim ? 'Claim Admin Access' : 'Admin Dashboard Sign In'}
            </h1>
          </div>
          <p className="text-xs text-[#52525B] leading-relaxed">
            {needsClaim
              ? 'First-run setup: choose an administrator password (6+ characters) to secure the STYLEHUB inventory, order, and customer dashboard.'
              : 'Enter your administrator password to manage catalog inventory, orders, and customers.'}
          </p>
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <input
              type="password"
              required
              minLength={6}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={needsClaim ? 'Choose admin password (6+ chars)' : 'Enter admin password'}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
            />
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
            >
              {needsClaim ? 'Save Password & Enter Dashboard' : 'Unlock Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(
    (p) =>
      !productSearch.trim() ||
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.categoryName.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.brand.toLowerCase().includes(productSearch.toLowerCase())
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4E4E7] mb-8">
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[#71717A]">STYLEHUB Operations</p>
          <h1 className="font-editorial text-3xl font-semibold text-[#111111]">Admin Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="px-4 py-2 border border-[#E4E4E7] rounded-md text-xs font-medium text-[#111111] hover:border-[#111111] cursor-pointer"
          >
            View Storefront
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminToken(null);
              setIsAuthed(false);
            }}
            className="px-4 py-2 bg-[#111111] text-white rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 border border-[#E4E4E7] rounded-lg p-3 bg-white space-y-1">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'products', label: `Products (${products.length})`, icon: ShoppingBag },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`w-full px-3.5 py-2.5 rounded-md text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                  tab === item.id ? 'bg-[#111111] text-white' : 'text-[#52525B] hover:bg-[#F5F2EC] hover:text-[#111111]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 space-y-6">
          {tab === 'overview' && overview && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Gross Revenue', value: `$${overview.totalRevenue.toFixed(2)}` },
                  { label: 'Total Orders', value: String(overview.totalOrders) },
                  { label: 'Catalog SKUs', value: String(overview.totalProducts) },
                  { label: 'Low Stock SKUs', value: String(overview.lowStockCount) },
                ].map((kpi) => (
                  <div key={kpi.label} className="p-4 border border-[#E4E4E7] rounded-lg bg-white">
                    <p className="text-xs text-[#71717A] mb-1">{kpi.label}</p>
                    <p className="text-2xl font-semibold text-[#111111] tabular-nums">{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="border border-[#E4E4E7] rounded-lg bg-white overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E4E4E7] flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#111111]">Inventory by Department</h2>
                  <span className="text-xs text-[#71717A] tabular-nums">
                    {overview.totalCustomers} Customers · {overview.totalSubscribers} Newsletter Subscribers
                  </span>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAF9F6] text-[#71717A] border-b border-[#E4E4E7]">
                    <tr>
                      <th className="py-2.5 px-5">Department</th>
                      <th className="py-2.5 px-5 text-right">Product Lines</th>
                      <th className="py-2.5 px-5 text-right">Units in Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F4F5] tabular-nums">
                    {overview.deptBreakdown.map((d) => (
                      <tr key={d.department}>
                        <td className="py-3 px-5 font-medium text-[#111111]">{d.department}</td>
                        <td className="py-3 px-5 text-right text-[#52525B]">{d.product_count}</td>
                        <td className="py-3 px-5 text-right font-semibold text-[#111111]">{d.total_units}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'products' && (
            <div className="border border-[#E4E4E7] rounded-lg bg-white overflow-hidden">
              <div className="p-4 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filter products by name, category, brand..."
                  className="px-3 py-2 text-xs border border-[#E4E4E7] rounded-md w-72 max-w-full focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAF9F6] text-[#71717A] border-b border-[#E4E4E7]">
                    <tr>
                      <th className="py-2.5 px-4">Product</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4 text-right">Price</th>
                      <th className="py-2.5 px-4 text-right">Stock</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F4F5] tabular-nums">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF9F6]">
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-[#111111]">{p.name}</div>
                          <div className="text-[11px] text-[#71717A]">{p.brand}</div>
                        </td>
                        <td className="py-2.5 px-4 text-[#52525B]">
                          {p.department} · {p.categoryName}
                        </td>
                        <td className="py-2.5 px-4 text-right font-medium text-[#111111]">
                          ${p.discountPrice.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 text-right">{p.stockQuantity}</td>
                        <td className="py-2.5 px-4">
                          <span className={p.isAvailable ? 'text-[#16A34A] font-medium' : 'text-[#DC2626] font-medium'}>
                            {p.isAvailable ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              aria-label={`Edit ${p.name}`}
                              className="p-1 text-[#52525B] hover:text-[#111111] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              aria-label={`Delete ${p.name}`}
                              className="p-1 text-[#52525B] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="border border-[#E4E4E7] rounded-lg bg-white overflow-hidden">
              {orders.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#71717A]">
                  No orders have been placed yet. Complete a test checkout to verify order booking.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FAF9F6] text-[#71717A] border-b border-[#E4E4E7]">
                      <tr>
                        <th className="py-2.5 px-4">Order ID</th>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">Payment</th>
                        <th className="py-2.5 px-4 text-right">Total</th>
                        <th className="py-2.5 px-4">Fulfillment Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F4F5] tabular-nums">
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 px-4 font-mono font-medium text-[#111111]">#{ord.order_number}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#111111]">{ord.customer_name}</div>
                            <div className="text-[11px] text-[#71717A]">{ord.customer_email}</div>
                          </td>
                          <td className="py-3 px-4 text-[#52525B]">
                            {ord.payment_method} · {ord.payment_status}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-[#111111]">
                            ${ord.total_amount.toFixed(2)}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={ord.order_status}
                              onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                              className="px-2.5 py-1 border border-[#E4E4E7] rounded bg-white text-xs text-[#111111]"
                            >
                              {['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'customers' && (
            <div className="border border-[#E4E4E7] rounded-lg bg-white overflow-hidden">
              {customers.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#71717A]">No registered customers yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FAF9F6] text-[#71717A] border-b border-[#E4E4E7]">
                      <tr>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">City / Phone</th>
                        <th className="py-2.5 px-4 text-right">Orders</th>
                        <th className="py-2.5 px-4 text-right">Total Spend</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F4F5] tabular-nums">
                      {customers.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#111111]">{c.name}</div>
                            <div className="text-[11px] text-[#71717A]">{c.email}</div>
                          </td>
                          <td className="py-3 px-4 text-[#52525B]">
                            {c.city || '—'} · {c.phone || '—'}
                          </td>
                          <td className="py-3 px-4 text-right">{c.order_count}</td>
                          <td className="py-3 px-4 text-right font-semibold text-[#111111]">
                            ${Number(c.total_spent).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white border border-[#E4E4E7] rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <h2 className="font-editorial text-2xl font-semibold text-[#111111]">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-[#71717A] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#52525B] mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Category</label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.department} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Original Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formOrigPrice}
                    onChange={(e) => setFormOrigPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Discount Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formDiscPrice}
                    onChange={(e) => setFormDiscPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Sizes (comma separated)</label>
                  <input
                    type="text"
                    value={formSizes}
                    onChange={(e) => setFormSizes(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Studio Image</label>
                  <select
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md bg-white"
                  >
                    {IMAGE_PRESETS.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#52525B] mb-1">Seasonal Collection</label>
                  <input
                    type="text"
                    value={formCollection}
                    onChange={(e) => setFormCollection(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#52525B] mb-1">Description</label>
                  <textarea
                    rows={3}
                    required
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-[#111111]">
                  <input
                    type="checkbox"
                    checked={formAvailable}
                    onChange={(e) => setFormAvailable(e.target.checked)}
                  />
                  <span>Visible & Available for Purchase</span>
                </label>
              </div>

              {formError && <p className="text-red-600">{formError}</p>}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#E4E4E7] rounded-md text-[#52525B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111111] text-white font-semibold rounded-md cursor-pointer"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
