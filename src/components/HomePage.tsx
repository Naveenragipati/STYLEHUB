import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Star } from 'lucide-react';
import { api } from '../api';
import type { ActivePage, Category, Department, Product, Review } from '../types';
import { ProductCard } from './ProductCard';
import { SmartImage } from './SmartImage';

interface HomePageProps {
  categories: Category[];
  products: Product[];
  reviews: Review[];
  wishlistIds: Set<number>;
  onNavigate: (page: ActivePage) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

const DEPT_IMAGES: Record<Department, string> = {
  Men: '/src/assets/images/men_tailoring_studio_1796556569453.jpg',
  Women: '/src/assets/images/women_atelier_studio_1796556571312.jpg',
  Kids: '/src/assets/images/kids_essentials_studio_1796556571277.jpg',
};

const COLLECTION_CARDS = [
  {
    title: 'Autumn/Winter Tailoring',
    subtitle: 'Architectural wool coats, brushed twill overshirts, and fluid silk silhouettes.',
    image: '/src/assets/images/hero_editorial_fashion_1796556569798.jpg',
    collection: 'Autumn/Winter Tailoring',
  },
  {
    title: 'Monochrome Essentials',
    subtitle: '460gsm French terry hoodies, Supima tees, and raw Japanese selvedge denim.',
    image: '/src/assets/images/streetwear_hoodie_denim_1796556570823.jpg',
    collection: 'Monochrome Essentials',
  },
  {
    title: 'Heritage Festive',
    subtitle: 'Hand-loomed tussar silk sarees, Chanderi kurtis, and Belgian linen kurtas.',
    image: '/src/assets/images/ethnic_wear_atelier_1796556571849.jpg',
    collection: 'Heritage Festive',
  },
];

export function HomePage({
  categories,
  products,
  reviews,
  wishlistIds,
  onNavigate,
  onQuickAdd,
  onToggleWishlist,
}: HomePageProps) {
  const [activeTab, setActiveTab] = useState<'trending' | 'new_arrival' | 'best_seller' | 'offer'>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const tabProducts = products
    .filter((p) => {
      if (activeTab === 'trending') return p.isTrending;
      if (activeTab === 'new_arrival') return p.isNewArrival;
      if (activeTab === 'best_seller') return p.isBestSeller;
      return p.isOffer || p.discountPrice < p.originalPrice;
    })
    .slice(0, 8);

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingNews(true);
    setNewsletterMsg(null);
    try {
      const res = await api.subscribeNewsletter(newsletterEmail);
      setNewsletterMsg({ type: 'ok', text: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div>
      {/* 1. Large Fashion Hero Banner */}
      <section className="relative bg-[#111111] text-white overflow-hidden">
        <div className="relative h-[540px] sm:h-[620px] lg:h-[680px] max-w-[1440px] mx-auto">
          <SmartImage
            src="/src/assets/images/hero_editorial_fashion_1796556569798.jpg"
            alt="STYLEHUB Autumn Tailoring Collection"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />

          <div className="absolute inset-0 flex items-end">
            <div className="w-full px-6 sm:px-12 pb-12 sm:pb-16 max-w-3xl">
              <p className="text-xs tracking-[0.18em] uppercase text-[#EAE3D8] mb-3">
                Autumn / Winter Collection 2026
              </p>
              <h1
                className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] text-white mb-5"
                style={{ textWrap: 'balance' }}
              >
                Tailored restraint for every wardrobe.
              </h1>
              <p className="text-sm sm:text-base text-[#E4E4E7] max-w-xl leading-relaxed mb-7">
                Architectural silhouettes in wool, Belgian linen, raw selvedge denim, and hand-loomed silk—crafted across Men, Women, and Kids.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalog', filters: { tag: 'new_arrival' } })}
                  className="px-6 py-3 bg-white text-[#111111] text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-[#EAE3D8] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Shop New Arrivals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalog', filters: { tag: 'offer' } })}
                  className="px-6 py-3 border border-white/60 text-white text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Seasonal Offers
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category (Men / Women / Kids + 17 Subcategories) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1.5">Shop by Department</p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">
              Curated Categories
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'catalog', filters: {} })}
            className="text-xs font-semibold tracking-wider uppercase text-[#111111] underline underline-offset-4 hover:text-[#52525B] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Browse All 17 Categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {(['Men', 'Women', 'Kids'] as Department[]).map((dept) => {
            const deptCats = categories.filter((c) => c.department === dept);
            return (
              <div
                key={dept}
                className="border border-[#E4E4E7] rounded-lg overflow-hidden bg-[#FAF9F6] flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalog', filters: { department: dept, category: 'All' } })}
                  className="relative aspect-[4/3] overflow-hidden group cursor-pointer"
                >
                  <SmartImage
                    src={DEPT_IMAGES[dept]}
                    alt={`${dept} collection`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                    <div className="text-left">
                      <span className="text-[11px] uppercase tracking-widest text-[#EAE3D8]">Department</span>
                      <h3 className="font-editorial text-3xl font-semibold leading-none mt-0.5">{dept}</h3>
                    </div>
                    <span className="text-xs font-medium underline underline-offset-4">Explore</span>
                  </div>
                </button>

                <div className="p-5 flex flex-wrap gap-x-4 gap-y-2">
                  {deptCats.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'catalog',
                          filters: { department: dept, category: cat.name, tag: '', collection: '' },
                        })
                      }
                      className="text-xs text-[#52525B] hover:text-[#111111] hover:underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Products Explorer (Trending / New Arrivals / Best Sellers / Special Offers) */}
      <section className="border-t border-[#E4E4E7] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1.5">Featured Edit</p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">
                The Collection
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F2EC] rounded-lg w-fit">
              {[
                { key: 'trending', label: 'Trending' },
                { key: 'new_arrival', label: 'New Arrivals' },
                { key: 'best_seller', label: 'Best Sellers' },
                { key: 'offer', label: 'Special Offers' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as typeof activeTab)}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.key
                      ? 'bg-[#111111] text-white'
                      : 'text-[#52525B] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {tabProducts.map((product) => (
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

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalog', filters: { tag: activeTab } })}
              className="px-6 py-3 border border-[#111111] text-[#111111] text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              View All Matching Pieces
            </button>
          </div>
        </div>
      </section>

      {/* 4. Seasonal Collections */}
      <section className="bg-[#F5F2EC] border-y border-[#E4E4E7]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
          <div className="mb-10">
            <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1.5">Seasonal Lookbook</p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111]">
              Seasonal Collections
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {COLLECTION_CARDS.map((col) => (
              <button
                key={col.title}
                type="button"
                onClick={() => onNavigate({ name: 'catalog', filters: { collection: col.collection } })}
                className="group text-left bg-white border border-[#E4E4E7] rounded-lg overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EAE3D8]">
                  <SmartImage
                    src={col.image}
                    alt={col.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#111111] mb-1.5">
                      {col.title}
                    </h3>
                    <p className="text-sm text-[#52525B] leading-relaxed">{col.subtitle}</p>
                  </div>
                  <span className="text-xs font-semibold tracking-wider uppercase text-[#111111] inline-flex items-center gap-1.5 group-hover:underline underline-offset-4">
                    <span>Shop Capsule</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Customer Reviews & Newsletter */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7">
            <p className="text-xs tracking-[0.16em] uppercase text-[#71717A] mb-1.5">Client Perspectives</p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#111111] mb-8">
              Verified Reviews
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {reviews.slice(0, 4).map((rev) => (
                <div key={rev.id} className="p-5 border border-[#E4E4E7] rounded-lg bg-white flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-0.5 text-[#111111] mb-3" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-[#27272A] leading-relaxed">“{rev.comment}”</p>
                  </div>
                  <div className="pt-3 border-t border-[#F4F4F5]">
                    <p className="text-xs font-semibold text-[#111111]">{rev.author_name}</p>
                    <p className="text-[11px] text-[#71717A]">{rev.author_role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#111111] text-white rounded-lg p-8 sm:p-10">
            <p className="text-xs tracking-[0.16em] uppercase text-[#D6CBB8] mb-2">Private Dispatch</p>
            <h3 className="font-editorial text-3xl font-semibold text-white mb-3" style={{ textWrap: 'balance' }}>
              Receive seasonal lookbooks and early access.
            </h3>
            <p className="text-sm text-[#D4D4D8] leading-relaxed mb-6">
              Join our journal for limited capsule previews, private archive reductions, and fabric notes from our atelier.
            </p>
            <form onSubmit={handleNewsletter} className="space-y-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-4 py-3 bg-[#1F1F23] border border-[#3F3F46] rounded-md text-sm text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#D6CBB8]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="w-full px-5 py-3 bg-[#EAE3D8] text-[#111111] text-xs font-semibold tracking-wider uppercase rounded-md hover:bg-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submittingNews ? 'Subscribing...' : 'Subscribe to Journal'}
              </button>
            </form>
            {newsletterMsg && (
              <div
                className={`mt-4 text-xs flex items-center gap-2 ${
                  newsletterMsg.type === 'ok' ? 'text-[#EAE3D8]' : 'text-red-300'
                }`}
              >
                {newsletterMsg.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
                <span>{newsletterMsg.text}</span>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
