import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Package, Shield, UserCheck } from 'lucide-react';
import { api, setCustomerToken } from '../api';
import type { ActivePage, Order, User } from '../types';

interface AccountPageProps {
  user: User | null;
  onUserChange: (user: User | null) => Promise<void>;
  onNavigate: (page: ActivePage) => void;
}

export function AccountPage({ user, onUserChange, onNavigate }: AccountPageProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupError, setLookupError] = useState('');

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [profileCity, setProfileCity] = useState(user?.city || '');
  const [profilePostal, setProfilePostal] = useState(user?.postal_code || '');
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone || '');
      setProfileAddress(user.address || '');
      setProfileCity(user.city || '');
      setProfilePostal(user.postal_code || '');
      api
        .getMyOrders()
        .then((res) => setOrders(res.orders))
        .catch(() => setOrders([]));
    }
  }, [user]);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res =
        authMode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password, phone });
      setCustomerToken(res.token);
      await onUserChange(res.user);
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setCustomerToken(null);
    setOrders([]);
    await onUserChange(null);
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaved(false);
    const res = await api.updateProfile({
      name: profileName,
      phone: profilePhone,
      address: profileAddress,
      city: profileCity,
      postalCode: profilePostal,
    });
    await onUserChange(res.user);
    setProfileSaved(true);
  };

  const handleOrderLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError('');
    try {
      const res = await api.lookupOrder(lookupNumber, lookupEmail);
      setOrders(res.orders);
    } catch (err) {
      setLookupError((err as Error).message);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7]">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1">Client Portal</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">
            {user ? `Welcome, ${user.name}` : 'Account & Order Tracking'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'admin' })}
            className="px-4 py-2 border border-[#E4E4E7] rounded-md text-xs font-medium text-[#111111] hover:border-[#111111] flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin Dashboard</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 bg-[#111111] text-white rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Login/Register or Profile */}
        <div className="lg:col-span-5 border border-[#E4E4E7] rounded-lg p-6 bg-white">
          {!user ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F2EC] rounded-md">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                  }}
                  className={`py-2 text-xs font-medium rounded cursor-pointer ${
                    authMode === 'login' ? 'bg-[#111111] text-white' : 'text-[#52525B]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                  }}
                  className={`py-2 text-xs font-medium rounded cursor-pointer ${
                    authMode === 'register' ? 'bg-[#111111] text-white' : 'text-[#52525B]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuth} className="space-y-3.5">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#52525B] mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#52525B] mb-1">Phone (Optional)</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                  />
                </div>

                {authError && <p className="text-xs text-red-600">{authError}</p>}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-[#27272A] cursor-pointer"
                >
                  {authLoading
                    ? 'Please wait...'
                    : authMode === 'login'
                      ? 'Sign In'
                      : 'Register Account'}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#F4F4F5]">
                <UserCheck className="w-4 h-4 text-[#111111]" />
                <h2 className="font-editorial text-2xl font-semibold text-[#111111]">Saved Profile</h2>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E4E4E7] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Phone</label>
                <input
                  type="text"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E4E4E7] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Default Shipping Address</label>
                <input
                  type="text"
                  value={profileAddress}
                  onChange={(e) => setProfileAddress(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#E4E4E7] rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">City</label>
                  <input
                    type="text"
                    value={profileCity}
                    onChange={(e) => setProfileCity(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E4E4E7] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#52525B] mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={profilePostal}
                    onChange={(e) => setProfilePostal(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E4E4E7] rounded-md"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
              >
                Update Profile
              </button>
              {profileSaved && <p className="text-xs text-[#16A34A]">Profile saved to database.</p>}
            </form>
          )}
        </div>

        {/* Right: Orders & Order Lookup */}
        <div className="lg:col-span-7 space-y-6">
          {!user && (
            <form onSubmit={handleOrderLookup} className="border border-[#E4E4E7] rounded-lg p-6 bg-[#FAF9F6] space-y-4">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#111111]" />
                <h2 className="font-editorial text-2xl font-semibold text-[#111111]">Guest Order Lookup</h2>
              </div>
              <p className="text-xs text-[#52525B]">
                Checked out as a guest? Enter your order number and email address to check shipment status.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={lookupNumber}
                  onChange={(e) => setLookupNumber(e.target.value)}
                  placeholder="Order Number (e.g. SH-1042-123)"
                  className="px-3.5 py-2.5 text-xs bg-white border border-[#E4E4E7] rounded-md"
                />
                <input
                  type="email"
                  required
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="Email used at checkout"
                  className="px-3.5 py-2.5 text-xs bg-white border border-[#E4E4E7] rounded-md"
                />
              </div>
              {lookupError && <p className="text-xs text-red-600">{lookupError}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
              >
                Track Order
              </button>
            </form>
          )}

          <div className="border border-[#E4E4E7] rounded-lg p-6 bg-white space-y-4">
            <h2 className="font-editorial text-2xl font-semibold text-[#111111]">
              {user ? 'Your Orders' : 'Order Results'}
            </h2>

            {orders.length === 0 ? (
              <p className="text-sm text-[#71717A]">
                {user
                  ? 'You have not placed an order yet.'
                  : 'Sign in or look up an order number above to view shipment status.'}
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="border border-[#E4E4E7] rounded-md p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F4F4F5]">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#111111]">#{order.order_number}</span>
                        <span className="text-xs text-[#71717A] ml-3">
                          {new Date(order.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#111111]">
                        {order.order_status} · {order.payment_status}
                      </div>
                    </div>

                    {order.items?.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs text-[#52525B]">
                        <span>
                          {item.product_name} ({item.color}, {item.size}) × {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium text-[#111111]">
                          ${item.line_total.toFixed(2)}
                        </span>
                      </div>
                    ))}

                    <div className="pt-2 border-t border-[#F4F4F5] flex justify-between text-xs font-semibold text-[#111111] tabular-nums">
                      <span>{order.payment_method}</span>
                      <span>Total: ${order.total_amount.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
