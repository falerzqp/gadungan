import React, { useEffect, useState, useCallback } from 'react';
import { fetchOrders, formatRupiah, payOrder, resolveImageUrl } from '../api';

export default function Orders({ user, onNavigate, onNotify }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchOrders();
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat riwayat pesanan.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (!user) {
    return (
      <div className="container page-section">
        <div className="panel-card empty-state">
          <h2>Pesanan Saya</h2>
          <p>Silakan login sebagai Buyer untuk melihat riwayat pesanan dan melakukan pembayaran.</p>
          <button type="button" className="btn-primary-dark" onClick={() => onNavigate('/login')}>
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
          <h2>Halaman Khusus Buyer</h2>
          <p>Gunakan tab Pesanan Masuk di dashboard Admin untuk memantau seluruh pesanan.</p>
          <button type="button" className="btn-primary-blue" onClick={() => onNavigate('/admin?tab=orders')}>
            Lihat Pesanan Masuk (Admin)
          </button>
        </div>
      </div>
    );
  }

  const handleSimulatePay = async (order) => {
    setPayingOrderId(order.id);
    setError('');
    try {
      const res = await payOrder(order.id);
      const updatedOrder = res.order;
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? updatedOrder : o))
      );
      onNotify(
        'success',
        res.message || `Pesanan #${order.id} berhasil dibayar! Produk otomatis berstatus SOLD.`
      );
    } catch (err) {
      setError(err.message || 'Gagal memproses simulasi pembayaran.');
      onNotify('error', err.message || 'Pembayaran gagal.');
      loadOrders();
    } finally {
      setPayingOrderId(null);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Pesanan Saya</h1>
          <p className="page-subtitle">
            Pantau status pesanan dan selesaikan simulasi pembayaran untuk mengunci barang one-of-one Anda.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => onNavigate('/')}>
          &larr; Kembali ke Katalog
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="panel-card empty-state">Memuat riwayat pesanan...</div>
      ) : orders.length === 0 ? (
        <div className="panel-card empty-state">
          <p>Anda belum memiliki pesanan.</p>
          <button type="button" className="btn-primary-dark" onClick={() => onNavigate('/')}>
            Mulai Belanja di Katalog
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const isPaid = order.status === 'paid';
            return (
              <article key={order.id} className="panel-card order-card">
                <div className="order-header">
                  <div>
                    <div className="order-id-row">
                      <h3>Pesanan #{order.id}</h3>
                      <span className={`order-status-pill ${isPaid ? 'status-paid' : 'status-pending'}`}>
                        {isPaid ? 'PAID' : 'PENDING'}
                      </span>
                    </div>
                    <p className="order-date">
                      Dibuat: {new Date(order.created_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="order-total-block">
                    <span className="order-total-label">Total Pembayaran</span>
                    <strong className="order-total-value">{formatRupiah(order.total_price)}</strong>
                  </div>
                </div>

                <div className="order-items-list">
                  {(order.items || []).map((item) => {
                    const imgSrc = resolveImageUrl(item.image_url);
                    return (
                      <div key={item.id} className="order-item-row">
                        <div className="order-item-thumb">
                          {imgSrc ? (
                            <img src={imgSrc} alt={item.name} />
                          ) : (
                            <div className="thumb-fallback">Foto</div>
                          )}
                        </div>
                        <div className="order-item-info">
                          <div className="order-item-title">{item.name}</div>
                          <div className="order-item-meta">
                            Brand: {item.brand} &bull; Grade: {item.grade} &bull; Status Produk:{' '}
                            <span className={`inline-status ${item.product_status === 'sold' ? 'text-sold' : 'text-available'}`}>
                              {String(item.product_status || '').toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="order-item-price">{formatRupiah(item.price)}</div>
                      </div>
                    );
                  })}
                </div>

                {!isPaid && (
                  <div className="order-footer-actions">
                    <span className="pending-hint">
                      Menunggu pembayaran. Klik tombol di samping untuk simulasi pembayaran instan.
                    </span>
                    <button
                      type="button"
                      className="btn-primary-dark"
                      disabled={payingOrderId === order.id}
                      onClick={() => handleSimulatePay(order)}
                    >
                      {payingOrderId === order.id ? 'Memproses Pembayaran...' : 'Simulasi Bayar'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
