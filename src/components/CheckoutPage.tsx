import { useState, type FormEvent } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Smartphone, Truck } from 'lucide-react';
import { api } from '../api';
import type { ActivePage, CartItem, Order, OrderItem, User } from '../types';
import { SmartImage } from './SmartImage';

interface CheckoutPageProps {
  items: CartItem[];
  user: User | null;
  onNavigate: (page: ActivePage) => void;
  onOrderComplete: () => Promise<void>;
}

export function CheckoutPage({ items, user, onNavigate, onOrderComplete }: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [postalCode, setPostalCode] = useState(user?.postal_code || '');

  const [paymentMethod, setPaymentMethod] = useState<'Card (Test)' | 'UPI (Test)' | 'Cash on Delivery'>('Card (Test)');
  const [testCardNumber, setTestCardNumber] = useState('4242 4242 4242 4242');
  const [testCardExpiry, setTestCardExpiry] = useState('08/29');
  const [testCardCvc, setTestCardCvc] = useState('424');
  const [testUpiId, setTestUpiId] = useState('stylehub@okaxis');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{ order: Order; items: OrderItem[] } | null>(null);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const originalTotal = items.reduce((s, i) => s + i.originalPrice * i.quantity, 0);
  const discount = Math.max(0, originalTotal - subtotal);
  const shippingFee = subtotal >= 150 ? 0 : 12;
  const total = subtotal + shippingFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.checkout({
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress,
        city,
        postalCode,
        paymentMethod,
        testCardNumber,
        testUpiId,
      });
      setConfirmedOrder(res);
      await onOrderComplete();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const { order, items: orderedItems } = confirmedOrder;
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14">
        <div className="border border-[#E4E4E7] rounded-lg bg-white p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4 pb-6 border-b border-[#E4E4E7]">
            <CheckCircle2 className="w-8 h-8 text-[#111111] shrink-0 mt-1" />
            <div>
              <p className="text-xs uppercase tracking-widest text-[#71717A] mb-1">Order Confirmed</p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">
                Order #{order.order_number}
              </h1>
              <p className="text-sm text-[#52525B] mt-1">
                Preparing shipment for {order.customer_name} · Receipt sent to {order.customer_email}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs pb-6 border-b border-[#E4E4E7]">
            <div>
              <p className="font-semibold text-[#111111] uppercase tracking-wider mb-1">Delivery Address</p>
              <p className="text-[#52525B]">{order.shipping_address}</p>
              <p className="text-[#52525B]">
                {order.city}, {order.postal_code}
              </p>
              <p className="text-[#52525B]">{order.customer_phone}</p>
            </div>
            <div>
              <p className="font-semibold text-[#111111] uppercase tracking-wider mb-1">Payment Details</p>
              <p className="text-[#52525B]">{order.payment_method}</p>
              <p className="text-[#111111] font-medium">{order.payment_status}</p>
              <p className="font-mono text-[11px] text-[#71717A] mt-0.5">{order.payment_reference}</p>
            </div>
            <div>
              <p className="font-semibold text-[#111111] uppercase tracking-wider mb-1">Order Status</p>
              <p className="text-[#111111] font-semibold">{order.order_status}</p>
              <p className="text-[#52525B] mt-0.5">Estimated delivery: 3–5 business days</p>
            </div>
          </div>

          <div className="space-y-3">
            {orderedItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded bg-[#F5F2EC] overflow-hidden border border-[#E4E4E7] shrink-0">
                    <SmartImage src={item.product_image} alt={item.product_name} />
                  </div>
                  <div>
                    <p className="font-medium text-[#111111]">{item.product_name}</p>
                    <p className="text-xs text-[#71717A]">
                      {item.color} · Size {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-semibold text-[#111111] tabular-nums">${item.line_total.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E4E4E7] pt-4 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span>${order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#52525B]">
              <span>Shipping</span>
              <span>{order.shipping_fee === 0 ? 'Complimentary' : `$${order.shipping_fee.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#F4F4F5]">
              <span>Total</span>
              <span>${order.total_amount.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalog', filters: {} })}
              className="px-5 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
            >
              Continue Shopping
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'account' })}
              className="px-5 py-3 border border-[#E4E4E7] text-[#111111] text-xs font-semibold uppercase tracking-wider rounded-md hover:border-[#111111] cursor-pointer"
            >
              View Order History
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl font-semibold text-[#111111]">Your shopping bag is empty</h1>
        <p className="text-sm text-[#52525B]">Add garments to your bag before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'catalog', filters: {} })}
          className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="mb-8 pb-4 border-b border-[#E4E4E7]">
        <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1">Checkout & Payment Testing</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">Complete Your Order</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Shipping Details */}
          <div className="border border-[#E4E4E7] rounded-lg p-6 bg-white space-y-4">
            <h2 className="font-editorial text-2xl font-semibold text-[#111111]">1. Shipping Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#52525B] mb-1">Postal Code</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#52525B] mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#52525B] mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </div>

          {/* Payment Testing Gateway */}
          <div className="border border-[#E4E4E7] rounded-lg p-6 bg-white space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-editorial text-2xl font-semibold text-[#111111]">2. Payment Testing Mode</h2>
              <span className="text-xs text-[#71717A] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#111111]" />
                <span>Sandbox Payment Simulator</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'Card (Test)', label: 'Test Card', icon: CreditCard },
                { id: 'UPI (Test)', label: 'Test UPI', icon: Smartphone },
                { id: 'Cash on Delivery', label: 'Cash on Delivery', icon: Truck },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as typeof paymentMethod)}
                    className={`p-3 rounded-md border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                      paymentMethod === m.id
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-[#E4E4E7] hover:border-[#111111]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'Card (Test)' && (
              <div className="bg-[#FAF9F6] border border-[#E4E4E7] rounded-md p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#52525B]">Quick test presets:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTestCardNumber('4242 4242 4242 4242')}
                      className="px-2.5 py-1 bg-white border border-[#E4E4E7] rounded text-[#111111] hover:border-[#111111] cursor-pointer"
                    >
                      Success Card (4242)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTestCardNumber('4000 0000 0000 0002')}
                      className="px-2.5 py-1 bg-white border border-[#E4E4E7] rounded text-[#52525B] hover:border-[#111111] cursor-pointer"
                    >
                      Decline Card (0002)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-[#52525B] mb-1">Test Card Number</label>
                    <input
                      type="text"
                      value={testCardNumber}
                      onChange={(e) => setTestCardNumber(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#52525B] mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      value={testCardExpiry}
                      onChange={(e) => setTestCardExpiry(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#52525B] mb-1">CVC</label>
                    <input
                      type="text"
                      value={testCardCvc}
                      onChange={(e) => setTestCardCvc(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'UPI (Test)' && (
              <div className="bg-[#FAF9F6] border border-[#E4E4E7] rounded-md p-4 space-y-3">
                <p className="text-xs text-[#52525B]">
                  Use <span className="font-mono text-[#111111]">stylehub@okaxis</span> for simulated approval or{' '}
                  <span className="font-mono text-[#111111]">fail@okaxis</span> to test a declined transaction.
                </p>
                <input
                  type="text"
                  value={testUpiId}
                  onChange={(e) => setTestUpiId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>
            )}

            {paymentMethod === 'Cash on Delivery' && (
              <div className="bg-[#FAF9F6] border border-[#E4E4E7] rounded-md p-4 text-xs text-[#52525B] space-y-1">
                <p className="font-semibold text-[#111111]">Pay at your doorstep</p>
                <p>
                  Verify your delivery address and phone number above. Total payable upon arrival:{' '}
                  <span className="font-semibold text-[#111111] tabular-nums">${total.toFixed(2)}</span>.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-5 border border-[#E4E4E7] rounded-lg p-6 bg-[#FAF9F6] space-y-5 lg:sticky lg:top-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#111111]">Order Summary</h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded bg-white border border-[#E4E4E7] overflow-hidden shrink-0">
                    <SmartImage src={item.image} alt={item.name} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111111] truncate">{item.name}</p>
                    <p className="text-[#71717A]">
                      {item.color} · {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-semibold text-[#111111] tabular-nums shrink-0">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E4E4E7] pt-4 space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#52525B]">
                <span>Collection Savings</span>
                <span>-${discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>Express Shipping</span>
              <span>{shippingFee === 0 ? 'Complimentary' : `$${shippingFee.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#111111] pt-3 border-t border-[#E4E4E7]">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">{error}</div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-[#27272A] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Processing Order...' : `Confirm & Pay $${total.toFixed(2)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
