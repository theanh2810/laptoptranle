import type { APIRoute } from 'astro';
import { products } from '../lib/catalog';

export const GET: APIRoute = () => new Response(JSON.stringify(products), {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});
