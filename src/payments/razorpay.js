'use strict';
/**
 * Razorpay provider (ported from the cloud build's Cloudflare Worker), behind the provider
 * interface in ./index.js. Prices come from quoteOrder(); the browser only names item ids.
 *
 *   createCheckout({ ids, amountPaise })   -> creates a Razorpay order, returns what Checkout.js needs
 *   verifyPayment({ razorpay_order_id, razorpay_payment_id, razorpay_signature })
 *                                          -> checks the signature, reads the order back, returns its item ids
 *   verifyWebhook(rawBody, signatureHeader) -> checks the webhook signature
 *
 * The key secret and webhook secret stay inside this closure; they are never put on the object.
 * `fetch` is injected so tests never reach the network.
 */
const crypto = require('node:crypto');

const API = 'https://api.razorpay.com/v1';

function hmacHex(secret, message) {
  return crypto.createHmac('sha256', secret).update(message).digest('hex');
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

function createRazorpayProvider({ keyId, keySecret, webhookSecret, fetch: fetchImpl = globalThis.fetch, now = () => Date.now() }) {
  if (!keyId || !keySecret) throw new Error('Razorpay needs PAYMENT_PUBLIC_KEY (key id) and PAYMENT_SECRET_KEY (key secret).');
  const auth = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const call = (path, init = {}) =>
    fetchImpl(API + path, { ...init, headers: { 'content-type': 'application/json', authorization: auth, ...(init.headers || {}) } });

  return {
    name: 'razorpay',
    enabled: true,
    configuredKeys: true,
    publicKey: keyId,
    describe() {
      return { name: 'razorpay', enabled: true, configuredKeys: true, publicKeySet: true };
    },

    async createCheckout({ ids, amountPaise }) {
      const res = await call('/orders', {
        method: 'POST',
        body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: `gb-${now()}`, notes: { items: ids.join(',') } }),
      });
      if (!res.ok) return { ok: false, code: 'PAYMENT_PROVIDER_ERROR', status: res.status };
      const order = await res.json();
      return { ok: true, orderId: order.id, amount: order.amount, currency: order.currency, keyId };
    },

    async verifyPayment(body) {
      const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = body || {};
      if (![o, p, s].every((v) => typeof v === 'string' && v.length > 0 && v.length < 100)) {
        return { ok: false, code: 'MISSING_FIELDS', status: 400 };
      }
      if (!safeEqualHex(hmacHex(keySecret, `${o}|${p}`), s)) return { ok: false, code: 'BAD_SIGNATURE', status: 400 };
      // Read the order back so the items come from our own server-side record, not the browser.
      const res = await call(`/orders/${encodeURIComponent(o)}`);
      if (!res.ok) return { ok: false, code: 'PAYMENT_PROVIDER_ERROR', status: 502 };
      const order = await res.json();
      // Razorpay can mark an order paid a moment after Checkout closes; the order page retries.
      if (!(order.amount_paid >= order.amount)) return { ok: false, code: 'NOT_PAID_YET', status: 409, retry: true };
      const ids = String((order.notes && order.notes.items) || '').split(',').filter(Boolean);
      return { ok: true, orderId: o, paymentId: p, ids };
    },

    verifyWebhook(rawBody, signature) {
      if (!webhookSecret) return { ok: false, code: 'WEBHOOK_NOT_CONFIGURED', status: 503 };
      if (!safeEqualHex(hmacHex(webhookSecret, rawBody), signature || '')) return { ok: false, code: 'BAD_SIGNATURE', status: 400 };
      let event = {};
      try {
        event = JSON.parse(rawBody);
      } catch {
        /* signature was valid; keep an empty event */
      }
      return { ok: true, event: event.event, orderId: event.payload?.payment?.entity?.order_id };
    },
  };
}

module.exports = { createRazorpayProvider, hmacHex };
