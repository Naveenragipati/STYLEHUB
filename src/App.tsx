import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { AccountPage } from './components/AccountPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { CartDrawer } from './components/CartDrawer';
import { CatalogPage } from './components/CatalogPage';
import { CheckoutPage } from './components/CheckoutPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ProductDetailPage } from './components/ProductDetailPage';
import { WishlistPage } from './components/WishlistPage';
import type { ActivePage, CartItem, Category, Product, Review, User } from './types';

export default function App() {
  const [page, setPage] = useState<ActivePage>({ name: 'home' });
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2600);
  };

  const refreshCartAndWishlist = useCallback(async () => {
    const [cartRes, wishRes] = await Promise.all([api.getCart(), api.getWishlist()]);
    setCartItems(cartRes.items);
    setWishlistItems(wishRes.items);
  }, []);

  const refreshCatalog = useCallback(async () => {
    const [catRes, prodRes, revRes] = await Promise.all([
      api.getCategories(),
      api.getProducts(),
      api.getHomepageReviews(),
    ]);
    setCategories(catRes.categories);
    setProducts(prodRes.products);
    setReviews(revRes.reviews);
  }, []);

  useEffect(() => {
    Promise.all([refreshCatalog(), refreshCartAndWishlist()]).catch(console.error);
  }, [refreshCatalog, refreshCartAndWishlist]);

  const wishlistIds = useMemo(() => new Set(wishlistItems.map((w) => w.id)), [wishlistItems]);
  const cartCount = useMemo(() => cartItems.reduce((sum, i) => sum + i.quantity, 0), [cartItems]);

  const handleNavigate = (next: ActivePage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = async (
    product: Product,
    size: string,
    color: string,
    quantity = 1,
    openCheckout = false
  ) => {
    try {
      await api.addToCart({ productId: product.id, size, color, quantity });
      await refreshCartAndWishlist();
      if (openCheckout) {
        handleNavigate({ name: 'checkout' });
      } else {
        setCartOpen(true);
      }
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleQuickAdd = (product: Product) => {
    const defaultSize = product.sizes[0] || 'M';
    const defaultColor = product.colors[0]?.name || 'Black';
    void handleAddToCart(product, defaultSize, defaultColor, 1, false);
  };

  const handleUpdateCartQty = async (cartId: number, quantity: number) => {
    await api.updateCartQty(cartId, quantity);
    await refreshCartAndWishlist();
  };

  const handleRemoveCartItem = async (cartId: number) => {
    await api.removeCartItem(cartId);
    await refreshCartAndWishlist();
  };

  const handleToggleWishlist = async (productId: number) => {
    const res = await api.toggleWishlist(productId);
    await refreshCartAndWishlist();
    showToast(res.saved ? 'Saved to your wishlist' : 'Removed from wishlist');
  };

  const handleUserChange = async (nextUser: User | null) => {
    setUser(nextUser);
    await refreshCartAndWishlist();
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      <Navbar
        categories={categories}
        cartCount={cartCount}
        wishlistCount={wishlistItems.length}
        user={user}
        onNavigate={handleNavigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {page.name === 'home' && (
          <HomePage
            categories={categories}
            products={products}
            reviews={reviews}
            wishlistIds={wishlistIds}
            onNavigate={handleNavigate}
            onQuickAdd={handleQuickAdd}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {page.name === 'catalog' && (
          <CatalogPage
            categories={categories}
            initialFilters={page.filters}
            wishlistIds={wishlistIds}
            onNavigate={handleNavigate}
            onQuickAdd={handleQuickAdd}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {page.name === 'product' && (
          <ProductDetailPage
            productId={page.id}
            wishlistIds={wishlistIds}
            customerName={user?.name}
            onNavigate={handleNavigate}
            onAddToCart={handleAddToCart}
            onQuickAdd={handleQuickAdd}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {page.name === 'checkout' && (
          <CheckoutPage
            items={cartItems}
            user={user}
            onNavigate={handleNavigate}
            onOrderComplete={async () => {
              await Promise.all([refreshCartAndWishlist(), refreshCatalog()]);
            }}
          />
        )}

        {page.name === 'wishlist' && (
          <WishlistPage
            items={wishlistItems}
            onNavigate={handleNavigate}
            onQuickAdd={handleQuickAdd}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {page.name === 'account' && (
          <AccountPage user={user} onUserChange={handleUserChange} onNavigate={handleNavigate} />
        )}

        {page.name === 'admin' && (
          <AdminDashboardPage
            categories={categories}
            onNavigate={handleNavigate}
            onCatalogRefresh={refreshCatalog}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onNavigate={handleNavigate}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111111] text-white text-xs font-medium rounded-md shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
