import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages serves this repository from /ABC-Hardware/.
  // Keep the root path when developing locally.
  base: process.env.GITHUB_ACTIONS === 'true' ? '/ABC-Hardware/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        // Vercel exposes these actions as separate functions. Locally, Express
        // expects the SKU in the route, so translate the function-style URLs.
        rewrite: (path) => {
          const url = new URL(path, 'http://vite.local')
          const action = url.pathname.match(/^\/api\/products\/(update|delete|stock)$/)?.[1]
          if (!action) return path
          const sku = url.searchParams.get('sku')
          if (!sku) return path
          url.pathname = `/api/products/${encodeURIComponent(sku)}${action === 'stock' ? '/stock' : ''}`
          url.search = ''
          return url.pathname
        },
      },
    },
  },
})
