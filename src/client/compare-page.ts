import { detailPath, path } from '../lib/paths';
import { formatPrice, formatScreenSize, formatWarranty, status, type Laptop } from '../lib/product';
import { badge, button, byId, element, link, productImage } from './dom';
import { changeComparison, clearComparison, loadCatalog, selectedProducts, subscribeComparison } from './comparison';

const container = byId('comparison-table');
const note = byId('comparison-note');
const picker = byId('comparison-picker');
const dropdown = byId<HTMLSelectElement>('comparison-select');
const add = byId<HTMLButtonElement>('comparison-add');
const clear = byId<HTMLButtonElement>('clear-comparison');
const controls = byId('comparison-controls');
const differences = byId<HTMLInputElement>('comparison-differences');
const noDifferences = byId('comparison-no-differences');
let catalog: Laptop[] | undefined;

const rows: { label: string; get: (p: Laptop) => string | number | undefined; unit?: string; best?: 'min' | 'max' }[] = [
  { label: 'CPU', get: (p) => p.cpu },
  { label: 'RAM', get: (p) => p.ramGb, unit: 'GB', best: 'max' },
  { label: 'Ổ cứng', get: (p) => p.storageGb + ' GB ' + p.storageType },
  { label: 'Màn hình', get: (p) => p.screen },
  { label: 'Kích thước màn hình', get: (p) => p.screenInches === undefined ? undefined : formatScreenSize(p.screenInches) },
  { label: 'Độ phân giải', get: (p) => p.resolution },
  { label: 'GPU', get: (p) => p.gpu },
  { label: 'Pin', get: (p) => p.batteryHours, unit: 'giờ', best: 'max' },
  { label: 'Khối lượng', get: (p) => p.weightKg, unit: 'kg', best: 'min' },
  { label: 'Cổng kết nối', get: (p) => p.ports },
  { label: 'Hệ điều hành', get: (p) => p.os },
  { label: 'Tình trạng máy', get: (p) => p.condition },
  { label: 'Bảo hành', get: (p) => formatWarranty(p.warrantyMonths) },
  { label: 'Trạng thái', get: (p) => status(p).label },
];

function applyDifferenceFilter() {
  const rows = [...container.querySelectorAll<HTMLTableRowElement>('tr[data-difference]')];
  for (const row of rows) row.hidden = differences.checked && row.dataset.difference === 'false';
  noDifferences.hidden = controls.hidden || !differences.checked || rows.some((row) => !row.hidden);
}

function render() {
  if (!catalog) return;
  const products = selectedProducts();
  const ids = new Set(products.map((p) => p.id));
  const eligible = catalog.filter((p) => !ids.has(p.id));
  clear.hidden = products.length === 0;
  picker.hidden = products.length === 3 || eligible.length === 0;
  const active = dropdown.value;
  dropdown.replaceChildren(new Option('Chọn laptop', ''), ...eligible.map((p) => new Option(p.name, p.id)));
  dropdown.value = eligible.some((p) => p.id === active) ? active : '';
  add.disabled = !dropdown.value;
  note.hidden = products.length >= 2;
  controls.hidden = products.length < 2;
  noDifferences.hidden = true;
  note.textContent = `Đã chọn ${products.length}/3 laptop. Chọn ít nhất 2 laptop để so sánh.`;
  container.hidden = products.length === 0;
  container.replaceChildren();
  if (!products.length) return;

  const table = element('table');
  const head = table.createTHead().insertRow();
  const legend = element('th', 'Thông số');
  legend.scope = 'col';
  head.append(legend);
  for (const product of products) {
    const heading = element('th');
    heading.scope = 'col';
    const image = element('div', '', 'comparison-image');
    image.append(productImage(product));
    const remove = button('Bỏ chọn', 'button ghost');
    remove.addEventListener('click', () => changeComparison(product.id));
    heading.append(image, link(product.name, detailPath(product.id)), element('p', formatPrice(product.price), 'price'), remove);
    head.append(heading);
  }
  const body = table.createTBody();
  if (products.length >= 2) for (const row of rows) {
    const values = products.map(row.get);
    if (values.every((value) => value === undefined)) continue;
    const numeric = values.filter((value): value is number => typeof value === 'number');
    const best = row.best && new Set(numeric).size > 1
      ? (row.best === 'min' ? Math.min(...numeric) : Math.max(...numeric))
      : undefined;
    const different = new Set(values).size > 1;
    const tr = body.insertRow();
    tr.dataset.difference = String(different);
    const label = element('th', row.label);
    label.scope = 'row';
    tr.append(label);
    for (const [index, value] of values.entries()) {
      const text = value === undefined ? '—' : String(value) + (row.unit ? ' ' + row.unit : '');
      const cell = tr.insertCell();
      if (different) cell.classList.add('different');
      if (row.label === 'Trạng thái') {
        cell.append(badge(products[index]));
      } else if (best !== undefined && value === best) {
        const star = element('strong', text + ' ⭐');
        star.setAttribute('aria-label', text + ', giá trị tốt hơn');
        cell.append(star);
      } else cell.textContent = text;
    }
  }
  container.append(table);
  applyDifferenceFilter();
}

async function load() {
  note.hidden = false;
  note.textContent = 'Đang tải dữ liệu so sánh…';
  try {
    catalog = await loadCatalog();
    render();
  } catch {
    note.textContent = 'Không tải được dữ liệu so sánh. ';
    const retry = button('Thử lại');
    retry.addEventListener('click', () => void load());
    note.append(retry);
  }
}

clear.addEventListener('click', () => {
  clearComparison();
  location.assign(path());
});
dropdown.addEventListener('change', () => { add.disabled = !dropdown.value; });
add.addEventListener('click', () => { if (dropdown.value) changeComparison(dropdown.value); });
differences.addEventListener('change', applyDifferenceFilter);
subscribeComparison(render);
void load();
