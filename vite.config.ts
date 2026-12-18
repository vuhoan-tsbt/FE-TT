import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 600,
    strictPort: true,
    proxy: {
      '/api/auth': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
      '/api/products': {
        target: 'http://localhost:8082',
        changeOrigin: true,
      },
      '/api/orders': {
        target: 'http://localhost:8082',
        changeOrigin: true,
      },
      '/api/payments': {
        target: 'http://localhost:8083',
        changeOrigin: true,
      },
      '/api/inventory': {
        target: 'http://localhost:8084',
        changeOrigin: true,
      },
      '/api/invoices': {
        target: 'http://localhost:8084',
        changeOrigin: true,
      },
    },
  },
})
