import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.SITE_BASE || '/',
  output: 'static',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()], define: { 'import.meta.env.LAPTOP_DEMO': 'false' } },
});
