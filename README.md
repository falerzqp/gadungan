# THRIFT.ITS — One-of-One Thrift E-Commerce (`gadungan`)

Aplikasi web full-stack e-commerce thrift dengan konsep **one-of-one** (stok selalu 1 per barang unik). Dibangun menggunakan **PHP (PDO MySQL REST API + upload file)** untuk XAMPP dan **React (Vite)** untuk frontend.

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
│   │   └── db.php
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
        │   ├── Navbar.jsx
        │   └── ProductCard.jsx
        └── pages/
            ├── Login.jsx
            ├── Catalog.jsx
            ├── Cart.jsx
            ├── Orders.jsx
            └── Admin.jsx
```

## Akun Demo

- **Buyer:** `buyer@thrift.test` / `buyer123`
- **Admin:** `admin@thrift.test` / `admin123`

## Cara Menjalankan (Lokal / XAMPP)

### 1. Setup Database MySQL
Pastikan layanan **MySQL** di XAMPP sudah berjalan, lalu import `database/schema.sql` dan `database/seed.sql`:

```bash
/Applications/XAMPP/xamppfiles/bin/mysql -u root < database/schema.sql
/Applications/XAMPP/xamppfiles/bin/mysql -u root < database/seed.sql
```

*(Atau import kedua file tersebut melalui phpMyAdmin.)*

### 2. Jalankan Backend PHP
Salin `.env.example` ke `backend/.env` jika membutuhkan konfigurasi database khusus, lalu pilih salah satu:
- **PHP Built-in Server (disarankan saat dev):**
  ```bash
  /Applications/XAMPP/xamppfiles/bin/php -S localhost:8000 -t backend
  ```
- **Apache XAMPP:**
  Letakkan atau symlink folder proyek ke `htdocs/gadungan`, lalu atur `VITE_API_BASE_URL=http://localhost/gadungan/backend` di `frontend/.env`.

### 3. Jalankan Frontend React (Vite)
```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173` di browser.