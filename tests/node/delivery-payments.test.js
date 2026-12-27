'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const catalog = require('../../config/catalog.json');
const { createDeliveryService } = require('../../src/delivery/delivery.js');
const { getPaymentProvider, PAYMENT_ENV_VARS } = require('../../src/payments/index.js');

const env = { DOWNLOAD_SIGNING_SECRET: 'test-only-secret-0123456789abcdef0123456789' };
const T0 = 1_800_000_000_000;

test('delivery issues one signed link per product, expanding bundles', () => {
  const svc = createDeliveryService({ env, catalog, now: () => T0, ttlSeconds: 900 });
  const links = svc.issueLinks('ORD-0007', ['starter-bundle', 'qa-resume-kit']);
  assert.deepEqual(links.map((l) => l.assetId).sort(), ['excel-tracker', 'qa-resume-kit', 'testlens']);
  for (const l of links) {
    assert.match(l.url, /^\/download\?token=[\w-]+\.[\w-]+$/);
    assert.equal(l.expiresAt, new Date(T0 + 900_000).toISOString());
  }
});

test('resolveDownload maps a valid token to the product zip', () => {
  const svc = createDeliveryService({ env, catalog, now: () => T0, ttlSeconds: 900, distDir: 'dist' });
  const [link] = svc.issueLinks('ORD-0007', ['testlens']);
  const token = new URL(link.url, 'http://localhost').searchParams.get('token');
  const r = svc.resolveDownload(token);
  assert.equal(r.status, 200);
  assert.equal(r.file, path.join('dist', 'zips', 'testlens.zip'));
});

test('resolveDownload returns 410 for an expired link and 403 for a tampered one', () => {
  let now = T0;
  const svc = createDeliveryService({ env, catalog, now: () => now, ttlSeconds: 60 });
  const [link] = svc.issueLinks('ORD-0008', ['testlens']);
  const token = new URL(link.url, 'http://localhost').searchParams.get('token');
  now = T0 + 61_000;
  assert.equal(svc.resolveDownload(token).status, 410);
  now = T0;
  assert.equal(svc.resolveDownload(token.slice(0, -2) + 'xx').status, 403);
});

test('issueLinks refuses unknown item ids', () => {
  const svc = createDeliveryService({ env, catalog, now: () => T0 });
  assert.throws(() => svc.issueLinks('ORD-1', ['ghost']), /unknown item/i);
});

test('delivery service will not start without DOWNLOAD_SIGNING_SECRET', () => {
  assert.throws(() => createDeliveryService({ env: {}, catalog }), /DOWNLOAD_SIGNING_SECRET/);
});

test('payment provider is disabled when no env keys are set', async () => {
  const p = getPaymentProvider({});
  assert.equal(p.enabled, false);
  const r = await p.createCheckout({ orderId: 'ORD-1', amountInr: 1000, items: ['starter-bundle'] });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'PAYMENTS_NOT_CONFIGURED');
  assert.match(r.message, /payments not configured/i);
});

test('payment provider stays disabled even with keys present (no live provider in this build)', async () => {
  const p = getPaymentProvider({
    PAYMENT_PROVIDER: 'example',
    PAYMENT_PUBLIC_KEY: 'pk_placeholder',
    PAYMENT_SECRET_KEY: 'sk_placeholder',
  });
  assert.equal(p.enabled, false);
  assert.equal(p.configuredKeys, true);
  const r = await p.createCheckout({ orderId: 'ORD-2', amountInr: 500, items: ['excel-tracker'] });
  assert.equal(r.code, 'PAYMENTS_NOT_CONFIGURED');
});

test('payment provider never exposes the secret key', () => {
  const p = getPaymentProvider({ PAYMENT_PROVIDER: 'example', PAYMENT_PUBLIC_KEY: 'pk_x', PAYMENT_SECRET_KEY: 'sk_super' });
  assert.ok(!JSON.stringify(p).includes('sk_super'));
  assert.ok(!JSON.stringify(p.describe()).includes('sk_super'));
});

test('payment env var names are documented in .env.example', () => {
  const fs = require('node:fs');
  const example = fs.readFileSync(path.join(__dirname, '..', '..', '.env.example'), 'utf8');
  for (const name of [...PAYMENT_ENV_VARS, 'DOWNLOAD_SIGNING_SECRET']) {
    assert.match(example, new RegExp(`^${name}=`, 'm'), name);
  }
});
