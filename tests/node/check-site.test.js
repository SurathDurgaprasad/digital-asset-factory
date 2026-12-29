'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { checkSite, validateCatalog, localRefs } = require('../../scripts/check-site.js');
const catalog = require('../../config/catalog.json');

const ROOT = path.resolve(__dirname, '..', '..');

test('the shipped catalogue is valid', () => {
  assert.deepEqual(validateCatalog(catalog, ROOT), []);
});

test('the catalogue has no prices, currency or discounts: everything is free', () => {
  const text = JSON.stringify(catalog).toLowerCase();
  for (const word of ['price', 'currency', 'inr', 'discount']) assert.ok(!text.includes(word), word);
});

test('validateCatalog rejects unknown bundle products, duplicates and a missing licence', () => {
  const bad = structuredClone(catalog);
  bad.bundles[0].products.push('nope');
  bad.products.push({ ...bad.products[0] });
  bad.products[1].files = bad.products[1].files.filter((f) => f !== 'LICENSE.txt');
  const all = validateCatalog(bad).join('\n');
  assert.match(all, /unknown product\(s\) nope/);
  assert.match(all, /duplicate product id/);
  assert.match(all, /LICENSE\.txt must be in the zip/);
});

test('localRefs skips external links, mailto and anchors', () => {
  const refs = localRefs('<a href="index.html#faq"></a><a href="https://github.com/x"></a><a href="#top"></a><img src="a/b.png"><a href="product.html?id=x"></a>');
  assert.deepEqual(refs, ['index.html', 'a/b.png', 'product.html']);
});

test('every local link in the site source resolves', () => {
  const r = checkSite(ROOT);
  assert.deepEqual(r.problems, []);
});

test('the built check reports missing zips and catalogue data', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'greenbar-check-'));
  try {
    fs.mkdirSync(path.join(root, 'config'));
    fs.mkdirSync(path.join(root, 'site', 'assets', 'previews'), { recursive: true });
    fs.writeFileSync(path.join(root, 'config', 'catalog.json'), JSON.stringify(catalog));
    for (const p of catalog.products) fs.writeFileSync(path.join(root, 'site', p.preview), '');
    fs.writeFileSync(path.join(root, 'site', 'index.html'), '<a href="downloads/testlens.zip">x</a>');
    assert.equal(checkSite(root).ok, true, 'source check ignores build output');
    const r = checkSite(root, { built: true });
    assert.equal(r.ok, false);
    const all = r.problems.join('\n');
    assert.match(all, /catalog\.js is missing/);
    assert.match(all, /downloads\/testlens\.zip is missing/);
    assert.match(all, /downloads\/bundles\/all-in\.zip is missing/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('no page loads the old checkout, cart or payment scripts', () => {
  const site = path.join(ROOT, 'site');
  for (const page of fs.readdirSync(site).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(site, page), 'utf8').toLowerCase();
    for (const word of ['razorpay', 'checkout', 'cart.js', 'pricing.js', 'order.html', '₹']) assert.ok(!html.includes(word), `${page}: ${word}`);
  }
});
