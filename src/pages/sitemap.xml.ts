import type { APIRoute } from 'astro';
import { products } from '../lib/catalog';
import { comparePath, detailPath, path } from '../lib/paths';

export const GET: APIRoute = ({ site }) => {
  const routes = site ? [path(), comparePath, ...products.map(({ id }) => detailPath(id))] : [];
  const urls = routes.map((route) => {
    const url = new URL(route, site).href.replace(/&/g, '&amp;');
    return `<url><loc>${url}</loc></url>`;
  }).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
