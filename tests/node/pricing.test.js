'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../../config/catalog.json');
const pricing = require('../../site/js/pricing.js');

test('every product has a positive whole-rupee price', () => {
  for (const p of catalog.products) {
    assert.ok(Number.isInteger(p.priceInr) && p.priceInr > 0, p.id);
  }
});

test('bundle list prices match the config exactly', () => {
  const byId = Object.fromEntries(catalog.bundles.map((b) => [b.id, b.priceInr]));
  assert.deepEqual(byId, { 'starter-bundle': 1000, 'career-bundle': 1200, 'all-in': 2000 });
});

test('bundleQuote sums component prices and reports the saving', () => {
  const q = pricing.bundleQuote(catalog, 'starter-bundle');
  assert.equal(q.componentTotalInr, 1300); // 800 + 500
  assert.equal(q.priceInr, 1000);
  assert.equal(q.savingInr, 300);
  assert.equal(q.savingPercent, 23); // floor(300 / 1300 * 100)
});

test('career and all-in quotes are correct', () => {
  const career = pricing.bundleQuote(catalog, 'career-bundle');
  assert.equal(career.componentTotalInr, 1600);
  assert.equal(career.savingInr, 400);
  const all = pricing.bundleQuote(catalog, 'all-in');
  assert.equal(all.componentTotalInr, 2900);
  assert.equal(all.savingInr, 900);
  assert.equal(all.savingPercent, 31);
});

test('every bundle is strictly cheaper than the sum of its products', () => {
  for (const b of catalog.bundles) {
    const q = pricing.bundleQuote(catalog, b.id);
    assert.ok(q.priceInr < q.componentTotalInr, `${b.id}: ${q.priceInr} !< ${q.componentTotalInr}`);
  }
});

test('all-in includes every product', () => {
  const all = catalog.bundles.find((b) => b.id === 'all-in');
  assert.deepEqual([...all.products].sort(), catalog.products.map((p) => p.id).sort());
});

test('validateCatalog accepts the shipped catalog', () => {
  assert.deepEqual(pricing.validateCatalog(catalog), []);
});

test('validateCatalog rejects a bundle priced at or above its parts', () => {
  const bad = structuredClone(catalog);
  bad.bundles[0].priceInr = 1300;
  const errors = pricing.validateCatalog(bad);
  assert.ok(errors.some((e) => e.includes('starter-bundle') && e.includes('not cheaper')), errors.join('\n'));
});

test('validateCatalog rejects a discount deeper than the configured cap', () => {
  const bad = structuredClone(catalog);
  bad.bundles[2].priceInr = 1000; // 65% off 2900
  const errors = pricing.validateCatalog(bad);
  assert.ok(errors.some((e) => e.includes('all-in') && e.includes('discount')), errors.join('\n'));
});

test('validateCatalog rejects unknown product references', () => {
  const bad = structuredClone(catalog);
  bad.bundles[0].products.push('ghost');
  const errors = pricing.validateCatalog(bad);
  assert.ok(errors.some((e) => e.includes('ghost')), errors.join('\n'));
});

test('formatInr uses Indian digit grouping and the rupee sign', () => {
  assert.equal(pricing.formatInr(800), '₹800');
  assert.equal(pricing.formatInr(2000), '₹2,000');
  assert.equal(pricing.formatInr(123456), '₹1,23,456');
});

test('bundleQuote throws on an unknown bundle id', () => {
  assert.throws(() => pricing.bundleQuote(catalog, 'nope'), /unknown bundle/i);
});
