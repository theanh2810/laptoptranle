import { detailPath } from '../lib/paths';
import { BRANDS, PRICE_RANGES, formatPrice, formatScreenSize, formatWarranty, matchesProductSearch, normalizeSearch, status, type Laptop, type PriceRange } from '../lib/product';
import { badge, button, byId, element, link, productImage } from './dom';
import { loadCatalog, syncCompareButtons } from './comparison';

const grid = byId('catalog-grid');
const count = byId('result-count');
const pagination = byId('catalog-pagination');
const feedback = byId('catalog-feedback');
const retry = byId('retry-catalog');
const form = byId<HTMLFormElement>('filter-form');
const filterControls = byId('filter-controls');
const filterGroups = byId('filter-groups');
const sort = byId<HTMLSelectElement>('catalog-sort');
const search = byId<HTMLInputElement>('catalog-search');
const priceMin = byId<HTMLInputElement>('price-min');
const priceMax = byId<HTMLInputElement>('price-max');
const priceFilter = byId<HTMLDetailsElement>('price-filter');
const priceSummary = priceFilter.querySelector('summary')!;
const priceCustom = byId<HTMLDetailsElement>('price-custom');
const priceError = byId('price-error');
const priceOptions = [...form.querySelectorAll<HTMLButtonElement>('[data-price-range]')];
const activeFilters = byId('active-filters');
const activeChips = byId('active-filter-chips');
const resetActive = activeFilters.querySelector<HTMLButtonElement>('[data-reset-filters]')!;
const allFilterCount = byId('all-filter-count');
const usageButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-use-case]')];
const usageOptions = [...form.querySelectorAll<HTMLInputElement>('input[name="useCases"]')];
const drawer = byId<HTMLDialogElement>('filter-drawer');
const drawerContent = byId('filter-drawer-content');
const openFilters = byId<HTMLButtonElement>('show-filters');
const viewResults = byId<HTMLButtonElement>('view-filter-results');
const viewResultsLabel = viewResults.querySelector('span')!;
const pageSize = 12;
const desktop = matchMedia('(min-width: 1025px)');
const collator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });
const allPrices = PRICE_RANGES[0];
const specFilters = [
  { key: 'gpu', title: 'GPU', shortTitle: 'GPU', get: (p: Laptop) => p.gpu?.trim() || '', label: (value: string) => value },
  { key: 'ssd', title: 'Dung lượng SSD', shortTitle: 'SSD', get: (p: Laptop) => p.storageType !== 'HDD' ? String(p.storageGb) : '', label: (value: string) => value + ' GB' },
  { key: 'screenInches', title: 'Kích thước màn hình', shortTitle: 'Màn hình', get: (p: Laptop) => p.screenInches === undefined ? '' : String(p.screenInches), label: (value: string) => formatScreenSize(Number(value)) },
];

let catalog: Laptop[] | undefined;
let matchesWithoutPrice: Laptop[] = [];
let appliedPrice = allPrices;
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
  const warranty = formatWarranty(product.warrantyMonths);
  const condition = [product.condition, product.warrantyMonths ? 'Bảo hành ' + warranty : warranty].filter(Boolean).join(' · ');
  body.append(element('p', product.brand, 'product-brand'), title, specs, element('p', formatPrice(product.price), 'price'));
  if (condition) body.append(element('p', condition, 'card-condition'));
  body.append(actions);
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
  const sections = specFilters.flatMap(({ key, title, shortTitle, get, label }) => {
    const values = [...new Set(products.map(get).filter(Boolean))].sort(collator.compare);
    if (!values.length) return [];
    const details = element('details', '', 'filter-details');
    const group = element('fieldset', '', 'filter-group filter-options filter-options-panel');
    group.append(element('legend', title, 'sr-only'));
    for (const value of values) {
      const entry = element('label');
      const control = element('input');
      control.type = 'checkbox';
      control.name = key;
      control.value = value;
      entry.append(control, element('span', label(value)));
      group.append(entry);
    }
    const summary = element('summary', shortTitle);
    const countBadge = element('span', '', 'filter-count');
    countBadge.dataset.filterCount = key;
    countBadge.hidden = true;
    summary.append(countBadge);
    details.append(summary, group);
    return [details];
  });
  byId('spec-filters').replaceChildren(...sections);
}

function readPrice(input: HTMLInputElement) {
  const raw = input.value.trim();
  if (!raw) return undefined;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:\s*₫)?$/u.test(raw)) return NaN;
  const value = Number(raw.replace(/[^\d]/g, ''));
  return Number.isSafeInteger(value) ? value : NaN;
}

function clearPriceError() {
  priceMin.removeAttribute('aria-invalid');
  priceMax.removeAttribute('aria-invalid');
  priceError.hidden = true;
  priceError.textContent = '';
}

