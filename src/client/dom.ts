import { imagePath } from '../lib/paths';
import { status, type Laptop } from '../lib/product';

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function byId<T extends HTMLElement>(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error('Thiếu thành phần giao diện: ' + id);
  return node as T;
}

export function button(text: string, className = 'button outline') {
  const node = element('button', text, className);
  node.type = 'button';
  return node;
}

export function link(text: string, href: string, className = '') {
  const node = element('a', text, className);
  node.href = href;
  return node;
}

export function badge(product: Laptop) {
  const item = status(product);
  return element('span', item.label, 'badge ' + item.key);
}

export function productImage(product: Laptop) {
  if (product.images[0]) {
    const image = element('img');
    image.src = imagePath(product.images[0]);
    image.alt = product.name;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => image.replaceWith(placeholder()), { once: true });
    return image;
  }
  return placeholder();
}

function placeholder() {
  const node = element('div', '', 'placeholder');
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', 'Chưa có ảnh sản phẩm');
  const shape = element('span', '', 'laptop-shape');
  shape.setAttribute('aria-hidden', 'true');
  node.append(shape);
  return node;
}
