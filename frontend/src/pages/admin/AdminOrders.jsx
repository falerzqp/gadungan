import React, { useCallback, useEffect, useState } from 'react';
import { fetchOrders, formatRupiah } from '../../api';

export default function AdminOrders({  }) {
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const res = await fetchOrders(orderStatusFilter);
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data.');
    }
  }, [orderStatusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const paidRevenue = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_price || 0), 0);

  return (
    <>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <section className="panel-card admin-card">
          <div className="admin-card-header">
            <div>
              <h1 className="admin-title">Pesanan Masuk</h1>
              <p className="admin-stats-line">
                Total: {orders.length} pesanan | Pendapatan Lunas: {formatRupiah(paidRevenue)}
              </p>
            </div>
            <div className="filter-group">
              <button
                type="button"
                className={`filter-pill ${orderStatusFilter === '' ? 'active' : ''}`}
                onClick={() => setOrderStatusFilter('')}
              >
                Semua
              </button>
              <button
                type="button"
                className={`filter-pill ${orderStatusFilter === 'pending' ? 'active' : ''}`}
                onClick={() => setOrderStatusFilter('pending')}
              >
                Pending
              </button>
              <button
                type="button"
                className={`filter-pill ${orderStatusFilter === 'paid' ? 'active' : ''}`}
                onClick={() => setOrderStatusFilter('paid')}
              >
                Paid
              </button>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="empty-state">Belum ada pesanan masuk.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Pembeli</th>
                    <th>Produk</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>
                        <div className="prod-name-cell">{order.buyer_name}</div>
                        <div className="prod-cat-sub">@{order.buyer_username}</div>
                      </td>
                      <td>
                        <ul className="admin-order-items">
                          {(order.items || []).map((item) => (
                            <li key={item.id}>
                              {item.name} ({item.brand}, Grade {item.grade}) &mdash; {formatRupiah(item.price)}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="td-price">{formatRupiah(order.total_price)}</td>
                      <td>
                        <span className={`order-status-pill ${order.status === 'paid' ? 'status-paid' : 'status-pending'}`}>
                          {order.status.toUpperCase()}
                        </span>
                      </td>
                      <td>{new Date(order.created_at).toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
    </>
  );
}
