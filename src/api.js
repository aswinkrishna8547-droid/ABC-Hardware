const apiRoot = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const tokenKey = 'abc-session-token'

export const getToken = () => localStorage.getItem(tokenKey)
export const setToken = (token) => token ? localStorage.setItem(tokenKey, token) : localStorage.removeItem(tokenKey)

async function request(path, options = {}) {
  const response = await fetch(`${apiRoot}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...options.headers,
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || `API request failed (${response.status}).`)
  return body
}

export const api = {
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  me: () => request('/auth/me'),
  products: () => request('/products'),
  createProduct: (product) => request('/products', { method: 'POST', body: JSON.stringify(product) }),
  updateProduct: (sku, product) => request(`/products/${encodeURIComponent(sku)}`, { method: 'PATCH', body: JSON.stringify(product) }),
  deleteProduct: (sku) => request(`/products/${encodeURIComponent(sku)}`, { method: 'DELETE' }),
  adjustStock: (sku, delta) => request(`/products/${encodeURIComponent(sku)}/stock`, { method: 'PATCH', body: JSON.stringify({ delta }) }),
  quotations: () => request('/quotations'),
  customers: () => request('/customers'),
  createQuotation: (quotation) => request('/quotations', { method: 'POST', body: JSON.stringify(quotation) }),
}
