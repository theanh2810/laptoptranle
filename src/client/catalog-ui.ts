import { detailPath } from '../lib/paths';
import { BRANDS, formatPrice, formatScreenSize, matchesProductSearch, normalizeSearch, status, type Laptop } from '../lib/product';
import { badge, button, byId, element, link, productImage } from './dom';
import { loadCatalog, syncCompareButtons } from './comparison';

const grid = byId('catalog-grid');
const count = byId('result-count');
const pagination = byId('catalog-pagination');
const feedback = byId('catalog-feedback');
const retry = byId('retry-catalog');
const filters = byId('filters');
const filterAnchor = byId('filter-anchor');
const form = byId<HTMLFormElement>('filter-form');
const sort = byId<HTMLSelectElement>('catalog-sort');
const search = byId<HTMLInputElement>('catalog-search');
const priceMin = byId<HTMLInputElement>('price-min');
const priceMax = byId<HTMLInputElement>('price-max');
const slider = byId<HTMLInputElement>('price-slider');
const quickBrand = byId<HTMLSelectElement>('quick-brand');
const quickPrice = byId<HTMLSelectElement>('quick-price');
const quickRam = byId<HTMLSelectElement>('quick-ram');
const activeFilters = byId('active-filters');
const usageButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-use-case]')];
const usageOptions = [...form.querySelectorAll<HTMLInputElement>('input[name="useCases"]')];
const drawer = byId<HTMLDialogElement>('filter-drawer');
const openFilters = byId<HTMLButtonElement>('show-filters');
const pageSize = 12;
const desktop = matchMedia('(min-width: 1025px)');
const collator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });
const specFilters = [
  { key: 'gpu', title: 'GPU', get: (p: Laptop) => p.gpu?.trim() || '', label: (value: string) => value },
  { key: 'ssd', title: 'Dung lượng SSD', get: (p: Laptop) => p.storageType !== 'HDD' ? String(p.storageGb) : '', label: (value: string) => value + ' GB' },
  { key: 'screenInches', title: 'Kích thước màn hình', get: (p: Laptop) => p.screenInches === undefined ? '' : String(p.screenInches), label: (value: string) => formatScreenSize(Number(value)) },
];

let catalog: Laptop[] | undefined;
let priceLimit = 100_000_000;
let page = 1;
let query = '';
let debounce: ReturnType<typeof setTimeout>;

function card(product: Laptop) {
  const node = element('article', '', 'product-card');
  const media = link('', detailPath(product.id), 'product-media');
  media.setAttribute('aria-label', 'Xem ' + product.name);
  media.append(productImage(product), badge(product));
  const body = element('div', '', 'card-body');
  const title = element('h2', '', 'card-title');
  title.append(link(product.name, detailPath(product.id)));
  const specs = element('dl', '', 'card-specs');
  const rows = [
    ['CPU', product.cpu], ['RAM', product.ramGb + ' GB'],
    ['Ổ cứng', product.storageGb + ' GB ' + product.storageType], ['Màn hình', product.screen],
  ];
  for (const [label, value] of rows) {
    const row = element('div');
    row.append(element('dt', label), element('dd', value));
    specs.append(row);
  }
  const actions = element('div', '', 'card-actions');
  const compare = button('+ So sánh');
  compare.dataset.compare = product.id;
  actions.append(compare, link('Xem chi tiết', detailPath(product.id), 'button primary'));
  body.append(element('p', product.brand, 'product-brand'), title, specs, element('p', formatPrice(product.price), 'price'), actions);
  node.append(media, body);
  return node;
}

function selected(key: string) {
  return [...form.querySelectorAll<HTMLInputElement>('input[name="' + key + '"]:checked')].map((input) => input.value);
}

