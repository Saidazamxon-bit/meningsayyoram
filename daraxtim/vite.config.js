import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run api` starts the PHP API (php-api/) on port 8787; the dev server
// forwards /api there, so local runs use the same code as the host.
export default defineConfig({
  // relative asset paths: the build works from any folder on the host
  base: './',
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        advancedChunks: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] },
      },
    },
  },
})
