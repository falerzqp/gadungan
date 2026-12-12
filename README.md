# TanganKedua — One-of-One Thrift E-Commerce (`gadungan`)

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
        │   ├── BrandLogo.jsx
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