import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onSelect: (id: number) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onSelect,
  onQuickAdd,
  onToggleWishlist,
}: ProductCardProps) {
  const hasDiscount = product.discountPrice < product.originalPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.discountPrice) / product.originalPrice) * 100)
    : 0;

  return (
    <article className="group flex flex-col bg-white border border-[#E4E4E7] rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F5F2EC] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(product.id)}
          className="w-full h-full block cursor-pointer"
          aria-label={`View ${product.name}`}
        >
          <SmartImage
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm border border-[#E4E4E7] flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {product.stockQuantity > 0 ? (
          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            className="absolute bottom-3 right-3 px-3 py-1.5 bg-[#111111]/90 text-white text-xs font-medium rounded-md opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center gap-1.5 hover:bg-[#111111] whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Quick Add</span>
          </button>
        ) : (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-white/95 text-[#52525B] text-[11px] font-medium rounded">
            Sold Out
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] tracking-wider uppercase text-[#71717A] mb-1">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.categoryName}</span>
            {hasDiscount && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#111111] font-medium">-{discountPct}%</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelect(product.id)}
            className="text-left text-[15px] font-semibold text-[#111111] leading-snug hover:underline underline-offset-4 line-clamp-1 cursor-pointer"
          >
            {product.name}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#F4F4F5]">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#111111]">
              ${product.discountPrice.toFixed(0)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#71717A] line-through">
                ${product.originalPrice.toFixed(0)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5" aria-label="Available colors">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-3 h-3 rounded-full border border-[#D4D4D8]"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
