import { createApiHandler } from '../_handler.js'

export default createApiHandler((req) => {
  const sku = new URL(req.url || '/', 'http://vercel.internal').searchParams.get('sku')
  return `/api/products/${encodeURIComponent(sku || '')}/stock`
})
