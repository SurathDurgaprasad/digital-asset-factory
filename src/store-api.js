'use strict';
/**
 * Store API on Web-standard Request/Response, shared by the Cloudflare Worker (worker/index.mjs)
 * and the local preview server (scripts/serve.js), so both run exactly the same checkout and
 * download logic.
 *
 *   GET  /api/config                 -> { payments, provider, keyId } for the cart page
 *   POST /api/checkout {items:[ids]} -> Razorpay order at catalogue prices (503 while payments are off)
 *   POST /api/verify   {razorpay_order_id, razorpay_payment_id, razorpay_signature}
 *                                    -> checks the payment, returns one signed download link per product
 *   POST /api/webhook                -> Razorpay webhook, signature checked
 *   GET  /download?token=            -> the product zip while the signed link is valid
 *
 * `getFile(assetId)` returns the zip body (Buffer, stream or ReadableStream) or null.
 */
const { createDeliveryService } = require('./delivery/delivery.js');
const { getPaymentProvider } = require('./payments/index.js');
const { quoteOrder } = require('./orders.js');

/** Download links from the order page last one day; reopening the order page issues fresh ones. */
const LINK_TTL_SECONDS = 24 * 60 * 60;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });
const text = (body, status) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' } });

async function readJson(request) {
  try {
    const raw = await request.text();
    if (raw.length > 4096) return undefined;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function createStoreApi({ env, catalog, getFile, fetch, ttlSeconds = LINK_TTL_SECONDS, log = console }) {
  let delivery = null;
  let deliveryError = '';
  try {
    delivery = createDeliveryService({ env, catalog, ttlSeconds });
  } catch (e) {
    deliveryError = e.message;
  }
  const payments = getPaymentProvider(env, { fetch });
  const names = Object.fromEntries([...catalog.products, ...catalog.bundles].map((x) => [x.id, x.name]));

  async function checkout(request) {
    if (!payments.enabled) return json(await payments.createCheckout({}), 503);
    if (!delivery) return json({ ok: false, code: 'DOWNLOADS_NOT_CONFIGURED' }, 503);
    const body = await readJson(request);
    if (body === undefined) return json({ ok: false, code: 'INVALID_JSON' }, 400);
    const quote = quoteOrder(catalog, body && body.items);
    if (!quote.ok) return json({ ok: false, code: 'INVALID_CART', reason: quote.error }, 422);
    const r = await payments.createCheckout({ ids: quote.ids, amountPaise: quote.amountPaise });
    if (!r.ok) {
      log.error('payment provider refused the order', r.status);
      return json({ ok: false, code: 'PAYMENT_PROVIDER_ERROR' }, 502);
    }
    return json({ ok: true, orderId: r.orderId, amount: r.amount, currency: r.currency, keyId: r.keyId, items: quote.lines.map((l) => l.name) });
  }

  async function verify(request) {
    if (!payments.enabled) return json(await payments.verifyPayment({}), 503);
    if (!delivery) return json({ ok: false, code: 'DOWNLOADS_NOT_CONFIGURED' }, 503);
    const body = await readJson(request);
    if (body === undefined) return json({ ok: false, code: 'INVALID_JSON' }, 400);
    const r = await payments.verifyPayment(body);
    if (!r.ok) return json({ ok: false, code: r.code, retry: Boolean(r.retry) }, r.status || 400);
    const known = r.ids.filter((id) => names[id]);
    let links;
    try {
      links = delivery.issueLinks(r.orderId, known);
    } catch {
      return json({ ok: false, code: 'UNKNOWN_ITEMS' }, 409);
    }
    return json({
      ok: true,
      orderId: r.orderId,
      items: known.map((id) => names[id]),
      links: links.map((l) => ({ ...l, name: names[l.assetId] })),
      expiresInHours: Math.round(ttlSeconds / 3600),
    });
  }

  async function webhook(request) {
    const raw = await request.text();
    const r = await payments.verifyWebhook(raw, request.headers.get('x-razorpay-signature'));
    if (!r.ok) return text(r.code || 'refused', r.status || 503);
    log.log('razorpay webhook', r.event, r.orderId);
    return text('ok', 200);
  }

  async function download(url) {
    if (!delivery) return text(`Downloads are not configured (${deliveryError || 'set DOWNLOAD_SIGNING_SECRET'}).`, 503);
    const r = delivery.resolveDownload(url.searchParams.get('token'));
    if (r.status !== 200) return text(r.error, r.status);
    const body = await getFile(r.assetId);
    if (!body) return text('File not available yet. Please contact support with your order id.', 404);
    return new Response(body, {
      status: 200,
      headers: {
        'content-type': 'application/zip',
        'content-disposition': `attachment; filename="${r.assetId}.zip"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      },
    });
  }

  /** Returns a Response for API paths, or null so the caller serves the static site. */
  async function handle(request) {
    const url = new URL(request.url);
    const m = request.method;
    if (url.pathname === '/api/config' && m === 'GET') {
      return json({ payments: payments.enabled, provider: payments.name, keyId: payments.enabled ? payments.publicKey : null });
    }
    if (url.pathname === '/api/checkout' && m === 'POST') return checkout(request);
    if (url.pathname === '/api/verify' && m === 'POST') return verify(request);
    if (url.pathname === '/api/webhook' && m === 'POST') return webhook(request);
    if (url.pathname === '/download' && m === 'GET') return download(url);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, code: 'NOT_FOUND' }, 404);
    return null;
  }

  return { handle, payments, delivery };
}

module.exports = { createStoreApi, LINK_TTL_SECONDS };
