import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// In dev, Vite forwards /api/* to Open-Meteo; in production NGINX does the same.
const proxy = (target, path) => ({
  target,
  changeOrigin: true,
  rewrite: (url) => url.replace(/^\/api\/[a-z]+/, path),
})

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api/geocoding': proxy('https://geocoding-api.open-meteo.com', '/v1/search'),
      '/api/forecast': proxy('https://api.open-meteo.com', '/v1/forecast'),
    },
  },
  test: {
    coverage: {
      provider: 'v8',
      reportOnFailure: true,
      include: ['src/**/*.{js,vue}'],
      exclude: ['src/**/*.test.js', 'src/**/__fixtures__/**', 'src/main.js'],
      reporter: [['text', { skipFull: false }], 'html', 'json-summary'],
    },
  },
})
