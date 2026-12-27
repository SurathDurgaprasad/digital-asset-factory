import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { hmacHex, priceCart, filesFor, signLink } from '../src/index.js';

const env = {
  RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'key-secret', RAZORPAY_WEBHOOK_SECRET: 'hook-secret', DOWNLOAD_SECRET: 'dl-secret',
  ASSETS: { fetch: () => new Response('static') },
  FILES: { get: async name => name === 'testlens-v1.0.0.zip' ? { body: 'ZIPDATA' } : null },
};
let calls, orders;
beforeEach(() => {
  calls = []; orders = {};
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.endsWith('/orders') && init.method === 'POST') {
      const b = JSON.parse(init.body); const id = 'order_' + (calls.length);
      orders[id] = { id, amount: b.amount, currency: b.currency, notes: b.notes, amount_paid: 0, status: 'created' };
      return new Response(JSON.stringify(orders[id]), { status: 200 });
    }
    const m = url.match(/\/orders\/(.+)$/);
    if (m && orders[m[1]]) return new Response(JSON.stringify(orders[m[1]]));
    return new Response('{}', { status: 404 });
  };
});
const post = (path, body) => worker.fetch(new Request('https://shop.example' + path, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), env);

test('prices come from the server catalogue, in paise, without duplicates', () => {
  assert.deepEqual(priceCart(['testlens', 'clearpath', 'testlens']), { ids: ['testlens', 'clearpath'], amount: 180000 });
  assert.equal(priceCart(['nope']), null);
  assert.equal(priceCart([]), null);
  assert.deepEqual(filesFor(['b-all']).length, 5);
});

test('order is created at catalogue price, ignoring any price the browser sends', async () => {
  const r = await post('/api/order', { items: ['b-qa'], amount: 1 });
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.amount, 380000);
  assert.equal(JSON.parse(calls[0].init.body).amount, 380000);
  assert.match(calls[0].init.headers.authorization, /^Basic /);
});

test('rejects unknown items and bad JSON', async () => {
  assert.equal((await post('/api/order', { items: ['free-stuff'] })).status, 422);
  assert.equal((await post('/api/order', '{oops')).status, 400);
});

test('verify: forged signature is refused, real paid order gets signed links', async () => {
  const { order_id } = await (await post('/api/order', { items: ['testlens'] })).json();
  const bad = await post('/api/verify', { razorpay_order_id: order_id, razorpay_payment_id: 'pay_1', razorpay_signature: 'f'.repeat(64) });
  assert.equal(bad.status, 400);
  const sig = await hmacHex(env.RAZORPAY_KEY_SECRET, `${order_id}|pay_1`);
  const unpaid = await post('/api/verify', { razorpay_order_id: order_id, razorpay_payment_id: 'pay_1', razorpay_signature: sig });
  assert.equal(unpaid.status, 409);
  orders[order_id].amount_paid = orders[order_id].amount; orders[order_id].status = 'paid';
  const ok = await post('/api/verify', { razorpay_order_id: order_id, razorpay_payment_id: 'pay_1', razorpay_signature: sig });
  assert.equal(ok.status, 200);
  const b = await ok.json();
  assert.equal(b.links.length, 1);
  const dl = await worker.fetch(new Request(b.links[0].url), env);
  assert.equal(dl.status, 200);
  assert.equal(await dl.text(), 'ZIPDATA');
  assert.match(dl.headers.get('content-disposition'), /testlens-v1\.0\.0\.zip/);
});

test('download links: tampered, other file, and expired links are refused', async () => {
  const url = new URL(await signLink(env, 'https://shop.example', 'testlens-v1.0.0.zip', 'order_9'));
  const tampered = new URL(url); tampered.searchParams.set('o', 'order_10');
  assert.equal((await worker.fetch(new Request(tampered), env)).status, 403);
  const other = new URL(url); other.pathname = '/dl/smallbiz-tracker-v1.0.0.zip';
  assert.equal((await worker.fetch(new Request(other), env)).status, 403);
  const old = new URL(await signLink(env, 'https://shop.example', 'testlens-v1.0.0.zip', 'order_9', Date.now() - 8 * 86400e3));
  assert.equal((await worker.fetch(new Request(old), env)).status, 410);
  assert.equal((await worker.fetch(new Request('https://shop.example/dl/..%2Fsecret?o=a&exp=9999999999&sig=x'), env)).status, 404);
});

test('webhook checks its signature', async () => {
  const raw = JSON.stringify({ event: 'payment.captured' });
  const good = await worker.fetch(new Request('https://shop.example/api/webhook', { method: 'POST', body: raw, headers: { 'x-razorpay-signature': await hmacHex('hook-secret', raw) } }), env);
  assert.equal(good.status, 200);
  const bad = await worker.fetch(new Request('https://shop.example/api/webhook', { method: 'POST', body: raw, headers: { 'x-razorpay-signature': 'nope' } }), env);
  assert.equal(bad.status, 400);
});

test('everything else is served from the static site', async () => {
  const r = await worker.fetch(new Request('https://shop.example/'), env);
  assert.equal(await r.text(), 'static');
});
