export const base = import.meta.env.BASE_URL.replace(/\/$/, '') + '/';
export const path = (subpath = '') => base + subpath;
export const detailPath = (id: string) => path(`laptops/${encodeURIComponent(id)}/`);
export const imagePath = (filename: string) => path(`images/laptops/${encodeURIComponent(filename)}`);
export const comparePath = path('laptops/so-sanh/');
