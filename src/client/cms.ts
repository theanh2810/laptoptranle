import { imagePath } from '../lib/paths';
import {
  formatPrice, imageExtension, matchesProductSearch, MAX_IMAGE_BYTES, MAX_IMAGES, normalizeSearch, status, validateProduct, type Laptop,
} from '../lib/product';
import { GitHub, type Change, type PublishedLaptop, type Pull } from '../lib/github';
import { badge, button, byId, element, link } from './dom';

const pane = byId('cms-pane');
const connection = byId('cms-connection');
const connectForm = byId<HTMLFormElement>('cms-connect-form');
const token = byId<HTMLInputElement>('cms-token');
const authStatus = byId('cms-auth-status');
const workspace = byId('cms-workspace');
const account = byId('cms-account');
const workspaceStatus = byId('cms-workspace-status');
const updates = byId<HTMLUListElement>('cms-updates');
const search = byId<HTMLInputElement>('cms-search');
const list = byId('cms-products');
const editor = byId('cms-editor');
const form = byId<HTMLFormElement>('cms-product-form');
const editorStatus = byId('cms-editor-status');
const save = byId<HTMLButtonElement>('cms-save');
const cancel = byId<HTMLButtonElement>('cms-cancel');
const add = byId<HTMLButtonElement>('cms-add');
const refresh = byId<HTMLButtonElement>('cms-refresh');
const upload = byId<HTMLInputElement>('cms-upload');
const drop = byId('cms-drop');
const photos = byId('cms-images');
const imageError = byId('error-images');
const confirmation = byId<HTMLDialogElement>('cms-delete');
const inventory = byId('editor-inventory');

type ImageDraft = { name: string; url: string; file?: File };
type Editor = { id: string; operationId: string; original?: PublishedLaptop; images: ImageDraft[] };

let github: GitHub | undefined;
let connecting: GitHub | undefined;
let products: PublishedLaptop[] = [];
let draft: Editor | undefined;
let toDelete: PublishedLaptop | undefined;
let working = false;
let readingImages = false;
let dragging: HTMLElement | undefined;
const deleteOperations = new Map<string, string>();
const monitored = new Set<number>();
const managedRows = new Map<number, { row: HTMLLIElement; state: HTMLElement; resume: HTMLButtonElement; external: HTMLAnchorElement }>();

const optionalNumbers = ['originalPrice', 'batteryHours', 'weightKg', 'screenInches', 'warrantyMonths', 'batteryHealthPercent'];
const requiredNumbers = ['price', 'stock', 'ramGb', 'storageGb'];
const optionalStrings = ['description', 'resolution', 'gpu', 'ports', 'os', 'modelCode', 'condition', 'conditionNotes'];
const requiredStrings = ['name', 'brand', 'cpu', 'storageType', 'screen'];
const controls = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]')];

function field(name: string) {
  const control = form.elements.namedItem(name);
  if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) {
    throw new Error('Không tìm thấy trường ' + name);
  }
  return control;
}

function message(error: unknown) {
  return error instanceof Error && error.name !== 'AbortError'
    ? error.message
    : 'Không thể hoàn tất thao tác. Vui lòng thử lại.';
}

function enableEditor() {
  const blocked = working || readingImages;
  save.disabled = blocked;
  cancel.disabled = blocked;
  add.disabled = blocked;
  upload.disabled = blocked;
  for (const control of controls) control.disabled = working;
  for (const action of photos.querySelectorAll('button')) action.disabled = blocked || action.hasAttribute('data-edge');
}

function setError(name: string, error: string) {
  const text = document.getElementById('error-' + name);
  if (text) text.textContent = error;
  const control = name === 'useCases' ? document.getElementById('edit-useCases') : form.elements.namedItem(name);
  if (control instanceof HTMLElement) {
    if (error) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  }
}

function clearEditor() {
  for (const item of draft?.images || []) if (item.file) URL.revokeObjectURL(item.url);
  draft = undefined;
  editor.hidden = true;
  form.reset();
  for (const control of controls) setError(control.name, '');
  photos.replaceChildren();
  imageError.textContent = '';
  editorStatus.textContent = '';
}

