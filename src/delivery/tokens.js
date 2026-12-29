'use strict';
/**
 * Signed, expiring download tokens.
 * Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256(secret, payloadPart))
 * The secret comes only from the DOWNLOAD_SIGNING_SECRET environment variable.
 */
const crypto = require('node:crypto');

const MAX_TTL_SECONDS = 7 * 24 * 60 * 60;
const MIN_SECRET_LENGTH = 32;

function getSigningSecret(env = process.env) {
  const secret = env.DOWNLOAD_SIGNING_SECRET;
  if (!secret) throw new Error('DOWNLOAD_SIGNING_SECRET is not set. Copy .env.example to .env and set a random value.');
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`DOWNLOAD_SIGNING_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  }
  return secret;
}

function sign(part, secret) {
  return crypto.createHmac('sha256', secret).update(part).digest('base64url');
}

function createDownloadToken({ assetId, orderId, ttlSeconds }, { secret, now = Date.now() } = {}) {
  if (!secret) throw new Error('A signing secret is required.');
  if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0 || ttlSeconds > MAX_TTL_SECONDS) {
    throw new Error(`ttlSeconds must be an integer between 1 and ${MAX_TTL_SECONDS}.`);
  }
  const iat = Math.floor(now / 1000);
  const payload = { assetId, orderId, iat, exp: iat + ttlSeconds, nonce: crypto.randomBytes(9).toString('base64url') };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${body}.${sign(body, secret)}`;
}

const B64URL = /^[A-Za-z0-9_-]+$/;

function verifyDownloadToken(token, { secret, now = Date.now() } = {}) {
  if (typeof token !== 'string') return { valid: false, reason: 'malformed' };
  const parts = token.split('.');
  if (parts.length !== 2 || !B64URL.test(parts[0]) || !B64URL.test(parts[1])) return { valid: false, reason: 'malformed' };
  const [body, sig] = parts;

  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
    return { valid: false, reason: 'bad-signature' };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return { valid: false, reason: 'malformed' };
  }
  if (!payload || typeof payload.exp !== 'number' || typeof payload.assetId !== 'string') {
    return { valid: false, reason: 'malformed' };
  }
  if (Math.floor(now / 1000) > payload.exp) return { valid: false, reason: 'expired', payload };
  return { valid: true, payload };
}

module.exports = { createDownloadToken, verifyDownloadToken, getSigningSecret, MAX_TTL_SECONDS };
