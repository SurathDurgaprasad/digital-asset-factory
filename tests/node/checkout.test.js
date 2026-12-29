'use strict';
// Checkout, payment verification and downloads through the Cloudflare Worker entry point
// (worker/index.mjs) and the shared store API. Razorpay is a fake `fetch`; no network is used.
const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../../config/catalog.json');
const { quoteOrder } = require('../../src/orders.js');
const { getPaymentProvider } = require('../../src/payments/index.js');
const { hmacHex } = require('../../src/payments/razorpay.js');
const { createStoreApi } = require('../../src/store-api.js');

const SECRETS = {
  DOWNLOAD_SIGNING_SECRET: 'test-only-secret-0123456789abcdef0123456789',
  PAYMENT_PROVIDER: 'razorpay',
  PAYMENT_PUBLIC_KEY: 'rzp_test_key_id',
  PAYMENT_SECRET_KEY: 'test-key-secret',
  PAYMENT_WEBHOOK_SECRET: 'test-hook-secret',
};

/** Minimal fake of the two Razorpay endpoints the store uses. */
function fakeRazorpay() {
  const orders = {};
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/orders') && init.method === 'POST') {
      const b = JSON.parse(init.body);
      const id = `order_${calls.length}`;
      orders[id] = { id, amount: b.amount, currency: b.currency, notes: b.notes, amount_paid: 0, status: 'created' };
      return new Response(JSON.stringify(orders[id]));
    }
    const m = url.match(/\/orders\/([^/]+)$/);
    if (m && orders[decodeURIComponent(m[1])]) return new Response(JSON.stringify(orders[decodeURIComponent(m[1])]));
    return new Response('{}', { status: 404 });
  };
  return { orders, calls, fetch };
}

const silent = { log() {}, error() {} };
const post = (api, path, body) =>
  api.handle(new Request(`https://shop.example${path}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const get = (api, path) => api.handle(new Request(`https://shop.example${path}`));

function liveApi(rzp, files = { testlens: 'ZIPDATA' }) {
  return createStoreApi({ env: SECRETS, catalog, fetch: rzp.fetch, log: silent, getFile: async (id) => files[id] ?? null });
}

test('quoteOrder prices from the catalogue and refuses unknown, empty or overlapping carts', () => {
  const q = quoteOrder(catalog, ['testlens', 'qa-resume-kit']);
  assert.equal(q.ok, true);
  assert.equal(q.amountInr, 800 + 600);
  assert.equal(q.amountPaise, 140000);
  assert.deepEqual(quoteOrder(catalog, ['all-in']).amountInr, 2000);
  assert.equal(quoteOrder(catalog, ['free-stuff']).ok, false);
  assert.equal(quoteOrder(catalog, []).ok, false);
  assert.equal(quoteOrder(catalog, 'testlens').ok, false);
  assert.equal(quoteOrder(catalog, ['all-in', 'testlens']).error, 'included-in-bundle');
});

test('Razorpay is used only when PAYMENT_PROVIDER=razorpay and both keys are set', () => {
  assert.equal(getPaymentProvider({ ...SECRETS, PAYMENT_PROVIDER: '' }).enabled, false);
  assert.equal(getPaymentProvider({ ...SECRETS, PAYMENT_SECRET_KEY: '' }).enabled, false);
  const p = getPaymentProvider(SECRETS, { fetch: async () => new Response('{}') });
  assert.equal(p.enabled, true);
  assert.equal(p.name, 'razorpay');
  assert.ok(!JSON.stringify(p).includes(SECRETS.PAYMENT_SECRET_KEY));
  assert.ok(!JSON.stringify(p).includes(SECRETS.PAYMENT_WEBHOOK_SECRET));
  assert.ok(!JSON.stringify(p.describe()).includes(SECRETS.PAYMENT_SECRET_KEY));
});

test('/api/config tells the cart whether checkout is on, without secrets', async () => {
  const off = createStoreApi({ env: { DOWNLOAD_SIGNING_SECRET: SECRETS.DOWNLOAD_SIGNING_SECRET }, catalog, log: silent, getFile: async () => null });
  assert.deepEqual(await (await get(off, '/api/config')).json(), { payments: false, provider: 'disabled', keyId: null });
  const on = liveApi(fakeRazorpay());
  const body = await (await get(on, '/api/config')).text();
  assert.deepEqual(JSON.parse(body), { payments: true, provider: 'razorpay', keyId: 'rzp_test_key_id' });
  assert.ok(!body.includes('test-key-secret'));
});

test('checkout creates the order at catalogue price, ignoring any price the browser sends', async () => {
  const rzp = fakeRazorpay();
  const r = await post(liveApi(rzp), '/api/checkout', { items: ['career-bundle'], amount: 1, priceInr: 1 });
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.amount, 120000);
  assert.equal(b.keyId, 'rzp_test_key_id');
  assert.deepEqual(b.items, ['Career bundle']);
  assert.equal(JSON.parse(rzp.calls[0].init.body).amount, 120000);
  assert.equal(JSON.parse(rzp.calls[0].init.body).currency, 'INR');
  assert.match(rzp.calls[0].init.headers.authorization, /^Basic /);
});

test('checkout rejects bad JSON and invalid carts, and reports a provider failure as 502', async () => {
  const api = liveApi(fakeRazorpay());
  assert.equal((await post(api, '/api/checkout', '{oops')).status, 400);
  assert.equal((await post(api, '/api/checkout', { items: ['free-stuff'] })).status, 422);
  const down = createStoreApi({ env: SECRETS, catalog, log: silent, fetch: async () => new Response('no', { status: 500 }), getFile: async () => null });
  assert.equal((await post(down, '/api/checkout', { items: ['testlens'] })).status, 502);
});

test('verify: forged signature refused, unpaid order 409, paid order gets one link per product', async () => {
  const rzp = fakeRazorpay();
  const api = liveApi(rzp);
  const { orderId } = await (await post(api, '/api/checkout', { items: ['starter-bundle'] })).json();
  const forged = await post(api, '/api/verify', { razorpay_order_id: orderId, razorpay_payment_id: 'pay_1', razorpay_signature: 'f'.repeat(64) });
  assert.equal(forged.status, 400);
  const sig = hmacHex(SECRETS.PAYMENT_SECRET_KEY, `${orderId}|pay_1`);
  const unpaid = await post(api, '/api/verify', { razorpay_order_id: orderId, razorpay_payment_id: 'pay_1', razorpay_signature: sig });
  assert.equal(unpaid.status, 409);
  assert.equal((await unpaid.json()).retry, true);
  rzp.orders[orderId].amount_paid = rzp.orders[orderId].amount;
  const ok = await post(api, '/api/verify', { razorpay_order_id: orderId, razorpay_payment_id: 'pay_1', razorpay_signature: sig });
  assert.equal(ok.status, 200);
  const b = await ok.json();
  assert.deepEqual(b.links.map((l) => l.assetId).sort(), ['excel-tracker', 'testlens']);
  const dl = await get(api, b.links.find((l) => l.assetId === 'testlens').url);
  assert.equal(dl.status, 200);
  assert.equal(await dl.text(), 'ZIPDATA');
  assert.match(dl.headers.get('content-disposition'), /testlens\.zip/);
  const missing = await get(api, b.links.find((l) => l.assetId === 'excel-tracker').url);
  assert.equal(missing.status, 404);
});

test('download links: tampered and junk tokens are refused', async () => {
  const rzp = fakeRazorpay();
  const api = liveApi(rzp);
  const [link] = api.delivery.issueLinks('order_9', ['testlens']);
  assert.equal((await get(api, link.url.slice(0, -3) + 'abc')).status, 403);
  assert.equal((await get(api, '/download?token=nope')).status, 403);
});

test('webhook checks its signature', async () => {
  const api = liveApi(fakeRazorpay());
  const raw = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { order_id: 'order_1' } } } });
  const sign = (s) => api.handle(new Request('https://shop.example/api/webhook', { method: 'POST', body: raw, headers: { 'x-razorpay-signature': s } }));
  assert.equal((await sign(hmacHex(SECRETS.PAYMENT_WEBHOOK_SECRET, raw))).status, 200);
  assert.equal((await sign('0'.repeat(64))).status, 400);
});