function populateExtraFilters(products: Laptop[]) {
  const categories = new Set<string>(products.flatMap(({ useCases }) => useCases || []));
  byId('usage-filters').hidden = byId('usage-options').hidden = categories.size === 0;
  for (const control of usageOptions) {
    const available = categories.has(control.value);
    control.disabled = !available;
    control.closest('label')!.hidden = !available;
  }
  for (const control of usageButtons) control.hidden = !categories.has(control.dataset.useCase || '');
  const fieldsets = specFilters.flatMap(({ key, title, get, label }) => {
    const values = [...new Set(products.map(get).filter(Boolean))].sort(collator.compare);
    if (!values.length) return [];
    const group = element('fieldset', '', 'filter-group');
    group.append(element('legend', title));
    for (const value of values) {
      const entry = element('label');
      const control = element('input');
      control.type = 'checkbox';
      control.name = key;
      control.value = value;
      entry.append(control, label(value));
      group.append(entry);
    }
    return [group];
  });
  byId('spec-filters').replaceChildren(...fieldsets);
}

function renderActiveFilters(min: number, max: number) {
  function chip(label: string, clear: () => void) {
    const node = button(label + ' ×', 'filter-chip');
    node.setAttribute('aria-label', 'Bỏ bộ lọc ' + label);
    node.addEventListener('click', () => {
      clear();
      changed();
      (activeFilters.querySelector('button') ?? quickBrand).focus();
    });
    return node;
  }
  const chips = [...form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked')].map((input) =>
    chip(input.labels?.[0]?.textContent?.trim() || input.value, () => { input.checked = false; }),
  );
  if (min !== 0 || max !== priceLimit) {
    chips.push(chip(formatPrice(min) + ' – ' + formatPrice(max), () => {
      priceMin.value = '0';
      priceMax.value = slider.value = String(priceLimit);
    }));
  }
  activeFilters.replaceChildren(...chips);
  activeFilters.hidden = chips.length === 0;
}

function render() {
  if (!catalog) return;
  const brands = selected('brand');
  const ram = selected('ramGb');
  const usage = selected('useCases');
  const groups = [
    [brands, (p: Laptop) => p.brand],
    [ram, (p: Laptop) => String(p.ramGb)],
    [selected('storageType'), (p: Laptop) => p.storageType],
    [selected('os'), (p: Laptop) => p.os || ''],
    [selected('availability'), (p: Laptop) => status(p).label],
    ...specFilters.map(({ key, get }) => [selected(key), get] as const),
  ] as const;
  const min = priceMin.value === '' ? 0 : priceMin.valueAsNumber;
  const max = priceMax.value === '' ? priceLimit : priceMax.valueAsNumber;
  quickBrand.value = brands.length > 1 ? 'multiple' : brands[0] || '';
  quickRam.value = ram.length > 1 ? 'multiple' : ram[0] || '';
  quickPrice.value = min !== 0 ? 'custom' : max === priceLimit ? '' : [15_000_000, 30_000_000, 50_000_000].includes(max) ? String(max) : 'custom';
  const filtered = catalog.filter((p) =>
    matchesProductSearch(p, query) && min <= p.price && p.price <= max &&
    (usage.length === 0 || p.useCases?.some((option) => usage.includes(option))) &&
    groups.every(([values, key]) => values.length === 0 || values.includes(key(p))),
  );
  for (const control of usageButtons) control.setAttribute('aria-pressed', String(usage.includes(control.dataset.useCase || '')));
  renderActiveFilters(min, max);
  filtered.sort((a, b) => {
    const difference = sort.value === 'price-up' ? a.price - b.price
      : sort.value === 'price-down' ? b.price - a.price
      : sort.value === 'name' ? collator.compare(a.name, b.name)
      : Date.parse(b.createdAt) - Date.parse(a.createdAt);
    return difference || a.id.localeCompare(b.id);
  });
  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(page, lastPage);
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  count.textContent = `Hiển thị ${visible.length} / ${filtered.length} laptop`;
  grid.replaceChildren(...visible.map(card));
  grid.setAttribute('aria-busy', 'false');
  feedback.hidden = visible.length > 0;
  feedback.textContent = catalog.length === 0 ? 'Chưa có sản phẩm nào.' : 'Không tìm thấy laptop phù hợp. Thử thay đổi bộ lọc.';
  retry.hidden = true;
  pagination.replaceChildren();
  if (lastPage > 1) renderPagination(lastPage);
  syncCompareButtons();
}

