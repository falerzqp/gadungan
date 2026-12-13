# TanganKedua — One-of-One Thrift E-Commerce (`gadungan`)

Aplikasi web full-stack e-commerce thrift dengan konsep **one-of-one** (stok selalu 1 per barang unik). Dibangun menggunakan **PHP (PDO MySQL REST API + upload file)** untuk XAMPP dan **React (Vite) + Bootstrap 5** untuk frontend. Autentikasi memakai PHP session.

## Struktur Proyek

```text
.
├── .gitignore
├── .env.example
├── README.md
├── database/
│   ├── schema.sql
│   └── seed.sql
├── backend/
│   ├── config/
│   │   ├── bootstrap.php
│   │   ├── helpers.php
│   │   ├── cors.php
│   │   ├── db.php
│   │   └── auth.php
│   ├── uploads/
│   │   └── .gitkeep
│   ├── auth.php
│   ├── products.php
│   ├── cart.php
│   └── orders.php
└── frontend/
    └── src/
        ├── api.js
        ├── components/
        │   ├── BrandLogo.jsx
        │   ├── Navbar.jsx
        │   └── ProductCard.jsx
        └── pages/
            ├── Login.jsx
            ├── Catalog.jsx
            ├── Cart.jsx
            ├── Orders.jsx
            ├── Admin.jsx
            └── admin/ (AdminProducts, AdminCategories, AdminOrders)
```

## Akun Demo

- **Buyer:** username `buyer` / password `buyer123`
- **Admin:** username `admin` / password `admin123`

## Cara Menjalankan (Lokal / XAMPP)

### 1. Setup Database MySQL
Pastikan layanan **MySQL** di XAMPP sudah berjalan, lalu import `database/schema.sql` dan `database/seed.sql`:

```bash
mysql -u root < database/schema.sql
mysql -u root < database/seed.sql
```

*(Atau import kedua file tersebut melalui phpMyAdmin.)*

### 2. Jalankan Backend PHP (XAMPP Apache Port 80)
Salin `.env.example` ke `backend/.env` jika membutuhkan konfigurasi database khusus, lalu letakkan atau symlink folder proyek ke `htdocs/gadungan` agar endpoint backend dapat diakses melalui:
`http://localhost/gadungan/backend`

*(Default `API_BASE_URL` di `frontend/src/api.js` sudah mengarah ke `http://localhost/gadungan/backend`.)*

### 3. Jalankan Frontend React (Vite)
```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173` di browser.

## ERD

```mermaid
erDiagram
  users ||--o{ cart_items : memiliki
  users ||--o{ orders : membuat
  categories ||--o{ products : berisi
  products ||--o{ cart_items : ada_di
  products ||--o{ order_items : dipesan
  orders ||--|{ order_items : terdiri_dari
```

## Endpoint API

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `auth.php?action=register` / `login` / `logout` | Publik | Daftar, masuk, keluar |
| GET | `auth.php` | Login | User aktif |
| GET | `products.php` (`search`, `category_id`, `min_price`, `max_price`, `id`) | Publik | Katalog dan detail |
| POST, PUT, DELETE | `products.php` | Admin | Kelola produk (multipart untuk foto) |
| GET | `products.php?resource=categories` | Publik | Daftar kategori |
| POST, PUT, DELETE | `products.php?resource=categories` | Admin | Kelola kategori |
| GET, POST, DELETE | `cart.php` | Buyer | Keranjang |
| GET | `orders.php` | Login | Riwayat (admin: semua) |
| POST | `orders.php?action=checkout` / `pay` | Buyer | Checkout dan simulasi bayar |

## Pemakaian AI

Claude (Anthropic) dipakai untuk mengecek kode terhadap brief, lalu mengerjakan: login berbasis session, filter rentang harga, Bootstrap, penghapusan fitur berlebih, perbaikan dependensi, dan proteksi `.env`.
Prompt utama: "crosscheck apakah project sudah masuk kriteria wajib dan apa yang bisa disederhanakan", lalu "kerjakan perubahannya dan rekap".
Link conversation: _(isi dengan link share)_. Tambahkan juga AI/prompt lain yang dipakai saat membuat kode awal.
