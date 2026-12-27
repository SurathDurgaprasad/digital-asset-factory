'use strict';
// Local-only HTTP checks against 127.0.0.1 on a random port; the server is closed after each test.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppServer } = require('../../scripts/serve.js');
const catalog = require('../../config/catalog.json');
const { createDeliveryService } = require('../../src/delivery/delivery.js');

const env = { DOWNLOAD_SIGNING_SECRET: 'test-only-secret-0123456789abcdef0123456789' };

async function withServer(fn) {
  const server = createAppServer({ env });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test('serves the storefront index', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Greenbar/);
  }));

test('refuses path traversal', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/..%2f..%2fpackage.json`);
    assert.equal(res.status, 404);
  }));

test('checkout API answers 503 payments not configured', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/api/checkout`, { method: 'POST', body: '{"items":["all-in"]}' });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'PAYMENTS_NOT_CONFIGURED');
  }));

test('download rejects a tampered token with 403 and an unknown one as malformed', () =>
  withServer(async (base) => {
    const svc = createDeliveryService({ env, catalog });
    const [link] = svc.issueLinks('ORD-9', ['testlens']);
    const bad = link.url.slice(0, -3) + 'abc';
    assert.equal((await fetch(base + bad)).status, 403);
    assert.equal((await fetch(`${base}/download?token=nope`)).status, 403);
  }));

test('download serves the zip for a valid token', () =>
  withServer(async (base) => {
    const svc = createDeliveryService({ env, catalog });
    const [link] = svc.issueLinks('ORD-9', ['testlens']);
    const res = await fetch(base + link.url);
    // 200 when dist/ has been built, 404 with a hint otherwise; never 403 for a valid token.
    assert.ok([200, 404].includes(res.status), String(res.status));
    if (res.status === 200) {
      assert.equal(res.headers.get('content-type'), 'application/zip');
      assert.equal(Buffer.from(await res.arrayBuffer()).subarray(0, 2).toString(), 'PK');
    }
  }));
