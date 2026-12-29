'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { checkReady } = require('../../scripts/check-ready.js');
const catalog = require('../../config/catalog.json');

function fixture({ store, wrangler }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'greenbar-ready-'));
  fs.mkdirSync(path.join(root, 'config'));
  fs.mkdirSync(path.join(root, 'site', 'data'), { recursive: true });
  fs.mkdirSync(path.join(root, 'dist', 'zips'), { recursive: true });
  fs.writeFileSync(path.join(root, 'config', 'catalog.json'), JSON.stringify(catalog));
  fs.writeFileSync(path.join(root, 'site', 'config.js'), `window.STORE = ${JSON.stringify(store)};`);
  fs.writeFileSync(path.join(root, 'site', 'data', 'catalog.js'), 'window.CATALOG = {};');
  fs.writeFileSync(path.join(root, 'site', 'index.html'), '<a href="mailto:help@greenbar.test">help</a>');
  for (const p of catalog.products) fs.writeFileSync(path.join(root, 'dist', 'zips', `${p.id}.zip`), 'PK');
  if (wrangler) fs.writeFileSync(path.join(root, 'wrangler.toml'), wrangler);
  return root;
}

test('check-ready passes when settings, legal sign-off and every zip are in place', () => {
  const root = fixture({ store: { SUPPORT_EMAIL: 'help@greenbar.test', CITY: 'Hyderabad', LEGAL_REVIEWED: true }, wrangler: 'PAYMENT_PROVIDER = "razorpay"\n' });
  try {
    assert.deepEqual(checkReady(root), { ok: true, problems: [], warnings: [] });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('check-ready lists missing settings, legal sign-off and zips, and notes demo mode', () => {
  const root = fixture({ store: { SUPPORT_EMAIL: '', CITY: '', LEGAL_REVIEWED: false }, wrangler: 'PAYMENT_PROVIDER = ""\n' });
  try {
    fs.rmSync(path.join(root, 'dist', 'zips', 'testlens.zip'));
    const r = checkReady(root);
    assert.equal(r.ok, false);
    const all = r.problems.join('\n');
    for (const want of [/SUPPORT_EMAIL/, /CITY/, /LEGAL_REVIEWED/, /testlens\.zip/]) assert.match(all, want);
    assert.match(r.warnings.join('\n'), /demo mode/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the repository itself is not ready yet: placeholders are still in place', () => {
  const r = checkReady(path.resolve(__dirname, '..', '..'));
  assert.equal(r.ok, false);
  assert.match(r.problems.join('\n'), /LEGAL_REVIEWED/);
  assert.match(r.problems.join('\n'), /support@example\.com/);
});
