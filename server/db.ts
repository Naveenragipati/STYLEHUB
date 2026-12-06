import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.resolve(process.cwd(), 'stylehub.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const IMAGES = {
  hero: '/src/assets/images/hero_editorial_fashion_1796556569798.jpg',
  menTailoring: '/src/assets/images/men_tailoring_studio_1796556569453.jpg',
  womenAtelier: '/src/assets/images/women_atelier_studio_1796556571312.jpg',
  kidsEssentials: '/src/assets/images/kids_essentials_studio_1796556571277.jpg',
  streetwear: '/src/assets/images/streetwear_hoodie_denim_1796556570823.jpg',
  ethnic: '/src/assets/images/ethnic_wear_atelier_1796556571849.jpg',
};

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      city TEXT DEFAULT '',
      postal_code TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      password_hash TEXT NOT NULL,
      claimed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      role TEXT NOT NULL DEFAULT 'customer',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      department TEXT NOT NULL,
      category_name TEXT NOT NULL,
      brand TEXT NOT NULL,
      images TEXT NOT NULL,
      original_price REAL NOT NULL,
      discount_price REAL NOT NULL,
      sizes TEXT NOT NULL,
      colors TEXT NOT NULL,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_offer INTEGER NOT NULL DEFAULT 0,
      seasonal_collection TEXT DEFAULT '',
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_key TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      UNIQUE(owner_key, product_id, size, color)
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_key TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      UNIQUE(owner_key, product_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      payment_reference TEXT NOT NULL,
      order_status TEXT NOT NULL DEFAULT 'Confirmed',
      subtotal REAL NOT NULL,
      discount_total REAL NOT NULL DEFAULT 0,
      shipping_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL DEFAULT 'Verified Buyer',
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function seedDatabase(): void {
  const categoryCount = (db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number }).count;
  if (categoryCount === 0) {
    const categoriesSeed = [
      // MEN
      { department: 'Men', name: 'Shirts', slug: 'men-shirts', description: 'Crisp poplin, Oxford, and brushed cotton tailoring.' },
      { department: 'Men', name: 'T-Shirts', slug: 'men-t-shirts', description: 'Heavyweight combed cotton jersey essentials.' },
      { department: 'Men', name: 'Jeans', slug: 'men-jeans', description: 'Japanese raw selvedge and rinsed indigo denim.' },
      { department: 'Men', name: 'Trousers', slug: 'men-trousers', description: 'Pleated wool-blend and structured chino silhouettes.' },
      { department: 'Men', name: 'Jackets', slug: 'men-jackets', description: 'Architectural wool overcoats and utility overshirts.' },
      { department: 'Men', name: 'Hoodies', slug: 'men-hoodies', description: '460gsm loopwheel French terry fleece.' },
      { department: 'Men', name: 'Traditional Wear', slug: 'men-traditional-wear', description: 'Hand-loomed linen kurtas and ceremonial tailoring.' },
      // WOMEN
      { department: 'Women', name: 'Tops', slug: 'women-tops', description: 'Draped silk shells and fine ribbed knitwear.' },
      { department: 'Women', name: 'Dresses', slug: 'women-dresses', description: 'Bias-cut midi dresses and evening silhouettes.' },
      { department: 'Women', name: 'Sarees', slug: 'women-sarees', description: 'Artisanal handloom tussar and woven zari borders.' },
      { department: 'Women', name: 'Kurtis', slug: 'women-kurtis', description: 'Breathable hand-spun cotton and chanderi tunics.' },
      { department: 'Women', name: 'Jeans', slug: 'women-jeans', description: 'High-rise wide-leg and straight tailored denim.' },
      { department: 'Women', name: 'Skirts', slug: 'women-skirts', description: 'Pleated midis and structured A-line tailoring.' },
      { department: 'Women', name: 'Ethnic Wear', slug: 'women-ethnic-wear', description: 'Curated festive ensembles with subtle embroidery.' },
      // KIDS
      { department: 'Kids', name: 'Boys Clothing', slug: 'kids-boys-clothing', description: 'Durable organic cotton shirts and chinos.' },
      { department: 'Kids', name: 'Girls Clothing', slug: 'kids-girls-clothing', description: 'Soft breathable linen dresses and knitwear.' },
      { department: 'Kids', name: 'Baby Clothing', slug: 'kids-baby-clothing', description: 'GOTS-certified organic knit essentials for infants.' },
    ];

    const insertCat = db.prepare(
      'INSERT INTO categories (department, name, slug, description) VALUES (@department, @name, @slug, @description)'
    );
    const txCat = db.transaction((rows: typeof categoriesSeed) => {
      for (const row of rows) insertCat.run(row);
    });
    txCat(categoriesSeed);
  }

  const productCount = (db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number }).count;
  if (productCount === 0) {
    const catRows = db.prepare('SELECT id, department, name, slug FROM categories').all() as Array<{
      id: number;
      department: string;
      name: string;
      slug: string;
    }>;
    const catMap = new Map(catRows.map((c) => [c.slug, c]));

    const productsSeed = [
      {
        name: 'Ivory Sea-Island Poplin Dress Shirt',
        slug: 'ivory-sea-island-poplin-dress-shirt',
        description: 'Cut from double-twisted 120s cotton poplin with mother-of-pearl buttons, single-needle side seams, and a softly structured semi-spread collar designed for all-day drape.',
        catSlug: 'men-shirts',
        brand: 'ATELIER NOIR',
        images: [IMAGES.menTailoring, IMAGES.hero, IMAGES.streetwear],
        original_price: 145,
        discount_price: 118,
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'Ivory', hex: '#F6F4EE' },
          { name: 'Charcoal', hex: '#262626' },
          { name: 'Warm Sand', hex: '#D6CBB8' },
        ],
        stock_quantity: 28,
        rating: 4.9,
        review_count: 34,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
      {
        name: 'Travertine Utility Overshirt Jacket',
        slug: 'travertine-utility-overshirt-jacket',
        description: 'Heavyweight 380gsm organic brushed twill overshirt featuring dual chest bellow pockets, horn buttons, and clean architectural topstitching.',
        catSlug: 'men-jackets',
        brand: 'TRAVERTINE',
        images: [IMAGES.menTailoring, IMAGES.hero, IMAGES.streetwear],
        original_price: 220,
        discount_price: 179,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Warm Sand', hex: '#D6CBB8' },
          { name: 'Black', hex: '#141414' },
        ],
        stock_quantity: 16,
        rating: 4.8,
        review_count: 19,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 0,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
      {
        name: 'Charcoal Virgin Wool Pleated Trousers',
        slug: 'charcoal-virgin-wool-pleated-trousers',
        description: 'Relaxed tapered silhouette tailored from Italian flannel wool with deep single front pleats, horn waist closure, and breathable cupro half-lining.',
        catSlug: 'men-trousers',
        brand: 'ATELIER NOIR',
        images: [IMAGES.menTailoring, IMAGES.hero],
        original_price: 195,
        discount_price: 195,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Charcoal', hex: '#2B2B2D' },
          { name: 'Warm Sand', hex: '#CBBFA8' },
        ],
        stock_quantity: 22,
        rating: 4.9,
        review_count: 27,
        is_trending: 0,
        is_new_arrival: 0,
        is_best_seller: 1,
        is_offer: 0,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: '460gsm Loopwheel Charcoal Hoodie',
        slug: '460gsm-loopwheel-charcoal-hoodie',
        description: 'Constructed from ultra-dense Japanese French terry cotton with double-lined structured hood, flatlock seams, and ribbed gussets for enduring shape.',
        catSlug: 'men-hoodies',
        brand: 'KINETIC STUDIO',
        images: [IMAGES.streetwear, IMAGES.menTailoring],
        original_price: 140,
        discount_price: 112,
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Charcoal', hex: '#2C2D30' },
          { name: 'Black', hex: '#111111' },
          { name: 'Warm Sand', hex: '#D8CEBE' },
        ],
        stock_quantity: 35,
        rating: 4.9,
        review_count: 52,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: 'Heavyweight Supima Box Tee',
        slug: 'heavyweight-supima-box-tee',
        description: '290gsm combed Supima cotton jersey with a high-set ribbed collar and slightly dropped shoulder for a crisp architectural drape.',
        catSlug: 'men-t-shirts',
        brand: 'KINETIC STUDIO',
        images: [IMAGES.streetwear, IMAGES.menTailoring],
        original_price: 68,
        discount_price: 54,
        sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'White', hex: '#FAFAFA' },
          { name: 'Black', hex: '#111111' },
          { name: 'Slate', hex: '#64686E' },
        ],
        stock_quantity: 64,
        rating: 4.7,
        review_count: 88,
        is_trending: 1,
        is_new_arrival: 0,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: 'Raw Selvedge Straight Indigo Jeans',
        slug: 'raw-selvedge-straight-indigo-jeans',
        description: '14oz red-line selvedge denim woven on vintage shuttle looms with antique copper rivets, chain-stitched hem, and vegetable-tanned leather patch.',
        catSlug: 'men-jeans',
        brand: 'KINETIC STUDIO',
        images: [IMAGES.streetwear, IMAGES.menTailoring],
        original_price: 185,
        discount_price: 155,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Indigo', hex: '#1C2538' },
          { name: 'Charcoal', hex: '#2A2A2C' },
        ],
        stock_quantity: 19,
        rating: 4.8,
        review_count: 41,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 0,
        is_offer: 1,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: 'Mandarin Collar Belgian Linen Kurta',
        slug: 'mandarin-collar-belgian-linen-kurta',
        description: 'Tailored from breathable natural-dyed flax linen with concealed placket, side seam pockets, and tonal hand-finished hem.',
        catSlug: 'men-traditional-wear',
        brand: 'VASTRA HERITAGE',
        images: [IMAGES.ethnic, IMAGES.menTailoring],
        original_price: 160,
        discount_price: 135,
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'Warm Sand', hex: '#D4C5AE' },
          { name: 'Ivory', hex: '#F3EFE6' },
          { name: 'Black', hex: '#141414' },
        ],
        stock_quantity: 24,
        rating: 4.9,
        review_count: 31,
        is_trending: 0,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Heritage Festive',
      },
      {
        name: 'Champagne Silk Wrap Midi Dress',
        slug: 'champagne-silk-wrap-midi-dress',
        description: 'Fluid 22-momme mulberry silk satin bias-cut midi dress featuring an adjustable self-tie waist, French seams, and understated matte sheen.',
        catSlug: 'women-dresses',
        brand: 'ATELIER NOIR',
        images: [IMAGES.womenAtelier, IMAGES.hero],
        original_price: 295,
        discount_price: 245,
        sizes: ['XS', 'S', 'M', 'L'],
        colors: [
          { name: 'Warm Sand', hex: '#D8C2A3' },
          { name: 'Black', hex: '#141414' },
          { name: 'Ivory', hex: '#F4F0E8' },
        ],
        stock_quantity: 14,
        rating: 4.9,
        review_count: 46,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
      {
        name: 'Architectural Wool Coat & Silk Top Set',
        slug: 'architectural-wool-coat-silk-top',
        description: 'Double-faced brushed wool funnel-neck coat layered effortlessly over a crisp draped silk shell. Precision tailored shoulders with hidden horn buttons.',
        catSlug: 'women-tops',
        brand: 'TRAVERTINE',
        images: [IMAGES.hero, IMAGES.womenAtelier],
        original_price: 135,
        discount_price: 110,
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Charcoal', hex: '#2E3032' },
          { name: 'Ivory', hex: '#F4F2ED' },
          { name: 'Warm Sand', hex: '#CFC1AB' },
        ],
        stock_quantity: 21,
        rating: 4.8,
        review_count: 23,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 0,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
      {
        name: 'Handloom Ivory & Charcoal Zari Saree',
        slug: 'handloom-ivory-charcoal-zari-saree',
        description: 'Woven over 14 days by master artisans in pure tussar and mulberry silk, finished with a geometric obsidian-charcoal border and matching unstitched blouse piece.',
        catSlug: 'women-sarees',
        brand: 'VASTRA HERITAGE',
        images: [IMAGES.ethnic, IMAGES.womenAtelier],
        original_price: 340,
        discount_price: 285,
        sizes: ['Free Size'],
        colors: [
          { name: 'Ivory', hex: '#F2EDE2' },
          { name: 'Warm Sand', hex: '#D8C7AE' },
        ],
        stock_quantity: 11,
        rating: 5.0,
        review_count: 29,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Heritage Festive',
      },
      {
        name: 'Chanderi Woven Straight Kurti',
        slug: 'chanderi-woven-straight-kurti',
        description: 'Airy hand-loomed Chanderi silk-cotton kurti with delicate tonal pintucks along the yoke, side slits, and soft mulmul lining.',
        catSlug: 'women-kurtis',
        brand: 'VASTRA HERITAGE',
        images: [IMAGES.ethnic, IMAGES.womenAtelier],
        original_price: 115,
        discount_price: 92,
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Warm Sand', hex: '#D9CCBA' },
          { name: 'Ivory', hex: '#F7F4EC' },
          { name: 'Charcoal', hex: '#2F2F31' },
        ],
        stock_quantity: 30,
        rating: 4.8,
        review_count: 37,
        is_trending: 0,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Heritage Festive',
      },
      {
        name: 'High-Rise Wide-Leg Selvedge Jeans',
        slug: 'high-rise-wide-leg-selvedge-jeans',
        description: 'Flattering high-waisted wide-leg denim tailored in crisp organic indigo with clean front pockets and subtle contrast stitching.',
        catSlug: 'women-jeans',
        brand: 'KINETIC STUDIO',
        images: [IMAGES.streetwear, IMAGES.womenAtelier],
        original_price: 175,
        discount_price: 175,
        sizes: ['XS', 'S', 'M', 'L'],
        colors: [
          { name: 'Indigo', hex: '#1E273B' },
          { name: 'Black', hex: '#141414' },
        ],
        stock_quantity: 25,
        rating: 4.7,
        review_count: 22,
        is_trending: 0,
        is_new_arrival: 0,
        is_best_seller: 1,
        is_offer: 0,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: 'Pleated Wool-Blend Column Skirt',
        slug: 'pleated-wool-blend-column-skirt',
        description: 'Knife-pleated midi column skirt crafted in lightweight virgin wool crepe with concealed side zipper and clean waistband.',
        catSlug: 'women-skirts',
        brand: 'TRAVERTINE',
        images: [IMAGES.womenAtelier, IMAGES.hero],
        original_price: 165,
        discount_price: 138,
        sizes: ['XS', 'S', 'M', 'L'],
        colors: [
          { name: 'Black', hex: '#111111' },
          { name: 'Warm Sand', hex: '#D2C4AE' },
        ],
        stock_quantity: 18,
        rating: 4.8,
        review_count: 15,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 0,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
      {
        name: 'Embroidered Silk Festive Ensemble',
        slug: 'embroidered-silk-festive-ensemble',
        description: 'Three-piece raw silk ethnic set featuring tonal geometric zardozi accents, flared palazzo trousers, and scalloped organza dupatta.',
        catSlug: 'women-ethnic-wear',
        brand: 'VASTRA HERITAGE',
        images: [IMAGES.ethnic, IMAGES.womenAtelier],
        original_price: 380,
        discount_price: 320,
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Warm Sand', hex: '#DFCDAE' },
          { name: 'Ivory', hex: '#F4F1E9' },
        ],
        stock_quantity: 9,
        rating: 4.9,
        review_count: 18,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Heritage Festive',
      },
      {
        name: 'Boys Organic Linen Shirt & Chino Set',
        slug: 'boys-organic-linen-shirt-chino-set',
        description: 'Soft enzyme-washed linen button-down paired with slate grey stretch cotton chinos with adjustable inner waist tabs.',
        catSlug: 'kids-boys-clothing',
        brand: 'PETIT LOOM',
        images: [IMAGES.kidsEssentials, IMAGES.menTailoring],
        original_price: 88,
        discount_price: 72,
        sizes: ['2Y-4Y', '4Y-6Y', '6Y-8Y', '8Y-10Y'],
        colors: [
          { name: 'Ivory', hex: '#F4F1EA' },
          { name: 'Slate', hex: '#555A60' },
        ],
        stock_quantity: 27,
        rating: 4.9,
        review_count: 24,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: 'Girls Oatmeal Knit & Pleated Set',
        slug: 'girls-oatmeal-knit-pleated-set',
        description: 'Breathable organic cotton moss-stitch sweater with natural corozo nut shoulder buttons paired with a soft neutral woven skirt.',
        catSlug: 'kids-girls-clothing',
        brand: 'PETIT LOOM',
        images: [IMAGES.kidsEssentials, IMAGES.womenAtelier],
        original_price: 92,
        discount_price: 78,
        sizes: ['2Y-4Y', '4Y-6Y', '6Y-8Y', '8Y-10Y'],
        colors: [
          { name: 'Warm Sand', hex: '#DDD3C3' },
          { name: 'Ivory', hex: '#F6F4EF' },
        ],
        stock_quantity: 20,
        rating: 4.8,
        review_count: 19,
        is_trending: 0,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
      {
        name: 'Baby GOTS-Organic Knit Pullover',
        slug: 'baby-gots-organic-knit-pullover',
        description: 'Hypoallergenic undyed organic cotton knit pullover with gentle shoulder button closure for effortless dressing.',
        catSlug: 'kids-baby-clothing',
        brand: 'PETIT LOOM',
        images: [IMAGES.kidsEssentials],
        original_price: 58,
        discount_price: 49,
        sizes: ['0-6M', '6-12M', '12-24M'],
        colors: [
          { name: 'Warm Sand', hex: '#E1D9CC' },
          { name: 'White', hex: '#FAF9F6' },
        ],
        stock_quantity: 32,
        rating: 5.0,
        review_count: 33,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Monochrome Essentials',
      },
      {
        name: 'Tailored Sand Linen Two-Piece Suit',
        slug: 'tailored-sand-linen-two-piece-suit',
        description: 'Unstructured double-vented linen blazer and high-waisted straight trousers cut for effortless architectural tailoring across seasons.',
        catSlug: 'women-dresses',
        brand: 'TRAVERTINE',
        images: [IMAGES.hero, IMAGES.womenAtelier],
        original_price: 360,
        discount_price: 310,
        sizes: ['XS', 'S', 'M', 'L'],
        colors: [
          { name: 'Warm Sand', hex: '#CEBC9E' },
          { name: 'Black', hex: '#141414' },
        ],
        stock_quantity: 12,
        rating: 4.9,
        review_count: 21,
        is_trending: 1,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_offer: 1,
        seasonal_collection: 'Autumn/Winter Tailoring',
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        name, slug, description, category_id, department, category_name, brand,
        images, original_price, discount_price, sizes, colors, stock_quantity,
        rating, review_count, is_trending, is_new_arrival, is_best_seller, is_offer,
        seasonal_collection, is_available
      ) VALUES (
        @name, @slug, @description, @category_id, @department, @category_name, @brand,
        @images, @original_price, @discount_price, @sizes, @colors, @stock_quantity,
        @rating, @review_count, @is_trending, @is_new_arrival, @is_best_seller, @is_offer,
        @seasonal_collection, 1
      )
    `);

    const txProd = db.transaction((items: typeof productsSeed) => {
      for (const item of items) {
        const cat = catMap.get(item.catSlug);
        if (!cat) continue;
        insertProd.run({
          name: item.name,
          slug: item.slug,
          description: item.description,
          category_id: cat.id,
          department: cat.department,
          category_name: cat.name,
          brand: item.brand,
          images: JSON.stringify(item.images),
          original_price: item.original_price,
          discount_price: item.discount_price,
          sizes: JSON.stringify(item.sizes),
          colors: JSON.stringify(item.colors),
          stock_quantity: item.stock_quantity,
          rating: item.rating,
          review_count: item.review_count,
          is_trending: item.is_trending,
          is_new_arrival: item.is_new_arrival,
          is_best_seller: item.is_best_seller,
          is_offer: item.is_offer,
          seasonal_collection: item.seasonal_collection,
        });
      }
    });
    txProd(productsSeed);
  }

  const reviewCount = (db.prepare('SELECT COUNT(*) as count FROM reviews').get() as { count: number }).count;
  if (reviewCount === 0) {
    const firstProd = db.prepare('SELECT id FROM products LIMIT 1').get() as { id: number } | undefined;
    const secondProd = db.prepare('SELECT id FROM products LIMIT 1 OFFSET 7').get() as { id: number } | undefined;
    const reviewsSeed = [
      {
        product_id: firstProd?.id ?? null,
        author_name: 'Arjun Mehta',
        author_role: 'Architect, Mumbai · Purchased Ivory Poplin Shirt',
        rating: 5,
        comment: 'The double-twisted poplin holds its collar structure through ten-hour studio days without feeling stiff. Easily rivals European tailoring at twice the price.',
      },
      {
        product_id: secondProd?.id ?? null,
        author_name: 'Claire Laurent',
        author_role: 'Creative Director, Paris · Purchased Champagne Silk Dress',
        rating: 5,
        comment: 'Bias-cut drape is impeccable and the matte travertine tone looks understated in both daylight and evening lighting. Arrived pressed in reusable cotton garment care.',
      },
      {
        product_id: null,
        author_name: 'Devika Nair',
        author_role: 'Textile Curator, Bengaluru · Purchased Zari Handloom Saree',
        rating: 5,
        comment: 'Authentic tussar texture with clean geometric charcoal borders. Rare to find an online fashion house respecting traditional weaves with contemporary restraint.',
      },
      {
        product_id: null,
        author_name: 'Marcus Vance',
        author_role: 'Product Lead, London · Purchased 460gsm Hoodie & Selvedge',
        rating: 5,
        comment: 'True 460gsm loopwheel weight and accurate sizing guide. Checkout and order tracking felt crisp from cart to doorstep.',
      },
    ];
    const insertReview = db.prepare(
      'INSERT INTO reviews (product_id, author_name, author_role, rating, comment) VALUES (@product_id, @author_name, @author_role, @rating, @comment)'
    );
    for (const r of reviewsSeed) insertReview.run(r);
  }
}