function edit(original?: PublishedLaptop) {
  if (working || readingImages) return;
  clearEditor();
  const current = original?.product;
  draft = {
    id: current?.id ?? crypto.randomUUID(),
    operationId: crypto.randomUUID(),
    original,
    images: current?.images.map((name) => ({ name, url: imagePath(name) })) || [],
  };
  byId('editor-title').textContent = current ? 'Sửa laptop' : 'Thêm laptop';
  for (const control of controls) {
    const value = current?.[control.name as keyof Laptop];
    if (control instanceof HTMLInputElement && control.type === 'checkbox') {
      control.checked = Array.isArray(value) ? value.some((item) => item === control.value) : value === true;
    }
    else control.value = value === undefined ? '' : String(value);
  }
  if (!current) field('stock').value = '0';
  editor.hidden = false;
  renderPhotos();
  updateInventory();
  field('name').focus();
}

function readProduct(current: Editor) {
  const now = new Date().toISOString();
  const result: Record<string, unknown> = {
    id: current.id, createdAt: current.original?.product.createdAt ?? now, updatedAt: now,
    images: current.images.map((item) => item.name), discontinued: (field('discontinued') as HTMLInputElement).checked,
  };
  for (const name of requiredStrings) result[name] = field(name).value.trim();
  for (const name of requiredNumbers) result[name] = field(name).value === '' ? undefined : Number(field(name).value);
  for (const name of optionalStrings) if (field(name).value.trim()) result[name] = field(name).value.trim();
  for (const name of optionalNumbers) if (field(name).value !== '') result[name] = Number(field(name).value);
  const useCases = [...form.querySelectorAll<HTMLInputElement>('input[name="useCases"]:checked')].map((input) => input.value);
  if (useCases.length) result.useCases = useCases;
  return result;
}

function updateInventory() {
  if (!draft) return;
  const values = readProduct(draft);
  inventory.textContent = values.stock === undefined ? '' : 'Trạng thái: ' + status(values as unknown as Laptop).label;
}

function reorder(from: number, to: number) {
  if (!draft || working || from === to) return;
  const [item] = draft.images.splice(from, 1);
  draft.images.splice(to, 0, item);
  renderPhotos();
}

function renderPhotos() {
  const images = draft?.images || [];
  photos.replaceChildren(...images.map((item, index) => {
    const entry = element('li', '', 'image-entry');
    entry.draggable = !working;
    entry.dataset.index = String(index);
    const image = element('img');
    image.src = item.url;
    image.alt = 'Ảnh sản phẩm ' + (index + 1);
    entry.append(image, element('span', index === 0 ? 'Ảnh đại diện' : 'Ảnh ' + (index + 1)));
    const actions = element('div', '', 'image-actions');
    const up = button('Lên', 'button ghost');
    const down = button('Xuống', 'button ghost');
    const remove = button('Bỏ ảnh', 'button ghost');
    up.toggleAttribute('data-edge', index === 0);
    down.toggleAttribute('data-edge', index === images.length - 1);
    up.addEventListener('click', () => {
      reorder(index, index - 1);
      photos.querySelector<HTMLElement>(`[data-index="${index - 1}"] button:not(:disabled)`)?.focus();
    });
    down.addEventListener('click', () => {
      reorder(index, index + 1);
      photos.querySelector<HTMLElement>(`[data-index="${index + 1}"] button:not(:disabled)`)?.focus();
    });
    remove.addEventListener('click', () => {
      if (item.file) URL.revokeObjectURL(item.url);
      images.splice(index, 1);
      renderPhotos();
      upload.focus();
    });
    actions.append(up, down, remove);
    entry.append(actions);
    return entry;
  }));
  enableEditor();
}

