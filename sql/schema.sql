CREATE TABLE IF NOT EXISTS `store_config` (
  `id` INT NOT NULL PRIMARY KEY DEFAULT 1,
  `brand_fa` VARCHAR(100) NOT NULL DEFAULT 'سایرا شاپ',
  `brand_en` VARCHAR(100) NOT NULL DEFAULT 'SAIRA SHOP',
  `topbar_text` VARCHAR(255) NOT NULL DEFAULT 'ارسال رایگان برای خریدهای بالای ۲ میلیون تومان | کد تخفیف: SAIRA10',
  `discount_code` VARCHAR(50) NOT NULL DEFAULT 'SAIRA10',
  `discount_percent` INT NOT NULL DEFAULT 10,
  `hero_slides` JSON NOT NULL,
  `categories` JSON NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `price` BIGINT NOT NULL,
  `old_price` BIGINT NULL,
  `is_special` TINYINT(1) NOT NULL DEFAULT 0,
  `image_url` VARCHAR(500) NOT NULL,
  `colors` JSON NOT NULL,
  `sizes` JSON NOT NULL,
  `vendor_phone` VARCHAR(20) NULL,
  `stock` INT NOT NULL DEFAULT 10,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_code` VARCHAR(50) NOT NULL UNIQUE,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_phone` VARCHAR(20) NOT NULL,
  `customer_address` TEXT NOT NULL,
  `postal_code` VARCHAR(20) NOT NULL,
  `items` JSON NOT NULL,
  `total_amount` BIGINT NOT NULL,
  `authority` VARCHAR(100) NULL,
  `ref_id` VARCHAR(100) NULL,
  `status` ENUM('PENDING', 'PAID', 'FAILED', 'SENT') NOT NULL DEFAULT 'PENDING',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

REPLACE INTO `store_config` (
  `id`,
  `brand_fa`,
  `brand_en`,
  `topbar_text`,
  `discount_code`,
  `discount_percent`,
  `hero_slides`,
  `categories`
) VALUES (
  1,
  'سایرا شاپ',
  'SAIRA SHOP',
  'ارسال سریع به سراسر کشور | کد تخفیف اختصاصی: SAIRA10',
  'SAIRA10',
  10,
  '[
    {
      "id": 1,
      "title": "کالکشن جدید پوشاک سایرا شاپ",
      "subtitle": "کیفیت دوخت ممتاز و استایل به‌روز",
      "description": "انتخابی شیک برای استایل روزمره و رسمی با ضمانت اصالت و کیفیت",
      "ctaText": "مشاهده محصولات",
      "imageUrl": "/uploads/pic/hero.webp"
    }
  ]',
  '[
    {"id": "all", "title": "همه محصولات", "image": "/uploads/pic/logo.webp"},
    {"id": "special", "title": "حراج و تخفیف", "image": "/uploads/pic/cat-off.webp"},
    {"id": "women", "title": "زنانه", "image": "/uploads/pic/cat-women.webp"},
    {"id": "men", "title": "مردانه", "image": "/uploads/pic/cat-men.webp"},
    {"id": "kids", "title": "بچه‌گانه", "image": "/uploads/pic/cat-kids.webp"},
    {"id": "shoes", "title": "کیف و کفش", "image": "/uploads/pic/cat-shoes.webp"},
    {"id": "sport", "title": "ورزشی", "image": "/uploads/pic/cat-sport.webp"}
  ]'
);