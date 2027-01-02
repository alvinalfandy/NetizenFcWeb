import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.netizenfc.web.id',
  output: 'static',
  trailingSlash: 'ignore',
  i18n: { defaultLocale: 'id', locales: ['id', 'en'], routing: { prefixDefaultLocale: false } },
  integrations: [sitemap({ i18n: { defaultLocale: 'id', locales: { id: 'id-ID', en: 'en-US' } } })],
  build: { inlineStylesheets: 'always', assets: '_a' },
  devToolbar: { enabled: false },
  vite: { build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } },
});