function renderProducts() {
  const query = normalizeSearch(search.value);
  const items = products.filter(({ product }) => matchesProductSearch(product, query));
  if (!items.length) {
    list.replaceChildren(element('p', products.length ? 'Không tìm thấy laptop phù hợp.' : 'Chưa có sản phẩm nào.', 'muted'));
    return;
  }
  const rows = items.map((item) => {
    const { product } = item;
    const entry = element('li', '', 'cms-product');
    const info = element('div');
    info.append(element('strong', product.name), element('p', [product.brand, product.modelCode, formatPrice(product.price)].filter(Boolean).join(' · '), 'muted'));
    const actions = element('div', '', 'cms-row-actions');
    const editButton = button('Sửa');
    const deleteButton = button('Xóa', 'button ghost text-danger');
    editButton.disabled = deleteButton.disabled = working || readingImages;
    editButton.addEventListener('click', () => edit(item));
    deleteButton.addEventListener('click', () => {
      if (working || readingImages) return;
      toDelete = item;
      confirmation.returnValue = 'cancel';
      byId('cms-delete-text').textContent = 'Bạn có chắc muốn xóa laptop “' + product.name + '”?';
      confirmation.showModal();
    });
    actions.append(editButton, deleteButton);
    entry.append(info, badge(product), actions);
    return entry;
  });
  const result = element('ul', '', 'cms-product-list');
  result.append(...rows);
  list.replaceChildren(result);
}

function updateRow(pull: Pull) {
  const found = managedRows.get(pull.number);
  if (found) return found;
  const client = github;
  const row = element('li');
  const label = element('strong', pull.title);
  const state = element('p', pull.merged_at ? 'Kiểm tra xuất bản' : 'Đang kiểm tra', 'update-state muted');
  const resume = button('Tiếp tục');
  const external = link('Xem trên GitHub', 'https://github.com/' + client?.repo + '/pull/' + pull.number);
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  const body = element('div');
  body.append(label, state);
  const actions = element('div', '', 'update-actions');
  actions.append(resume, external);
  row.append(body, actions);
  updates.prepend(row);
  const entry = { row, state, resume, external };
  managedRows.set(pull.number, entry);
  resume.addEventListener('click', () => { if (client) void monitor(client, pull.number); });
  return entry;
}

async function refreshWorkspace(client: GitHub) {
  refresh.disabled = true;
  try {
    const [next, pulls] = await Promise.all([client.listProducts(), client.listUpdates()]);
    if (github !== client) return;
    products = next;
    renderProducts();
    for (const pull of pulls.reverse()) updateRow(pull);
    if (!managedRows.size) workspaceStatus.textContent = 'Chưa có cập nhật xuất bản.';
  } finally {
    if (github === client) refresh.disabled = false;
  }
}

connectForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (connecting || github || !token.value.trim()) return;
  const connectButton = connectForm.querySelector<HTMLButtonElement>('button')!;
  token.disabled = connectButton.disabled = true;
  authStatus.textContent = 'Đang kiểm tra kết nối…';
  try {
    if (!window.isSecureContext) throw new Error('Hãy mở website qua HTTPS trước khi kết nối GitHub.');
    const client = new GitHub(pane.dataset.repo || '', pane.dataset.branch || 'main', token.value.trim());
    connecting = client;
    token.value = '';
    const user = await client.connect();
    github = client;
    account.textContent = 'Đã kết nối GitHub · ' + user;
    connection.hidden = true;
    workspace.hidden = false;
    authStatus.textContent = '';
    workspaceStatus.textContent = 'Đang tải danh sách…';
    try {
      await refreshWorkspace(client);
      if (github === client && managedRows.size) workspaceStatus.textContent = '';
    } catch (error) {
      if (github === client) workspaceStatus.textContent = message(error);
    }
  } catch (error) {
    connecting?.disconnect();
    authStatus.textContent = message(error);
  } finally {
    connecting = undefined;
    token.value = '';
    token.disabled = connectButton.disabled = false;
  }
});

