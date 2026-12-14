import { comparePath } from '../lib/paths';
import { button, byId } from './dom';
import { changeComparison, loadCatalog, selectedProducts, subscribeComparison, syncCompareButtons } from './comparison';
import { subscribeFavorites, syncFavoriteButtons, toggleFavorite } from './favorites';

document.querySelector('.skip-link')?.addEventListener('click', (event) => {
  event.preventDefault();
  const main = byId('noi-dung');
  main.focus();
  main.scrollIntoView();
});

for (const trigger of document.querySelectorAll<HTMLButtonElement>('[data-open-dialog]')) {
  const dialog = document.getElementById(trigger.dataset.openDialog ?? '');
  if (!(dialog instanceof HTMLDialogElement)) continue;
  trigger.hidden = false;
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}

const bar = document.getElementById('compare-bar');
if (bar) {
  subscribeFavorites(syncFavoriteButtons);
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLButtonElement>('button[data-favorite]');
    if (control?.dataset.favorite) toggleFavorite(control.dataset.favorite);
  });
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

const copyInquiry = document.querySelector<HTMLButtonElement>('[data-copy-inquiry]');
if (copyInquiry) {
  const fallback = byId('inquiry-copy-fallback');
  const field = byId<HTMLTextAreaElement>('inquiry-copy-text');
  const feedback = byId('inquiry-copy-status');
  const productUrl = new URL(location.href);
  productUrl.search = '';
  productUrl.hash = '';
  const { copyInquiry: productName, inquiryModel } = copyInquiry.dataset;
  field.value = [
    `Chào Laptop Trần Lê, cửa hàng còn máy ${productName} không?`,
    inquiryModel && `Mã máy ${inquiryModel}`,
    productUrl.href,
  ].filter(Boolean).join('\n');
  copyInquiry.hidden = false;
  copyInquiry.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      fallback.hidden = true;
      feedback.textContent = 'Đã sao chép nội dung. Bạn có thể dán vào Zalo.';
    } catch {
      fallback.hidden = false;
      feedback.textContent = 'Hãy sao chép nội dung trong ô bên dưới.';
      field.focus();
      field.select();
      field.scrollTop = 0;
    }
  });
}
