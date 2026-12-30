const store = require('../data/store.json');
const products = require('../data/products.json');

const PER_PAGE = 12;
const MAX_COMPARE = 3;
const SORTS = {
  '': 'Thứ tự catalogue',
  'gia-tang': 'Giá thấp đến cao',
  'gia-giam': 'Giá cao đến thấp',
  ten: 'Tên A–Z'
};

const PRICES = {
  'duoi-5': { name: 'Dưới 5 triệu', min: 0, max: 5e6 },
  '5-10': { name: '5 đến 10 triệu', min: 5e6, max: 10e6 },
  '10-20': { name: '10 đến 20 triệu', min: 10e6, max: 20e6 },
  'tren-20': { name: 'Trên 20 triệu', min: 20e6, max: Infinity }
};
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

// "Điện Thoại" -> "dien thoai", để khách gõ không dấu vẫn tìm được
const fold = (s) => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const text = (v) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
const byId = (list, id) => list.find((x) => x.id === id);

const items = products.map((p) => {
  const category = byId(store.categories, p.category);
  if (!category) throw new Error(`Sản phẩm ${p.code}: sai category`);
  return {
    ...p,
    categoryName: category.name,
    brandId: fold(p.brand),
    search: fold([p.name, p.code, p.brand, category.name, p.short, p.description || ''].join(' '))
  };
});

const brands = [...new Map(items.map((p) => [p.brandId, { id: p.brandId, name: p.brand }])).values()];
function parse(query) {
  const loai = text(query.loai);
  const hang = text(query.hang);
  const gia = text(query.gia);
  const sap = text(query.sap);
  return {
    q: text(query.q),
    loai: byId(store.categories, loai) ? loai : '',
    hang: byId(brands, hang) ? hang : '',
    gia: has(PRICES, gia) ? gia : '',
    sap: has(SORTS, sap) ? sap : '',
    trang: Math.max(1, parseInt(text(query.trang), 10) || 1)
  };
}

function match(f) {
  const words = fold(f.q).split(/\s+/).filter(Boolean);
  const price = PRICES[f.gia];
  return items.filter((p) =>
    (!f.loai || p.category === f.loai) &&
    (!f.hang || p.brandId === f.hang) &&
    (!price || (p.price >= price.min && p.price < price.max)) &&
    words.every((w) => p.search.includes(w)));
}

// Các nhóm lọc kèm số lượng. Lựa chọn không có hàng thì ẩn, để khách không bấm vào trang trống
function filters(f) {
  const group = (key, name, options) => ({
    key,
    name,
    options: options
      .map((o) => ({ ...o, count: match({ ...f, [key]: o.id }).length }))
      .filter((o) => o.count || o.id === f[key])
  });
  return [
    group('loai', 'Loại sản phẩm', store.categories),
    group('gia', 'Khoảng giá', Object.entries(PRICES).map(([id, p]) => ({ id, name: p.name }))),
    group('hang', 'Hãng', brands)
  ];
}

function list(f) {
  const found = match(f);

  if (f.sap === 'gia-tang') found.sort((a, b) => a.price - b.price);
  if (f.sap === 'gia-giam') found.sort((a, b) => b.price - a.price);
  if (f.sap === 'ten') found.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(f.trang, pages);
  return { total: found.length, pages, page, items: found.slice((page - 1) * PER_PAGE, page * PER_PAGE) };
}

// Tạo link giữ nguyên bộ lọc hiện tại, đổi vài giá trị
function url(f, change) {
  const next = { ...f, trang: 1, ...change };
  const qs = new URLSearchParams();
  for (const k of ['q', 'loai', 'hang', 'gia', 'sap']) if (next[k]) qs.set(k, next[k]);
  if (next.trang > 1) qs.set('trang', next.trang);
  const s = qs.toString();
  return s ? `/?${s}` : '/';
}

const find = (slug) => items.find((p) => p.slug === slug);
const related = (p) => items
  .filter((x) => x !== p && (x.category === p.category || x.brandId === p.brandId))
  .sort((a, b) => (b.category === p.category) - (a.category === p.category) || (b.brandId === p.brandId) - (a.brandId === p.brandId))
  .slice(0, 4);

// So sánh tối đa 3 máy cùng loại
const toNumber = (v) => {
  const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.'));
  return / kg$/.test(v) ? n * 1000 : n;
};
function compare(slugs) {
  const picked = [...new Set(slugs)].map(find).filter((p) => p && p.details);
  const list = picked.filter((p) => p.category === picked[0].category).slice(0, MAX_COMPARE);
  const best = (values, pick, label) => {
    if (list.length < 2 || values.some((v) => !v)) return [];
    const nums = values.map(toNumber);
    const top = pick(...nums);
    return nums.filter((n) => n === top).length === 1 ? nums.map((n) => (n === top ? label : '')) : [];
  };
  const groups = [];
  for (const p of list) {
    for (const [name, rows] of Object.entries(p.details)) {
      let g = groups.find((x) => x.name === name);
      if (!g) groups.push(g = { name, rows: [] });
      for (const key of Object.keys(rows)) if (!g.rows.some((x) => x.name === key)) g.rows.push({ name: key });
    }
  }
  for (const g of groups) {
    for (const row of g.rows) {
      row.values = list.map((p) => (p.details[g.name] || {})[row.name] || '');
      row.same = new Set(row.values).size === 1;
      row.tags = row.name === 'Dung lượng pin' ? best(row.values, Math.max, 'Lớn nhất')
        : row.name === 'Trọng lượng' ? best(row.values, Math.min, 'Nhẹ nhất') : [];
    }
  }
  const low = Math.min(...list.map((p) => p.price));
  const cheapest = list.length > 1 && list.filter((p) => p.price === low).length === 1 ? low : null;
  return { list, groups, cheapest, full: list.length >= MAX_COMPARE };
}

module.exports = { store, filters, compare, items, SORTS, parse, list, url, find, related };
