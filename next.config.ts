import type { NextConfig } from "next";

// S11: the Heritage PDF is printed by headless Chromium with the Noto fonts
// read from node_modules, so those files must ship with the API routes.
const PDF_FONTS = [
  './node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2',
  './node_modules/@fontsource/noto-sans-gujarati/files/noto-sans-gujarati-gujarati-400-normal.woff2',
  './node_modules/@fontsource/noto-sans-tamil/files/noto-sans-tamil-tamil-400-normal.woff2',
  './node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff2',
  './node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2',
]

const nextConfig: NextConfig = {
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer'],
  outputFileTracingIncludes: {
    '/api/**/*': PDF_FONTS,
  },
  // S13 SEO: the v1 order page is replaced by the /start flow. A permanent
  // redirect keeps old links (blog CTAs, bookmarks) working and tells Google
  // to index /start instead of the old page.
  async redirects() {
    return [{ source: '/create', destination: '/start', permanent: true }]
  },
};

export default nextConfig;
