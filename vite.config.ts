/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

// Strict CSP for production: no third-party origins at all. Private data cannot be sent anywhere.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self' data: blob: https://unavatar.io",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

declare const process: { env: Record<string, string | undefined> }

// SITE_URL (e.g. https://user.github.io/repo/) makes social preview URLs absolute; set by the deploy workflow.
const siteUrl = (process.env.SITE_URL ?? '').replace(/\/?$/, '/').replace(/^\/$/, '')

const csp = (): Plugin => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html
      .replace('<meta name="referrer"', `<meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer"`)
      .replaceAll('%SITE_URL%', siteUrl),
})

const devSiteUrl = (): Plugin => ({
  name: 'site-url-dev',
  apply: 'serve',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', ''),
})

// Relative base: works on GitHub Pages project sites (/<repo>/), user sites and local previews alike.
// The app has no client-side routes, so no 404/SPA fallback is required.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), csp(), devSiteUrl()],
  worker: { format: 'es' },
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
