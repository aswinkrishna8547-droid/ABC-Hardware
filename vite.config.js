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
      '/api': 'http://localhost:4000',
    },
  },
})