test('while payments are off, checkout and verify answer 503 PAYMENTS_NOT_CONFIGURED', async () => {
  const api = createStoreApi({ env: { DOWNLOAD_SIGNING_SECRET: SECRETS.DOWNLOAD_SIGNING_SECRET }, catalog, log: silent, getFile: async () => null });
  for (const path of ['/api/checkout', '/api/verify']) {
    const r = await post(api, path, { items: ['testlens'] });
    assert.equal(r.status, 503);
    assert.equal((await r.json()).code, 'PAYMENTS_NOT_CONFIGURED');
  }
  assert.equal((await get(api, '/api/nothing')).status, 404);
  assert.equal(await get(api, '/index.html'), null);
});

test('Worker entry: API paths use R2, everything else goes to the static assets', async () => {
  const { default: worker } = await import('../../worker/index.mjs');
  const seen = [];
  const env = {
    ...SECRETS,
    PAYMENT_PROVIDER: '',
    ASSETS: { fetch: async (req) => new Response(`static ${new URL(req.url).pathname}`) },
    FILES: { get: async (key) => (seen.push(key), key === 'zips/testlens.zip' ? { body: 'R2ZIP' } : null) },
  };
  assert.equal(await (await worker.fetch(new Request('https://shop.example/cart.html'), env)).text(), 'static /cart.html');
  assert.equal((await worker.fetch(new Request('https://shop.example/api/checkout', { method: 'POST', body: '{}' }), env)).status, 503);
  const { createDeliveryService } = require('../../src/delivery/delivery.js');
  const [link] = createDeliveryService({ env, catalog }).issueLinks('order_1', ['testlens']);
  const dl = await worker.fetch(new Request('https://shop.example' + link.url), env);
  assert.equal(dl.status, 200);
  assert.equal(await dl.text(), 'R2ZIP');
  assert.deepEqual(seen, ['zips/testlens.zip']);
});
