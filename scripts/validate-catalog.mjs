import { readdir, readFile, lstat } from 'node:fs/promises';
import { imageExtension, MAX_IMAGE_BYTES, validateProduct } from '../src/lib/product.ts';

const demo = process.argv.includes('--demo');
const products = new URL(demo ? '../demo-data/laptops/' : '../data/laptops/', import.meta.url);
const images = new URL(demo ? '../demo-data/public/images/laptops/' : '../public/images/laptops/', import.meta.url);
const found = new Set();
const errors = [];
const files = (await readdir(products)).filter((name) => name.endsWith('.json')).sort();

for (const name of files) {
  try {
    const value = JSON.parse(await readFile(new URL(name, products), 'utf8'));
    const fields = validateProduct(value, name.slice(0, -5));
    for (const [field, error] of Object.entries(fields)) errors.push(`${name}:${field}: ${error}`);
    if (fields.id || fields.product) continue;
    if (found.has(value.id)) errors.push(`${name}:id: ID bị trùng.`);
    found.add(value.id);
    if (fields.images) continue;
    for (const image of value.images) {
      try {
        const file = new URL(image, images);
        const info = await lstat(file);
        if (!info.isFile() || info.size > MAX_IMAGE_BYTES) throw new Error('Ảnh phải là tệp và tối đa 5.000.000 byte.');
        const extension = imageExtension(await readFile(file));
        if (!extension || !image.replace(/\.jpeg$/, '.jpg').endsWith('.' + extension)) throw new Error('Nội dung không khớp định dạng ảnh.');
      } catch (error) {
        errors.push(`${name}:images:${image}: ${error.message}`);
      }
    }
  } catch (error) {
    errors.push(`${name}: ${error.message}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Danh mục hợp lệ: ${files.length} laptop.`);
}