byId('cms-disconnect').addEventListener('click', () => {
  github?.disconnect();
  github = undefined;
  clearEditor();
  monitored.clear();
  managedRows.clear();
  deleteOperations.clear();
  products = [];
  toDelete = undefined;
  working = readingImages = false;
  updates.replaceChildren();
  workspace.hidden = true;
  connection.hidden = false;
  refresh.disabled = false;
  enableEditor();
  token.focus();
});

refresh.addEventListener('click', () => {
  if (!github) return;
  const client = github;
  workspaceStatus.textContent = '';
  void refreshWorkspace(client).catch((error) => {
    if (github === client) workspaceStatus.textContent = message(error);
  });
});
search.addEventListener('input', renderProducts);
add.addEventListener('click', () => edit());
cancel.addEventListener('click', () => { clearEditor(); add.focus(); });
form.addEventListener('focusout', (event) => {
  const control = event.target;
  if (draft && control instanceof HTMLElement && 'name' in control && typeof control.name === 'string') {
    const errors = validateProduct(readProduct(draft));
    setError(control.name, errors[control.name] || '');
    if (control.name === 'price') setError('originalPrice', errors.originalPrice || '');
  }
});
form.addEventListener('input', updateInventory);

async function addFiles(files: File[]) {
  const current = draft;
  if (!current || readingImages || working || !files.length) return;
  imageError.textContent = '';
  if (current.images.length + files.length > MAX_IMAGES) {
    imageError.textContent = 'Chỉ được dùng tối đa 5 ảnh.';
    return;
  }
  readingImages = true;
  enableEditor();
  renderProducts();
  const newImages: ImageDraft[] = [];
  try {
    for (const file of files) {
      if (file.size > MAX_IMAGE_BYTES) throw new Error(file.name + ' vượt quá 5 MB.');
      const extension = imageExtension(new Uint8Array(await file.slice(0, 32).arrayBuffer()));
      if (!extension) throw new Error(file.name + ' phải là ảnh JPG, PNG hoặc WebP.');
      const url = URL.createObjectURL(file);
      const name = current.id + '-' + crypto.randomUUID() + '.' + extension;
      newImages.push({ name, url, file });
      const image = new Image();
      image.src = url;
      try { await image.decode(); } catch { throw new Error('Không đọc được ảnh ' + file.name + '.'); }
    }
    if (draft === current) current.images.push(...newImages);
    else for (const image of newImages) URL.revokeObjectURL(image.url);
  } catch (error) {
    for (const image of newImages) URL.revokeObjectURL(image.url);
    if (draft === current) imageError.textContent = message(error);
  } finally {
    if (draft === current || !draft) {
      readingImages = false;
      upload.value = '';
      renderPhotos();
      renderProducts();
    }
  }
}

upload.addEventListener('change', () => void addFiles([...upload.files || []]));
drop.addEventListener('dragover', (event) => {
  event.preventDefault();
  drop.classList.add('drag-over');
});
drop.addEventListener('dragleave', () => drop.classList.remove('drag-over'));
drop.addEventListener('drop', (event) => {
  event.preventDefault();
  drop.classList.remove('drag-over');
  void addFiles([...event.dataTransfer?.files || []]);
});
photos.addEventListener('dragstart', (event) => {
  dragging = (event.target as HTMLElement).closest<HTMLElement>('[data-index]') ?? undefined;
  if (dragging) event.dataTransfer?.setData('text/plain', dragging.dataset.index || '');
});
photos.addEventListener('dragover', (event) => { if (dragging) event.preventDefault(); });
photos.addEventListener('drop', (event) => {
  event.preventDefault();
  const target = (event.target as HTMLElement).closest<HTMLElement>('[data-index]');
  if (dragging && target) reorder(Number(dragging.dataset.index), Number(target.dataset.index));
  dragging = undefined;
});
photos.addEventListener('dragend', () => { dragging = undefined; });

const pause = (seconds: number) => new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000));

