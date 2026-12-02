import { byId } from './dom';

const gallery = document.getElementById('product-gallery');
if (gallery) setupGallery(gallery);

function setupGallery(gallery: HTMLElement) {
  const name = gallery.dataset.productName || 'Laptop';
  const opener = byId<HTMLButtonElement>('gallery-open');
  const inlineImage = byId<HTMLImageElement>('gallery-image');
  const dialog = byId<HTMLDialogElement>('gallery-dialog');
  const largeImage = byId<HTMLImageElement>('gallery-dialog-image');
  const viewport = byId('gallery-viewport');
  const zoomButton = byId<HTMLButtonElement>('gallery-zoom');
  const thumbnails = [...gallery.querySelectorAll<HTMLButtonElement>('[data-gallery-src]')];
  const sources = thumbnails.length
    ? thumbnails.map((thumbnail) => thumbnail.dataset.gallerySrc!)
    : [inlineImage.getAttribute('src')!];
  const counts = gallery.querySelectorAll('[data-gallery-count]');
  let selected = 0;
  let zoomed = false;

  function setZoom(enabled: boolean) {
    zoomed = enabled;
    viewport.toggleAttribute('data-zoomed', enabled);
    zoomButton.textContent = enabled ? 'Thu nhỏ' : 'Phóng to 2×';
    viewport.scrollLeft = enabled ? (viewport.scrollWidth - viewport.clientWidth) / 2 : 0;
    viewport.scrollTop = enabled ? (viewport.scrollHeight - viewport.clientHeight) / 2 : 0;
  }

  function showImage(index: number) {
    selected = (index + sources.length) % sources.length;
    const source = sources[selected];
    const alt = name + ' – ảnh ' + (selected + 1);
    inlineImage.src = source;
    inlineImage.alt = alt;
    if (dialog.open) {
      setZoom(false);
      largeImage.src = source;
      largeImage.alt = alt;
    }
    counts.forEach((count) => { count.textContent = `Ảnh ${selected + 1} / ${sources.length}`; });
    thumbnails.forEach((thumbnail, i) => thumbnail.setAttribute('aria-pressed', String(i === selected)));
  }

  function openGallery() {
    if (dialog.open) return;
    dialog.showModal();
    showImage(selected);
  }

  opener.addEventListener('click', openGallery);
  byId('gallery-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    setZoom(false);
    opener.focus({ preventScroll: true });
  });
  zoomButton.addEventListener('click', () => setZoom(!zoomed));
  thumbnails.forEach((thumbnail, i) => thumbnail.addEventListener('click', () => showImage(i)));
  for (const button of gallery.querySelectorAll<HTMLButtonElement>('[data-gallery-step]')) {
    button.addEventListener('click', () => showImage(selected + (button.dataset.galleryStep === '-1' ? -1 : 1)));
  }

  function bindTouchGestures(area: HTMLElement, allowed: () => boolean, tap?: () => void) {
    let start: { x: number; y: number; id: number } | undefined;
    let suppressClick = false;
    area.addEventListener('pointerdown', (event) => {
      suppressClick = false;
      start = event.isPrimary && event.pointerType !== 'mouse' && allowed()
        ? { x: event.clientX, y: event.clientY, id: event.pointerId }
        : undefined;
    });
    area.addEventListener('pointercancel', () => { start = undefined; });
    area.addEventListener('pointerup', (event) => {
      if (!start || start.id !== event.pointerId || !allowed()) return;
      const x = event.clientX - start.x;
      const y = event.clientY - start.y;
      start = undefined;
      if (Math.abs(x) <= 10 && Math.abs(y) <= 10 && tap) {
        suppressClick = true;
        tap();
        return;
      }
      if (sources.length === 1 || Math.abs(x) < 44 || Math.abs(x) <= Math.abs(y) * 1.3) return;
      suppressClick = true;
      showImage(selected + (x < 0 ? 1 : -1));
    });
    area.addEventListener('click', (event) => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { capture: true });
  }

  bindTouchGestures(opener, () => true, openGallery);
  if (sources.length > 1) {
    bindTouchGestures(viewport, () => !zoomed);
    gallery.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || (zoomed && event.target === viewport)) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        showImage(selected + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
  }

  let drag: { id: number; x: number; y: number; left: number; top: number } | undefined;
  viewport.addEventListener('pointerdown', (event) => {
    if (!zoomed || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    viewport.scrollLeft = drag.left - (event.clientX - drag.x);
    viewport.scrollTop = drag.top - (event.clientY - drag.y);
  });
  viewport.addEventListener('lostpointercapture', () => { drag = undefined; });
}
