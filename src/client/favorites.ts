import { UUID } from '../lib/product';

const storageKey = import.meta.env.LAPTOP_DEMO ? 'laptop-tran-le:saved:demo' : 'laptop-tran-le:saved';
const changeEvent = 'catalog:saved';
let saved = readSaved() ?? new Set<string>();
let sessionOnly = false;

function readSaved() {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(stored)) return new Set<string>();
    return new Set(stored.filter((id): id is string => typeof id === 'string' && UUID.test(id)));
  } catch { return undefined; }
}

function reloadSaved() {
  const stored = readSaved();
  if (!stored || sessionOnly) return;
  saved = stored;
  window.dispatchEvent(new Event(changeEvent));
}

window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) reloadSaved();
});
window.addEventListener('pageshow', (event) => { if (event.persisted) reloadSaved(); });

export function isFavorite(id: string) {
  return saved.has(id);
}

export function toggleFavorite(id: string) {
  if (!UUID.test(id)) return;
  const latest = !sessionOnly && readSaved();
  if (latest) saved = latest;
  if (!saved.delete(id)) saved.add(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]));
    sessionOnly = false;
  } catch { sessionOnly = true; }
  window.dispatchEvent(new Event(changeEvent));
}

export function subscribeFavorites(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  listener();
}

export function syncFavoriteButtons() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-favorite]')) {
    const active = isFavorite(button.dataset.favorite ?? '');
    button.hidden = false;
    button.setAttribute('aria-pressed', String(active));
    button.title = `${active ? 'Bỏ lưu' : 'Lưu'} ${button.dataset.favoriteName}`;
    const label = button.querySelector('[data-favorite-label]');
    if (label) label.textContent = active ? 'Đã lưu' : 'Lưu máy';
  }
}
