'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../../config/catalog.json');
const Cart = require('../../site/js/cart.js');

test('an empty cart totals zero', () => {
  const cart = Cart.create(catalog);
  assert.equal(cart.totalInr(), 0);
  assert.deepEqual(cart.lines(), []);
});

test('adding products totals their prices', () => {
  const cart = Cart.create(catalog);
  cart.add('testlens');
  cart.add('excel-tracker');
  assert.equal(cart.totalInr(), 1300);
  assert.equal(cart.lines().length, 2);
});

test('adding the same item twice keeps one line (licences are per buyer)', () => {
  const cart = Cart.create(catalog);
  assert.equal(cart.add('testlens').ok, true);
  const again = cart.add('testlens');
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'already-in-cart');
  assert.equal(cart.lines().length, 1);
});

test('adding a bundle removes products it already includes', () => {
  const cart = Cart.create(catalog);
  cart.add('testlens');
  cart.add('qa-resume-kit');
  const r = cart.add('starter-bundle');
  assert.equal(r.ok, true);
  assert.deepEqual(r.replaced, ['testlens']);
  assert.deepEqual(cart.lines().map((l) => l.id).sort(), ['qa-resume-kit', 'starter-bundle']);
  assert.equal(cart.totalInr(), 1600);
});

test('a product already covered by a bundle in the cart is refused', () => {
  const cart = Cart.create(catalog);
  cart.add('all-in');
  const r = cart.add('playwright-starter');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'included-in-bundle');
  assert.equal(r.bundleId, 'all-in');
});

test('unknown ids are refused', () => {
  const cart = Cart.create(catalog);
  assert.equal(cart.add('mystery').reason, 'unknown-item');
});

test('remove drops a line', () => {
  const cart = Cart.create(catalog);
  cart.add('testlens');
  cart.remove('testlens');
  assert.equal(cart.totalInr(), 0);
});

test('suggestBundle offers the cheapest bundle that covers the cart when it saves money', () => {
  const cart = Cart.create(catalog);
  cart.add('testlens');
  cart.add('excel-tracker');
  const s = cart.suggestBundle();
  assert.equal(s.bundleId, 'starter-bundle');
  assert.equal(s.savingInr, 300);
});

test('suggestBundle returns null when no bundle saves money', () => {
  const cart = Cart.create(catalog);
  cart.add('testlens'); // 800 alone; cheapest covering bundle is 1000
  assert.equal(cart.suggestBundle(), null);
});

test('serialise and restore round-trip the cart', () => {
  const cart = Cart.create(catalog);
  cart.add('career-bundle');
  const restored = Cart.create(catalog, cart.serialise());
  assert.deepEqual(restored.lines().map((l) => l.id), ['career-bundle']);
});

test('restore ignores garbage and unknown ids', () => {
  assert.deepEqual(Cart.create(catalog, 'not json').lines(), []);
  assert.deepEqual(Cart.create(catalog, '["ghost","testlens"]').lines().map((l) => l.id), ['testlens']);
});
