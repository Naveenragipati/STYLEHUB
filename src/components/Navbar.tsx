import { useState, type FormEvent } from 'react';
import { Heart, Menu, Search, ShoppingBag, User as UserIcon, X, ChevronDown } from 'lucide-react';
import type { ActivePage, CatalogFilters, Category, Department, User } from '../types';

interface NavbarProps {
  categories: Category[];
  cartCount: number;
  wishlistCount: number;
  user: User | null;
  onNavigate: (page: ActivePage) => void;
  onOpenCart: () => void;
}

export function Navbar({
  categories,
  cartCount,
  wishlistCount,
  user,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredDept, setHoveredDept] = useState<Department | null>(null);

  const grouped: Record<Department, Category[]> = {
    Men: categories.filter((c) => c.department === 'Men'),
    Women: categories.filter((c) => c.department === 'Women'),
    Kids: categories.filter((c) => c.department === 'Kids'),
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onNavigate({ name: 'catalog', filters: { q: searchText.trim() } });
    setSearchOpen(false);
  };

  const openDepartment = (dept: Department, catName = 'All') => {
    setHoveredDept(null);
    setMobileMenuOpen(false);
    onNavigate({ name: 'catalog', filters: { department: dept, category: catName, tag: '', collection: '' } });
  };

  const openTag = (tag: CatalogFilters['tag']) => {
    setHoveredDept(null);
    setMobileMenuOpen(false);
    onNavigate({ name: 'catalog', filters: { department: 'All', category: 'All', tag, collection: '' } });
  };

  return (
    <div className="sticky top-0 z-40 bg-white border-b border-[#E4E4E7]">
      {showAnnouncement && (
        <div className="bg-[#111111] text-[#F5F2EC] px-4 py-1.5 text-xs flex items-center justify-between">
          <div className="w-5" />
          <p className="text-center tracking-wide truncate">
            Complimentary express shipping on orders over $150 · Autumn Tailoring Collection now live
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="text-[#A1A1AA] hover:text-white p-1 transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header
        className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6"
        onMouseLeave={() => setHoveredDept(null)}
      >
        {/* Zone 1: Brand Wordmark + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 -ml-2 text-[#111111] hover:bg-[#F5F2EC] rounded-md transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="font-editorial text-2xl sm:text-[26px] font-semibold tracking-[0.06em] text-[#111111] whitespace-nowrap shrink-0 cursor-pointer"
          >
            STYLEHUB
          </button>
        </div>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#52525B]">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="hover:text-[#111111] py-1 border-b border-transparent hover:border-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Home
          </button>
          {(['Men', 'Women', 'Kids'] as Department[]).map((dept) => (
            <button
              key={dept}
              type="button"
              onMouseEnter={() => setHoveredDept(dept)}
              onClick={() => openDepartment(dept)}
              className="flex items-center gap-1 hover:text-[#111111] py-1 border-b border-transparent hover:border-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{dept}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => openTag('new_arrival')}
            className="hover:text-[#111111] py-1 border-b border-transparent hover:border-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Arrivals
          </button>
          <button
            type="button"
            onClick={() => openTag('best_seller')}
            className="hover:text-[#111111] py-1 border-b border-transparent hover:border-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Best Sellers
          </button>
          <button
            type="button"
            onClick={() => openTag('offer')}
            className="hover:text-[#111111] py-1 border-b border-transparent hover:border-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Offers
          </button>
        </nav>

        {/* Zone 3: Utility Controls + Primary Bag Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search catalog"
            className="p-2 text-[#111111] hover:bg-[#F5F2EC] rounded-md transition-colors flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'account' })}
            aria-label="Customer account"
            className="p-2 text-[#111111] hover:bg-[#F5F2EC] rounded-md transition-colors flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserIcon className="w-4 h-4" />
            <span className="hidden md:inline">{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'wishlist' })}
            aria-label="Wishlist"
            className="p-2 text-[#111111] hover:bg-[#F5F2EC] rounded-md transition-colors flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Heart className="w-4 h-4" />
            <span className="tabular-nums text-[11px] text-[#52525B]">({wishlistCount})</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="px-3.5 py-2 bg-[#111111] text-white hover:bg-[#27272A] text-xs font-medium rounded-md transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Bag</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>
        </div>

        {/* Desktop Department Sub-Category Dropdown */}
        {hoveredDept && (
          <div className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-[#E4E4E7] shadow-sm">
            <div className="max-w-[1440px] mx-auto px-8 py-6 grid grid-cols-4 gap-8">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#71717A] uppercase mb-2">
                  {hoveredDept} Department
                </p>
                <p className="text-sm text-[#52525B] leading-relaxed mb-4">
                  Explore refined silhouettes, natural fibres, and structured everyday staples tailored for {hoveredDept.toLowerCase()}.
                </p>
                <button
                  type="button"
                  onClick={() => openDepartment(hoveredDept)}
                  className="text-xs font-semibold text-[#111111] underline underline-offset-4 cursor-pointer"
                >
                  View all {hoveredDept}
                </button>
              </div>
              <div className="col-span-3 grid grid-cols-3 gap-x-8 gap-y-3">
                {grouped[hoveredDept].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openDepartment(hoveredDept, cat.name)}
                    className="text-left group py-1 cursor-pointer"
                  >
                    <div className="text-sm font-medium text-[#111111] group-hover:underline underline-offset-4">
                      {cat.name}
                    </div>
                    <div className="text-xs text-[#71717A] truncate">{cat.description}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E4E4E7] bg-[#FAF9F6] px-4 sm:px-8 py-3">
          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex items-center gap-3">
            <Search className="w-4 h-4 text-[#71717A] shrink-0" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search shirts, silk sarees, wool trousers, hoodies, brands..."
              className="flex-1 bg-transparent text-sm text-[#111111] placeholder:text-[#71717A] focus:outline-none py-1.5"
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#111111] text-white text-xs font-medium rounded-md hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-1.5 text-[#71717A] hover:text-[#111111]"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E4E4E7] bg-white max-h-[75vh] overflow-y-auto px-4 py-5 space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate({ name: 'home' });
              }}
              className="px-3 py-2 text-xs font-medium bg-[#F5F2EC] text-[#111111] rounded-md"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => openTag('new_arrival')}
              className="px-3 py-2 text-xs font-medium bg-[#F5F2EC] text-[#111111] rounded-md"
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => openTag('best_seller')}
              className="px-3 py-2 text-xs font-medium bg-[#F5F2EC] text-[#111111] rounded-md"
            >
              Best Sellers
            </button>
            <button
              type="button"
              onClick={() => openTag('offer')}
              className="px-3 py-2 text-xs font-medium bg-[#F5F2EC] text-[#111111] rounded-md"
            >
              Offers
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate({ name: 'admin' });
              }}
              className="px-3 py-2 text-xs font-medium border border-[#E4E4E7] text-[#111111] rounded-md"
            >
              Admin Portal
            </button>
          </div>

          {(['Men', 'Women', 'Kids'] as Department[]).map((dept) => (
            <div key={dept} className="border-t border-[#E4E4E7] pt-4">
              <button
                type="button"
                onClick={() => openDepartment(dept)}
                className="text-sm font-semibold text-[#111111] mb-2 block"
              >
                {dept}
              </button>
              <div className="grid grid-cols-2 gap-2">
                {grouped[dept].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openDepartment(dept, cat.name)}
                    className="text-left text-xs text-[#52525B] py-1 hover:text-[#111111]"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
