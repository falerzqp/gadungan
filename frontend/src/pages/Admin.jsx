import React from 'react';
import AdminProducts from './admin/AdminProducts';
import AdminCategories from './admin/AdminCategories';
import AdminOrders from './admin/AdminOrders';

export default function Admin({ user, activeTab, onNavigate, onNotify }) {
  if (!user) {
    return (
      <div className="container page-section">
        <div className="panel-card empty-state">
          <h2>Dashboard Admin</h2>
          <p>Silakan login menggunakan akun Admin untuk mengelola produk, kategori, dan pesanan.</p>
          <button type="button" className="btn btn-dark" onClick={() => onNavigate('/login')}>
            Masuk sebagai Admin
          </button>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="container page-section">
        <div className="panel-card empty-state">
          <h2>Akses Ditolak (Khusus Admin)</h2>
          <p>Halaman ini hanya tersedia untuk akun dengan peran Admin.</p>
          <button type="button" className="btn btn-dark" onClick={() => onNavigate('/')}>
            Kembali ke Katalog
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      {activeTab === 'products' && <AdminProducts onNotify={onNotify} />}
      {activeTab === 'categories' && <AdminCategories onNotify={onNotify} />}
      {activeTab === 'orders' && <AdminOrders />}
    </div>
  );
}
