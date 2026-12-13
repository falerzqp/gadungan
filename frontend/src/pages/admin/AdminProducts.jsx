import React, { useCallback, useEffect, useState } from 'react';
import { createProduct, deleteProduct, fetchCategories, fetchProducts, formatRupiah, resolveImageUrl, updateProduct } from '../../api';

export default function AdminProducts({ onNotify }) {
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({ total: 0, available: 0, sold: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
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
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [prodRes, catRes] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(prodRes.products || []);
      setStats(prodRes.meta);
      setCategories(catRes.categories || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      await loadData();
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
      await loadData();
    } catch (err) {
      onNotify('error', err.message || 'Gagal menghapus produk.');
    }
  };

  return (
    <>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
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
              className="btn btn-primary"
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
              <table className="table table-hover align-middle">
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
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => openEditProduct(product)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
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

      {/* MODAL: TAMBAH / EDIT PRODUK */}
      {productModalOpen && (
        <div className="app-modal-backdrop" role="dialog" aria-modal="true">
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
              <div className="mb-3">
                <label htmlFor="prod-name">Nama Produk</label>
                <input
                  className="form-control"
                  id="prod-name"
                  type="text"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  placeholder="contoh: Jaket Denim Levi's"
                  required
                />
              </div>

              <div className="row row-cols-1 row-cols-md-2 g-2">
                <div className="mb-3">
                  <label htmlFor="prod-category">Kategori</label>
                  <select
                    className="form-select"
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

                <div className="mb-3">
                  <label htmlFor="prod-brand">Brand</label>
                  <input
                    className="form-control"
                    id="prod-brand"
                    type="text"
                    value={prodForm.brand}
                    onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                    placeholder="contoh: Levi's"
                    required
                  />
                </div>
              </div>

              <div className="row row-cols-1 row-cols-md-3 g-2">
                <div className="mb-3">
                  <label htmlFor="prod-grade">Grade</label>
                  <select
                    className="form-select"
                    id="prod-grade"
                    value={prodForm.grade}
                    onChange={(e) => setProdForm({ ...prodForm, grade: e.target.value })}
                  >
                    <option value="A">Grade A</option>
                    <option value="B">Grade B</option>
                    <option value="C">Grade C</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label htmlFor="prod-price">Harga (Rp)</label>
                  <input
                    className="form-control"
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

                <div className="mb-3">
                  <label htmlFor="prod-status">Status</label>
                  <select
                    className="form-select"
                    id="prod-status"
                    value={prodForm.status}
                    onChange={(e) => setProdForm({ ...prodForm, status: e.target.value })}
                  >
                    <option value="available">Available</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="prod-image-file">Upload Foto Produk (JPG/PNG/WEBP, maks 5MB)</label>
                <input
                  className="form-control"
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

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setProductModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingProduct}
                >
                  {savingProduct ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  );
}
