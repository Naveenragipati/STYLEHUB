import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Heart, Minus, Plus, Ruler, ShoppingBag, Star, Truck, X } from 'lucide-react';
import { api } from '../api';
import type { ActivePage, Product, Review } from '../types';
import { ProductCard } from './ProductCard';
import { SmartImage } from './SmartImage';

interface ProductDetailPageProps {
  productId: number;
  wishlistIds: Set<number>;
  customerName?: string;
  onNavigate: (page: ActivePage) => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number, openCheckout?: boolean) => Promise<void>;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

export function ProductDetailPage({
  productId,
  wishlistIds,
  customerName,
  onNavigate,
  onAddToCart,
  onQuickAdd,
  onToggleWishlist,
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  const [revName, setRevName] = useState(customerName || '');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setActiveImage(0);
    setQuantity(1);
    api
      .getProductDetail(productId)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.product);
        setRelated(res.relatedProducts);
        setReviews(res.reviews);
        setSelectedSize(res.product.sizes[0] || 'M');
        setSelectedColor(res.product.colors[0]?.name || 'Black');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setRevError('');
    try {
      const res = await api.addReview(product.id, {
        authorName: revName,
        rating: revRating,
        comment: revComment,
      });
      setReviews(res.reviews);
      setRevComment('');
    } catch (err) {
      setRevError((err as Error).message);
    }
  };

  if (loading || !product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#F5F2EC] rounded-lg" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-[#E4E4E7] rounded" />
            <div className="h-9 w-72 bg-[#E4E4E7] rounded" />
            <div className="h-24 w-full bg-[#F5F2EC] rounded" />
          </div>
        </div>
      </div>
    );
  }

  const hasDiscount = product.discountPrice < product.originalPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.discountPrice) / product.originalPrice) * 100)
    : 0;
  const isWishlisted = wishlistIds.has(product.id);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'catalog', filters: { department: product.department } })}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#111111] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to {product.department}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Sticky Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] bg-[#F5F2EC] rounded-lg overflow-hidden border border-[#E4E4E7]">
            <SmartImage
              src={product.images[activeImage] ?? product.images[0]}
              alt={`${product.name} view ${activeImage + 1}`}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-[4/3] rounded-md overflow-hidden border transition-all cursor-pointer ${
                    activeImage === idx ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#E4E4E7] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SmartImage src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6 border border-[#E4E4E7] rounded-lg p-6 sm:p-8 bg-white">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#71717A] mb-2">
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.department}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111] leading-tight mb-3">
              {product.name}
            </h1>

            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#111111]">${product.discountPrice.toFixed(2)}</span>
                {hasDiscount && (
                  <>
                    <span className="text-base text-[#71717A] line-through">${product.originalPrice.toFixed(2)}</span>
                    <span className="text-xs font-semibold text-[#111111] bg-[#EAE3D8] px-2 py-0.5 rounded">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#52525B] tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#111111] text-[#111111]" />
                <span className="font-semibold text-[#111111]">{product.rating}</span>
                <span>({product.reviewCount} reviews)</span>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#52525B] leading-relaxed border-t border-[#F4F4F5] pt-5">
            {product.description}
          </p>

          {/* Color Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold text-[#111111]">Color</span>
              <span className="text-[#52525B]">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.name)}
                  className={`px-3 py-1.5 rounded-md border text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                    selectedColor === c.name
                      ? 'border-[#111111] bg-[#F5F2EC] font-medium text-[#111111]'
                      : 'border-[#E4E4E7] text-[#52525B] hover:border-[#111111]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#D4D4D8]"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector + Size Guide */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold text-[#111111]">Size</span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-[#52525B] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {product.sizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    selectedSize === sz
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#111111] border-[#E4E4E7] hover:border-[#111111]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Stock */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center border border-[#E4E4E7] rounded-md">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 text-[#111111] hover:bg-[#F5F2EC] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-4 text-sm font-medium tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stockQuantity), q + 1))}
                className="p-2.5 text-[#111111] hover:bg-[#F5F2EC] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="text-xs font-medium text-[#52525B] tabular-nums">
              {product.stockQuantity > 5
                ? `In Stock · ${product.stockQuantity} available`
                : product.stockQuantity > 0
                  ? `Low Stock · Only ${product.stockQuantity} left`
                  : 'Out of Stock'}
            </span>
          </div>

          {/* Primary Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={product.stockQuantity === 0 || adding}
                onClick={async () => {
                  setAdding(true);
                  await onAddToCart(product, selectedSize, selectedColor, quantity, false);
                  setAdding(false);
                }}
                className="flex-1 py-3.5 px-5 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-[#27272A] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.stockQuantity === 0 ? 'Sold Out' : 'Add to Bag'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`px-4 py-3.5 border rounded-md transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'border-[#E4E4E7] text-[#111111] hover:border-[#111111]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stockQuantity === 0 || adding}
              onClick={async () => {
                setAdding(true);
                await onAddToCart(product, selectedSize, selectedColor, quantity, true);
                setAdding(false);
              }}
              className="w-full py-3.5 px-5 bg-[#EAE3D8] text-[#111111] text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-[#DDD3C3] transition-colors disabled:opacity-50 cursor-pointer"
            >
              Buy Now
            </button>
          </div>

          <div className="pt-4 border-t border-[#F4F4F5] flex items-center gap-2 text-xs text-[#52525B]">
            <Truck className="w-4 h-4 shrink-0 text-[#111111]" />
            <span>Free express shipping on orders over $150 · 30-day complimentary returns</span>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <section className="mt-16 pt-12 border-t border-[#E4E4E7] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#111111]">
            Client Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#71717A]">No reviews yet for this piece. Share the first impression.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="p-5 border border-[#E4E4E7] rounded-lg bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-sm font-semibold text-[#111111]">{rev.author_name}</p>
                      <p className="text-xs text-[#71717A]">{rev.author_role}</p>
                    </div>
                    <div className="flex items-center gap-0.5 text-[#111111]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#3F3F46] leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 border border-[#E4E4E7] rounded-lg p-6 bg-[#FAF9F6] space-y-4 h-fit">
          <h3 className="font-editorial text-xl font-semibold text-[#111111]">Write a Review</h3>
          <input
            type="text"
            required
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
          />
          <select
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
          >
            <option value={5}>5 Stars — Exceptional</option>
            <option value={4}>4 Stars — Refined</option>
            <option value={3}>3 Stars — Satisfactory</option>
            <option value={2}>2 Stars — Below Expectation</option>
            <option value={1}>1 Star — Poor</option>
          </select>
          <textarea
            required
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Share notes on fit, fabric weight, and finish..."
            className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
          />
          {revError && <p className="text-xs text-red-600">{revError}</p>}
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-[#27272A] cursor-pointer"
          >
            Submit Review
          </button>
        </form>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E4E4E7]">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#111111] mb-6">
            Complementary Pieces
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isWishlisted={wishlistIds.has(p.id)}
                onSelect={(id) => onNavigate({ name: 'product', id })}
                onQuickAdd={onQuickAdd}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white border border-[#E4E4E7] rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
              <h3 className="font-editorial text-2xl font-semibold text-[#111111]">STYLEHUB Size Guide</h3>
              <button type="button" onClick={() => setSizeGuideOpen(false)} className="p-1 text-[#71717A] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#52525B]">Garment measurements in inches. Tailored fits run true to size.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#E4E4E7] text-[#71717A]">
                    <th className="py-2 pr-4">Size</th>
                    <th className="py-2 pr-4">Chest</th>
                    <th className="py-2 pr-4">Waist</th>
                    <th className="py-2">Shoulder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F4F5]">
                  {[
                    ['XS', '34–36', '27–29', '16.5'],
                    ['S', '36–38', '29–31', '17.2'],
                    ['M', '38–40', '31–33', '17.9'],
                    ['L', '40–42', '33–35', '18.6'],
                    ['XL', '42–44', '35–38', '19.3'],
                    ['XXL', '44–46', '38–40', '20.0'],
                  ].map(([sz, ch, wa, sh]) => (
                    <tr key={sz}>
                      <td className="py-2 pr-4 font-semibold text-[#111111]">{sz}</td>
                      <td className="py-2 pr-4 text-[#52525B]">{ch}″</td>
                      <td className="py-2 pr-4 text-[#52525B]">{wa}″</td>
                      <td className="py-2 text-[#52525B]">{sh}″</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
