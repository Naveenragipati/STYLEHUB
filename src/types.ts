export type Department = 'Men' | 'Women' | 'Kids';

export interface Category {
  id: number;
  department: Department;
  name: string;
  slug: string;
  description: string;
  product_count: number;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  categoryId: number;
  department: Department;
  categoryName: string;
  brand: string;
  images: string[];
  originalPrice: number;
  discountPrice: number;
  sizes: string[];
  colors: ProductColor[];
  stockQuantity: number;
  rating: number;
  reviewCount: number;
  isTrending: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isOffer: boolean;
  seasonalCollection: string;
  isAvailable: boolean;
  createdAt: string;
}

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  slug: string;
  brand: string;
  department: string;
  categoryName: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  originalPrice: number;
  unitPrice: number;
  stockQuantity: number;
  isAvailable: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string;
  address: string;
  city: string;
  postal_code: string;
}

export interface Review {
  id: number;
  product_id: number | null;
  author_name: string;
  author_role: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  size: string;
  color: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  postal_code: string;
  payment_method: string;
  payment_status: string;
  payment_reference: string;
  order_status: 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  subtotal: number;
  discount_total: number;
  shipping_fee: number;
  total_amount: number;
  created_at: string;
  items?: OrderItem[];
}

export interface CatalogFilters {
  q: string;
  department: string;
  category: string;
  brand: string;
  size: string;
  color: string;
  minPrice: string;
  maxPrice: string;
  sort: 'newest' | 'price_asc' | 'price_desc' | 'rating';
  tag: '' | 'trending' | 'new_arrival' | 'best_seller' | 'offer';
  collection: string;
}

export type ActivePage =
  | { name: 'home' }
  | { name: 'catalog'; filters?: Partial<CatalogFilters> }
  | { name: 'product'; id: number }
  | { name: 'checkout' }
  | { name: 'wishlist' }
  | { name: 'account' }
  | { name: 'admin' };
