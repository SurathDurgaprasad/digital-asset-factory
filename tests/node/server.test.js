'use strict';
// Local-only HTTP checks against 127.0.0.1 on a random port; the server is closed after each test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createAppServer } = require('../../scripts/serve.js');

async function withServer(fn, opts) {
  const server = createAppServer(opts);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test('serves the library index', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Greenbar/);
    assert.match(html, /Free templates for software testers/);
  }));

test('refuses path traversal', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/..%2f..%2fpackage.json`);
    assert.equal(res.status, 404);
  }));

test('has no API: the old checkout routes are gone', () =>
  withServer(async (base) => {
    assert.equal((await fetch(`${base}/api/checkout`, { method: 'POST', body: '{}' })).status, 405);
    assert.equal((await fetch(`${base}/api/config`)).status, 404);
    assert.equal((await fetch(`${base}/download?token=x`)).status, 404);
  }));

test('serves a free download as a plain zip, no token needed', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'greenbar-site-'));
  try {
    fs.mkdirSync(path.join(root, 'downloads'));
    fs.writeFileSync(path.join(root, 'downloads', 'testlens.zip'), Buffer.from('PK\u0003\u0004demo'));
    await withServer(async (base) => {
      const res = await fetch(`${base}/downloads/testlens.zip`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('content-type'), 'application/zip');
      assert.equal(Buffer.from(await res.arrayBuffer()).subarray(0, 2).toString(), 'PK');
    }, { root });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
