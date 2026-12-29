/* Greenbar storefront. Plain scripts (no modules) so every page also works from file://.
   Needs: data/catalog.js (window.CATALOG, written by `npm run build:assets`), js/pricing.js, js/cart.js.
   Optional: js/shelf.js (window.Look: template colours and the drawn shelf objects). */
(function () {
  'use strict';
  const catalog = window.CATALOG;
  const STORAGE_KEY = 'greenbar.cart.v1';
  const fmt = Pricing.formatInr;
  const products = Object.fromEntries(catalog.products.map((p) => [p.id, p]));
  const bundles = Object.fromEntries(catalog.bundles.map((b) => [b.id, b]));
  const Look = window.Look || { tone: () => ['#FFFFFF', '#1A0E14'], width: () => 16, draw: () => '' };
  const toneStyle = (id) => { const [c, on] = Look.tone(id); return `--c:${c};--on:${on}`; };
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function icon(d) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    return svg;
  }
  const ICON = { close: 'M6 6l12 12M18 6L6 18', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7' };
  // Coloured spines, one per template: the bundle picture used in the table and the cart.
  function spines(ids, withNames) {
    return el('div', { class: withNames ? 'spines' : 'sw', 'aria-hidden': 'true' },
      ids.map((id) => el(withNames ? 'span' : 'i', { style: toneStyle(id), text: withNames ? products[id].name : null })));
  }

  function loadCart() {
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
    return Cart.create(catalog, saved);
  }
  const cart = loadCart();
  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, cart.serialise()); } catch { /* storage blocked */ }
    updateCount();
  }

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null) node.append(c);
    return node;
  }

  function updateCount() {
    const n = cart.lines().length;
    document.querySelectorAll('[data-testid="cart-count"]').forEach((c) => { c.textContent = String(n); });
  }

  // The visible toast and a screen-reader status line carry the same message.
  let toastTimer;
  function toast(message) {
    const t = document.getElementById('toast');
    if (!t) return;
    const text = document.getElementById('toast-text');
    const live = document.getElementById('live');
    const link = document.getElementById('toast-cart');
    if (text) text.textContent = message; else t.textContent = message;
    if (live) live.textContent = message;
    const onCart = document.body.dataset.page === 'cart';
    if (link) link.hidden = onCart;
    t.classList.toggle('solo', onCart || !link);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
  }

  function popCount() {
    document.querySelectorAll('.cart-link').forEach((a) => {
      a.classList.remove('pop');
      void a.offsetWidth;
      a.classList.add('pop');
    });
  }

  function addToCart(id) {
    const r = cart.add(id);
    const name = (products[id] || bundles[id]).name;
    if (r.ok) {
      saveCart();
      popCount();
      const replaced = r.replaced.map((x) => (products[x] || bundles[x]).name);
      toast(replaced.length ? `Added ${name}. It includes ${replaced.join(' and ')}, so that was removed.` : `Added ${name} to your cart.`);
    } else if (r.reason === 'already-in-cart') {
      toast(`${name} is already in your cart.`);
    } else if (r.reason === 'included-in-bundle') {
      toast(`${name} is already included in ${bundles[r.bundleId].name}, which is in your cart.`);
    }
  }

  function addButton(id, label) {
    return el('button', { class: 'btn buy', type: 'button', onclick: () => addToCart(id) }, label || 'Add to cart');
  }

  function bundlesContaining(pid) {
    return catalog.bundles.filter((b) => b.products.includes(pid));
  }

  // ---------- Home
  function renderHome() {
    renderShelf();
    const list = document.getElementById('product-list');
    for (const p of catalog.products) {
      list.append(el('article', { class: 'product-row', 'data-testid': 'product-row', id: p.id, style: toneStyle(p.id), 'aria-labelledby': `h-${p.id}` },
        el('a', { class: 'pic', href: `product.html?id=${p.id}`, 'aria-label': `See what is inside ${p.name}` },
          el('figure', { class: 'shot' },
            el('img', { src: p.preview, alt: `Preview of ${p.name}`, width: '1200', height: '750' }))),
        el('div', {},
          el('span', { class: 'kind', text: p.format }),
          el('h3', { id: `h-${p.id}` }, el('a', { href: `product.html?id=${p.id}`, text: p.name })),
          el('p', { class: 'ln', text: p.tagline }),
          el('h4', { text: 'What you get' }),
          el('ul', { class: 'ticks claims' }, p.claims.map((c) => el('li', { text: c }))),
          el('div', { class: 'buyrow' },
            el('span', { class: 'price', text: fmt(p.priceInr) }),
            addButton(p.id),
            el('a', { class: 'btn line', href: `product.html?id=${p.id}`, text: 'See what is inside' })))));
    }
    renderComparison();
  }

  // The hero: each template drawn as an object on the shelf, with a swing tag for its price.
  function renderShelf() {
    const shelf = document.getElementById('shelf');
    const from = document.getElementById('from-price');
    if (from) from.textContent = ` from ${fmt(Math.min(...catalog.products.map((p) => p.priceInr)))}`;
    if (!shelf) return;
    catalog.products.forEach((p, i) => {
      const ob = el('div', { class: 'ob', 'aria-hidden': 'true', style: `--w:${Look.width(p.id)};--i:${i}` });
      ob.innerHTML = Look.draw(p.id); // static drawing from js/shelf.js, no catalog text inside
      shelf.append(el('li', {},
        el('a', { class: 'item', href: `product.html?id=${p.id}`, 'aria-label': `${p.name}, ${fmt(p.priceInr)}. See what is inside` },
          ob,
          el('span', { class: 'tag', style: `--i:${i}`, 'aria-hidden': 'true' }, el('b', { text: fmt(p.priceInr) }), p.name))));
    });
  }

  function renderComparison() {
    const table = document.getElementById('compare');
    if (!table) return;
    const head = el('tr', {}, el('th', { scope: 'col', text: 'Template' }),
      catalog.bundles.map((b) => el('th', { scope: 'col' }, spines(b.products, true), b.name, el('span', { class: 'summary', text: b.summary }))));
    const body = catalog.products.map((p) => el('tr', {},
      el('th', { scope: 'row' }, `${p.name} `, el('span', { class: 'format', text: fmt(p.priceInr) })),
      catalog.bundles.map((b) => b.products.includes(p.id)
        ? el('td', { class: 'yes' }, el('span', { class: 'mk', 'aria-hidden': 'true', text: '✓' }), 'Included')
        : el('td', { class: 'no', text: 'Not included' }))));
    const priceRow = el('tr', {}, el('th', { scope: 'row', text: 'Bundle price' }),
      catalog.bundles.map((b) => {
        const q = Pricing.bundleQuote(catalog, b.id);
        return el('td', { 'data-testid': `col-${b.id}` },
          el('div', { class: 'bundle-price', 'data-testid': 'bundle-price', text: fmt(q.priceInr) }),
          el('div', {}, 'Bought separately: ', el('span', { class: 'bundle-parts', 'data-testid': 'bundle-parts', text: fmt(q.componentTotalInr) })),
          el('p', { class: 'bundle-saving', 'data-testid': 'bundle-saving', text: `Save ${fmt(q.savingInr)} (${q.savingPercent}%)` }),
          addButton(b.id, `Add ${b.name} to cart`));
      }));
    table.append(el('caption', { text: 'What each bundle includes, and what it costs against buying the templates one by one.' }),
      el('thead', {}, head), el('tbody', {}, body, priceRow));
  }

  // ---------- Product
  function renderProduct() {
    const main = document.getElementById('main');
    const id = new URLSearchParams(location.search).get('id');
    const p = products[id];
    if (!p) {
      document.title = 'Template not found | Greenbar';
      main.append(el('div', { class: 'wrap prose' },
        el('h1', { text: 'Template not found' }),
        el('p', { text: 'That link does not match any template in the shop.' }),
        el('p', {}, el('a', { class: 'btn buy', href: 'index.html#templates', text: 'See all templates' }))));
      return;
    }
    document.title = `${p.name} | Greenbar`;
    const sum = catalog.checksums && catalog.checksums[p.id];
    const all = catalog.products;
    const i = all.indexOf(p);
    const prev = all[(i - 1 + all.length) % all.length];
    const next = all[(i + 1) % all.length];
    const view = el('div', { class: 'view', id: 'stage-view', tabindex: '0', 'aria-label': `Screenshot of ${p.name}, scrollable when zoomed` },
      el('div', { class: 'shot' }, el('img', { src: p.preview, alt: `Preview of ${p.name}`, width: '1200', height: '750' })));
    const zoom = el('button', { class: 'btn line zoom', type: 'button', 'aria-pressed': 'false', 'aria-controls': 'stage-view', onclick: () => {
      const on = view.classList.toggle('zoomed');
      zoom.setAttribute('aria-pressed', String(on));
      zoom.textContent = on ? 'Zoom out' : 'Zoom in';
    } }, 'Zoom in');
    main.append(el('div', { class: 'wrap' },
      el('nav', { class: 'pbar', 'aria-label': 'Templates' },
        el('a', { class: 'crumbs', href: 'index.html#templates', text: 'All templates' }),
        el('span', { class: 'pos', text: `${i + 1} of ${all.length}` }),
        el('a', { class: 'ib', href: `product.html?id=${prev.id}`, 'aria-label': `Previous template: ${prev.name}` }, icon(ICON.prev)),
        el('a', { class: 'ib', href: `product.html?id=${next.id}`, 'aria-label': `Next template: ${next.name}` }, icon(ICON.next))),
      el('div', { class: 'product-page' },
        el('div', { class: 'stage', style: toneStyle(p.id) },
          el('div', { class: 'tools' }, el('p', { text: 'Screenshot of the real file, with made-up sample data.' }), zoom),
          view),
        el('div', { class: 'side' },
          el('span', { class: 'kind', text: p.format }),
          el('h1', { text: p.name }),
          el('p', { class: 'tagline', text: p.tagline }),
          el('ul', { class: 'ticks claims', 'data-testid': 'claims' }, p.claims.map((c) => el('li', { text: c }))),
          el('div', { class: 'buyrow' },
            el('span', { class: 'price', 'data-testid': 'price', text: fmt(p.priceInr) }),
            addButton(p.id),
            el('a', { class: 'btn line', href: 'cart.html', text: 'Go to cart' })),
          el('p', { class: 'note', text: `${p.format}, one-time payment, single-buyer licence.` }),
          el('h2', { text: 'In the zip' }),
          el('ul', { class: 'file-list', 'data-testid': 'file-list' }, p.files.map((f) => el('li', { text: f }))),
          sum ? el('p', { class: 'checksum' }, 'SHA-256 of the zip: ', el('span', { 'data-testid': 'sha256', text: sum.sha256 }),
            ` (${Math.round(sum.bytes / 1024)} KB)`) : null,
          el('div', { class: 'in-bundles' },
            el('h3', { text: 'Also in' }),
            el('ul', {}, bundlesContaining(p.id).map((b) => {
              const q = Pricing.bundleQuote(catalog, b.id);
              return el('li', {}, el('a', { href: 'index.html#bundles', text: b.name }), ` for ${fmt(q.priceInr)} (save ${fmt(q.savingInr)})`);
            })))))));
  }

  // ---------- Cart
  function renderCart() {
    const root = document.getElementById('cart-root');
    root.replaceChildren();
    const lines = cart.lines();
    if (!lines.length) {
      root.append(el('div', { class: 'cart-panel' }, el('div', { class: 'empty' },
        spines(catalog.products.map((p) => p.id), true),
        el('p', { text: 'Your cart is empty. Pick a template or a bundle to start.' }),
        el('a', { class: 'btn buy', href: 'index.html#templates', text: 'See all templates' }))));
      return;
    }
    const panel = el('div', { class: 'cart-panel' });
    root.append(panel);
    panel.append(el('ul', { class: 'cart-lines' }, lines.map((l) => el('li', { class: 'cart-line', 'data-testid': 'cart-line' },
      spines(l.kind === 'bundle' ? bundles[l.id].products : [l.id], false),
      el('div', {}, el('strong', { text: l.name }), el('span', { class: 'kind', text: l.kind === 'bundle'
        ? `Bundle: ${bundles[l.id].products.map((x) => products[x].name).join(', ')}` : products[l.id].format })),
      el('span', { class: 'amt', text: fmt(l.priceInr) }),
      el('button', { class: 'ib', type: 'button', 'aria-label': `Remove ${l.name}`, onclick: () => {
        cart.remove(l.id); saveCart(); renderCart(); toast(`Removed ${l.name}.`);
      } }, icon(ICON.close))))));

    const s = cart.suggestBundle();
    if (s) {
      panel.append(el('div', { class: 'suggestion', 'data-testid': 'bundle-suggestion' },
        el('p', { text: `${s.name} covers everything in your cart for ${fmt(s.priceInr)}. That saves you ${fmt(s.savingInr)}.` }),
        el('button', { class: 'btn buy', type: 'button', onclick: () => {
          cart.clear(); cart.add(s.bundleId); saveCart(); renderCart(); toast(`Switched to ${s.name}.`);
        } }, `Switch to ${s.name}`)));
    }
    panel.append(el('div', { class: 'cart-total-row' }, el('span', { text: 'Total' }),
      el('span', { 'data-testid': 'cart-total', text: fmt(cart.totalInr()) })));
    const button = el('button', { class: 'btn buy', type: 'button', disabled: true, 'aria-describedby': 'checkout-status' }, 'Go to checkout');
    const status = el('p', { class: 'checkout-status', id: 'checkout-status', 'data-testid': 'checkout-status' },
      'Payments not configured. Checkout is switched off in this preview of the shop, so no order can be placed and no card details are collected.');
    panel.append(button, status, el('p', { class: 'note', text: 'Your cart is kept in this browser only.' }));
    enableCheckoutIfLive(button, status);
  }

  // ---------- Checkout (only when the store server says payments are on; never from file://)
  let configPromise;
  function storeConfig() {
    if (!/^https?:$/.test(location.protocol)) return Promise.resolve({ payments: false });
    configPromise = configPromise || fetch('api/config', { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : { payments: false }))
      .catch(() => ({ payments: false }));
    return configPromise;
  }

  async function enableCheckoutIfLive(button, status) {
    const cfg = await storeConfig();
    if (!cfg.payments || !button.isConnected) return;
    button.disabled = false;
    status.textContent = 'Pay securely with Razorpay (UPI, cards or net banking). Your download links appear as soon as the payment goes through.';
    button.addEventListener('click', () => startCheckout(button, status));
  }

  function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('The payment window could not be loaded. Check your connection and try again.'));
      document.head.append(s);
    });
  }

  async function startCheckout(button, status) {
    button.disabled = true;
    status.textContent = 'Opening the payment window…';
    try {
      const res = await fetch('api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: cart.lines().map((l) => l.id) }),
      });
      const order = await res.json();
      if (!res.ok || !order.ok) throw new Error('Checkout is not available right now. Please try again in a few minutes.');
      await loadRazorpay();
      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'Greenbar',
        description: order.items.join(', '),
        theme: { color: '#1f7a4d' },
        handler(resp) {
          cart.clear();
          saveCart();
          const q = new URLSearchParams({ o: resp.razorpay_order_id, p: resp.razorpay_payment_id, s: resp.razorpay_signature });
          location.href = `order.html?${q}`;
        },
        modal: { ondismiss() { button.disabled = false; status.textContent = 'Payment cancelled. Your cart is still here.'; } },
      });
      rzp.open();
    } catch (e) {
      button.disabled = false;
      status.textContent = e.message;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateCount();
    const page = document.body.dataset.page;
    if (page === 'home') renderHome();
    if (page === 'product') renderProduct();
    if (page === 'cart') renderCart();
  });
})();
