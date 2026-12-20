/* FARSHA storefront — cart + checkout, no dependencies */
(function () {
  'use strict';
  var KEY = 'farsha.cart.v1';
  var L = document.documentElement.lang === 'en' ? 'en' : 'ar';

  var T = {
    ar: {
      empty: 'السلة فاضية',
      add: 'ضيف للسلة',
      added: 'اتضاف للسلة',
      buy: 'اطلب على واتساب',
      qty: 'الكمية',
      size: 'المقاس',
      color: 'اللون',
      pick: 'اختار المقاس واللون',
      name: 'الاسم',
      phone: 'رقم الموبايل',
      city: 'المحافظة',
      addr: 'العنوان بالتفصيل',
      notes: 'ملاحظات (اختياري)',
      reqName: 'اكتب اسمك',
      reqPhone: 'اكتب رقم موبايل مصري صحيح، مثال 01012345678',
      reqAddr: 'اكتب العنوان بالتفصيل',
      reqCity: 'اكتب المحافظة',
      reqEmpty: 'السلة فاضية، ضيف منتج الأول.',
      subtotal: 'الإجمالي',
      shipping: 'الشحن',
      shipNote: 'يتحدد معاك على واتساب',
      cod: 'الدفع عند الاستلام',
      copy: 'انسخ الطلب',
      copied: 'اتنسخ',
      head: 'طلب جديد من فرشه',
      sendFail: 'مقدرناش نفتح واتساب. انسخ الطلب وابعته لنا.',
      unit: 'ج.م',
      items: 'إجمالي المنتجات',
      ship: 'الشحن',
      grand: 'الإجمالي الكلي',
      remove: 'شيل'
    },
    en: {
      empty: 'Your cart is empty',
      add: 'Add to cart',
      added: 'Added to cart',
      buy: 'Order on WhatsApp',
      qty: 'Quantity',
      size: 'Size',
      color: 'Colour',
      pick: 'Pick a size and colour',
      name: 'Name',
      phone: 'Mobile number',
      city: 'Governorate',
      addr: 'Full address',
      notes: 'Notes (optional)',
      reqName: 'Please enter your name',
      reqPhone: 'Enter a valid Egyptian mobile, e.g. 01012345678',
      reqAddr: 'Please enter your address',
      reqCity: 'Please enter your governorate',
      reqEmpty: 'Your cart is empty. Add an item first.',
      subtotal: 'Subtotal',
      shipping: 'Delivery',
      shipNote: 'agreed on WhatsApp',
      cod: 'Cash on delivery',
      copy: 'Copy order',
      copied: 'Copied',
      head: 'New FARSHA order',
      sendFail: 'Could not open WhatsApp. Copy the order and send it to us.',
      unit: 'EGP',
      items: 'Items total',
      ship: 'Delivery',
      grand: 'Grand total',
      remove: 'Remove'
    }
  }[L];

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    paintCount(items);
  }
  function money(n) {
    return new Intl.NumberFormat(L === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG', { maximumFractionDigits: 0 }).format(n) + ' ' + T.unit;
  }
  function paintCount(items) {
    items = items || read();
    var n = items.reduce(function (s, i) { return s + i.q; }, 0);
    document.querySelectorAll('[data-count]').forEach(function (el) {
      el.textContent = n;
      el.hidden = n === 0;
    });
  }
  function keyOf(i) { return i.id + '|' + i.s + '|' + i.c; }

  function add(item) {
    var items = read();
    var k = keyOf(item);
    var found = items.filter(function (i) { return keyOf(i) === k; })[0];
    if (found) { found.q += item.q; } else { items.push(item); }
    write(items);
  }
  function setQty(k, q) {
    var items = read();
    items = items.map(function (i) { return keyOf(i) === k ? Object.assign({}, i, { q: q }) : i; })
                 .filter(function (i) { return i.q > 0; });
    write(items);
    renderCart();
    renderSummary();
  }
  function remove(k) {
    write(read().filter(function (i) { return keyOf(i) !== k; }));
    renderCart();
    renderSummary();
  }
  function subtotal() {
    return read().reduce(function (s, i) { return s + i.p * i.q; }, 0);
  }

  /* ---------- product page ---------- */
  function initProduct() {
    var root = document.querySelector('[data-product]');
    if (!root) return;
    var state = { s: '', c: '', q: 1 };
    var sizeBtns = root.querySelectorAll('[data-size]');
    var swBtns = root.querySelectorAll('[data-swatch]');
    var out = root.querySelector('[data-qty-out]');

    sizeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.s = b.getAttribute('data-size');
        sizeBtns.forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        var v = root.querySelector('[data-size-val]');
        if (v) v.textContent = state.s;
      });
    });
    swBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.c = b.getAttribute('data-swatch');
        swBtns.forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        var v = root.querySelector('[data-color-val]');
        if (v) v.textContent = b.getAttribute('data-swatch-name') || state.c;
        var media = root.querySelector('[data-media]');
        var sw = b.getAttribute('data-swatch-hex');
        if (media && sw) media.style.setProperty('--swatch', sw);
      });
    });
    // defaults
    if (sizeBtns.length === 1) sizeBtns[0].click();
    if (swBtns.length) swBtns[0].click();

    root.querySelectorAll('[data-plus]').forEach(function (b) {
      b.addEventListener('click', function () { state.q = Math.min(20, state.q + 1); out.textContent = state.q; });
    });
    root.querySelectorAll('[data-minus]').forEach(function (b) {
      b.addEventListener('click', function () { state.q = Math.max(1, state.q - 1); out.textContent = state.q; });
    });

    var err = root.querySelector('[data-pick-err]');
    function item() {
      if (!state.s) { if (err) { err.hidden = false; } return null; }
      if (err) err.hidden = true;
      return {
        id: root.getAttribute('data-product'),
        n: root.getAttribute('data-name'),
        p: parseInt(root.getAttribute('data-price'), 10),
        s: state.s,
        c: state.c || '-',
        cn: (root.querySelector('[data-swatch][aria-checked="true"]') || {}).getAttribute
          ? root.querySelector('[data-swatch][aria-checked="true"]').getAttribute('data-swatch-name') : '',
        a: root.getAttribute('data-art'),
        sw: root.getAttribute('data-swatch-hex') || '',
        q: state.q
      };
    }
    var addBtn = root.querySelector('[data-add]');
    if (addBtn) addBtn.addEventListener('click', function () {
      var it = item();
      if (!it) return;
      add(it);
      addBtn.textContent = T.added + ' ✓';
      setTimeout(function () { addBtn.textContent = T.add; }, 1400);
    });
    var buyBtn = root.querySelector('[data-buy]');
    if (buyBtn) buyBtn.addEventListener('click', function () {
      var it = item();
      if (!it) return;
      add(it);
      location.href = (L === 'en' ? '/en' : '') + '/checkout/';
    });
  }

  /* ---------- cart page ---------- */
  function renderCart() {
    var host = document.querySelector('[data-cart-lines]');
    if (!host) return;
    var items = read();
    var empty = document.querySelector('[data-cart-empty]');
    var full = document.querySelector('[data-cart-full]');
    if (!items.length) {
      if (empty) empty.hidden = false;
      if (full) full.hidden = true;
      host.innerHTML = '';
      return;
    }
    if (empty) empty.hidden = true;
    if (full) full.hidden = false;
    host.innerHTML = items.map(function (i) {
      var k = keyOf(i).replace(/"/g, '&quot;');
      var meta = [i.s ? T.size + ' ' + i.s : '', i.cn || i.c || ''].filter(Boolean).join(' · ');
      return '<div class="line">' +
        '<div class="line-media"><svg aria-hidden="true"><use href="#g-' + i.a + '"/></svg></div>' +
        '<div><div class="line-name">' + i.n + '</div><div class="line-meta">' + meta + '</div>' +
        '<div class="line-actions"><span class="qty">' +
        '<button type="button" data-dec="' + k + '" aria-label="-">−</button>' +
        '<output>' + i.q + '</output>' +
        '<button type="button" data-inc="' + k + '" aria-label="+">+</button></span>' +
        '<button type="button" class="line-x" data-del="' + k + '">' + T.remove + '</button></div></div>' +
        '<div class="line-total">' + money(i.p * i.q) + '</div></div>';
    }).join('');
    host.querySelectorAll('[data-inc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-inc');
        var it = read().filter(function (i) { return keyOf(i) === k; })[0];
        if (it) setQty(k, it.q + 1);
      });
    });
    host.querySelectorAll('[data-dec]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-dec');
        var it = read().filter(function (i) { return keyOf(i) === k; })[0];
        if (it) setQty(k, it.q - 1);
      });
    });
    host.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { remove(b.getAttribute('data-del')); });
    });
  }

  function shipPrice() {
    var sel = document.querySelector('select[name="city"]');
    if (!sel) return 0;
    var o = sel.options[sel.selectedIndex];
    var p = o ? parseInt(o.getAttribute('data-gov-ship'), 10) : 0;
    return isNaN(p) ? 0 : p;
  }

  function renderSummary() {
    var sub = subtotal();
    var ship = shipPrice();
    document.querySelectorAll('[data-subtotal]').forEach(function (el) { el.textContent = money(sub); });
    document.querySelectorAll('[data-ship]').forEach(function (el) {
      el.textContent = ship ? money(ship) : '—';
    });
    document.querySelectorAll('[data-total]').forEach(function (el) {
      el.textContent = ship ? money(sub + ship) : '—';
    });
  }

  /* ---------- checkout ---------- */
  function orderText(f) {
    var items = read();
    var lines = items.map(function (i, n) {
      return (n + 1) + ') ' + i.n + ' — ' + (i.s || '-') + ' / ' + (i.cn || i.c || '-') + ' × ' + i.q + ' = ' + money(i.p * i.q);
    });
    var ar = [
      T.head,
      '──────────',
      T.name + ': ' + f.name,
      T.phone + ': ' + f.phone,
      T.city + ': ' + f.city,
      T.addr + ': ' + f.addr
    ];
    if (f.notes) ar.push(T.notes + ': ' + f.notes);
    ar.push('──────────', 'المنتجات:');
    ar = ar.concat(lines);
    var sub = subtotal(), ship = shipPrice();
    ar.push('──────────',
      T.items + ': ' + money(sub),
      T.ship + ' (' + f.city + '): ' + money(ship),
      T.grand + ': ' + money(sub + ship),
      T.cod);
    return ar.join('\n');
  }

  function initCheckout() {
    var form = document.querySelector('[data-checkout]');
    if (!form) return;
    var sel = form.querySelector('select[name="city"]');
    if (sel) sel.addEventListener('change', renderSummary);
    renderSummary();
    var wa = form.getAttribute('data-wa');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var get = function (n) { return (form.querySelector('[name="' + n + '"]') || {}).value || ''; };
      var f = { name: get('name').trim(), phone: get('phone').replace(/[^\d+]/g, ''), city: get('city').trim(), addr: get('addr').trim(), notes: get('notes').trim() };
      var bad = 0;
      function mark(n, ok, msg) {
        var field = form.querySelector('[name="' + n + '"]').closest('.field');
        field.classList.toggle('err', !ok);
        if (msg) { var m = field.querySelector('.msg'); if (m) m.textContent = msg; }
        if (!ok) bad++;
      }
      mark('name', f.name.length >= 2, T.reqName);
      mark('phone', /^(\+?20|0)?1[0125]\d{8}$/.test(f.phone), T.reqPhone);
      mark('city', f.city.length >= 1, T.reqCity);
      mark('addr', f.addr.length >= 6, T.reqAddr);
      if (!read().length) { alert(T.reqEmpty); return; }
      if (bad) { form.querySelector('.field.err input, .field.err textarea').focus(); return; }

      var text = orderText(f);
      var url = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text);
      try { sessionStorage.setItem('farsha.last', text); } catch (e) {}
      var w = window.open(url, '_blank');
      document.querySelector('[data-done]').hidden = false;
      var box = document.querySelector('[data-order-text]');
      if (box) box.textContent = text;
      if (!w) { /* popup blocked: the done screen carries the copy button */ }
      document.querySelector('[data-done]').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var text = (document.querySelector('[data-order-text]') || {}).textContent || '';
        if (navigator.clipboard) navigator.clipboard.writeText(text);
        b.textContent = T.copied;
        setTimeout(function () { b.textContent = T.copy; }, 1500);
      });
    });
    var done = document.querySelector('[data-done]');
    if (done && sessionStorage.getItem('farsha.last')) {
      var box = done.querySelector('[data-order-text]');
      if (box) box.textContent = sessionStorage.getItem('farsha.last');
    }
  }

  function boot() {
    paintCount();
    initProduct();
    renderCart();
    renderSummary();
    initCheckout();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
