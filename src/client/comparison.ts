import { path } from '../lib/paths';
import type { Laptop } from '../lib/product';

const storageKey = import.meta.env.LAPTOP_DEMO ? 'laptop-tran-le:compare:demo' : 'laptop-tran-le:compare';
const event = 'catalog:compare';
let selected: string[] = [];
try {
  const stored: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) selected = [...new Set(stored.filter((id): id is string => typeof id === 'string'))].slice(0, 3);
} catch { /* Danh sách trong phiên vẫn hoạt động nếu storage không dùng được. */ }

let request: Promise<Laptop[]> | undefined;
let known: Map<string, Laptop> | undefined;

export function loadCatalog() {
  request ??= fetch(path('catalog.json'), { cache: 'no-cache' }).then(async (response) => {
    if (!response.ok) throw new Error('Không tải được danh mục.');
    const products = await response.json() as Laptop[];
    known = new Map(products.map((product) => [product.id, product]));
    update(selected.filter((id) => known?.has(id)));
    return products;
  }).catch((error) => {
    request = undefined;
    throw error;
  });
  return request;
}

function update(ids: string[]) {
  selected = ids;
  try { localStorage.setItem(storageKey, JSON.stringify(ids)); } catch { /* Chỉ giữ trong phiên. */ }
  window.dispatchEvent(new Event(event));
}

export function selectedProducts() {
  return selected.flatMap((id) => {
    const record = known?.get(id);
    return record ? [record] : [];
  });
}

export function subscribeComparison(listener: () => void) {
  window.addEventListener(event, listener);
  listener();
}

export function changeComparison(id: string) {
  if (selected.includes(id)) update(selected.filter((current) => current !== id));
  else if (selected.length < 3 && known?.has(id)) update([...selected, id]);
}

export function clearComparison() {
  update([]);
}

export function syncCompareButtons() {
  document.querySelectorAll<HTMLButtonElement>('button[data-compare]').forEach((button) => {
    const id = button.dataset.compare || '';
    const active = selected.includes(id);
    const full = !active && selected.length >= 3;
    button.disabled = full || !known?.has(id);
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? 'Đã chọn' : button.dataset.compareLabel || '+ So sánh';
    button.title = full ? 'Đã đủ 3 laptop' : active ? 'Bỏ chọn laptop' : '';
  });
}
