import express from 'express';
import type { Request, Response } from 'express';
import { db } from './db.ts';
import {
  attachAuth,
  createSession,
  extractBearerToken,
  getAdminConfigState,
  hashPassword,
  requireAdmin,
  requireAuth,
  revokeSession,
  verifyAdminPasscode,
  verifyPassword,
  type AuthedRequest,
} from './auth.ts';

interface RawProductRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  category_id: number;
  department: string;
  category_name: string;
  brand: string;
  images: string;
  original_price: number;
  discount_price: number;
  sizes: string;
  colors: string;
  stock_quantity: number;
  rating: number;
  review_count: number;
  is_trending: number;
  is_new_arrival: number;
  is_best_seller: number;
  is_offer: number;
  seasonal_collection: string;
  is_available: number;
  created_at: string;
}

function formatProduct(row: RawProductRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    categoryId: row.category_id,
    department: row.department,
    categoryName: row.category_name,
    brand: row.brand,
    images: JSON.parse(row.images) as string[],
    originalPrice: row.original_price,
    discountPrice: row.discount_price,
    sizes: JSON.parse(row.sizes) as string[],
    colors: JSON.parse(row.colors) as Array<{ name: string; hex: string }>,
    stockQuantity: row.stock_quantity,
    rating: row.rating,
    reviewCount: row.review_count,
    isTrending: Boolean(row.is_trending),
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    isOffer: Boolean(row.is_offer),
    seasonalCollection: row.seasonal_collection || '',
    isAvailable: Boolean(row.is_available),
    createdAt: row.created_at,
  };
}

