import React, { useCallback, useEffect, useState } from 'react';
import { createCategory, deleteCategory, fetchCategories, updateCategory } from '../../api';

export default function AdminCategories({ onNotify }) {
  const [categories, setCategories] = useState([]);
  // Category modal / form state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
  });
  const [savingCategory, setSavingCategory] = useState(false);

  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const res = await fetchCategories();
      setCategories(res.categories || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ---- Category Handlers ----
  const openCreateCategory = () => {
    setEditingCategory(null);
    setCatForm({ name: '', description: '' });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCategory(cat);
    setCatForm({
      name: cat.name,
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
      await loadData();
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
      await loadData();
    } catch (err) {
      onNotify('error', err.message || 'Gagal menghapus kategori.');
    }
  };

  return (
    <>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <section className="panel-card admin-card">
          <div className="admin-card-header">
            <div>
              <h1 className="admin-title">Kelola Kategori Thrift</h1>
              <p className="admin-stats-line">Total: {categories.length} kategori</p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={openCreateCategory}
            >
              + Tambah Kategori
            </button>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Nama Kategori</th>
                  <th>Deskripsi</th>
                  <th>Jumlah Produk</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="td-name">{cat.name}</td>
                    <td>{cat.description || '-'}</td>
                    <td>{cat.product_count ?? 0} item</td>
                    <td>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => openEditCategory(cat)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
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

      {/* MODAL: TAMBAH / EDIT KATEGORI */}
      {catModalOpen && (
        <div className="app-modal-backdrop" role="dialog" aria-modal="true">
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
              <div className="mb-3">
                <label htmlFor="cat-name">Nama Kategori</label>
                <input
                  className="form-control"
                  id="cat-name"
                  type="text"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="contoh: Jaket & Outerwear"
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="cat-desc">Deskripsi</label>
                <textarea
                  className="form-control"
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
                  className="btn btn-outline-secondary"
                  onClick={() => setCatModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingCategory}
                >
                  {savingCategory ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
