import React, { useEffect, useState, useCallback } from 'react';
import { addToCart, fetchCategories, fetchProducts } from '../api';
import ProductCard from '../components/ProductCard';

export default function Catalog({
  user,
  cartProductIds,
  onCartUpdated,
  onRequireLogin,
  onNotify,
}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [grade, setGrade] = useState('');
  const [pricePreset, setPricePreset] = useState(''); // '', 'under200', '200plus', 'custom'
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const filters = {};
      if (search.trim()) filters.search = search.trim();
      if (categoryId) filters.category_id = categoryId;
      if (brand) filters.brand = brand;
      if (grade) filters.grade = grade;
      if (statusFilter) filters.status = statusFilter;

      if (pricePreset === 'under200') {
        filters.max_price = 200000;
      } else if (pricePreset === '200plus') {
        filters.min_price = 200000;
      } else {
        if (minPrice !== '') filters.min_price = minPrice;
        if (maxPrice !== '') filters.max_price = maxPrice;
      }

      const [prodRes, catRes] = await Promise.all([
        fetchProducts(filters),
        fetchCategories(),
      ]);

      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);

      const apiBrands = prodRes.meta?.brands || [];
      const mergedBrands = Array.from(
        new Set([...apiBrands, "Levi's", 'Nike', 'Uniqlo'])
      );
      setBrands(mergedBrands);
    } catch (err) {
      setError(err.message || 'Gagal memuat katalog produk.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, brand, grade, pricePreset, minPrice, maxPrice, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadCatalog]);

  const handleToggleBrand = (selected) => {
    setBrand((prev) => (prev === selected ? '' : selected));
  };

  const handleToggleGrade = (selected) => {
    setGrade((prev) => (prev === selected ? '' : selected));
  };

  const handlePricePreset = (preset) => {
    setMinPrice('');
    setMaxPrice('');
    setPricePreset((prev) => (prev === preset ? '' : preset));
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategoryId('');
    setBrand('');
    setGrade('');
    setPricePreset('');
    setMinPrice('');
    setMaxPrice('');
    setStatusFilter('');
  };

  const handleAddToCart = async (product) => {
    if (!user) {
      onRequireLogin('Silakan login sebagai Buyer untuk menambahkan produk ke keranjang.');
      return;
    }
    if (user.role !== 'buyer') {
      onNotify('error', 'Hanya akun Buyer yang dapat menambahkan barang ke keranjang.');
      return;
    }

    setAddingId(product.id);
    try {
      const cartData = await addToCart(product.id);
      onCartUpdated(cartData);
      onNotify('success', `"${product.name}" berhasil ditambahkan ke keranjang.`);
    } catch (err) {
      onNotify('error', err.message || 'Gagal menambahkan ke keranjang.');
      // Refresh catalog in case product status changed to sold
      loadCatalog();
    } finally {
      setAddingId(null);
    }
  };

  const hasActiveFilter = Boolean(
    search || categoryId || brand || grade || pricePreset || minPrice || maxPrice || statusFilter
  );

  return (
    <div className="catalog-page">
      <section className="catalog-hero">
        <div className="container">
          <h1>Katalog Thrift - One of One</h1>
          <p>Pakaian vintage unik, stok selalu 1, grade terjamin</p>
        </div>
      </section>

      <div className="container catalog-content">
        <section className="filter-panel">
          <div className="search-input-wrap">
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="text"
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari brand, jenis pakaian, grade..."
              aria-label="Cari produk thrift"
            />
          </div>

          <div className="filter-row">
            <div className="filter-group">
              <span className="filter-label">Kategori:</span>
              <button
                type="button"
                className={`filter-pill ${categoryId === '' ? 'active' : ''}`}
                onClick={() => setCategoryId('')}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`filter-pill ${String(categoryId) === String(cat.id) ? 'active' : ''}`}
                  onClick={() =>
                    setCategoryId((prev) => (String(prev) === String(cat.id) ? '' : String(cat.id)))
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="filter-group">
              <span className="filter-label">Brand:</span>
              {brands.map((itemBrand) => (
                <button
                  key={itemBrand}
                  type="button"
                  className={`filter-pill ${brand === itemBrand ? 'active' : ''}`}
                  onClick={() => handleToggleBrand(itemBrand)}
                >
                  {itemBrand}
                </button>
              ))}
            </div>

            <div className="filter-group">
              <span className="filter-label">Grade:</span>
              {['A', 'B', 'C'].map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`filter-pill ${grade === g ? 'active' : ''}`}
                  onClick={() => handleToggleGrade(g)}
                >
                  Grade {g}
                </button>
              ))}
            </div>

            <div className="filter-group">
              <span className="filter-label">Harga:</span>
              <button
                type="button"
                className={`filter-pill ${pricePreset === 'under200' ? 'active' : ''}`}
                onClick={() => handlePricePreset('under200')}
              >
                &lt; Rp 200rb
              </button>
              <button
                type="button"
                className={`filter-pill ${pricePreset === '200plus' ? 'active' : ''}`}
                onClick={() => handlePricePreset('200plus')}
              >
                &ge; Rp 200rb
              </button>
              <div className="price-range-inline">
                <input
                  type="number"
                  min="0"
                  placeholder="Min Rp"
                  value={minPrice}
                  onChange={(e) => {
                    setPricePreset('custom');
                    setMinPrice(e.target.value);
                  }}
                />
                <span>-</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Max Rp"
                  value={maxPrice}
                  onChange={(e) => {
                    setPricePreset('custom');
                    setMaxPrice(e.target.value);
                  }}
                />
              </div>
            </div>

            <div className="filter-group">
              <span className="filter-label">Status:</span>
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'available' ? 'active' : ''}`}
                onClick={() => setStatusFilter((prev) => (prev === 'available' ? '' : 'available'))}
              >
                Available
              </button>
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'sold' ? 'active' : ''}`}
                onClick={() => setStatusFilter((prev) => (prev === 'sold' ? '' : 'sold'))}
              >
                Sold
              </button>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="filter-reset-btn"
                  onClick={handleResetFilters}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="empty-state">Memuat katalog thrift...</div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <p>Tidak ada produk yang sesuai dengan filter saat ini.</p>
            {hasActiveFilter && (
              <button type="button" className="btn-secondary" onClick={handleResetFilters}>
                Tampilkan Semua Produk
              </button>
            )}
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                user={user}
                inCart={cartProductIds.has(product.id)}
                adding={addingId === product.id}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
