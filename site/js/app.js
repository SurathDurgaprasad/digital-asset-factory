/* Greenbar: a free library of QA templates. Plain scripts (no modules) so every page also works
   from file:// and as a static site on GitHub Pages.
   Needs: data/catalog.js (window.CATALOG, written by `npm run build:assets`, which also copies the
   zips into downloads/). Optional: js/shelf.js (window.Look: template colours and shelf drawings). */
(function () {
  'use strict';
  const REPO = 'https://github.com/SurathDurgaprasad/digital-asset-factory';
  const catalog = window.CATALOG;
  const Look = window.Look || { tone: () => ['#FFFFFF', '#1A0E14'], width: () => 16, draw: () => '' };
  const toneStyle = (id) => { const [c, on] = Look.tone(id); return `--c:${c};--on:${on}`; };
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const ICON = {
    prev: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    down: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  };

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

  function size(bytes) {
    if (!bytes) return '';
    return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  // Coloured spines, one per template: the bundle picture used in the table.
  function spines(ids) {
    return el('div', { class: 'spines', 'aria-hidden': 'true' },
      ids.map((id) => el('span', { style: toneStyle(id), text: products[id].name })));
  }

  // A plain link to the zip on the same site: no account, no form, no token.
  function downloadLink(href, name, bytes, label) {
    const a = el('a', { class: 'btn get', href, download: '', 'data-testid': 'download' }, icon(ICON.down), label || 'Download zip');
    a.setAttribute('aria-label', `Download ${name}${bytes ? ` (zip, ${size(bytes)})` : ' (zip)'}`);
    return a;
  }
  const productZip = (id) => `downloads/${id}.zip`;
  const bundleZip = (id) => `downloads/bundles/${id}.zip`;

  if (!catalog) {
    // The build has not run yet: say how to fix it instead of showing an empty page.
    document.addEventListener('DOMContentLoaded', () => {
      const main = document.getElementById('main');
      if (!main || !['home', 'product'].includes(document.body.dataset.page)) return;
      main.replaceChildren(el('div', { class: 'wrap prose' },
        el('h1', { text: 'The library has not been built yet' }),
        el('p', {}, 'Run ', el('code', { text: 'npm run build:assets' }), ' to build the templates, then reload this page.')));
    });
    return;
  }

  const products = Object.fromEntries(catalog.products.map((p) => [p.id, p]));
  const bundleSums = catalog.bundleChecksums || {};
  const productSums = catalog.checksums || {};

  // ---------- Home
  function renderHome() {
    renderShelf();
    const list = document.getElementById('product-list');
    for (const p of catalog.products) {
      const sum = productSums[p.id];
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
          el('div', { class: 'getrow' },
            el('span', { class: 'free' }, 'Free', sum ? el('small', { text: `zip, ${size(sum.bytes)}` }) : null),
            downloadLink(productZip(p.id), p.name, sum && sum.bytes),
            el('a', { class: 'btn line', href: `product.html?id=${p.id}`, text: 'See what is inside' })))));
    }
    renderComparison();
  }

  // The hero: each template drawn as an object on the shelf, with a swing tag that says it is free.
  function renderShelf() {
    const shelf = document.getElementById('shelf');
    if (!shelf) return;
    catalog.products.forEach((p, i) => {
      const ob = el('div', { class: 'ob', 'aria-hidden': 'true', style: `--w:${Look.width(p.id)};--i:${i}` });
      ob.innerHTML = Look.draw(p.id); // static drawing from js/shelf.js, no catalog text inside
      shelf.append(el('li', {},
        el('a', { class: 'item', href: `product.html?id=${p.id}`, 'aria-label': `${p.name}, free. See what is inside` },
          ob,
          el('span', { class: 'tag', style: `--i:${i}`, 'aria-hidden': 'true' }, el('b', { text: 'Free' }), p.name))));
    });
  }

  function renderComparison() {
    const table = document.getElementById('compare');
    if (!table) return;
    const head = el('tr', {}, el('th', { scope: 'col', text: 'Template' }),
      catalog.bundles.map((b) => el('th', { scope: 'col' }, spines(b.products), b.name, el('span', { class: 'summary', text: b.summary }))));
    const body = catalog.products.map((p) => el('tr', {},
      el('th', { scope: 'row' }, `${p.name} `, el('span', { class: 'format', text: p.format })),
      catalog.bundles.map((b) => b.products.includes(p.id)
        ? el('td', { class: 'yes' }, el('span', { class: 'mk', 'aria-hidden': 'true', text: '✓' }), 'Included')
        : el('td', { class: 'no', text: 'Not included' }))));
    const getRow = el('tr', {}, el('th', { scope: 'row', text: 'Download' }),
      catalog.bundles.map((b) => {
        const sum = bundleSums[b.id];
        return el('td', { 'data-testid': `col-${b.id}` },
          el('div', { class: 'bundle-count', 'data-testid': 'bundle-count', text: `${b.products.length} templates` }),
          sum ? el('div', { class: 'bundle-size', 'data-testid': 'bundle-size', text: `One zip, ${size(sum.bytes)}` }) : null,
          downloadLink(bundleZip(b.id), b.name, sum && sum.bytes, `Download ${b.name}`));
      }));
    table.append(el('caption', { text: 'What each bundle includes. A bundle is one zip with a folder per template.' }),
      el('thead', {}, head), el('tbody', {}, body, getRow));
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
        el('p', { text: 'That link does not match any template in the library.' }),
        el('p', {}, el('a', { class: 'btn get', href: 'index.html#templates', text: 'See all templates' }))));
      return;
    }
    document.title = `${p.name} | Greenbar`;
    const sum = productSums[p.id];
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
    const inBundles = catalog.bundles.filter((b) => b.products.includes(p.id));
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
          el('div', { class: 'getrow' },
            el('span', { class: 'free', 'data-testid': 'free' }, 'Free', sum ? el('small', { text: `zip, ${size(sum.bytes)}` }) : null),
            downloadLink(productZip(p.id), p.name, sum && sum.bytes)),
          el('p', { class: 'note' }, 'MIT licence: use it at work, change it, share it. ', el('a', { href: 'license.html', text: 'Read the licence' })),
          el('h2', { text: 'In the zip' }),
          el('ul', { class: 'file-list', 'data-testid': 'file-list' }, p.files.map((f) => el('li', { text: f }))),
          sum ? el('p', { class: 'checksum' }, 'SHA-256 of the zip: ', el('span', { 'data-testid': 'sha256', text: sum.sha256 })) : null,
          inBundles.length ? el('div', { class: 'in-bundles' },
            el('h3', { text: 'Also in' }),
            el('ul', {}, inBundles.map((b) => el('li', {},
              el('a', { href: bundleZip(b.id), download: '', text: b.name }),
              `: ${b.products.length} templates in one zip`)))) : null,
          el('p', { class: 'note' }, 'Something wrong with a file? ',
            el('a', { href: `${REPO}/issues`, text: 'Report it on GitHub' }))))));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;
    if (page === 'home') renderHome();
    if (page === 'product') renderProduct();
  });
})();