function renderPagination(lastPage: number) {
  function pageButton(label: string, target: number, disabled = false) {
    const node = button(label, 'button page-button');
    node.disabled = disabled;
    node.addEventListener('click', () => {
      page = target;
      render();
      grid.scrollIntoView({ block: 'start' });
      pagination.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
    });
    return node;
  }
  pagination.append(pageButton('Trước', page - 1, page === 1));
  const pages = [...new Set([1, page - 1, page, page + 1, lastPage])].filter((value) => value >= 1 && value <= lastPage).sort((a, b) => a - b);
  for (const [index, value] of pages.entries()) {
    if (index > 0 && value > pages[index - 1] + 1) pagination.append(element('span', '…'));
    const node = pageButton(String(value), value);
    if (value === page) node.setAttribute('aria-current', 'page');
    pagination.append(node);
  }
  pagination.append(pageButton('Tiếp theo', page + 1, page === lastPage));
}

function changed() {
  page = 1;
  render();
}

async function load() {
  retry.hidden = true;
  feedback.hidden = true;
  grid.setAttribute('aria-busy', 'true');
  try {
    const useDefaultPrice = !catalog || priceMax.value === String(priceLimit);
    catalog = await loadCatalog();
    priceLimit = catalog.reduce((maximum, laptop) => Math.max(maximum, laptop.price), 100_000_000);
    priceMax.max = priceMin.max = slider.max = String(priceLimit);
    if (useDefaultPrice) priceMax.value = slider.value = String(priceLimit);
    populateExtraFilters(catalog);
    render();
  } catch {
    grid.replaceChildren();
    grid.setAttribute('aria-busy', 'false');
    feedback.textContent = 'Không tải được danh mục laptop.';
    feedback.hidden = retry.hidden = false;
  }
}

const brand = new URLSearchParams(location.search).get('brand');
if (brand && BRANDS.some((value) => value === brand)) {
  for (const input of form.querySelectorAll<HTMLInputElement>('input[name="brand"]')) input.checked = input.value === brand;
}
search.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    query = normalizeSearch(search.value);
    changed();
  }, 300);
});
sort.addEventListener('change', changed);
for (const control of usageButtons) {
  control.addEventListener('click', () => {
    const input = usageOptions.find((option) => option.value === control.dataset.useCase);
    if (!input || input.disabled) return;
    input.checked = !input.checked;
    changed();
  });
}
for (const [select, key] of [[quickBrand, 'brand'], [quickRam, 'ramGb']] as const) {
  select.addEventListener('change', () => {
    for (const input of form.querySelectorAll<HTMLInputElement>('input[name="' + key + '"]')) input.checked = input.value === select.value;
    changed();
  });
}
quickPrice.addEventListener('change', () => {
  priceMin.value = '0';
  priceMax.value = slider.value = quickPrice.value || String(priceLimit);
  changed();
});
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', (event) => {
  if (event.target === slider) priceMax.value = slider.value;
  if (event.target === priceMax) slider.value = priceMax.value || String(priceLimit);
  changed();
});
document.querySelector('[data-reset-filters]')?.addEventListener('click', () => {
  form.reset();
  priceMax.value = slider.value = String(priceLimit);
  changed();
});
openFilters.addEventListener('click', () => {
  drawer.append(filters);
  drawer.showModal();
});
drawer.addEventListener('close', () => filterAnchor.append(filters));
drawer.addEventListener('click', (event) => {
  if (event.target === drawer) drawer.close();
});
document.querySelectorAll('[data-close-filters]').forEach((node) => node.addEventListener('click', () => drawer.close()));
desktop.addEventListener('change', () => { if (desktop.matches && drawer.open) drawer.close(); });
window.addEventListener('hashchange', () => { if (drawer.open) drawer.close(); });
retry.addEventListener('click', () => void load());
void load();
