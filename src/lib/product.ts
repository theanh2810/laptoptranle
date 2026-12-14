export const BRANDS = ['Apple', 'Dell', 'Lenovo', 'HP', 'Asus', 'Acer', 'MSI', 'Samsung', 'Razer', 'LG', 'Khác'] as const;
export const RAM = [4, 8, 16, 32, 64] as const;
export const STORAGE_TYPES = ['SSD NVMe', 'SSD', 'HDD'] as const;
export const OPERATING_SYSTEMS = ['Windows 11', 'macOS', 'FreeDOS', 'Linux', 'Khác'] as const;
export const STATUSES = ['Còn hàng', 'Hết hàng', 'Ngừng kinh doanh'] as const;
export const CONDITIONS = ['Mới', 'Đã qua sử dụng', 'Trưng bày'] as const;
export interface PriceRange {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

export const PRICE_RANGES: readonly PriceRange[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'under-10', label: 'Dưới 10 triệu', max: 9_999_999 },
  { id: '10-to-15', label: '10–15 triệu', min: 10_000_000, max: 14_999_999 },
  { id: '15-to-20', label: '15–20 triệu', min: 15_000_000, max: 19_999_999 },
  { id: 'from-20', label: 'Từ 20 triệu', min: 20_000_000 },
];

export const USE_CASES = [
  { id: 'office', label: 'Học tập – Văn phòng' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'graphics', label: 'Đồ họa' },
  { id: 'lightweight', label: 'Mỏng nhẹ' },
] as const;
export const MAX_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5_000_000;
export const PRODUCT_DIR = 'data/laptops';
export const IMAGE_DIR = 'public/images/laptops';
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export interface Laptop {
  id: string;
  name: string;
  brand: typeof BRANDS[number];
  price: number;
  originalPrice?: number;
  cpu: string;
  ramGb: typeof RAM[number];
  storageGb: number;
  storageType: typeof STORAGE_TYPES[number];
  screen: string;
  stock: number;
  discontinued: boolean;
  images: string[];
  createdAt: string;
  updatedAt: string;
  description?: string;
  resolution?: string;
  gpu?: string;
  ports?: string;
  os?: typeof OPERATING_SYSTEMS[number];
  batteryHours?: number;
  weightKg?: number;
  modelCode?: string;
  warrantyMonths?: number;
  condition?: typeof CONDITIONS[number];
  conditionNotes?: string;
  batteryHealthPercent?: number;
  useCases?: (typeof USE_CASES[number]['id'])[];
  screenInches?: number;
}

const priceFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const numberFormatter = new Intl.NumberFormat('vi-VN');
export const formatPrice = (value: number) => priceFormatter.format(value);
export const formatScreenSize = (value: number) => numberFormatter.format(value) + ' inch';
export const formatWarranty = (months: number | undefined) =>
  months === undefined ? undefined : months === 0 ? 'Không bảo hành' : numberFormatter.format(months) + ' tháng';
export const normalizeSearch = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('vi').replace(/đ/g, 'd').trim();

export function matchesProductSearch(product: Laptop, query: string) {
  if (normalizeSearch(product.name).includes(query)) return true;
  if (!product.modelCode) return false;
  const modelCode = normalizeSearch(product.modelCode);
  const compact = (text: string) => text.replace(/[\s._-]+/g, '');
  const typedCode = compact(query);
  return modelCode.includes(query) || (typedCode.length > 0 && compact(modelCode).includes(typedCode));
}

export function status(product: Laptop) {
  if (product.discontinued) return { label: STATUSES[2], key: 'discontinued' };
  if (product.stock === 0) return { label: STATUSES[1], key: 'out' };
  return { label: STATUSES[0], key: 'in' };
}

export function getDeal({ price, originalPrice, stock, discontinued }: Laptop) {
  if (discontinued || !integer(stock, 1) || !integer(price, 1) || !integer(originalPrice, 1) || originalPrice <= price) return;
  const savings = originalPrice - price;
  const percent = Number(BigInt(savings) * 100n / BigInt(originalPrice));
  return { originalPrice, savings, percent };
}

export function imageExtension(bytes: Uint8Array) {
  const ascii = (offset: number, length: number) => String.fromCharCode(...bytes.subarray(offset, offset + length));
  if (bytes.length >= 8 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.length >= 24 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte) && ascii(12, 4) === 'IHDR') return 'png';
  if (bytes.length >= 16 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(ascii(12, 4))) return 'webp';
  return undefined;
}

