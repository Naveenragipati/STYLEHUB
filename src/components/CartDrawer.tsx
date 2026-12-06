import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { ActivePage, CartItem } from '../types';
import { SmartImage } from './SmartImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (cartId: number, quantity: number) => void;
  onRemoveItem: (cartId: number) => void;
  onNavigate: (page: ActivePage) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const originalTotal = items.reduce((sum, i) => sum + i.originalPrice * i.quantity, 0);
  const savings = Math.max(0, originalTotal - subtotal);
  const freeShippingGap = Math.max(0, 150 - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-xl border-l border-[#E4E4E7]">
        <div className="px-6 py-4 border-b border-[#E4E4E7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#111111]" />
            <h2 className="font-editorial text-2xl font-semibold text-[#111111]">
              Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-1.5 text-[#71717A] hover:text-[#111111] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-2.5 bg-[#FAF9F6] border-b border-[#E4E4E7] text-xs text-[#52525B] tabular-nums">
          {freeShippingGap === 0
            ? 'Your order qualifies for complimentary express shipping.'
            : `Add $${freeShippingGap.toFixed(0)} more for complimentary express shipping.`}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-editorial text-2xl text-[#111111]">Your shopping bag is empty</p>
              <p className="text-xs text-[#71717A]">
                Explore our tailored menswear, silk womenswear, and organic kids essentials.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'catalog', filters: {} });
                }}
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-4 pb-5 border-b border-[#F4F4F5]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate({ name: 'product', id: item.productId });
                  }}
                  className="w-20 h-20 rounded-md overflow-hidden bg-[#F5F2EC] border border-[#E4E4E7] shrink-0 cursor-pointer"
                >
                  <SmartImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </button>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate({ name: 'product', id: item.productId });
                        }}
                        className="text-left text-sm font-semibold text-[#111111] truncate hover:underline cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#71717A] hover:text-red-600 p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#71717A] mt-0.5">
                      {item.color} · Size {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-[#E4E4E7] rounded">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                        className="p-1.5 text-[#111111] hover:bg-[#F5F2EC] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-medium tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                        className="p-1.5 text-[#111111] hover:bg-[#F5F2EC] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-[#111111] tabular-nums">
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E4E4E7] bg-[#FAF9F6] space-y-3">
            {savings > 0 && (
              <div className="flex items-center justify-between text-xs text-[#52525B] tabular-nums">
                <span>Collection Savings</span>
                <span>-${savings.toFixed(2)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm font-semibold text-[#111111] tabular-nums">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate({ name: 'checkout' });
              }}
              className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-[#27272A] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
