// The Vercel Function and Vite frontend share the same origin. Local requests
// use Vite's /api proxy, so the browser always calls the current site origin.
const apiRoot = ''
async function request(path, options = {}) {
  const response = await fetch(`${apiRoot}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || `API request failed (${response.status}).`)
  return body
}

export const api = {
  checkOverviewPassword: (password) => request('/auth/overview-check', { method: 'POST', body: JSON.stringify({ password }) }),
  products: () => request('/products'),
  createProduct: (product) => request('/products', { method: 'POST', body: JSON.stringify(product) }),
  updateProduct: (sku, product) => request(`/products/update?sku=${encodeURIComponent(sku)}`, { method: 'PATCH', body: JSON.stringify(product) }),
  deleteProduct: (sku) => request(`/products/delete?sku=${encodeURIComponent(sku)}`, { method: 'DELETE' }),
  adjustStock: (sku, delta) => request(`/products/stock?sku=${encodeURIComponent(sku)}`, { method: 'PATCH', body: JSON.stringify({ delta }) }),
  quotations: () => request('/quotations'),
  customers: () => request('/customers'),
  createQuotation: (quotation) => request('/quotations', { method: 'POST', body: JSON.stringify(quotation) }),
}