async function monitor(client: GitHub, number: number) {
  if (monitored.has(number) || github !== client) return;
  const entry = managedRows.get(number);
  if (!entry) return;
  monitored.add(number);
  entry.resume.disabled = true;
  try {
    let pull = await client.getPull(number);
    if (!pull.merged_at) {
      entry.state.textContent = 'Đang kiểm tra';
      for (let attempt = 0; ; attempt++) {
        if (github !== client) return;
        const check = await client.check(pull);
        if (check?.conclusion === 'success') break;
        if (check?.status === 'completed') throw new Error('Kiểm tra không thành công. Xem chi tiết trên GitHub.');
        if (attempt >= 39) throw new Error('GitHub vẫn đang kiểm tra. Có thể tiếp tục theo dõi sau.');
        await pause(5);
        const current = await client.getPull(number);
        if (current.merged_at) { pull = current; break; }
        if (current.head.sha !== pull.head.sha) throw new Error('Nhánh đã đổi trong khi kiểm tra. Hãy tiếp tục để kiểm tra bản mới.');
      }
      if (!pull.merged_at) {
        await client.assertUnchanged(pull);
        const merged = await client.merge(pull);
        if (!merged.merged) throw new Error('GitHub chưa thể merge cập nhật này.');
        pull = { ...pull, merged_at: new Date().toISOString(), merge_commit_sha: merged.sha };
      }
      await refreshWorkspace(client).catch(() => { /* Trạng thái deploy độc lập với việc tải lại danh mục. */ });
    }
    const sha = pull.merge_commit_sha;
    if (!sha) throw new Error('Chưa đọc được mã commit đã merge. Hãy tiếp tục sau.');
    entry.state.textContent = 'Đang xuất bản';
    for (let attempt = 0; ; attempt++) {
      if (github !== client) return;
      const run = await client.deployment(sha);
      if (run?.conclusion === 'success') {
        entry.state.textContent = 'Đã xuất bản';
        entry.resume.hidden = true;
        return;
      }
      if (run?.status === 'completed' && run.conclusion !== 'cancelled') throw new Error('Xuất bản thất bại. Bản đã xuất bản vẫn hoạt động.');
      if (attempt >= 39) throw new Error('Chưa xác nhận xuất bản. Có thể tiếp tục theo dõi sau.');
      await pause(5);
    }
  } catch (error) {
    if (github === client) entry.state.textContent = 'Cần xử lý · ' + message(error);
  } finally {
    if (github === client) {
      monitored.delete(number);
      entry.resume.disabled = false;
    }
  }
}

async function send(change: Change, location: HTMLElement) {
  const client = github;
  if (!client || working || readingImages) return;
  working = true;
  enableEditor();
  renderProducts();
  location.textContent = 'Đang gửi…';
  try {
    const pull = await client.send(change);
    if (github !== client) return;
    const entry = updateRow(pull);
    location.textContent = '';
    if (change.product) clearEditor();
    else deleteOperations.delete(change.id);
    entry.row.scrollIntoView({ block: 'nearest' });
    void monitor(client, pull.number);
  } catch (error) {
    if (github === client) location.textContent = 'Cần xử lý · ' + message(error);
  } finally {
    if (github === client) {
      working = false;
      enableEditor();
      renderProducts();
    }
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!draft) return;
  const data = readProduct(draft);
  const errors = validateProduct(data);
  for (const control of controls) setError(control.name, errors[control.name] || '');
  if (Object.keys(errors).length) {
    if (errors.images) imageError.textContent = errors.images;
    editorStatus.textContent = 'Kiểm tra các trường được đánh dấu.';
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  const uploads = new Map(draft.images.flatMap((item) => item.file ? [[item.name, item.file]] as const : []));
  void send({ id: draft.id, operationId: draft.operationId, original: draft.original, product: data as unknown as Laptop, uploads }, editorStatus);
});

confirmation.addEventListener('close', () => {
  if (confirmation.returnValue !== 'delete' || !toDelete) { toDelete = undefined; return; }
  const original = toDelete;
  toDelete = undefined;
  const id = original.product.id;
  const operationId = deleteOperations.get(id) ?? crypto.randomUUID();
  deleteOperations.set(id, operationId);
  void send({ id, operationId, original, uploads: new Map() }, workspaceStatus);
});
