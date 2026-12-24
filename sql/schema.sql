-- sql/schema.sql (v4 — with reservations + SKUs + inventory ledger)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS login_attempts;
DROP TABLE IF EXISTS otp_requests;
DROP TABLE IF EXISTS inventory_ledger;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS product_skus;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS sellers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS magazine_articles;
DROP TABLE IF EXISTS store_config;

SET FOREIGN_KEY_CHECKS = 1;

-- ============ users ============
CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone VARCHAR(15) NOT NULL,
  full_name VARCHAR(120) NULL,
  email VARCHAR(150) NULL,
  password_hash VARCHAR(255) NULL,
  role ENUM('owner','admin','operator','seller','customer') NOT NULL DEFAULT 'customer',
  permissions_json TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  token_version INT UNSIGNED NOT NULL DEFAULT 0,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ sellers ============
CREATE TABLE sellers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  shop_name VARCHAR(150) NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sellers_user (user_id),
  CONSTRAINT fk_sellers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ products ============
-- stock و unlimited حذف شدند؛ همه‌ی موجودی در product_skus است.
-- sizes_json / colors_json فقط برای نمایش/فیلتر در UI باقی می‌مانند (source of truth برای SKUها هستند).
CREATE TABLE products (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  seller_id BIGINT UNSIGNED NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT NULL,
  short_desc TEXT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'پوشاک',
  brand VARCHAR(150) NOT NULL DEFAULT 'سایرا شاپ',
  sku VARCHAR(100) NULL,
  price BIGINT UNSIGNED NOT NULL DEFAULT 0,
  old_price BIGINT UNSIGNED NOT NULL DEFAULT 0,
  sale_price BIGINT UNSIGNED NOT NULL DEFAULT 0,
  low_stock INT UNSIGNED NOT NULL DEFAULT 3,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  is_new TINYINT(1) NOT NULL DEFAULT 0,
  images_json LONGTEXT NULL,
  image_url VARCHAR(500) NULL,
  sizes_json LONGTEXT NULL,
  colors_json LONGTEXT NULL,
  material VARCHAR(255) NULL,
  weight VARCHAR(100) NULL,
  dimensions VARCHAR(100) NULL,
  origin VARCHAR(100) NULL,
  care TEXT NULL,
  features TEXT NULL,
  seo_title VARCHAR(255) NULL,
  seo_description TEXT NULL,
  keywords TEXT NULL,
  image_alt VARCHAR(255) NULL,
  tags TEXT NULL,
  preparation VARCHAR(255) NULL,
  allow_comments TINYINT(1) NOT NULL DEFAULT 1,
  show_stock TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_slug (slug),
  KEY idx_products_active (is_active),
  KEY idx_products_seller (seller_id),
  KEY idx_products_category (category),
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ product_skus (NEW — source of truth برای موجودی) ============
CREATE TABLE product_skus (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id BIGINT UNSIGNED NOT NULL,
  size VARCHAR(60) NOT NULL DEFAULT '',
  color VARCHAR(60) NOT NULL DEFAULT '',
  sku_code VARCHAR(100) NULL,
  price_override BIGINT UNSIGNED NULL,
  stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  reserved_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sku_combo (product_id, size, color),
  KEY idx_sku_product (product_id),
  KEY idx_sku_active (is_active),
  CONSTRAINT fk_sku_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ orders (reservation fields added) ============
CREATE TABLE orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_code VARCHAR(40) NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  customer_name VARCHAR(120) NULL,
  customer_phone VARCHAR(15) NULL,
  shipping_province VARCHAR(60) NULL,
  shipping_city VARCHAR(60) NULL,
  shipping_address TEXT NULL,
  shipping_postal VARCHAR(20) NULL,
  subtotal BIGINT UNSIGNED NOT NULL DEFAULT 0,
  discount_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,
  shipping_cost BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,
  shipping_method ENUM('post','courier') NOT NULL DEFAULT 'post',
  payment_method ENUM('zibal') NOT NULL DEFAULT 'zibal',
  track_id VARCHAR(100) NULL,
  status ENUM('pending','paid','processing','shipped','delivered','failed','cancelled') NOT NULL DEFAULT 'pending',
  payment_status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  reservation_status ENUM('active','converted','released','expired_paid') NOT NULL DEFAULT 'active',
  reservation_expires_at TIMESTAMP NULL,
  reservation_converted_at TIMESTAMP NULL,
  reservation_released_at TIMESTAMP NULL,
  needs_reconciliation TINYINT(1) NOT NULL DEFAULT 0,
  reconciliation_note TEXT NULL,
  paid_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_code (order_code),
  UNIQUE KEY uq_orders_track (track_id),
  KEY idx_orders_user (user_id),
  KEY idx_orders_status (status),
  KEY idx_orders_payment_status (payment_status),
  KEY idx_orders_reservation_status (reservation_status),
  KEY idx_orders_reservation_expires (reservation_expires_at),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ order_items (sku_id + size/color added) ============
CREATE TABLE order_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  sku_id BIGINT UNSIGNED NULL,
  product_title VARCHAR(255) NULL,
  size VARCHAR(60) NOT NULL DEFAULT '',
  color VARCHAR(60) NOT NULL DEFAULT '',
  quantity INT UNSIGNED NOT NULL,
  unit_price BIGINT UNSIGNED NOT NULL,
  total_price BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  KEY idx_order_items_product (product_id),
  KEY idx_order_items_sku (sku_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  CONSTRAINT fk_order_items_sku FOREIGN KEY (sku_id) REFERENCES product_skus(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ inventory_ledger (NEW) ============
CREATE TABLE inventory_ledger (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sku_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  order_id BIGINT UNSIGNED NULL,
  order_item_id BIGINT UNSIGNED NULL,
  entry_type ENUM('reserve','release','convert','adjustment','restock') NOT NULL,
  quantity INT NOT NULL,
  stock_quantity_after INT UNSIGNED NOT NULL,
  reserved_quantity_after INT UNSIGNED NOT NULL,
  reason VARCHAR(255) NULL,
  actor_user_id BIGINT UNSIGNED NULL,
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ledger_sku (sku_id),
  KEY idx_ledger_product (product_id),
  KEY idx_ledger_order (order_id),
  KEY idx_ledger_type (entry_type),
  KEY idx_ledger_created (created_at),
  CONSTRAINT fk_ledger_sku FOREIGN KEY (sku_id) REFERENCES product_skus(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ledger_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ store_config ============
CREATE TABLE store_config (
  config_key VARCHAR(100) NOT NULL,
  config_value LONGTEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO store_config (config_key, config_value) VALUES
  ('site_name', 'سایرا شاپ'),
  ('free_shipping_threshold', '2000000'),
  ('reservation_expiry_minutes', '20'),
  ('topbar_text', 'ارسال رایگان برای سفارش‌های بالای ۲,۰۰۰,۰۰۰ تومان — کد تخفیف ویژه: SAIRA10'),
  ('hero_slides', '[{"title":"کالکشن جدید پوشاک سایرا شاپ","subtitle":"انتخابی شیک برای استایل روزمره و رسمی با ضمانت اصالت و کیفیت ماندگار.","image":"/uploads/pic/hero.webp","ctaText":"مشاهده محصولات"}]'),
  ('categories', '[{"slug":"all","title":"همه محصولات","image":"/uploads/pic/logo.webp"},{"slug":"off","title":"حراج و تخفیف","image":"/uploads/pic/cat-off.webp"},{"slug":"women","title":"زنانه","image":"/uploads/pic/cat-women.webp"},{"slug":"men","title":"مردانه","image":"/uploads/pic/cat-men.webp"},{"slug":"kids","title":"بچه‌گانه","image":"/uploads/pic/cat-kids.webp"},{"slug":"shoes","title":"کیف و کفش","image":"/uploads/pic/cat-shoes.webp"},{"slug":"sport","title":"ورزشی","image":"/uploads/pic/cat-sport.webp"}]')
ON DUPLICATE KEY UPDATE config_value = config_value;

-- ============ magazine_articles ============
CREATE TABLE magazine_articles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(180) NOT NULL,
  title VARCHAR(255) NOT NULL,
  category_slug VARCHAR(64) NOT NULL DEFAULT 'style-guide',
  category_title VARCHAR(100) NOT NULL DEFAULT 'استایل و ست کردن',
  excerpt TEXT NOT NULL,
  cover_image VARCHAR(500) NOT NULL DEFAULT '/uploads/pic/hero.webp',
  cover_alt VARCHAR(255) NOT NULL DEFAULT '',
  author_name VARCHAR(120) NOT NULL DEFAULT 'تحریریه سایرا شاپ',
  read_time INT NOT NULL DEFAULT 5,
  published_at VARCHAR(32) NOT NULL DEFAULT '',
  seo_title VARCHAR(255) NOT NULL DEFAULT '',
  seo_description TEXT NULL,
  keywords TEXT NULL,
  og_title VARCHAR(255) NULL,
  og_description TEXT NULL,
  related_product_category VARCHAR(100) NOT NULL DEFAULT 'همه محصولات',
  related_product_ids_json TEXT NULL,
  sections_json LONGTEXT NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_magazine_slug (slug),
  KEY idx_magazine_cat (category_slug),
  KEY idx_magazine_pub (is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ otp_requests ============
CREATE TABLE otp_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone VARCHAR(15) NOT NULL,
  code_hash VARCHAR(255) NOT NULL,
  challenge_token VARCHAR(120) NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts TINYINT UNSIGNED NOT NULL DEFAULT 5,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_otp_phone (phone),
  KEY idx_otp_token (challenge_token),
  KEY idx_otp_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ login_attempts ============
CREATE TABLE login_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  identifier VARCHAR(150) NOT NULL,
  ip_address VARCHAR(45) NULL,
  success TINYINT(1) NOT NULL DEFAULT 0,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_login_id_time (identifier, created_at),
  KEY idx_login_ip_time (ip_address, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============ audit_logs ============
CREATE TABLE audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NULL,
  entity_id VARCHAR(64) NULL,
  metadata_json LONGTEXT NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_user (user_id),
  KEY idx_audit_action (action),
  KEY idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;