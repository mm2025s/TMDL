const path = require('path');
const express = require('express');
const catalog = require('./lib/catalog');

const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/fonts', express.static(path.join(path.dirname(require.resolve('@fontsource/be-vietnam-pro/package.json')), 'files'), { maxAge: '30d' }));

Object.assign(app.locals, {
  store: catalog.store,
  sorts: catalog.SORTS,
  f: null,
  url: catalog.url,
  money: (v) => `${v.toLocaleString('vi-VN')} đ`
});

// Các máy nổi bật ở đầu trang. field: màu nền, on: màu chữ
const FRONT = [
  { slug: 'iphone-13-pro', field: '#f4512c', on: '#1b1b1a' },
  { slug: 'oppo-k1', field: '#ffc53d', on: '#1b1b1a' },
  { slug: 'realme-c35', field: '#17493a', on: '#ffffff' },
  { slug: 'vivo-x21', field: '#f5cbd6', on: '#1b1b1a' },
  { slug: 'realme-x', field: '#b9ecd3', on: '#1b1b1a' }
];
const front = FRONT.map((x) => ({ ...x, p: catalog.find(x.slug) })).filter((x) => x.p);

// Ảnh đại diện cho từng loại sản phẩm
const TILES = { 'dien-thoai': 'vivo-s1', laptop: 'dell-xps-13-9300', 'may-tinh-bang': 'ipad-mini-2021', 'phu-kien': 'airpods-max' };
const tiles = catalog.store.categories.map((c) => ({
  ...c,
  image: (catalog.find(TILES[c.id]) || {}).image,
  count: catalog.items.filter((p) => p.category === c.id).length
}));

app.get('/', (req, res) => {
  const f = catalog.parse(req.query);
  const result = catalog.list(f);
  const home = !f.q && !f.loai && !f.hang && !f.gia && !f.sap && result.page === 1;
  res.render('index', { title: 'Catalogue', f, result, filters: catalog.filters(f), home, front, tiles });
});

app.get('/so-sanh', (req, res) => {
  const slugs = typeof req.query.sp === 'string' ? req.query.sp.slice(0, 300).split(',') : [];
  res.render('compare', { title: 'So sánh', c: catalog.compare(slugs) });
});

app.get('/san-pham/:slug', (req, res, next) => {
  const p = catalog.find(req.params.slug);
  if (!p) return next();
  res.render('product', { title: p.name, p, related: catalog.related(p) });
});

app.get('/danh-sach', (req, res) => res.render('list', { title: 'Danh sách hỏi giá' }));

app.get('/api/san-pham', (req, res) => {
  res.json(catalog.items.map(({ code, slug, name, price, inStock, image, short }) => ({ code, slug, name, price, inStock, image, short })));
});

app.use((req, res) => res.status(404).render('404', { title: 'Không tìm thấy trang' }));

module.exports = app;
