import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../api';
import type { ActivePage, CatalogFilters, Category, Product } from '../types';
import { ProductCard } from './ProductCard';

interface CatalogPageProps {
  categories: Category[];
  initialFilters?: Partial<CatalogFilters>;
  wishlistIds: Set<number>;
  onNavigate: (page: ActivePage) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

const DEFAULT_FILTERS: CatalogFilters = {
  q: '',
  department: 'All',
  category: 'All',
  brand: 'All',
  size: 'All',
  color: 'All',
  minPrice: '',
  maxPrice: '',
  sort: 'newest',
  tag: '',
  collection: '',
};

const SIZE_OPTIONS = ['All', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2Y-4Y', '4Y-6Y', '0-6M', 'Free Size'];
const COLOR_OPTIONS = [
  { name: 'All', hex: 'transparent' },
  { name: 'Black', hex: '#141414' },
  { name: 'Charcoal', hex: '#2E3032' },
  { name: 'Warm Sand', hex: '#D6CBB8' },
  { name: 'Ivory', hex: '#F6F4EE' },
  { name: 'White', hex: '#FAFAFA' },
  { name: 'Indigo', hex: '#1C2538' },
  { name: 'Slate', hex: '#555A60' },
];

export function CatalogPage({
  categories,
  initialFilters,
  wishlistIds,
  onNavigate,
  onQuickAdd,
  onToggleWishlist,
}: CatalogPageProps) {
  const [filters, setFilters] = useState<CatalogFilters>({ ...DEFAULT_FILTERS, ...initialFilters });
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setFilters({ ...DEFAULT_FILTERS, ...initialFilters });
  }, [initialFilters]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getProducts(filters)
      .then((res) => {
        if (!cancelled) {
          setProducts(res.products);
          setBrands(res.brands);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters]);

  const visibleCategories =
    filters.department === 'All'
      ? categories
      : categories.filter((c) => c.department === filters.department);

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Refine Catalog</span>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs text-[#71717A] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
        >
          Reset All
        </button>
      </div>

      {/* Search */}
      <div>
        <label className="block text-xs font-semibold text-[#111111] mb-2">Search</label>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            placeholder="Name, fabric, brand..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E4E4E7] rounded-md focus:outline-none focus:border-[#111111]"
          />
        </div>
      </div>

      {/* Department */}
      <div>
        <p className="text-xs font-semibold text-[#111111] mb-2">Department</p>
        <div className="grid grid-cols-4 gap-1 bg-[#F5F2EC] p-1 rounded-md">
          {['All', 'Men', 'Women', 'Kids'].map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, department: dept, category: 'All' }))}
              className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                filters.department === dept ? 'bg-[#111111] text-white' : 'text-[#52525B] hover:text-[#111111]'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div>
        <p className="text-xs font-semibold text-[#111111] mb-2">Category</p>
        <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, category: 'All' }))}
            className={`w-full text-left px-2.5 py-1.5 text-xs rounded transition-colors cursor-pointer ${
              filters.category === 'All'
                ? 'bg-[#111111] text-white font-medium'
                : 'text-[#52525B] hover:bg-[#F5F2EC]'
            }`}
          >
            All Categories
          </button>
          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, department: cat.department, category: cat.name }))}
              className={`w-full text-left px-2.5 py-1.5 text-xs rounded flex items-center justify-between transition-colors cursor-pointer ${
                filters.category === cat.name
                  ? 'bg-[#111111] text-white font-medium'
                  : 'text-[#52525B] hover:bg-[#F5F2EC]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[11px] opacity-70 tabular-nums">{cat.department}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <p className="text-xs font-semibold text-[#111111] mb-2">Price Range ($)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={filters.minPrice}
            onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
            placeholder="Min $"
            className="w-full px-3 py-2 text-xs border border-[#E4E4E7] rounded-md tabular-nums focus:outline-none focus:border-[#111111]"
          />
          <input
            type="number"
            min={0}
            value={filters.maxPrice}
            onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
            placeholder="Max $"
            className="w-full px-3 py-2 text-xs border border-[#E4E4E7] rounded-md tabular-nums focus:outline-none focus:border-[#111111]"
          />
        </div>
      </div>

      {/* Size */}
      <div>
        <p className="text-xs font-semibold text-[#111111] mb-2">Size</p>
        <div className="flex flex-wrap gap-1.5">
          {SIZE_OPTIONS.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, size: sz }))}
              className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer ${
                filters.size === sz
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#52525B] border-[#E4E4E7] hover:border-[#111111]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <p className="text-xs font-semibold text-[#111111] mb-2">Color</p>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((col) => (
            <button
              key={col.name}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, color: col.name }))}
              className={`px-2.5 py-1 text-xs rounded border flex items-center gap-1.5 transition-colors cursor-pointer ${
                filters.color === col.name
                  ? 'border-[#111111] bg-[#F5F2EC] font-medium text-[#111111]'
                  : 'border-[#E4E4E7] text-[#52525B] hover:border-[#111111]'
              }`}
            >
              {col.name !== 'All' && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-[#D4D4D8]"
                  style={{ backgroundColor: col.hex }}
                />
              )}
              <span>{col.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <label className="block text-xs font-semibold text-[#111111] mb-2">Brand</label>
        <select
          value={filters.brand}
          onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value }))}
          className="w-full px-3 py-2 text-xs border border-[#E4E4E7] rounded-md bg-white focus:outline-none focus:border-[#111111]"
        >
          <option value="All">All House Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const headingTitle = filters.collection
    ? filters.collection
    : filters.tag === 'new_arrival'
      ? 'New Arrivals'
      : filters.tag === 'best_seller'
        ? 'Best Sellers'
        : filters.tag === 'offer'
          ? 'Special Offers'
          : filters.category !== 'All'
            ? `${filters.department !== 'All' ? `${filters.department} · ` : ''}${filters.category}`
            : filters.department !== 'All'
              ? `${filters.department} Collection`
              : 'All Collections';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] mb-8">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1">STYLEHUB Catalog</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">{headingTitle}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden px-3.5 py-2 border border-[#E4E4E7] rounded-md text-xs font-medium flex items-center gap-2 text-[#111111]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <span className="text-xs text-[#71717A] tabular-nums">{products.length} pieces</span>

          <select
            aria-label="Sort products"
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as CatalogFilters['sort'] }))}
            className="px-3 py-2 text-xs border border-[#E4E4E7] rounded-md bg-white text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Active filter summary */}
      {(filters.q || filters.tag || filters.collection || filters.department !== 'All' || filters.category !== 'All') && (
        <div className="flex flex-wrap items-center gap-2 mb-6 text-xs text-[#52525B]">
          <span>Active:</span>
          {filters.q && <span>Search “{filters.q}” ·</span>}
          {filters.department !== 'All' && <span>{filters.department} ·</span>}
          {filters.category !== 'All' && <span>{filters.category} ·</span>}
          {filters.tag && <span>{filters.tag.replace('_', ' ')} ·</span>}
          {filters.collection && <span>{filters.collection} ·</span>}
          <button
            type="button"
            onClick={resetFilters}
            className="text-[#111111] font-medium underline underline-offset-4 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 border border-[#E4E4E7] rounded-lg p-5 bg-white">
          {filterPanel}
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="border border-[#E4E4E7] rounded-lg overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-[#F5F2EC]" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 w-24 bg-[#E4E4E7] rounded" />
                    <div className="h-4 w-48 bg-[#E4E4E7] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="border border-[#E4E4E7] rounded-lg bg-[#FAF9F6] p-12 text-center">
              <h2 className="font-editorial text-2xl font-semibold text-[#111111] mb-2">
                No garments match your current selection
              </h2>
              <p className="text-sm text-[#52525B] mb-6">
                Try clearing a price, size, or category constraint to explore the full archive.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold rounded-md hover:bg-[#27272A] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlistIds.has(product.id)}
                  onSelect={(id) => onNavigate({ name: 'product', id })}
                  onQuickAdd={onQuickAdd}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5 z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="font-semibold text-sm">Filters</span>
              <button type="button" onClick={() => setMobileFilterOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
