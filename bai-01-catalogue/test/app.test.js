const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const app = require('../app');
const { items, parse, list, filters, compare } = require('../lib/catalog');

// Mỗi lần gọi mở một cổng riêng rồi đóng ngay, nên chạy được trên cả Node 16
const get = (path) => new Promise((ok, fail) => {
  const server = app.listen(0, () => {
    http.get({ port: server.address().port, path, agent: false }, (res) => {
      let body = '';
      res.setEncoding('utf8').on('data', (c) => { body += c; }).on('end', () => server.close(() => ok({ status: res.statusCode, body })));
    }).on('error', (err) => server.close(() => fail(err)));
  });
});
const cards = (html) => (html.match(/class="card"/g) || []).length;

test('trang chủ và phân trang', async () => {
  assert.equal(cards((await get('/')).body), 12);
  assert.equal(cards((await get('/?trang=3')).body), items.length - 24);
  assert.equal((await get('/?trang=999')).status, 200);
});
test('tìm không dấu', async () => {
  const { body } = await get('/?q=dien+thoai+iphone+13');
  assert.match(body, /san-pham\/iphone-13-pro/);
});
test('lọc kết hợp và sắp xếp', async () => {
  assert.equal(cards((await get('/?loai=dien-thoai&hang=samsung')).body), 3);
  const { body } = await get('/?sap=gia-tang');
  assert.ok(body.indexOf('san-pham/bo-sac-iphone') < body.indexOf('san-pham/op-silicone-iphone-12'));
});
test('lọc theo khoảng giá, số đếm khớp kết quả', async () => {
  const f = parse({ gia: '5-10', loai: 'dien-thoai' });
  const found = list(f);
  assert.ok(found.total > 0 && found.items.every((p) => p.price >= 5e6 && p.price < 10e6));
  for (const g of filters(parse({}))) for (const o of g.options) assert.equal(list(parse({ [g.key]: o.id })).total, o.count, o.name);
});
test('so sánh máy', async () => {
  const c = compare(['iphone-x', 'realme-c35', 'iphone-x', 'khong-co', 'macbook-pro-14-inch', 'vivo-s1', 'vivo-v9']);
  assert.deepEqual(c.list.map((p) => p.slug), ['iphone-x', 'realme-c35', 'vivo-s1']);
  const row = (name) => c.groups.flatMap((g) => g.rows).find((r) => r.name === name);
  assert.deepEqual(row('Dung lượng pin').tags, ['', 'Lớn nhất', '']);
  assert.deepEqual(row('Trọng lượng').tags, ['Nhẹ nhất', '', '']);
  for (const q of ['', '?sp=iphone-x', '?sp=iphone-x,vivo-s1', '?sp=x,y', '?sp[]=a']) assert.equal((await get('/so-sanh' + q)).status, 200);
});
test('mọi trang sản phẩm đều mở được', async () => {
  for (const p of items) {
    const { status, body } = await get(`/san-pham/${p.slug}`);
    assert.equal(status, 200);
    assert.doesNotMatch(body, /NaN|undefined/);
  }
});
test('mọi điện thoại đều có đủ bốn nhóm thông số', async () => {
  for (const p of items.filter((x) => x.category === 'dien-thoai')) {
    const { body } = await get(`/san-pham/${p.slug}`);
    for (const k of ['Độ phân giải', 'RAM', 'Bộ nhớ trong', 'Camera sau', 'Camera trước', 'Dung lượng pin', 'Trọng lượng']) assert.ok(body.includes(`<dt>${k}</dt>`), `${p.name}: ${k}`);
  }
});
test('ảnh của mọi sản phẩm đều có trên máy', () => {
  for (const p of items) assert.ok(fs.existsSync(path.join(__dirname, '../public', p.image)), p.image);
});
test('404, tham số lạ và chống chèn HTML', async () => {
  assert.equal((await get('/san-pham/khong-co')).status, 404);
  assert.equal((await get('/?q[]=a&sap=constructor&loai=x')).status, 200);
  assert.doesNotMatch((await get('/?q=%3Cscript%3Ealert(1)')).body, /<script>alert/);
});
