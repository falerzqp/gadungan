-- THRIFT.ITS Initial Seed Data
USE thrift_its;

-- Akun demo:
-- Admin: admin@thrift.test / admin123
-- Buyer: buyer@thrift.test / buyer123
INSERT INTO users (id, name, email, password, role) VALUES
  (1, 'Ve', 'admin@thrift.test', '$2y$10$z93UbEbXWYipHKcD20l.Ru6YMxu8UlxYS7xfchDvuTGyDjCxVrU06', 'admin'),
  (2, 'Adhwa', 'buyer@thrift.test', '$2y$10$fDa4w0UouuK9fQkKI8lAe.UrBkLSAasJoVhrgHU83XmkD74SgCWCy', 'buyer');

-- 3 Kategori awal
INSERT INTO categories (id, name, grade, description) VALUES
  (1, 'Jaket & Outerwear', 'A', 'Jaket denim, crewneck, dan outerwear vintage terkurasi kondisi prima.'),
  (2, 'Kaos & Atasan', 'B', 'Kaos graphic vintage, band tee, dan kemeja thrift pilihan.'),
  (3, 'Celana & Bawahan', 'A', 'Celana cargo, denim, dan workwear preloved autentik.');

-- 4 Contoh produk thrift (campuran available dan sold, lengkap dengan brand & grade)
INSERT INTO products (id, category_id, name, brand, grade, price, status, image_url) VALUES
  (1, 1, 'Jaket Denim Levi''s', 'Levi''s', 'A', 185000.00, 'available', '/samples/jaket-denim.svg'),
  (2, 2, 'Kaos Vintage Dickies', 'Dickies', 'B', 95000.00, 'available', '/samples/kaos-dickies.svg'),
  (3, 3, 'Celana Cargo Carhartt', 'Carhartt', 'A', 210000.00, 'sold', '/samples/celana-carhartt.svg'),
  (4, 1, 'Crewneck Nike Vintage', 'Nike', 'A', 175000.00, 'available', '/samples/crewneck-nike.svg');
