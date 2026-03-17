import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy all /hsds/* requests to the HSDS server to avoid CORS issues
      '/hsds': {
        target: 'http://147.46.36.244:5101',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/hsds/, ''),
      },
    },
  },
})
