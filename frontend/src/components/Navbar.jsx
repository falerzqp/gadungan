import React from 'react';
import BrandLogo from './BrandLogo';

export default function Navbar({ user, currentPath, cartCount, onNavigate, onLogout }) {
  const isAdmin = user?.role === 'admin';
  const isLoginPage = currentPath === '/login';

  if (isLoginPage) {
    return (
      <header className="app-navbar navbar-login">
        <div className="container navbar-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate('/')}
          >
            <BrandLogo variant="navbar" />
          </button>
          <button
            type="button"
            className="nav-text-link"
            onClick={() => onNavigate('/')}
          >
            Kembali ke Katalog
          </button>
        </div>
      </header>
    );
  }

  const activeAdminTab = new URLSearchParams(window.location.search).get('tab') || 'products';

  return (
    <header className="app-navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate(isAdmin ? '/admin?tab=products' : '/')}
        >
          <BrandLogo variant="navbar" />
          {isAdmin && <span className="brand-admin-tag">[Admin]</span>}
        </button>

        <nav className="nav-links" aria-label="Navigasi utama">
          {isAdmin ? (
            <>
              <button
                type="button"
                className={`app-nav-link ${currentPath === '/admin' && activeAdminTab === 'products' ? 'active' : ''}`}
                onClick={() => onNavigate('/admin?tab=products')}
              >
                Kelola Produk
              </button>
              <button
                type="button"
                className={`app-nav-link ${currentPath === '/admin' && activeAdminTab === 'categories' ? 'active' : ''}`}
                onClick={() => onNavigate('/admin?tab=categories')}
              >
                Kategori
              </button>
              <button
                type="button"
                className={`app-nav-link ${currentPath === '/admin' && activeAdminTab === 'orders' ? 'active' : ''}`}
                onClick={() => onNavigate('/admin?tab=orders')}
              >
                Pesanan Masuk
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`app-nav-link ${currentPath === '/' ? 'active' : ''}`}
                onClick={() => onNavigate('/')}
              >
                Katalog
              </button>
              <button
                type="button"
                className={`app-nav-link ${currentPath === '/cart' ? 'active' : ''}`}
                onClick={() => onNavigate('/cart')}
              >
                Keranjang ({cartCount})
              </button>
              <button
                type="button"
                className={`app-nav-link ${currentPath === '/orders' ? 'active' : ''}`}
                onClick={() => onNavigate('/orders')}
              >
                Pesanan Saya
              </button>
            </>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="user-pill" title={user.username || user.name}>
                <svg className="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                </svg>
                <span>
                  {isAdmin ? 'Admin' : 'Buyer'} ({user.name})
                </span>
              </span>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={onLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => onNavigate('/login')}
            >
              Masuk / Daftar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
