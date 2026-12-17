// Configuration for Vite (dev server and production build) and for Vitest,
// which reads the same file, so tests are transformed exactly like the app.

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// In dev, Vite forwards /api/* to Open-Meteo; in production NGINX does the same.
//
// Why a proxy at all: the app only ever calls relative URLs (/api/geocoding,
// /api/forecast). The browser sends them to the same origin that served the
// page, so the same build works in `npm run dev` and inside the container
// without knowing the real API host.
//
// proxy() builds one proxy rule:
//   target       - the real server the request is sent to;
//   changeOrigin - rewrites the Host header from localhost to the target host;
//   rewrite      - replaces the local prefix with the real path, e.g.
//                  /api/forecast?lat=..  ->  /v1/forecast?lat=..
//                  The regex matches "/api/" followed by letters (the API name).
const proxy = (target, path) => ({
  target,
  changeOrigin: true,
  rewrite: (url) => url.replace(/^\/api\/[a-z]+/, path),
})

export default defineConfig({
  // Compiles .vue single-file components into JavaScript.
  plugins: [vue()],

  // Settings of the dev server started by `npm run dev`.
  server: {
    proxy: {
      '/api/geocoding': proxy('https://geocoding-api.open-meteo.com', '/v1/search'),
      '/api/forecast': proxy('https://api.open-meteo.com', '/v1/forecast'),
    },
  },

  // Vitest settings (`npm test`, `npm run coverage`).
  test: {
    coverage: {
      // Use V8's built-in coverage collection (no code instrumentation needed).
      provider: 'v8',
      // Write the report even when some tests fail: the CI uploads it as an
      // artifact, and a failing run is exactly when it is most useful.
      reportOnFailure: true,
      // Measure all source files, not only the ones imported by tests, so
      // untested components show up with 0 % instead of being hidden.
      include: ['src/**/*.{js,vue}'],
      // Tests, fixtures and the tiny entry file are not "code under test".
      exclude: ['src/**/*.test.js', 'src/**/__fixtures__/**', 'src/main.js'],
      // text         - table in the terminal / CI log (skipFull: false keeps
      //                100 %-covered files in the table instead of hiding them);
      // html         - browsable report in coverage/index.html;
      // json-summary - machine-readable totals (coverage-summary.json).
      reporter: [['text', { skipFull: false }], 'html', 'json-summary'],
    },
  },
})
