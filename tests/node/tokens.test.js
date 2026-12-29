'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createDownloadToken,
  verifyDownloadToken,
  getSigningSecret,
} = require('../../src/delivery/tokens.js');

const SECRET = 'test-only-secret-0123456789abcdef0123456789';
const T0 = 1_800_000_000_000; // fixed clock, ms

function issue(overrides = {}) {
  return createDownloadToken(
    { assetId: 'testlens', orderId: 'ORD-0001', ttlSeconds: 600, ...overrides },
    { secret: SECRET, now: T0 },
  );
}

test('a fresh token verifies and carries its payload', () => {
  const r = verifyDownloadToken(issue(), { secret: SECRET, now: T0 + 1000 });
  assert.equal(r.valid, true);
  assert.equal(r.payload.assetId, 'testlens');
  assert.equal(r.payload.orderId, 'ORD-0001');
  assert.equal(r.payload.exp, Math.floor(T0 / 1000) + 600);
});

test('a token is valid up to its expiry second and rejected after', () => {
  const token = issue();
  assert.equal(verifyDownloadToken(token, { secret: SECRET, now: T0 + 600_000 }).valid, true);
  const late = verifyDownloadToken(token, { secret: SECRET, now: T0 + 601_000 });
  assert.equal(late.valid, false);
  assert.equal(late.reason, 'expired');
});

test('changing the payload invalidates the signature', () => {
  const [body, sig] = issue().split('.');
  const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  decoded.assetId = 'all-in';
  const forgedBody = Buffer.from(JSON.stringify(decoded)).toString('base64url');
  const r = verifyDownloadToken(`${forgedBody}.${sig}`, { secret: SECRET, now: T0 });
  assert.equal(r.valid, false);
  assert.equal(r.reason, 'bad-signature');
});

test('extending the expiry by tampering is rejected', () => {
  const [body, sig] = issue().split('.');
  const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  decoded.exp += 86_400;
  const forgedBody = Buffer.from(JSON.stringify(decoded)).toString('base64url');
  const r = verifyDownloadToken(`${forgedBody}.${sig}`, { secret: SECRET, now: T0 + 700_000 });
  assert.equal(r.reason, 'bad-signature');
});

test('flipping one signature character is rejected', () => {
  const token = issue();
  const last = token.at(-1);
  const flipped = token.slice(0, -1) + (last === 'A' ? 'B' : 'A');
  assert.equal(verifyDownloadToken(flipped, { secret: SECRET, now: T0 }).reason, 'bad-signature');
});

test('a token signed with another secret is rejected', () => {
  const other = createDownloadToken(
    { assetId: 'testlens', orderId: 'ORD-0001', ttlSeconds: 600 },
    { secret: 'another-secret-0123456789abcdef0123456789', now: T0 },
  );
  assert.equal(verifyDownloadToken(other, { secret: SECRET, now: T0 }).reason, 'bad-signature');
});

test('malformed tokens are rejected without throwing', () => {
  for (const t of ['', 'abc', 'a.b.c', '!!!.???', null, undefined, 42]) {
    const r = verifyDownloadToken(t, { secret: SECRET, now: T0 });
    assert.equal(r.valid, false, String(t));
    assert.equal(r.reason, 'malformed', String(t));
  }
});

test('each token has a unique nonce', () => {
  assert.notEqual(issue(), issue());
});

test('ttl must be positive and at most 7 days', () => {
  assert.throws(() => issue({ ttlSeconds: 0 }), /ttl/i);
  assert.throws(() => issue({ ttlSeconds: 8 * 86_400 }), /ttl/i);
});

test('getSigningSecret reads DOWNLOAD_SIGNING_SECRET from env', () => {
  assert.equal(getSigningSecret({ DOWNLOAD_SIGNING_SECRET: SECRET }), SECRET);
});

test('getSigningSecret refuses a missing or short secret', () => {
  assert.throws(() => getSigningSecret({}), /DOWNLOAD_SIGNING_SECRET/);
  assert.throws(() => getSigningSecret({ DOWNLOAD_SIGNING_SECRET: 'short' }), /at least 32/);
});

test('createDownloadToken refuses to sign without a secret', () => {
  assert.throws(
    () => createDownloadToken({ assetId: 'x', orderId: 'y', ttlSeconds: 60 }, { secret: '', now: T0 }),
    /secret/i,
  );
});
