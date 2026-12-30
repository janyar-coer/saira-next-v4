-- sql/seed-test.sql
-- داده‌ی تست برای بررسی جریان رزرو + پرداخت
-- ⚠️ فقط بعد از اجرای schema.sql اجرا شود

INSERT INTO products (title, slug, description, short_desc, category, brand, price, old_price, is_active, featured, is_new, images_json, image_url, sizes_json, colors_json)
VALUES ('تیشرت نخی مردانه', 'mens-cotton-tshirt', 'تیشرت نخی با کیفیت بالا و دوخت تمیز؛ مناسب استفاده روزمره.', 'تیشرت نخی راحت', 'مردانه', 'سایرا شاپ', 350000, 400000, 1, 1, 1, '["/uploads/pic/hero.webp"]', '/uploads/pic/hero.webp', '["S","M","L"]', '[{"name":"مشکی","hex":"#000000"},{"name":"سفید","hex":"#ffffff"}]');
SET @p1 = LAST_INSERT_ID();

INSERT INTO product_skus (product_id, size, color, stock_quantity, is_active) VALUES
(@p1, 'S', 'مشکی', 10, 1),
(@p1, 'M', 'مشکی', 15, 1),
(@p1, 'L', 'مشکی', 20, 1),
(@p1, 'S', 'سفید', 8, 1),
(@p1, 'M', 'سفید', 12, 1),
(@p1, 'L', 'سفید', 18, 1);

INSERT INTO products (title, slug, description, short_desc, category, brand, price, old_price, is_active, featured, is_new, images_json, image_url, sizes_json, colors_json)
VALUES ('کفش ورزشی رانینگ', 'running-sport-shoes', 'کفش ورزشی سبک و راحت با زیره طبی.', 'کفش ورزشی سبک', 'ورزشی', 'سایرا شاپ', 850000, 950000, 1, 1, 1, '["/uploads/pic/hero.webp"]', '/uploads/pic/hero.webp', '["40","41","42"]', '[{"name":"مشکی","hex":"#000000"}]');
SET @p2 = LAST_INSERT_ID();

INSERT INTO product_skus (product_id, size, color, stock_quantity, is_active) VALUES
(@p2, '40', 'مشکی', 5, 1),
(@p2, '41', 'مشکی', 7, 1),
(@p2, '42', 'مشکی', 10, 1);