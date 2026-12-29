'use strict';
/**
 * Pre-deploy check (ported from the cloud build's go-live/check_ready.py). Run before every
 * `wrangler deploy`:   node scripts/check-ready.js
 * Exits 1 and lists what is missing. Prices need no check here: the storefront and the
 * Worker both read config/catalog.json, so they cannot disagree.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { validateCatalog } = require('../site/js/pricing.js');

function readStoreConfig(root) {
  const file = path.join(root, 'site', 'config.js');
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file, timeout: 1000 });
  return sandbox.window.STORE || {};
}

function checkReady(root = path.resolve(__dirname, '..')) {
  const problems = [];
  const warnings = [];
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'config', 'catalog.json'), 'utf8'));
  for (const e of validateCatalog(catalog)) problems.push(`catalog: ${e}`);

  const store = readStoreConfig(root);
  if (!store.SUPPORT_EMAIL || /example\.(com|org|net)$/i.test(store.SUPPORT_EMAIL)) problems.push('site/config.js: set SUPPORT_EMAIL to your real support address');
  if (!store.CITY) problems.push('site/config.js: set CITY (used in the terms of sale)');
  if (store.LEGAL_REVIEWED !== true) problems.push('site/config.js: read site/legal/*.html, change what you disagree with, then set LEGAL_REVIEWED: true');

  for (const p of catalog.products) {
    if (!fs.existsSync(path.join(root, 'dist', 'zips', `${p.id}.zip`))) problems.push(`dist/zips/${p.id}.zip is missing: run npm run build:assets`);
  }
  if (!fs.existsSync(path.join(root, 'site', 'data', 'catalog.js'))) problems.push('site/data/catalog.js is missing: run npm run build:assets');

  const pages = fs.readdirSync(path.join(root, 'site')).filter((f) => f.endsWith('.html'));
  const placeholder = pages.filter((f) => fs.readFileSync(path.join(root, 'site', f), 'utf8').includes('support@example.com'));
  if (placeholder.length) problems.push(`placeholder support@example.com still in site/${placeholder.join(', site/')}`);

  const wrangler = path.join(root, 'wrangler.toml');
  if (fs.existsSync(wrangler) && !/^PAYMENT_PROVIDER\s*=\s*"razorpay"/m.test(fs.readFileSync(wrangler, 'utf8'))) {
    warnings.push('wrangler.toml: PAYMENT_PROVIDER is not "razorpay", so the deployed store stays in demo mode (checkout off)');
  }
  return { ok: problems.length === 0, problems, warnings };
}

if (require.main === module) {
  const r = checkReady();
  for (const w of r.warnings) console.log(`note: ${w}`);
  if (r.ok) {
    console.log('Ready to deploy.');
  } else {
    console.log('Not ready to deploy:');
    for (const p of r.problems) console.log(`  - ${p}`);
    process.exitCode = 1;
  }
}

module.exports = { checkReady, readStoreConfig };
