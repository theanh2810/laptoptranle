import { defineConfig } from 'astro/config';
import config from './astro.config.mjs';

const siteBase = (config.base ?? '/').replace(/\/+$/, '');

export default defineConfig({
  ...config,
  site: undefined,
  base: process.env.DEMO_PAGES === '1' ? `${siteBase}/demo/` : '/',
  publicDir: './demo-data/public',
  vite: {
    ...config.vite,
    define: { 'import.meta.env.LAPTOP_DEMO': 'true' },
  },
});