function setPricePreset(range: PriceRange) {
  appliedPrice = range;
  priceCustom.open = false;
  priceMin.value = priceMax.value = '';
  clearPriceError();
}

function readCustomPrice() {
  const min = readPrice(priceMin);
  const max = readPrice(priceMax);
  const invalid = Number.isNaN(min) ? priceMin : Number.isNaN(max) ? priceMax : undefined;
  const reversed = min !== undefined && max !== undefined && min > max;
  return { min, max, invalid, reversed };
}

function readPriceDraftInDrawer() {
  if (filterGroups.parentElement !== drawerContent || !priceFilter.open || !priceCustom.open) return;
  if (appliedPrice.id === 'custom' || priceMin.value.trim() || priceMax.value.trim()) return readCustomPrice();
}

function matchesPrice(price: number, { min, max }: Pick<PriceRange, 'min' | 'max'>) {
  return (min === undefined || price >= min) && (max === undefined || price <= max);
}

function updateResultAction(appliedTotal?: number) {
  if (!catalog) return;
  viewResults.disabled = false;
  const draft = readPriceDraftInDrawer();
  if (draft?.invalid || draft?.reversed) {
    viewResultsLabel.textContent = 'Áp dụng và xem';
    return;
  }
  const range = draft ?? appliedPrice;
  const total = !draft && appliedTotal !== undefined ? appliedTotal
    : matchesWithoutPrice.filter((product) => matchesPrice(product.price, range)).length;
  viewResultsLabel.textContent = `Xem ${total} laptop`;
}

function applyCustomPrice() {
  clearPriceError();
  const { min, max, invalid, reversed } = readCustomPrice();
  if (invalid || reversed) {
    const input = invalid ?? priceMax;
    priceFilter.open = true;
    input.setAttribute('aria-invalid', 'true');
    priceError.hidden = false;
    priceError.textContent = invalid ? 'Nhập số tiền bằng đồng, ví dụ 12.500.000.' : 'Giá đến phải lớn hơn hoặc bằng giá từ.';
    input.focus();
    return false;
  }

  const minLabel = min === undefined ? '' : formatPrice(min);
  const maxLabel = max === undefined ? '' : formatPrice(max);
  priceMin.value = minLabel;
  priceMax.value = maxLabel;
  if (!minLabel && !maxLabel) {
    appliedPrice = allPrices;
  } else {
    const label = !minLabel ? 'Đến ' + maxLabel
      : !maxLabel ? 'Từ ' + minLabel
      : min === max ? minLabel : minLabel + ' – ' + maxLabel;
    appliedPrice = { id: 'custom', min, max, label };
  }
  changed();
  return true;
}

function setFilterCount(badge: HTMLElement, total: number) {
  badge.hidden = total === 0;
  badge.textContent = String(total);
}

function renderActiveFilters() {
  function chip(label: string, clear: () => void) {
    const node = button(label + ' ×', 'filter-chip');
    node.setAttribute('aria-label', 'Bỏ bộ lọc ' + label);
    node.addEventListener('click', () => {
      clear();
      changed();
      (activeChips.querySelector('button') ?? (desktop.matches ? priceSummary : openFilters)).focus();
    });
    return node;
  }
  const counts = new Map<string, number>();
  const chips = [...form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked')].map((input) => {
    counts.set(input.name, (counts.get(input.name) ?? 0) + 1);
    return chip(input.labels?.[0]?.textContent?.trim() || input.value, () => { input.checked = false; });
  });
  if (appliedPrice !== allPrices) {
    chips.unshift(chip(appliedPrice.label, () => setPricePreset(allPrices)));
    counts.set('price', 1);
  }
  for (const badge of filterGroups.querySelectorAll<HTMLElement>('[data-filter-count]')) {
    setFilterCount(badge, counts.get(badge.dataset.filterCount ?? '') ?? 0);
  }
  setFilterCount(allFilterCount, chips.length);
  activeChips.replaceChildren(...chips);
  resetActive.hidden = chips.length < 2;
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
  for (const control of priceOptions) control.setAttribute('aria-pressed', String(control.dataset.priceRange === appliedPrice.id));
  matchesWithoutPrice = catalog.filter((p) =>
    matchesProductSearch(p, query) &&
    (usage.length === 0 || p.useCases?.some((option) => usage.includes(option))) &&
    groups.every(([values, key]) => values.length === 0 || values.includes(key(p))),
  );
  const filtered = matchesWithoutPrice.filter((product) => matchesPrice(product.price, appliedPrice));
  for (const control of usageButtons) control.setAttribute('aria-pressed', String(usage.includes(control.dataset.useCase || '')));
  renderActiveFilters();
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
  updateResultAction(filtered.length);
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
    catalog = await loadCatalog();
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

