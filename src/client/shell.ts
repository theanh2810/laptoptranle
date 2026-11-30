import { comparePath } from '../lib/paths';
import { button, byId } from './dom';
import { changeComparison, loadCatalog, selectedProducts, subscribeComparison, syncCompareButtons } from './comparison';

const menu = document.querySelector<HTMLButtonElement>('.menu-toggle')!;
const nav = byId('site-nav');
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!open));
  menu.setAttribute('aria-label', open ? 'Mở điều hướng' : 'Đóng điều hướng');
  nav.classList.toggle('open', !open);
});
nav.addEventListener('click', () => {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Mở điều hướng');
});

document.querySelector('.skip-link')?.addEventListener('click', (event) => {
  event.preventDefault();
  const main = byId('noi-dung');
  main.focus();
  main.scrollIntoView();
});

const bar = document.getElementById('compare-bar');
if (bar) {
  const chips = byId('compare-chips');
  const go = byId<HTMLButtonElement>('compare-go');
  const count = byId('compare-count');
  const onComparePage = location.pathname.replace(/\/$/, '') === comparePath.replace(/\/$/, '');
  go.addEventListener('click', () => location.assign(comparePath));
  subscribeComparison(() => {
    const products = selectedProducts();
    bar.hidden = products.length === 0 || onComparePage;
    document.body.classList.toggle('has-compare-bar', !bar.hidden);
    count.textContent = `So sánh (${products.length}/3)`;
    chips.replaceChildren(...products.map(({ id, name }) => {
      const chip = button(name + ' ×', 'compare-chip');
      chip.setAttribute('aria-label', 'Bỏ so sánh ' + name);
      chip.addEventListener('click', () => changeComparison(id));
      return chip;
    }));
    go.disabled = products.length < 2;
    syncCompareButtons();
  });
  document.addEventListener('click', (event) => {
    const control = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-compare]');
    if (control?.dataset.compare && !control.disabled) changeComparison(control.dataset.compare);
  });
  if (!onComparePage) void loadCatalog().catch(() => { /* Trang danh mục quản lý thông báo tải. */ });
}

const gallery = document.querySelector<HTMLImageElement>('#gallery-image');
const thumbnails = [...document.querySelectorAll<HTMLButtonElement>('[data-image]')];
thumbnails.forEach((button) => button.addEventListener('click', () => {
  if (!gallery || !button.dataset.image) return;
  gallery.src = button.dataset.image;
  thumbnails.forEach((thumb) => thumb.setAttribute('aria-pressed', String(thumb === button)));
}));

const copyModel = document.querySelector<HTMLButtonElement>('[data-copy-model]');
copyModel?.addEventListener('click', async () => {
  const model = copyModel.dataset.copyModel;
  if (!model) return;
  const feedback = byId('model-copy-status');
  try {
    await navigator.clipboard.writeText(model);
    feedback.textContent = 'Đã sao chép mã máy.';
  } catch {
    feedback.textContent = 'Hãy chọn và sao chép mã ' + model + '.';
  }
});
