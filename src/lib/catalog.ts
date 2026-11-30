import type { Laptop } from './product';

const files = import.meta.glob<Laptop>('../../data/laptops/*.json', { eager: true, import: 'default' });

export const products = Object.values(files).sort((a, b) =>
  b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
);
