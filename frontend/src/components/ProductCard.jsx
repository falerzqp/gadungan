import React, { useState } from 'react';
import { formatRupiah, resolveImageUrl } from '../api';

export default function ProductCard({
  product,
  user,
  inCart,
  adding,
  onAddToCart,
}) {
  const [imgError, setImgError] = useState(false);
  const imageSrc = !imgError ? resolveImageUrl(product.image_url) : null;
  const isSold = product.status === 'sold';
  const isAdmin = user?.role === 'admin';

  let buttonLabel = '+ Tambah ke Keranjang';
  let buttonDisabled = adding;

  if (isSold) {
    buttonLabel = 'Sudah Terjual';
    buttonDisabled = true;
  } else if (inCart) {
    buttonLabel = 'Di Keranjang';
    buttonDisabled = true;
  } else if (isAdmin) {
    buttonLabel = 'Mode Admin';
    buttonDisabled = true;
  } else if (adding) {
    buttonLabel = 'Menambahkan...';
  }

  return (
    <article className={`product-card h-100 ${isSold ? 'is-sold' : ''}`}>
      <div className="product-thumb-wrap">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={product.name}
            className="product-thumb"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="product-thumb-placeholder" aria-label={product.name}>
            <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 12L10 20L16 30L22 26V52H42V26L48 30L54 20L42 12C39 16 35 18 32 18C29 18 25 16 22 12Z" />
            </svg>
          </div>
        )}
      </div>

      <div className="product-info">
        <h3 className="product-title">{product.name}</h3>
        <div className="product-meta">
          <span>Brand: {product.brand}</span>
          <span>Grade: {product.grade}</span>
        </div>

        <div className="product-price-row">
          <span className="product-price">{formatRupiah(product.price)}</span>
          <span className={`status-badge ${isSold ? 'badge-sold' : 'badge-available'}`}>
            {isSold ? '[SOLD]' : '[AVAILABLE]'}
          </span>
        </div>

        <button
          type="button"
          className={`btn-card-action ${isSold || inCart || isAdmin ? 'is-disabled' : ''}`}
          disabled={buttonDisabled}
          onClick={() => onAddToCart(product)}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
