import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearStoredAuth,
  fetchCart,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  logoutUser,
} from './api';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Catalog from './pages/Catalog';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import Admin from './pages/Admin';

const EMPTY_CART = {
  items: [],
  item_count: 0,
  total_price: 0,
  available_total_price: 0,
  has_sold_items: false,
};

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [cart, setCart] = useState(EMPTY_CART);
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));
  const [toast, setToast] = useState(null);
  const [loginNotice, setLoginNotice] = useState('');

  const notify = useCallback((type, message) => {
    setToast({ type, message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((target) => {
    const [path, query] = target.split('?');
    const pathname = path || '/';
    const search = query ? `?${query}` : '';
    window.history.pushState({}, '', `${pathname}${search}`);
    setLocationState({ pathname, search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Revalidate stored session/token on initial mount
  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    fetchCurrentUser()
      .then((res) => {
        if (res.user) setUser(res.user);
      })
      .catch(() => {
        clearStoredAuth();
        setUser(null);
        setCart(EMPTY_CART);
      });
  }, []);

  // Keep buyer cart count synced whenever user logs in/changes
  useEffect(() => {
    if (user?.role === 'buyer') {
      fetchCart()
        .then(setCart)
        .catch(() => setCart(EMPTY_CART));
    } else {
      setCart(EMPTY_CART);
    }
  }, [user]);

  const handleAuthSuccess = useCallback(
    (loggedInUser) => {
      setUser(loggedInUser);
      setLoginNotice('');
      notify('success', `Selamat datang, ${loggedInUser.name}!`);
      if (loggedInUser.role === 'admin') {
        navigate('/admin?tab=products');
      } else {
        navigate('/');
      }
    },
    [navigate, notify]
  );

  const handleLogout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setCart(EMPTY_CART);
    notify('success', 'Anda telah logout.');
    navigate('/login');
  }, [navigate, notify]);

  const handleRequireLogin = useCallback(
    (msg) => {
      setLoginNotice(msg || 'Silakan login terlebih dahulu.');
      navigate('/login');
    },
    [navigate]
  );

  const cartProductIds = useMemo(
    () => new Set((cart.items || []).map((item) => item.product_id)),
    [cart.items]
  );

  const currentPath = locationState.pathname;
  const adminTab = new URLSearchParams(locationState.search).get('tab') || 'products';

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        currentPath={currentPath}
        cartCount={cart.item_count || 0}
        onNavigate={navigate}
        onLogout={handleLogout}
      />

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          <span>{toast.message}</span>
          <button type="button" className="toast-close" onClick={() => setToast(null)}>
            &times;
          </button>
        </div>
      )}

      <main className="app-main">
        {currentPath === '/login' ? (
          <Login onAuthSuccess={handleAuthSuccess} notice={loginNotice} />
        ) : currentPath === '/cart' ? (
          <Cart
            user={user}
            cart={cart}
            onCartUpdated={setCart}
            onNavigate={navigate}
            onNotify={notify}
          />
        ) : currentPath === '/orders' ? (
          <Orders
            user={user}
            onNavigate={navigate}
            onNotify={notify}
          />
        ) : currentPath === '/admin' ? (
          <Admin
            user={user}
            activeTab={adminTab}
            onNavigate={navigate}
            onNotify={notify}
          />
        ) : (
          <Catalog
            user={user}
            cartProductIds={cartProductIds}
            onCartUpdated={setCart}
            onRequireLogin={handleRequireLogin}
            onNotify={notify}
          />
        )}
      </main>
    </div>
  );
}