function closeFilterGroups(except?: HTMLDetailsElement) {
  for (const group of filterGroups.querySelectorAll<HTMLDetailsElement>('.filter-details[open]')) {
    if (group !== except) group.open = false;
  }
}

function positionDropdown(group: HTMLDetailsElement) {
  const panel = group.querySelector<HTMLElement>('.filter-options-panel');
  if (!panel) return;
  const maxRight = document.documentElement.clientWidth - 16;
  const overflow = group.getBoundingClientRect().left + panel.offsetWidth - maxRight;
  group.style.setProperty('--filter-popup-shift', `${-Math.max(0, overflow)}px`);
}

function dismissPriceDropdown() {
  if (!desktop.matches || drawer.open) return;
  priceFilter.open = false;
  priceSummary.focus();
}

for (const control of priceOptions) {
  control.addEventListener('click', () => {
    const range = PRICE_RANGES.find((preset) => preset.id === control.dataset.priceRange);
    if (!range) return;
    setPricePreset(range);
    changed();
    dismissPriceDropdown();
  });
}
for (const input of [priceMin, priceMax]) {
  input.addEventListener('input', () => {
    clearPriceError();
    if (drawer.open) updateResultAction();
  });
  input.addEventListener('blur', () => {
    const value = readPrice(input);
    if (value !== undefined && !Number.isNaN(value)) input.value = formatPrice(value);
  });
}
priceFilter.addEventListener('toggle', () => { if (drawer.open) updateResultAction(); });
priceCustom.addEventListener('toggle', () => { if (drawer.open) updateResultAction(); });
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (priceCustom.open && applyCustomPrice()) dismissPriceDropdown();
});
form.addEventListener('input', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') changed();
});
document.querySelectorAll('[data-reset-filters]').forEach((control) => {
  control.addEventListener('click', () => {
    form.reset();
    setPricePreset(allPrices);
    changed();
    if (control === resetActive) (desktop.matches ? priceSummary : openFilters).focus();
  });
});

filterGroups.addEventListener('toggle', (event) => {
  const group = event.target;
  if (!desktop.matches || !(group instanceof HTMLDetailsElement) || !group.matches('.filter-details[open]')) return;
  closeFilterGroups(group);
  positionDropdown(group);
}, true);
filterGroups.addEventListener('mousedown', (event) => {
  if (!desktop.matches || event.button !== 0 || !(event.target instanceof Element)) return;
  const label = event.target.closest<HTMLLabelElement>('.filter-options label');
  if (label?.control && event.target !== label.control) {
    // Keep focus inside the dropdown until the label activates its checkbox.
    event.preventDefault();
  }
});
filterGroups.addEventListener('focusout', (event) => {
  if (!desktop.matches || !(event.target instanceof Element) || !(event.relatedTarget instanceof Node)) return;
  const group = event.target.closest<HTMLDetailsElement>('.filter-details');
  if (group && !group.contains(event.relatedTarget)) group.open = false;
});
window.addEventListener('resize', () => {
  const openGroup = filterGroups.querySelector<HTMLDetailsElement>('.filter-details[open]');
  if (desktop.matches && openGroup) positionDropdown(openGroup);
});
document.addEventListener('click', (event) => {
  if (desktop.matches && event.target instanceof Node && !filterGroups.contains(event.target)) closeFilterGroups();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !desktop.matches) return;
  const openGroup = filterGroups.querySelector<HTMLDetailsElement>('.filter-details[open]');
  if (!openGroup) return;
  event.preventDefault();
  openGroup.open = false;
  openGroup.querySelector('summary')?.focus();
});

viewResults.addEventListener('click', () => {
  if (readPriceDraftInDrawer() && !applyCustomPrice()) return;
  drawer.close();
});
openFilters.addEventListener('click', () => {
  closeFilterGroups();
  drawerContent.append(filterGroups);
  drawer.showModal();
  updateResultAction();
});
drawer.addEventListener('close', () => {
  if (drawer.open) return;
  closeFilterGroups();
  filterControls.prepend(filterGroups);
});
drawer.addEventListener('click', (event) => {
  if (event.target !== drawer) return;
  const { left, right, top, bottom } = drawer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) drawer.close();
});
document.querySelectorAll('[data-close-filters]').forEach((node) => node.addEventListener('click', () => drawer.close()));
desktop.addEventListener('change', () => {
  closeFilterGroups();
  if (drawer.open) drawer.close();
});
window.addEventListener('hashchange', () => { if (drawer.open) drawer.close(); });
retry.addEventListener('click', () => void load());
void load();