const has = (options: readonly unknown[], value: unknown) => options.includes(value);
const integer = (value: unknown, minimum: number): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum;
const positive = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0;
const text = (value: unknown, limit = Infinity) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const timestamp = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19);
};

export function validateProduct(value: unknown, fileId?: string): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { product: 'Dữ liệu laptop phải là một đối tượng JSON.' };
  const p = value as Record<string, unknown>;
  const problems: Record<string, string> = {};
  function check(key: string, valid: boolean, message: string) {
    if (!valid) problems[key] = message;
  }
  check('id', typeof p.id === 'string' && UUID.test(p.id) && (!fileId || fileId === p.id), 'ID phải là UUID v4 và trùng tên tệp.');
  check('name', text(p.name, 200), 'Nhập tên laptop, tối đa 200 ký tự.');
  check('brand', has(BRANDS, p.brand), 'Chọn hãng trong danh sách.');
  check('price', integer(p.price, 1), 'Nhập giá VNĐ là số nguyên dương.');
  if (p.originalPrice !== undefined) {
    check('originalPrice', integer(p.originalPrice, 1) && (!integer(p.price, 1) || p.originalPrice > p.price),
      'Nhập giá trước ưu đãi là số nguyên VNĐ lớn hơn giá hiện tại.');
  }
  check('cpu', text(p.cpu), 'Nhập CPU.');
  check('ramGb', has(RAM, p.ramGb), 'Chọn dung lượng RAM.');
  check('storageGb', integer(p.storageGb, 1), 'Nhập dung lượng ổ cứng (GB) là số nguyên dương.');
  check('storageType', has(STORAGE_TYPES, p.storageType), 'Chọn loại ổ cứng.');
  check('screen', text(p.screen), 'Nhập thông số màn hình.');
  check('stock', integer(p.stock, 0), 'Nhập tồn kho là số nguyên từ 0 trở lên.');
  check('discontinued', typeof p.discontinued === 'boolean', 'Trạng thái ngừng kinh doanh phải là boolean.');
  check('images', Array.isArray(p.images) && p.images.length <= MAX_IMAGES && new Set(p.images).size === p.images.length && p.images.every((name) =>
    typeof name === 'string' && typeof p.id === 'string' && name.startsWith(p.id + '-') && /^[a-z0-9-]+\.(?:jpe?g|png|webp)$/.test(name)),
  'Chỉ dùng tối đa 5 tên ảnh JPG, PNG hoặc WebP đúng định dạng và không trùng.');
  check('createdAt', timestamp(p.createdAt), 'Ngày tạo phải dùng ISO 8601 UTC.');
  check('updatedAt', timestamp(p.updatedAt) && (!timestamp(p.createdAt) || Date.parse(String(p.updatedAt)) >= Date.parse(String(p.createdAt))), 'Ngày cập nhật phải dùng ISO 8601 UTC và không sớm hơn ngày tạo.');
  const optionalTextLimits = { description: 2000, modelCode: 80, conditionNotes: 600, resolution: Infinity, gpu: Infinity, ports: Infinity };
  for (const [field, limit] of Object.entries(optionalTextLimits)) {
    if (p[field] !== undefined) check(field, text(p[field], limit), Number.isFinite(limit) ? `Nhập văn bản hợp lệ (tối đa ${limit} ký tự).` : 'Nhập văn bản hợp lệ.');
  }
  for (const field of ['batteryHours', 'weightKg', 'screenInches']) {
    if (p[field] !== undefined) check(field, positive(p[field]), 'Nhập một số lớn hơn 0.');
  }
  if (p.os !== undefined) check('os', has(OPERATING_SYSTEMS, p.os), 'Chọn hệ điều hành trong danh sách.');
  if (p.warrantyMonths !== undefined) check('warrantyMonths', integer(p.warrantyMonths, 0), 'Nhập số tháng bảo hành là số nguyên từ 0 trở lên.');
  if (p.condition !== undefined) check('condition', has(CONDITIONS, p.condition), 'Chọn tình trạng máy trong danh sách.');
  const health = p.batteryHealthPercent;
  if (health !== undefined) check('batteryHealthPercent', typeof health === 'number' && integer(health, 0) && health <= 100, 'Nhập tình trạng pin từ 0 đến 100%.');
  const useCases = p.useCases;
  if (useCases !== undefined) check('useCases', Array.isArray(useCases) && new Set(useCases).size === useCases.length &&
    useCases.every((id) => USE_CASES.some((option) => option.id === id)), 'Chọn nhu cầu trong danh sách, mỗi nhu cầu một lần.');
  return problems;
}
