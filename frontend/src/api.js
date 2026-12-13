export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost/gadungan/backend'
).replace(/\/+$/, '');

export function formatRupiah(value) {
  const num = Number(value) || 0;
  return 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(num);
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return null;
  const trimmed = String(imageUrl).trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/samples/')
  ) {
    return trimmed;
  }
  return `${API_BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
}

async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {} } = options;

  const requestHeaders = { ...headers };

  let finalBody = body;
  if (body && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
    finalBody = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}/${endpoint.replace(/^\/+/, '')}`, {
    method,
    headers: requestHeaders,
    body: finalBody,
    credentials: 'include',
  });

  let data = {};
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Server mengirim respons tidak valid. Cek error PHP di backend.');
    }
  }

  if (!response.ok) {
    const error = new Error(data.message || `Permintaan gagal (${response.status}).`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

// Auth API
export async function loginUser({ username, password }) {
  const data = await apiRequest('auth.php?action=login', {
    method: 'POST',
    body: { username, password },
  });
  return data;
}

export async function registerUser({ name, username, password }) {
  const data = await apiRequest('auth.php?action=register', {
    method: 'POST',
    body: { name, username, password },
  });
  return data;
}

export async function logoutUser() {
  await apiRequest('auth.php?action=logout', { method: 'POST' });
}

export async function fetchCurrentUser() {
  return apiRequest('auth.php?action=me', { method: 'GET' });
}

// Products & Categories API
export async function fetchProducts(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      params.set(key, String(val).trim());
    }
  });
  const query = params.toString();
  return apiRequest(query ? `products.php?${query}` : 'products.php', { method: 'GET' });
}

export async function createProduct(payload) {
  return apiRequest('products.php', {
    method: 'POST',
    body: payload,
  });
}

export async function updateProduct(id, payload) {
  if (payload instanceof FormData) {
    payload.set('_method', 'PUT');
    return apiRequest(`products.php?id=${encodeURIComponent(id)}&_method=PUT`, {
      method: 'POST',
      body: payload,
    });
  }
  return apiRequest(`products.php?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteProduct(id) {
  return apiRequest(`products.php?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchCategories() {
  return apiRequest('products.php?resource=categories', { method: 'GET' });
}

export async function createCategory(payload) {
  return apiRequest('products.php?resource=categories', {
    method: 'POST',
    body: payload,
  });
}

export async function updateCategory(id, payload) {
  return apiRequest(`products.php?resource=categories&id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteCategory(id) {
  return apiRequest(`products.php?resource=categories&id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Cart API
export async function fetchCart() {
  return apiRequest('cart.php', { method: 'GET' });
}

export async function addToCart(productId) {
  return apiRequest('cart.php', {
    method: 'POST',
    body: { product_id: productId },
  });
}

export async function removeFromCart(cartItemId) {
  return apiRequest(`cart.php?id=${encodeURIComponent(cartItemId)}`, {
    method: 'DELETE',
  });
}

// Orders API
export async function fetchOrders(status = '') {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest(`orders.php${query}`, { method: 'GET' });
}

export async function checkoutOrder() {
  return apiRequest('orders.php?action=checkout', {
    method: 'POST',
    body: { action: 'checkout' },
  });
}

export async function payOrder(orderId) {
  return apiRequest('orders.php?action=pay', {
    method: 'POST',
    body: { action: 'pay', order_id: orderId },
  });
}
