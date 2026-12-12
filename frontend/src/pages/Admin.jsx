import React, { useEffect, useState, useCallback } from 'react';
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  fetchCategories,
  fetchOrders,
  fetchProducts,
  formatRupiah,
  resolveImageUrl,
  updateCategory,
  updateProduct,
} from '../api';

export default function Admin({ user, activeTab, onNavigate, onNotify }) {
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({ total: 0, available: 0, sold: 0 });
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    category_id: '',
    brand: '',
    grade: 'A',
    price: '',
    status: 'available',
    image_url: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Category modal / form state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    grade: 'A',
    description: '',
  });
  const [savingCategory, setSavingCategory] = useState(false);

  // Order status filter
  const [orderStatusFilter, setOrderStatusFilter] = useState('');

  const loadAllAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      const [prodRes, catRes, orderRes] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
        fetchOrders(orderStatusFilter),
      ]);
      setProducts(prodRes.products || []);
      setStats({
        total: prodRes.meta?.total ?? (prodRes.products || []).length,
        available:
          prodRes.meta?.available ??
          (prodRes.products || []).filter((p) => p.status === 'available').length,
        sold:
          prodRes.meta?.sold ??
          (prodRes.products || []).filter((p) => p.status === 'sold').length,
      });
      setCategories(catRes.categories || []);
      setOrders(orderRes.orders || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data dashboard admin.');
    } finally {
      setLoading(false);
    }
  }, [user, orderStatusFilter]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  if (!user) {
    return (
      <div className="container page-section">
        <div className="panel-card empty-state">
          <h2>Dashboard Admin</h2>
          <p>Silakan login menggunakan akun Admin untuk mengelola produk, kategori, dan pesanan.</p>
          <button type="button" className="btn-primary-dark" onClick={() => onNavigate('/login')}>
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
          <button type="button" className="btn-primary-dark" onClick={() => onNavigate('/')}>
            Kembali ke Katalog
          </button>
        </div>
      </div>
    );
  }

  // ---- Product Handlers ----
  const openCreateProduct = () => {
    setEditingProduct(null);
    setProdForm({
      name: '',
      category_id: categories[0]?.id ? String(categories[0].id) : '',
      brand: '',
      grade: 'A',
      price: '',
      status: 'available',
      image_url: '',
    });
    setImageFile(null);
    setImagePreview('');
    setProductModalOpen(true);
  };

  const openEditProduct = (product) => {
    setEditingProduct(product);
    setProdForm({
      name: product.name,
      category_id: String(product.category_id),
      brand: product.brand,
      grade: product.grade,
      price: String(Math.round(Number(product.price))),
      status: product.status,
      image_url: product.image_url || '',
    });
    setImageFile(null);
    setImagePreview(resolveImageUrl(product.image_url) || '');
    setProductModalOpen(true);
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setImagePreview(objectUrl);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const fd = new FormData();
      fd.append('name', prodForm.name.trim());
      fd.append('category_id', prodForm.category_id);
      fd.append('brand', prodForm.brand.trim());
      fd.append('grade', prodForm.grade);
      fd.append('price', prodForm.price);
      fd.append('status', prodForm.status);
      if (prodForm.image_url.trim()) {
        fd.append('image_url', prodForm.image_url.trim());
      }
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (editingProduct) {
        await updateProduct(editingProduct.id, fd);
        onNotify('success', `Produk "${prodForm.name}" berhasil diperbarui.`);
      } else {
        await createProduct(fd);
        onNotify('success', `Produk "${prodForm.name}" berhasil ditambahkan.`);
      }

      setProductModalOpen(false);
      await loadAllAdminData();
    } catch (err) {
      onNotify('error', err.message || 'Gagal menyimpan produk.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Hapus produk "${product.name}"?`)) return;
    try {
      await deleteProduct(product.id);
      onNotify('success', `Produk "${product.name}" berhasil dihapus.`);
      await loadAllAdminData();
    } catch (err) {
      onNotify('error', err.message || 'Gagal menghapus produk.');
    }
  };

  // ---- Category Handlers ----
  const openCreateCategory = () => {
    setEditingCategory(null);
    setCatForm({ name: '', grade: 'A', description: '' });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCategory(cat);
    setCatForm({
      name: cat.name,
      grade: cat.grade || 'A',
      description: cat.description || '',
    });
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSavingCategory(true);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, catForm);
        onNotify('success', `Kategori "${catForm.name}" berhasil diperbarui.`);
      } else {
        await createCategory(catForm);
        onNotify('success', `Kategori "${catForm.name}" berhasil ditambahkan.`);
      }
      setCatModalOpen(false);
      await loadAllAdminData();
    } catch (err) {
      onNotify('error', err.message || 'Gagal menyimpan kategori.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id);
      onNotify('success', `Kategori "${cat.name}" berhasil dihapus.`);
      await loadAllAdminData();
    } catch (err) {
      onNotify('error', err.message || 'Gagal menghapus kategori.');
    }
  };

  const paidRevenue = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_price || 0), 0);

  return (
    <div className="container page-section">
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {/* TAB: KELOLA PRODUK (Matching Admin Mockup) */}
      {activeTab === 'products' && (
        <section className="panel-card admin-card">
          <div className="admin-card-header">
            <div>
              <h1 className="admin-title">Kelola Produk Thrift</h1>
              <p className="admin-stats-line">
                Total: {stats.total} item | {stats.available} Available | {stats.sold} Sold
              </p>
            </div>
            <button
              type="button"
              className="btn-primary-blue"
              onClick={openCreateProduct}
            >
              + Tambah Produk
            </button>
          </div>

          {loading ? (
            <div className="empty-state">Memuat daftar produk...</div>
          ) : products.length === 0 ? (
            <div className="empty-state">Belum ada produk thrift.</div>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Nama Produk</th>
                    <th>Brand</th>
                    <th>Grade</th>
                    <th>Harga</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const imgSrc = resolveImageUrl(product.image_url);
                    const isSold = product.status === 'sold';
                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="table-thumb-box">
                            {imgSrc ? (
                              <img src={imgSrc} alt={product.name} className="table-thumb" />
                            ) : (
                              <span className="thumb-fallback-sm">Foto</span>
                            )}
                          </div>
                        </td>
                        <td className="td-name">
                          <div className="prod-name-cell">{product.name}</div>
                          <div className="prod-cat-sub">{product.category_name}</div>
                        </td>
                        <td>{product.brand}</td>
                        <td>Grade {product.grade}</td>
                        <td className="td-price">{formatRupiah(product.price)}</td>
                        <td>
                          <span className={`admin-status-pill ${isSold ? 'pill-sold' : 'pill-available'}`}>
                            {isSold ? 'Sold' : 'Available'}
                          </span>
                        </td>
                        <td>
                          <div className="action-btn-group">
                            <button
                              type="button"
                              className="btn-edit-sm"
                              onClick={() => openEditProduct(product)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-delete-sm"
                              onClick={() => handleDeleteProduct(product)}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB: KATEGORI */}
      {activeTab === 'categories' && (
        <section className="panel-card admin-card">
          <div className="admin-card-header">
            <div>
              <h1 className="admin-title">Kelola Kategori Thrift</h1>
              <p className="admin-stats-line">Total: {categories.length} kategori</p>
            </div>
            <button
              type="button"
              className="btn-primary-blue"
              onClick={openCreateCategory}
            >
              + Tambah Kategori
            </button>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nama Kategori</th>
                  <th>Default Grade</th>
                  <th>Deskripsi</th>
                  <th>Jumlah Produk</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="td-name">{cat.name}</td>
                    <td>Grade {cat.grade}</td>
                    <td>{cat.description || '-'}</td>
                    <td>{cat.product_count ?? 0} item</td>
                    <td>
                      <div className="action-btn-group">
                        <button
                          type="button"
                          className="btn-edit-sm"
                          onClick={() => openEditCategory(cat)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-delete-sm"
                          onClick={() => handleDeleteCategory(cat)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: PESANAN MASUK */}
      {activeTab === 'orders' && (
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
              <table className="admin-table">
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
      )}

      {/* MODAL: TAMBAH / EDIT PRODUK */}
      {productModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>{editingProduct ? 'Edit Produk Thrift' : 'Tambah Produk Thrift'}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setProductModalOpen(false)}
                aria-label="Tutup modal"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="modal-form">
              <div className="form-group">
                <label htmlFor="prod-name">Nama Produk</label>
                <input
                  id="prod-name"
                  type="text"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  placeholder="contoh: Jaket Denim Levi's"
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="prod-category">Kategori</label>
                  <select
                    id="prod-category"
                    value={prodForm.category_id}
                    onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
                    required
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="prod-brand">Brand</label>
                  <input
                    id="prod-brand"
                    type="text"
                    value={prodForm.brand}
                    onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                    placeholder="contoh: Levi's"
                    required
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div className="form-group">
                  <label htmlFor="prod-grade">Grade</label>
                  <select
                    id="prod-grade"
                    value={prodForm.grade}
                    onChange={(e) => setProdForm({ ...prodForm, grade: e.target.value })}
                  >
                    <option value="A">Grade A</option>
                    <option value="B">Grade B</option>
                    <option value="C">Grade C</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="prod-price">Harga (Rp)</label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1000"
                    step="500"
                    value={prodForm.price}
                    onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                    placeholder="185000"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prod-status">Status</label>
                  <select
                    id="prod-status"
                    value={prodForm.status}
                    onChange={(e) => setProdForm({ ...prodForm, status: e.target.value })}
                  >
                    <option value="available">Available</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="prod-image-file">Upload Foto Produk (JPG/PNG/WEBP, maks 5MB)</label>
                <input
                  id="prod-image-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageFileChange}
                />
                {imagePreview && (
                  <div className="upload-preview">
                    <img src={imagePreview} alt="Preview produk" />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="prod-image-url">Atau URL Gambar (Opsional)</label>
                <input
                  id="prod-image-url"
                  type="text"
                  value={prodForm.image_url}
                  onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                  placeholder="/samples/jaket-denim.svg atau https://..."
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setProductModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-primary-blue"
                  disabled={savingProduct}
                >
                  {savingProduct ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH / EDIT KATEGORI */}
      {catModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-card-sm">
            <div className="modal-header">
              <h2>{editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setCatModalOpen(false)}
                aria-label="Tutup modal"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="modal-form">
              <div className="form-group">
                <label htmlFor="cat-name">Nama Kategori</label>
                <input
                  id="cat-name"
                  type="text"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="contoh: Jaket & Outerwear"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="cat-grade">Default Grade</label>
                <select
                  id="cat-grade"
                  value={catForm.grade}
                  onChange={(e) => setCatForm({ ...catForm, grade: e.target.value })}
                >
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                  <option value="C">Grade C</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="cat-desc">Deskripsi</label>
                <textarea
                  id="cat-desc"
                  rows="3"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  placeholder="Deskripsi singkat kategori..."
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCatModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-primary-blue"
                  disabled={savingCategory}
                >
                  {savingCategory ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
