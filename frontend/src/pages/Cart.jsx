import React, { useEffect, useState } from 'react';
import {
  checkoutOrder,
  fetchCart,
  formatRupiah,
  removeFromCart,
  resolveImageUrl,
} from '../api';

export default function Cart({
  user,
  cart,
  onCartUpdated,
  onNavigate,
  onNotify,
}) {
  const [loading, setLoading] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'buyer') return;
    let active = true;
    setLoading(true);
    fetchCart()
      .then((data) => {
        if (active) {
          onCartUpdated(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat keranjang.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, onCartUpdated]);

  if (!user) {
    return (
      <div className="container page-section">
        <div className="panel-card empty-state">
          <h2>Keranjang Belanja</h2>
          <p>Silakan login terlebih dahulu sebagai Buyer untuk melihat dan mengelola keranjang Anda.</p>
          <button type="button" className="btn btn-dark" onClick={() => onNavigate('/login')}>
            Masuk sebagai Buyer
          </button>
        </div>
      </div>
    );
  }

  if (user.role !== 'buyer') {
    return (
      <div className="container page-section">
        <div className="panel-card empty-state">
          <h2>Akses Khusus Buyer</h2>
          <p>Akun Admin tidak menggunakan fitur keranjang belanja.</p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/admin?tab=products')}>
            Kembali ke Dashboard Admin
          </button>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  const totalPrice = cart?.total_price ?? items.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const hasSoldItems = items.some((item) => item.status === 'sold');

  const handleRemove = async (item) => {
    setRemovingId(item.cart_item_id);
    setError('');
    try {
      const updated = await removeFromCart(item.cart_item_id);
      onCartUpdated(updated);
      onNotify('success', `"${item.name}" dihapus dari keranjang.`);
    } catch (err) {
      setError(err.message || 'Gagal menghapus item dari keranjang.');
    } finally {
      setRemovingId(null);
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    setError('');
    try {
      const res = await checkoutOrder();
      onCartUpdated({
        items: [],
        item_count: 0,
        total_price: 0,
        available_total_price: 0,
        has_sold_items: false,
      });
      onNotify('success', res.message || 'Checkout berhasil! Silakan lakukan simulasi pembayaran.');
      onNavigate('/orders');
    } catch (err) {
      setError(err.message || 'Checkout gagal diproses.');
      // Refresh cart to reveal updated status if an item sold out
      fetchCart().then(onCartUpdated).catch(() => {});
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Keranjang Belanja</h1>
          <p className="page-subtitle">
            Setiap produk vintage hanya tersedia 1 buah (one-of-one).
          </p>
        </div>
        <button type="button" className="btn btn-outline-secondary" onClick={() => onNavigate('/')}>
          &larr; Lanjut Belanja
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {hasSoldItems && (
        <div className="alert alert-warning" role="alert">
          Ada produk di keranjang Anda yang sudah terjual ke pembeli lain. Hapus item bertanda SOLD sebelum checkout.
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="panel-card empty-state">Memuat keranjang...</div>
      ) : items.length === 0 ? (
        <div className="panel-card empty-state">
          <p>Keranjang Anda masih kosong.</p>
          <button type="button" className="btn btn-dark" onClick={() => onNavigate('/')}>
            Jelajahi Katalog Thrift
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items-list">
            {items.map((item) => {
              const imgSrc = resolveImageUrl(item.image_url);
              const isSold = item.status === 'sold';
              return (
                <div key={item.cart_item_id} className={`panel-card cart-item-card ${isSold ? 'is-sold' : ''}`}>
                  <div className="cart-item-thumb">
                    {imgSrc ? (
                      <img src={imgSrc} alt={item.name} />
                    ) : (
                      <div className="thumb-fallback">Foto</div>
                    )}
                  </div>

                  <div className="cart-item-details">
                    <div className="cart-item-top">
                      <h3>{item.name}</h3>
                      <span className={`status-badge ${isSold ? 'badge-sold' : 'badge-available'}`}>
                        {isSold ? '[SOLD]' : '[AVAILABLE]'}
                      </span>
                    </div>
                    <p className="cart-item-meta">
                      {item.category_name} &bull; Brand: {item.brand} &bull; Grade: {item.grade}
                    </p>
                    <p className="cart-item-price">{formatRupiah(item.price)}</p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={removingId === item.cart_item_id}
                    onClick={() => handleRemove(item)}
                  >
                    {removingId === item.cart_item_id ? 'Menghapus...' : 'Hapus'}
                  </button>
                </div>
              );
            })}
          </div>

          <aside className="panel-card cart-summary-card">
            <h2>Ringkasan Pesanan</h2>
            <div className="summary-line">
              <span>Jumlah Item</span>
              <span>{items.length} produk (one-of-one)</span>
            </div>
            <div className="summary-line summary-total">
              <span>Total Harga</span>
              <span>{formatRupiah(totalPrice)}</span>
            </div>
            <button
              type="button"
              className="btn btn-dark w-100"
              disabled={checkingOut || hasSoldItems || items.length === 0}
              onClick={handleCheckout}
            >
              {checkingOut ? 'Memproses Checkout...' : 'Checkout Sekarang'}
            </button>
            <p className="summary-note">
              Setelah checkout, Anda akan diarahkan ke halaman Pesanan Saya untuk simulasi pembayaran.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
