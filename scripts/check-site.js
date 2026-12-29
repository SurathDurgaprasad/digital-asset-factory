'use strict';
/**
 * Checks the static library before it is published (the GitHub Pages workflow runs it after the build):
 *   node scripts/check-site.js            source check: catalogue and every local link in site/*.html
 *   node scripts/check-site.js --built    also needs site/data/catalog.js and every zip in site/downloads/
 * Exits 1 and lists what is wrong.
 */
const fs = require('node:fs');
const path = require('node:path');

const BUILT_ONLY = /^(downloads|data)\//; // written by `npm run build:assets`, git-ignored

/** Returns human-readable problems; an empty list means the catalogue is sound. */
function validateCatalog(catalog, root) {
  const errors = [];
  const ids = new Set();
  for (const p of catalog.products || []) {
    if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) errors.push(`product id "${p.id}" must be lower-case letters, digits and dashes`);
    if (ids.has(p.id)) errors.push(`${p.id}: duplicate product id`);
    ids.add(p.id);
    for (const k of ['name', 'tagline', 'format', 'preview']) if (!p[k]) errors.push(`${p.id}: missing ${k}`);
    if (!Array.isArray(p.files) || !p.files.length) errors.push(`${p.id}: lists no files`);
    else if (!p.files.includes('LICENSE.txt')) errors.push(`${p.id}: LICENSE.txt must be in the zip`);
    if (root && p.preview && !fs.existsSync(path.join(root, 'site', p.preview))) errors.push(`${p.id}: preview ${p.preview} is missing`);
  }
  for (const b of catalog.bundles || []) {
    const unknown = (b.products || []).filter((id) => !ids.has(id));
    if (unknown.length) errors.push(`${b.id}: unknown product(s) ${unknown.join(', ')}`);
    if (!b.products || b.products.length < 2) errors.push(`${b.id}: a bundle needs at least two templates`);
  }
  return errors;
}

/** Local href/src targets in an HTML string (external links, mailto: and in-page anchors skipped). */
function localRefs(html) {
  const out = [];
  for (const m of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    const ref = m[1];
    if (!ref || /^(?:[a-z]+:|\/\/|#)/i.test(ref)) continue;
    out.push(ref.split(/[?#]/)[0]);
  }
  return out.filter(Boolean);
}

function checkSite(root = path.resolve(__dirname, '..'), { built = false } = {}) {
  const problems = [];
  const site = path.join(root, 'site');
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'config', 'catalog.json'), 'utf8'));
  for (const e of validateCatalog(catalog, root)) problems.push(`catalog: ${e}`);

  for (const page of fs.readdirSync(site).filter((f) => f.endsWith('.html'))) {
    for (const ref of localRefs(fs.readFileSync(path.join(site, page), 'utf8'))) {
      const rel = path.posix.normalize(ref);
      if (!built && BUILT_ONLY.test(rel)) continue;
      if (!fs.existsSync(path.join(site, rel))) problems.push(`site/${page} links to ${ref}, which does not exist`);
    }
  }

  if (built) {
    if (!fs.existsSync(path.join(site, 'data', 'catalog.js'))) problems.push('site/data/catalog.js is missing: run npm run build:assets');
    for (const p of catalog.products) {
      if (!fs.existsSync(path.join(site, 'downloads', `${p.id}.zip`))) problems.push(`site/downloads/${p.id}.zip is missing: run npm run build:assets`);
    }
    for (const b of catalog.bundles) {
      if (!fs.existsSync(path.join(site, 'downloads', 'bundles', `${b.id}.zip`))) problems.push(`site/downloads/bundles/${b.id}.zip is missing: run npm run build:assets`);
    }
  }
  return { ok: problems.length === 0, problems };
}

if (require.main === module) {
  const r = checkSite(undefined, { built: process.argv.includes('--built') });
  if (r.ok) {
    console.log('Site check passed.');
  } else {
    console.log('Site check failed:');
    for (const p of r.problems) console.log(`  - ${p}`);
    process.exitCode = 1;
  }
}

module.exports = { checkSite, validateCatalog, localRefs };
