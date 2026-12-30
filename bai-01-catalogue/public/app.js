(() => {
  const CART = 'ke-may-hoi-gia';
  const COMPARE = 'ke-may-so-sanh';
  const MAX = 3;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = (v) => `${v.toLocaleString('vi-VN')} đ`;
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };

  const read = (key, ok, empty) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return ok(v) ? v : empty; } catch (e) { return empty; }
  };
  const write = (key, v) => {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) {
      toast('Trình duyệt đang chặn lưu dữ liệu nên chưa lưu được.');
      return false;
    }
  };
  const cart = () => read(CART, (v) => v && typeof v === 'object' && !Array.isArray(v), {});
  const picks = () => read(COMPARE, Array.isArray, []);

  // Thông báo ngắn, có thể kèm một nút (ví dụ Hoàn tác)
  let timer;
  function toast(text, action, run) {
    const box = $('[data-toast]');
    clearTimeout(timer);
    box.replaceChildren(el('span', { textContent: text }));
    if (action) {
      box.append(typeof run === 'string'
        ? el('a', { textContent: action, href: run })
        : el('button', { textContent: action, onclick: () => { run(); box.classList.remove('show'); } }));
    }
    box.classList.add('show');
    timer = setTimeout(() => { box.classList.remove('show'); box.replaceChildren(); }, 6000);
  }

  function press(btn, on) {
    if (!btn.dataset.off) btn.dataset.off = btn.textContent;
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? btn.dataset.on : btn.dataset.off;
  }

  function sync() {
    const c = cart(), p = picks();
    const total = Object.values(c).reduce((a, b) => a + (Number(b) || 0), 0);
    const badge = $('[data-count]');
    badge.textContent = total;
    badge.hidden = !total;
    $$('[data-add]').forEach((b) => press(b, c[b.dataset.add] > 0));
    $$('[data-compare]').forEach((b) => press(b, p.some((x) => x.slug === b.dataset.compare)));

    const tray = $('[data-tray]');
    tray.hidden = !p.length || Boolean($('[data-compare-page], [data-list]'));
    document.body.classList.toggle('has-tray', !tray.hidden);
    $('[data-tray-items]').replaceChildren(...p.map((x) => el('li', {},
      el('img', { src: x.image, alt: '' }), el('span', { textContent: x.name }))));
    const go = $('[data-tray-go]');
    go.href = `/so-sanh?sp=${p.map((x) => encodeURIComponent(x.slug)).join(',')}`;
    go.textContent = p.length > 1 ? `So sánh ${p.length} máy` : 'Chọn thêm 1 máy';
    go.classList.toggle('off', p.length < 2);
    go.setAttribute('aria-disabled', p.length < 2);
  }

  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const c = cart(), code = add.dataset.add, old = c[code];
      if (old > 0) delete c[code]; else c[code] = 1;
      if (!write(CART, c)) return;
      sync();
      if (old > 0) toast(`Đã bỏ ${add.dataset.name}.`, 'Hoàn tác', () => { write(CART, { ...cart(), [code]: old }); sync(); });
      else toast(`Đã thêm ${add.dataset.name}.`, 'Xem danh sách', '/danh-sach');
      return;
    }
    const cmp = e.target.closest('[data-compare]');
    if (cmp) {
      const d = cmp.dataset;
      let p = picks();
      if (p.some((x) => x.slug === d.compare)) p = p.filter((x) => x.slug !== d.compare);
      else if (p.length && p[0].kind !== d.kind) return toast('Chỉ so sánh được các máy cùng loại.', 'Chọn lại từ đầu', () => { write(COMPARE, [pick(d)]); sync(); });
      else if (p.length >= MAX) return toast(`So sánh tối đa ${MAX} máy. Bỏ bớt một máy để chọn máy này.`);
      else p.push(pick(d));
      if (write(COMPARE, p)) sync();
      return;
    }
    if (e.target.closest('[data-tray-clear]')) { write(COMPARE, []); sync(); return; }
    const off = e.target.closest('[data-tray-go].off');
    if (off) { e.preventDefault(); toast('Chọn thêm một máy cùng loại để so sánh.'); }
  });
  const pick = (d) => ({ slug: d.compare, name: d.name, image: d.image, kind: d.kind });

  // Trang so sánh: giữ lựa chọn khớp với đường dẫn
  const page = $('[data-compare-page]');
  if (page) {
    const slugs = page.dataset.comparePage.split(',');
    const now = picks();
    if (now.length) write(COMPARE, now.filter((x) => slugs.includes(x.slug)));
    const diff = $('[data-diff]');
    if (diff) diff.addEventListener('change', () => page.classList.toggle('only-diff', diff.checked));
  }

  const sort = $('[data-autosubmit]');
  if (sort) sort.addEventListener('change', () => sort.form.submit());

  const toggle = $('[data-filters]');
  if (toggle) toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open);
    toggle.parentElement.classList.toggle('open', open);
  });

  // Máy nổi bật: bấm ảnh nhỏ để đổi máy và màu nền
  const hero = $('[data-hero]');
  if (hero) $$('[data-pick]', hero).forEach((b, i, all) => b.addEventListener('click', () => {
    hero.style.setProperty('--field', b.dataset.field);
    hero.style.setProperty('--on', b.dataset.onColor);
    all.forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('[data-slide]', hero).forEach((s, k) => { s.hidden = k !== i; });
  }));

  sync();
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);

  const box = $('[data-list]');
  if (!box) return;
  fetch('/api/san-pham').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(start)
    .catch(() => toast('Chưa tải được sản phẩm. Hãy tải lại trang.'));

  function start(products) {
    const lines = () => {
      const c = cart();
      return products.filter((p) => c[p.code] > 0).map((p) => ({ ...p, qty: Number(c[p.code]) }));
    };
    const sum = (ls) => ls.reduce((a, l) => a + l.price * l.qty, 0);
    const asText = () => {
      const ls = lines();
      return ls.map((l) => `${l.code} ${l.name}: ${l.qty} x ${money(l.price)}`).concat(`Tạm tính: ${money(sum(ls))}`).join('\n');
    };
    const set = (code, qty) => {
      const c = cart();
      if (qty > 0) c[code] = qty; else delete c[code];
      write(CART, c);
      sync();
    };
    function totals() {
      const ls = lines();
      $('[data-empty]').hidden = ls.length > 0;
      $('[data-filled]').hidden = !ls.length;
      $('[data-qty]').textContent = `${ls.reduce((a, l) => a + l.qty, 0)} chiếc, ${ls.length} sản phẩm`;
      $('[data-total]').textContent = money(sum(ls));
      $('[data-mail]').href = `mailto:${box.dataset.email}?subject=${encodeURIComponent('Hỏi giá sản phẩm')}&body=${encodeURIComponent(asText())}`;
    }
    function row(l) {
      const total = el('strong', { textContent: money(l.price * l.qty) });
      const qty = el('input', { type: 'number', min: 1, max: 999, value: l.qty });
      qty.setAttribute('aria-label', `Số lượng ${l.name}`);
      const change = (v) => {
        l.qty = Math.min(999, Math.max(1, Math.round(Number(v)) || 1));
        qty.value = l.qty;
        total.textContent = money(l.price * l.qty);
        set(l.code, l.qty);
        totals();
      };
      qty.addEventListener('change', () => change(qty.value));
      const step = (text, by, label) => {
        const b = el('button', { textContent: text, onclick: () => change(l.qty + by) });
        b.setAttribute('aria-label', `${label} ${l.name}`);
        return b;
      };
      const del = el('button', { className: 'link', textContent: 'Xóa', onclick: () => {
        const old = l.qty;
        set(l.code, 0);
        render();
        toast(`Đã xóa ${l.name}.`, 'Hoàn tác', () => { set(l.code, old); render(); });
      } });
      del.setAttribute('aria-label', `Xóa ${l.name}`);
      return el('li', {},
        el('a', { className: 'thumb', href: `/san-pham/${l.slug}`, tabIndex: -1 }, el('img', { src: l.image, alt: '' })),
        el('div', { className: 'row-name' }, el('a', { href: `/san-pham/${l.slug}`, textContent: l.name }),
          el('span', { textContent: money(l.price) + (l.inStock ? '' : ', tạm hết hàng') })),
        el('div', { className: 'stepper' }, step('−', -1, 'Bớt'), qty, step('+', 1, 'Thêm')),
        total, del);
    }
    function render() {
      $('[data-rows]').replaceChildren(...lines().map(row));
      totals();
    }
    $('[data-copy]').addEventListener('click', () => {
      Promise.resolve().then(() => navigator.clipboard.writeText(asText()))
        .then(() => toast('Đã sao chép danh sách.'), () => toast('Trình duyệt không cho sao chép. Hãy dùng nút gửi email.'));
    });
    render();
  }
})();
