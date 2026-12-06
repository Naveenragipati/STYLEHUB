import { ShoppingBag, Trash2 } from 'lucide-react';
import type { ActivePage, Product } from '../types';
import { SmartImage } from './SmartImage';

interface WishlistPageProps {
  items: Product[];
  onNavigate: (page: ActivePage) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

export function WishlistPage({ items, onNavigate, onQuickAdd, onToggleWishlist }: WishlistPageProps) {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12">
      <div className="pb-6 border-b border-[#E4E4E7] mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1">Saved Archive</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">
            Your Wishlist ({items.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'catalog', filters: {} })}
          className="text-xs font-semibold underline underline-offset-4 text-[#111111] cursor-pointer"
        >
          Explore Collection
        </button>
      </div>

      {items.length === 0 ? (
        <div className="border border-[#E4E4E7] rounded-lg bg-[#FAF9F6] p-14 text-center space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#111111]">No saved pieces yet</h2>
          <p className="text-sm text-[#52525B]">
            Save tailored garments while browsing to revisit or add them to your bag later.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'catalog', filters: {} })}
            className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md cursor-pointer"
          >
            Browse Styles
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((product) => (
            <div key={product.id} className="border border-[#E4E4E7] rounded-lg overflow-hidden bg-white flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'product', id: product.id })}
                className="aspect-[4/3] bg-[#F5F2EC] overflow-hidden cursor-pointer"
              >
                <SmartImage src={product.images[0]} alt={product.name} />
              </button>
              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#71717A]">
                    {product.brand} · {product.categoryName}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'product', id: product.id })}
                    className="text-left text-sm font-semibold text-[#111111] hover:underline mt-0.5 cursor-pointer"
                  >
                    {product.name}
                  </button>
                  <p className="text-sm font-semibold text-[#111111] tabular-nums mt-1">
                    ${product.discountPrice.toFixed(2)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#F4F4F5]">
                  <button
                    type="button"
                    onClick={() => onQuickAdd(product)}
                    className="flex-1 py-2 px-3 bg-[#111111] text-white text-xs font-medium rounded flex items-center justify-center gap-1.5 hover:bg-[#27272A] cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label="Remove from wishlist"
                    className="p-2 border border-[#E4E4E7] rounded text-[#71717A] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
