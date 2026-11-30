import { defineConfig } from 'astro/config';
import config from './astro.config.mjs';

export default defineConfig({
  ...config,
  site: undefined,
  base: '/',
  publicDir: './demo-data/public',
  vite: {
    ...config.vite,
    define: { 'import.meta.env.LAPTOP_DEMO': 'true' },
  },
});