function getOwnerKey(req: AuthedRequest): string {
  if (req.authUser) return `user:${req.authUser.id}`;
  const rawGuest = String(req.headers['x-client-id'] || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return rawGuest ? `guest:${rawGuest}` : 'guest:default';
}

function mergeGuestDataToUser(guestKey: string, userId: number): void {
  if (!guestKey || guestKey === 'guest:default') return;
  const userKey = `user:${userId}`;
  const guestCart = db.prepare('SELECT product_id, size, color, quantity FROM cart_items WHERE owner_key = ?').all(
    guestKey
  ) as Array<{ product_id: number; size: string; color: string; quantity: number }>;

  for (const item of guestCart) {
    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND size = ? AND color = ?')
      .get(userKey, item.product_id, item.size, item.color) as { id: number; quantity: number } | undefined;
    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(existing.quantity + item.quantity, existing.id);
    } else {
      db.prepare('INSERT INTO cart_items (owner_key, product_id, size, color, quantity) VALUES (?, ?, ?, ?, ?)').run(
        userKey,
        item.product_id,
        item.size,
        item.color,
        item.quantity
      );
    }
  }
  db.prepare('DELETE FROM cart_items WHERE owner_key = ?').run(guestKey);

  const guestWish = db.prepare('SELECT product_id FROM wishlist_items WHERE owner_key = ?').all(guestKey) as Array<{
    product_id: number;
  }>;
  for (const w of guestWish) {
    db.prepare('INSERT OR IGNORE INTO wishlist_items (owner_key, product_id) VALUES (?, ?)').run(userKey, w.product_id);
  }
  db.prepare('DELETE FROM wishlist_items WHERE owner_key = ?').run(guestKey);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function createApiRouter(): express.Router {
  const router = express.Router();
  router.use(attachAuth);

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Categories grouped & flat
  router.get('/categories', (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT c.id, c.department, c.name, c.slug, c.description,
                COUNT(CASE WHEN p.is_available = 1 THEN 1 END) as product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY CASE c.department WHEN 'Men' THEN 1 WHEN 'Women' THEN 2 ELSE 3 END, c.id ASC`
      )
      .all() as Array<{
      id: number;
      department: string;
      name: string;
      slug: string;
      description: string;
      product_count: number;
    }>;

    res.json({ categories: rows });
  });

  // Products catalog with search, filters, sorting
  router.get('/products', (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const department = String(req.query.department || '').trim();
    const category = String(req.query.category || '').trim();
    const brand = String(req.query.brand || '').trim();
    const size = String(req.query.size || '').trim();
    const color = String(req.query.color || '').trim().toLowerCase();
    const collection = String(req.query.collection || '').trim();
    const tag = String(req.query.tag || '').trim();
    const sort = String(req.query.sort || 'newest').trim();
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
    const includeUnavailable = req.query.includeUnavailable === '1';

    const where: string[] = [];
    const params: unknown[] = [];

    if (!includeUnavailable) {
      where.push('is_available = 1');
    }
    if (q) {
      where.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category_name) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (department && department !== 'All') {
      where.push('LOWER(department) = LOWER(?)');
      params.push(department);
    }
    if (category && category !== 'All') {
      where.push('(LOWER(category_name) = LOWER(?) OR category_id IN (SELECT id FROM categories WHERE slug = ?))');
      params.push(category, category);
    }
    if (brand && brand !== 'All') {
      where.push('LOWER(brand) = LOWER(?)');
      params.push(brand);
    }
    if (collection) {
      where.push('LOWER(seasonal_collection) = LOWER(?)');
      params.push(collection);
    }
    if (tag === 'trending') where.push('is_trending = 1');
    if (tag === 'new_arrival') where.push('is_new_arrival = 1');
    if (tag === 'best_seller') where.push('is_best_seller = 1');
    if (tag === 'offer') where.push('(is_offer = 1 OR discount_price < original_price)');
    if (minPrice !== null && !Number.isNaN(minPrice)) {
      where.push('discount_price >= ?');
      params.push(minPrice);
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      where.push('discount_price <= ?');
      params.push(maxPrice);
    }

    let orderBy = 'created_at DESC, id DESC';
    if (sort === 'price_asc') orderBy = 'discount_price ASC, id ASC';
    if (sort === 'price_desc') orderBy = 'discount_price DESC, id DESC';
    if (sort === 'rating') orderBy = 'rating DESC, review_count DESC';

    const sql = `SELECT * FROM products ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${orderBy}`;
    const rows = db.prepare(sql).all(...params) as RawProductRow[];

    let products = rows.map(formatProduct);

    if (size && size !== 'All') {
      products = products.filter((p) => p.sizes.some((s) => s.toLowerCase() === size.toLowerCase()));
    }
    if (color && color !== 'all') {
      products = products.filter((p) => p.colors.some((c) => c.name.toLowerCase() === color));
    }

    const allRows = db
      .prepare('SELECT DISTINCT brand FROM products WHERE is_available = 1 ORDER BY brand ASC')
      .all() as Array<{ brand: string }>;

    res.json({
      products,
      brands: allRows.map((r) => r.brand),
    });
  });

  // Single product detail + related products + reviews
  router.get('/products/:id', (req: Request, res: Response) => {
    const rawId = String(req.params.id);
    const row = (/^\d+$/.test(rawId)
      ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(rawId))
      : db.prepare('SELECT * FROM products WHERE slug = ?').get(rawId)) as RawProductRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const product = formatProduct(row);
    const relatedRows = db
      .prepare(
        `SELECT * FROM products
         WHERE is_available = 1 AND id != ? AND (department = ? OR category_id = ?)
         ORDER BY CASE WHEN category_id = ? THEN 0 ELSE 1 END, rating DESC
         LIMIT 4`
      )
      .all(product.id, product.department, product.categoryId, product.categoryId) as RawProductRow[];

    const reviews = db
      .prepare('SELECT id, product_id, author_name, author_role, rating, comment, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC')
      .all(product.id);

    res.json({
      product,
      relatedProducts: relatedRows.map(formatProduct),
      reviews,
    });
  });

  router.post('/products/:id/reviews', (req: AuthedRequest, res: Response) => {
    const productId = Number(req.params.id);
    const product = db.prepare('SELECT id, rating, review_count FROM products WHERE id = ?').get(productId) as
      | { id: number; rating: number; review_count: number }
      | undefined;
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const authorName = String(req.body.authorName || req.authUser?.name || '').trim();
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    if (!authorName || comment.length < 5 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Please provide your name, a rating (1–5), and a brief review.' });
      return;
    }

    const tx = db.transaction(() => {
      db.prepare('INSERT INTO reviews (product_id, author_name, author_role, rating, comment) VALUES (?, ?, ?, ?, ?)').run(
        productId,
        authorName.slice(0, 80),
        req.authUser ? 'Verified Customer' : 'Store Visitor',
        rating,
        comment.slice(0, 600)
      );
      const newCount = product.review_count + 1;
      const newRating = Number((((product.rating * product.review_count) + rating) / newCount).toFixed(1));
      db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(newRating, newCount, productId);
    });
    tx();

    const reviews = db
      .prepare('SELECT id, product_id, author_name, author_role, rating, comment, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC')
      .all(productId);
    res.status(201).json({ reviews });
  });

  // Homepage reviews
  router.get('/reviews', (_req: Request, res: Response) => {
    const reviews = db
      .prepare('SELECT id, product_id, author_name, author_role, rating, comment, created_at FROM reviews ORDER BY id ASC LIMIT 6')
      .all();
    res.json({ reviews });
  });

  // Customer Auth
  router.post('/auth/register', (req: AuthedRequest, res: Response) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim();

    if (name.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Enter a valid name, email address, and password (6+ characters).' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, 'customer', phone);

    const userId = Number(result.lastInsertRowid);
    const guestKey = getOwnerKey(req);
    mergeGuestDataToUser(guestKey, userId);

    const token = createSession(userId, 'customer');
    const user = db
      .prepare('SELECT id, name, email, role, phone, address, city, postal_code FROM users WHERE id = ?')
      .get(userId);
    res.status(201).json({ token, user });
  });

  router.post('/auth/login', (req: AuthedRequest, res: Response) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const userRow = db
      .prepare('SELECT id, name, email, password_hash, role, phone, address, city, postal_code FROM users WHERE email = ?')
      .get(email) as
      | {
          id: number;
          name: string;
          email: string;
          password_hash: string;
          role: 'customer' | 'admin';
          phone: string;
          address: string;
          city: string;
          postal_code: string;
        }
      | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const guestKey = getOwnerKey(req);
    mergeGuestDataToUser(guestKey, userRow.id);

    const token = createSession(userRow.id, userRow.role);
    const { password_hash: _ignored, ...safeUser } = userRow;
    res.json({ token, user: safeUser });
  });

  router.get('/auth/me', (req: AuthedRequest, res: Response) => {
    res.json({
      user: req.authUser ?? null,
      isAdmin: req.authRole === 'admin',
    });
  });

  router.patch('/auth/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const userId = req.authUser!.id;
    const name = String(req.body.name || req.authUser!.name).trim();
    const phone = String(req.body.phone ?? req.authUser!.phone).trim();
    const address = String(req.body.address ?? req.authUser!.address).trim();
    const city = String(req.body.city ?? req.authUser!.city).trim();
    const postalCode = String(req.body.postalCode ?? req.authUser!.postal_code).trim();

    db.prepare('UPDATE users SET name = ?, phone = ?, address = ?, city = ?, postal_code = ? WHERE id = ?').run(
      name,
      phone,
      address,
      city,
      postalCode,
      userId
    );
    const updated = db
      .prepare('SELECT id, name, email, role, phone, address, city, postal_code FROM users WHERE id = ?')
      .get(userId);
    res.json({ user: updated });
  });

  router.post('/auth/logout', (req: AuthedRequest, res: Response) => {
    const token = extractBearerToken(req);
    if (token) revokeSession(token);
    res.json({ ok: true });
  });

  // Admin Access (First-Run Claim or Env Passcode Login)
  router.get('/admin/status', (req: AuthedRequest, res: Response) => {
    const state = getAdminConfigState();
    res.json({
      needsClaim: !state.envConfigured && !state.dbClaimed,
      envConfigured: state.envConfigured,
      isAuthenticated: req.authRole === 'admin',
    });
  });

  router.post('/admin/claim', (req: Request, res: Response) => {
    const state = getAdminConfigState();
    if (state.envConfigured || state.dbClaimed) {
      res.status(403).json({ error: 'Admin access has already been configured.' });
      return;
    }

    const passcode = String(req.body.passcode || '').trim();
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
      return;
    }

    const hash = hashPassword(passcode);
    db.prepare('INSERT INTO admin_config (id, password_hash) VALUES (1, ?)').run(hash);
    const token = createSession(null, 'admin');
    res.status(201).json({ token, isAdmin: true });
  });

  router.post('/admin/login', (req: Request, res: Response) => {
    const state = getAdminConfigState();
    if (!state.envConfigured && !state.dbClaimed) {
      res.status(400).json({ error: 'Admin password is not configured yet. Please claim it first.' });
      return;
    }
    const passcode = String(req.body.passcode || '');
    if (!verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const token = createSession(null, 'admin');
    res.json({ token, isAdmin: true });
  });

  // Cart endpoints
  router.get('/cart', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const items = db
      .prepare(
        `SELECT ci.id, ci.product_id, ci.size, ci.color, ci.quantity,
                p.name, p.slug, p.brand, p.department, p.category_name, p.images,
                p.original_price, p.discount_price, p.stock_quantity, p.is_available
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.owner_key = ?
         ORDER BY ci.id DESC`
      )
      .all(ownerKey) as Array<{
      id: number;
      product_id: number;
      size: string;
      color: string;
      quantity: number;
      name: string;
      slug: string;
      brand: string;
      department: string;
      category_name: string;
      images: string;
      original_price: number;
      discount_price: number;
      stock_quantity: number;
      is_available: number;
    }>;

    const formatted = items.map((row) => ({
      id: row.id,
      productId: row.product_id,
      name: row.name,
      slug: row.slug,
      brand: row.brand,
      department: row.department,
      categoryName: row.category_name,
      image: (JSON.parse(row.images) as string[])[0] ?? '',
      size: row.size,
      color: row.color,
      quantity: row.quantity,
      originalPrice: row.original_price,
      unitPrice: row.discount_price,
      stockQuantity: row.stock_quantity,
      isAvailable: Boolean(row.is_available),
    }));

    res.json({ items: formatted });
  });

  router.post('/cart', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const productId = Number(req.body.productId);
    const size = String(req.body.size || '').trim();
    const color = String(req.body.color || '').trim();
    const quantity = Math.max(1, Math.min(20, Number(req.body.quantity || 1)));

    const product = db
      .prepare('SELECT id, sizes, colors, stock_quantity, is_available FROM products WHERE id = ?')
      .get(productId) as
      | { id: number; sizes: string; colors: string; stock_quantity: number; is_available: number }
      | undefined;

    if (!product || !product.is_available) {
      res.status(404).json({ error: 'Product is not available.' });
      return;
    }

    const validSizes = JSON.parse(product.sizes) as string[];
    const validColors = JSON.parse(product.colors) as Array<{ name: string; hex: string }>;
    const chosenSize = size || validSizes[0] || 'M';
    const chosenColor = color || validColors[0]?.name || 'Black';

    if (product.stock_quantity < 1) {
      res.status(400).json({ error: 'This item is currently out of stock.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND size = ? AND color = ?')
      .get(ownerKey, productId, chosenSize, chosenColor) as { id: number; quantity: number } | undefined;

    if (existing) {
      const nextQty = Math.min(product.stock_quantity, existing.quantity + quantity);
      db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, existing.id);
    } else {
      const nextQty = Math.min(product.stock_quantity, quantity);
      db.prepare('INSERT INTO cart_items (owner_key, product_id, size, color, quantity) VALUES (?, ?, ?, ?, ?)').run(
        ownerKey,
        productId,
        chosenSize,
        chosenColor,
        nextQty
      );
    }

    res.status(201).json({ ok: true });
  });

  router.patch('/cart/:id', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const cartId = Number(req.params.id);
    const quantity = Number(req.body.quantity);

    const row = db
      .prepare(
        `SELECT ci.id, p.stock_quantity FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.id = ? AND ci.owner_key = ?`
      )
      .get(cartId, ownerKey) as { id: number; stock_quantity: number } | undefined;

    if (!row) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    if (quantity <= 0) {
      db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_key = ?').run(cartId, ownerKey);
    } else {
      const clamped = Math.min(row.stock_quantity, Math.max(1, quantity));
      db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ? AND owner_key = ?').run(clamped, cartId, ownerKey);
    }
    res.json({ ok: true });
  });

  router.delete('/cart/:id', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const cartId = Number(req.params.id);
    db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_key = ?').run(cartId, ownerKey);
    res.json({ ok: true });
  });

  // Wishlist endpoints
  router.get('/wishlist', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const rows = db
      .prepare(
        `SELECT p.* FROM wishlist_items w
         JOIN products p ON p.id = w.product_id
         WHERE w.owner_key = ?
         ORDER BY w.id DESC`
      )
      .all(ownerKey) as RawProductRow[];

    res.json({ items: rows.map(formatProduct) });
  });

  router.post('/wishlist/toggle', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const productId = Number(req.body.productId);
    const existing = db
      .prepare('SELECT id FROM wishlist_items WHERE owner_key = ? AND product_id = ?')
      .get(ownerKey, productId) as { id: number } | undefined;

    if (existing) {
      db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(existing.id);
      res.json({ saved: false });
    } else {
      db.prepare('INSERT INTO wishlist_items (owner_key, product_id) VALUES (?, ?)').run(ownerKey, productId);
      res.json({ saved: true });
    }
  });

  // Checkout & Payment Testing
  router.post('/checkout', (req: AuthedRequest, res: Response) => {
    const ownerKey = getOwnerKey(req);
    const customerName = String(req.body.customerName || '').trim();
    const customerEmail = String(req.body.customerEmail || '').trim().toLowerCase();
    const customerPhone = String(req.body.customerPhone || '').trim();
    const shippingAddress = String(req.body.shippingAddress || '').trim();
    const city = String(req.body.city || '').trim();
    const postalCode = String(req.body.postalCode || '').trim();
    const paymentMethod = String(req.body.paymentMethod || 'Card (Test)').trim();
    const testCardNumber = String(req.body.testCardNumber || '').replace(/\s+/g, '');
    const testUpiId = String(req.body.testUpiId || '').trim();

    if (!customerName || !customerEmail.includes('@') || customerPhone.length < 7 || !shippingAddress || !city || !postalCode) {
      res.status(400).json({ error: 'Please complete all shipping and contact fields.' });
      return;
    }

    // Simulated Payment Testing Gateway
    let paymentStatus = 'Paid';
    let paymentReference = '';

    if (paymentMethod === 'Card (Test)') {
      if (testCardNumber.endsWith('0002')) {
        res.status(402).json({
          error: 'Test card declined by issuer simulator (Card ending in 0002 triggers decline test). Try test card 4242 4242 4242 4242.',
        });
        return;
      }
      if (testCardNumber.length < 12) {
        res.status(400).json({ error: 'Enter a valid 16-digit test card number (e.g. 4242 4242 4242 4242).' });
        return;
      }
      paymentReference = `TEST-CARD-${testCardNumber.slice(-4)}-${Date.now().toString().slice(-5)}`;
    } else if (paymentMethod === 'UPI (Test)') {
      if (!testUpiId.includes('@')) {
        res.status(400).json({ error: 'Enter a valid test UPI ID (e.g. stylehub@okaxis).' });
        return;
      }
      if (testUpiId.toLowerCase().startsWith('fail')) {
        res.status(402).json({ error: 'Test UPI transaction declined by simulator.' });
        return;
      }
      paymentReference = `TEST-UPI-${Date.now().toString().slice(-6)}`;
    } else if (paymentMethod === 'Cash on Delivery') {
      paymentStatus = 'Pending COD';
      paymentReference = `COD-${Date.now().toString().slice(-6)}`;
    } else {
      res.status(400).json({ error: 'Unsupported payment method.' });
      return;
    }

    const cartRows = db
      .prepare(
        `SELECT ci.id as cart_id, ci.product_id, ci.size, ci.color, ci.quantity,
                p.name, p.images, p.original_price, p.discount_price, p.stock_quantity, p.is_available
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.owner_key = ?`
      )
      .all(ownerKey) as Array<{
      cart_id: number;
      product_id: number;
      size: string;
      color: string;
      quantity: number;
      name: string;
      images: string;
      original_price: number;
      discount_price: number;
      stock_quantity: number;
      is_available: number;
    }>;

    if (cartRows.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    for (const item of cartRows) {
      if (!item.is_available || item.stock_quantity < item.quantity) {
        res.status(409).json({ error: `Insufficient stock for ${item.name} (${item.stock_quantity} available).` });
        return;
      }
    }

    const subtotal = cartRows.reduce((sum, item) => sum + item.discount_price * item.quantity, 0);
    const originalTotal = cartRows.reduce((sum, item) => sum + item.original_price * item.quantity, 0);
    const discountTotal = Math.max(0, Number((originalTotal - subtotal).toFixed(2)));
    const shippingFee = subtotal >= 150 ? 0 : 12;
    const totalAmount = Number((subtotal + shippingFee).toFixed(2));
    const orderNumber = `SH-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;

    const tx = db.transaction(() => {
      const orderResult = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address, city, postal_code, payment_method, payment_status,
            payment_reference, order_status, subtotal, discount_total, shipping_fee, total_amount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?, ?, ?, ?)`
        )
        .run(
          orderNumber,
          req.authUser?.id ?? null,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city,
          postalCode,
          paymentMethod,
          paymentStatus,
          paymentReference,
          subtotal,
          discountTotal,
          shippingFee,
          totalAmount
        );

      const orderId = Number(orderResult.lastInsertRowid);
      const insertOrderItem = db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_image, size, color, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const decStock = db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?');

      for (const item of cartRows) {
        const imgs = JSON.parse(item.images) as string[];
        insertOrderItem.run(
          orderId,
          item.product_id,
          item.name,
          imgs[0] ?? '',
          item.size,
          item.color,
          item.discount_price,
          item.quantity,
          Number((item.discount_price * item.quantity).toFixed(2))
        );
        decStock.run(item.quantity, item.product_id);
      }

      db.prepare('DELETE FROM cart_items WHERE owner_key = ?').run(ownerKey);

      if (req.authUser) {
        db.prepare('UPDATE users SET phone = ?, address = ?, city = ?, postal_code = ? WHERE id = ?').run(
          customerPhone,
          shippingAddress,
          city,
          postalCode,
          req.authUser.id
        );
      }

      return orderId;
    });

    const orderId = tx();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
    res.status(201).json({ order, items });
  });

  // Customer Orders & Lookup
  router.get('/orders', (req: AuthedRequest, res: Response) => {
    const orderNumber = String(req.query.orderNumber || '').trim();
    const email = String(req.query.email || '').trim().toLowerCase();

    if (orderNumber && email) {
      const order = db
        .prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) AND LOWER(customer_email) = ?')
        .get(orderNumber, email) as Record<string, unknown> | undefined;
      if (!order) {
        res.status(404).json({ error: 'No matching order found for that order number and email.' });
        return;
      }
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
      res.json({ orders: [{ ...order, items }] });
      return;
    }

    if (!req.authUser) {
      res.status(401).json({ error: 'Sign in or enter your order number and email to view orders.' });
      return;
    }

    const orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY id DESC')
      .all(req.authUser.id, req.authUser.email.toLowerCase()) as Array<{ id: number } & Record<string, unknown>>;

    const withItems = orders.map((o) => ({
      ...o,
      items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
    }));

    res.json({ orders: withItems });
  });

  // Newsletter subscription
  router.post('/newsletter', (req: Request, res: Response) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
    res.status(201).json({ ok: true, message: 'Welcome to the STYLEHUB journal.' });
  });

  // Protected Admin Routes
  router.get('/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const revenueRow = db
      .prepare("SELECT COALESCE(SUM(total_amount), 0) as total, COUNT(*) as order_count FROM orders WHERE order_status != 'Cancelled'")
      .get() as { total: number; order_count: number };
    const productStats = db
      .prepare(
        'SELECT COUNT(*) as total_products, SUM(CASE WHEN stock_quantity <= 5 THEN 1 ELSE 0 END) as low_stock FROM products'
      )
      .get() as { total_products: number; low_stock: number };
    const customerStats = db
      .prepare("SELECT COUNT(*) as total_customers FROM users WHERE role = 'customer'")
      .get() as { total_customers: number };
    const subscriberStats = db
      .prepare('SELECT COUNT(*) as total_subscribers FROM newsletter_subscribers')
      .get() as { total_subscribers: number };

    const deptBreakdown = db
      .prepare(
        `SELECT department, COUNT(*) as product_count, COALESCE(SUM(stock_quantity), 0) as total_units
         FROM products GROUP BY department`
      )
      .all();

    res.json({
      totalRevenue: Number(revenueRow.total.toFixed(2)),
      totalOrders: revenueRow.order_count,
      totalProducts: productStats.total_products,
      lowStockCount: productStats.low_stock || 0,
      totalCustomers: customerStats.total_customers,
      totalSubscribers: subscriberStats.total_subscribers,
      deptBreakdown,
    });
  });

  router.post('/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const categoryId = Number(req.body.categoryId);
    const brand = String(req.body.brand || 'STYLEHUB ATELIER').trim().toUpperCase();
    const originalPrice = Number(req.body.originalPrice);
    const discountPrice = Number(req.body.discountPrice || originalPrice);
    const stockQuantity = Math.max(0, Number(req.body.stockQuantity ?? 10));
    const sizes = Array.isArray(req.body.sizes) && req.body.sizes.length ? req.body.sizes : ['S', 'M', 'L', 'XL'];
    const colors =
      Array.isArray(req.body.colors) && req.body.colors.length
        ? req.body.colors
        : [
            { name: 'Black', hex: '#141414' },
            { name: 'Warm Sand', hex: '#D6CBB8' },
          ];
    const images =
      Array.isArray(req.body.images) && req.body.images.length
        ? req.body.images
        : ['/src/assets/images/men_tailoring_studio_1796556569453.jpg'];

    if (!name || !description || !categoryId || Number.isNaN(originalPrice) || originalPrice <= 0) {
      res.status(400).json({ error: 'Name, description, category, and valid price are required.' });
      return;
    }

    const cat = db.prepare('SELECT id, department, name FROM categories WHERE id = ?').get(categoryId) as
      | { id: number; department: string; name: string }
      | undefined;
    if (!cat) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const baseSlug = slugify(name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const result = db
      .prepare(
        `INSERT INTO products (
          name, slug, description, category_id, department, category_name, brand,
          images, original_price, discount_price, sizes, colors, stock_quantity,
          rating, review_count, is_trending, is_new_arrival, is_best_seller, is_offer,
          seasonal_collection, is_available
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, 0, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        uniqueSlug,
        description,
        cat.id,
        cat.department,
        cat.name,
        brand,
        JSON.stringify(images),
        originalPrice,
        discountPrice,
        JSON.stringify(sizes),
        JSON.stringify(colors),
        stockQuantity,
        req.body.isTrending ? 1 : 0,
        req.body.isNewArrival ? 1 : 1,
        req.body.isBestSeller ? 1 : 0,
        discountPrice < originalPrice || req.body.isOffer ? 1 : 0,
        String(req.body.seasonalCollection || 'Monochrome Essentials'),
        req.body.isAvailable === false ? 0 : 1
      );

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(result.lastInsertRowid)) as RawProductRow;
    res.status(201).json({ product: formatProduct(created) });
  });

  router.patch('/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as RawProductRow | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const nextCatId = req.body.categoryId ? Number(req.body.categoryId) : existing.category_id;
    const cat = db.prepare('SELECT id, department, name FROM categories WHERE id = ?').get(nextCatId) as
      | { id: number; department: string; name: string }
      | undefined;

    const name = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
    const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
    const brand = req.body.brand !== undefined ? String(req.body.brand).trim().toUpperCase() : existing.brand;
    const originalPrice = req.body.originalPrice !== undefined ? Number(req.body.originalPrice) : existing.original_price;
    const discountPrice = req.body.discountPrice !== undefined ? Number(req.body.discountPrice) : existing.discount_price;
    const stockQuantity =
      req.body.stockQuantity !== undefined ? Math.max(0, Number(req.body.stockQuantity)) : existing.stock_quantity;
    const isAvailable = req.body.isAvailable !== undefined ? (req.body.isAvailable ? 1 : 0) : existing.is_available;
    const isTrending = req.body.isTrending !== undefined ? (req.body.isTrending ? 1 : 0) : existing.is_trending;
    const isNewArrival = req.body.isNewArrival !== undefined ? (req.body.isNewArrival ? 1 : 0) : existing.is_new_arrival;
    const isBestSeller = req.body.isBestSeller !== undefined ? (req.body.isBestSeller ? 1 : 0) : existing.is_best_seller;
    const isOffer = req.body.isOffer !== undefined ? (req.body.isOffer ? 1 : 0) : existing.is_offer;

    db.prepare(
      `UPDATE products SET
        name = ?, description = ?, category_id = ?, department = ?, category_name = ?,
        brand = ?, original_price = ?, discount_price = ?, stock_quantity = ?,
        is_available = ?, is_trending = ?, is_new_arrival = ?, is_best_seller = ?, is_offer = ?
       WHERE id = ?`
    ).run(
      name,
      description,
      cat?.id ?? existing.category_id,
      cat?.department ?? existing.department,
      cat?.name ?? existing.category_name,
      brand,
      originalPrice,
      discountPrice,
      stockQuantity,
      isAvailable,
      isTrending,
      isNewArrival,
      isBestSeller,
      isOffer,
      id
    );

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as RawProductRow;
    res.json({ product: formatProduct(updated) });
  });

  router.delete('/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  router.get('/admin/orders', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all() as Array<
      { id: number } & Record<string, unknown>
    >;
    const enriched = orders.map((o) => ({
      ...o,
      items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
    }));
    res.json({ orders: enriched });
  });

  router.patch('/admin/orders/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const orderStatus = String(req.body.orderStatus || '').trim();
    const paymentStatus = String(req.body.paymentStatus || '').trim();
    const validStatuses = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (orderStatus && !validStatuses.includes(orderStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const current = db.prepare('SELECT order_status, payment_status FROM orders WHERE id = ?').get(id) as
      | { order_status: string; payment_status: string }
      | undefined;
    if (!current) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    db.prepare('UPDATE orders SET order_status = ?, payment_status = ? WHERE id = ?').run(
      orderStatus || current.order_status,
      paymentStatus || current.payment_status,
      id
    );
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    res.json({ order: updated });
  });

  router.get('/admin/customers', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const customers = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.city, u.created_at,
                COUNT(o.id) as order_count,
                COALESCE(SUM(o.total_amount), 0) as total_spent
         FROM users u
         LEFT JOIN orders o ON o.user_id = u.id
         WHERE u.role = 'customer'
         GROUP BY u.id
         ORDER BY u.id DESC`
      )
      .all();
    res.json({ customers });
  });

  return router;
}
