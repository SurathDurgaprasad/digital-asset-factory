// Digital Asset Factory: Cloudflare Worker that serves the static site and sells the downloads.
//   POST /api/order   {items:[ids]}                -> creates a Razorpay order at server-side prices
//   POST /api/verify  {razorpay_order_id, razorpay_payment_id, razorpay_signature}
//                                                    -> checks the payment, returns signed download links
//   GET  /dl/<file>?o=&exp=&sig=                     -> streams a zip from R2 while the link is valid
//   POST /api/webhook                                -> Razorpay webhook (signature checked, logged)
// Secrets (set with `wrangler secret put`, never in git): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
//   RAZORPAY_WEBHOOK_SECRET, DOWNLOAD_SECRET.  Bindings: ASSETS (site/), FILES (R2 bucket).
import { PRODUCTS, ALL_FILES } from './catalog.js';

const RZP = 'https://api.razorpay.com/v1';
const LINK_DAYS = 7;
const enc = new TextEncoder();

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export function priceCart(items) {
  if (!Array.isArray(items) || !items.length || items.length > 10) return null;
  const ids = [...new Set(items.map(String))];
  if (ids.some(id => !PRODUCTS[id])) return null;
  const rupees = ids.reduce((s, id) => s + PRODUCTS[id].price, 0);
  return { ids, amount: rupees * 100 }; // paise
}

export function filesFor(ids) {
  return [...new Set(ids.flatMap(id => PRODUCTS[id]?.files || []))];
}

export async function signLink(env, origin, file, orderId, now = Date.now()) {
  const exp = Math.floor(now / 1000) + LINK_DAYS * 86400;
  const sig = await hmacHex(env.DOWNLOAD_SECRET, `${file}|${orderId}|${exp}`);
  return `${origin}/dl/${encodeURIComponent(file)}?o=${encodeURIComponent(orderId)}&exp=${exp}&sig=${sig}`;
}

const rzp = (env, path, init = {}) => fetch(RZP + path, {
  ...init,
  headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`), ...(init.headers || {}) },
});

async function createOrder(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'invalid JSON' }, 400); }
  const cart = priceCart(body?.items);
  if (!cart) return json({ error: 'unknown or empty cart' }, 422);
  const res = await rzp(env, '/orders', { method: 'POST', body: JSON.stringify({
    amount: cart.amount, currency: 'INR', receipt: `daf-${Date.now()}`, notes: { items: cart.ids.join(',') } }) });
  if (!res.ok) { console.error('razorpay order failed', res.status, await res.text()); return json({ error: 'payment service unavailable' }, 502); }
  const order = await res.json();
  return json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: env.RAZORPAY_KEY_ID,
    items: cart.ids.map(id => PRODUCTS[id].name) });
}

async function verify(req, env) {
  let b;
  try { b = await req.json(); } catch { return json({ error: 'invalid JSON' }, 400); }
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = b || {};
  if (![o, p, s].every(v => typeof v === 'string' && v.length < 100)) return json({ error: 'missing fields' }, 400);
  const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${o}|${p}`);
  if (!safeEqual(expected, s)) return json({ error: 'payment could not be verified' }, 400);
  // Read the order back from Razorpay so the items come from our own server-side record, not the browser.
  const res = await rzp(env, `/orders/${encodeURIComponent(o)}`);
  if (!res.ok) return json({ error: 'payment service unavailable' }, 502);
  const order = await res.json();
  if (!(order.amount_paid >= order.amount)) {
    // Razorpay can mark an order paid a moment after checkout closes; the buyer can retry from the thanks page.
    return json({ error: 'payment not complete yet', retry: true }, 409);
  }
  const ids = String(order.notes?.items || '').split(',').filter(id => PRODUCTS[id]);
  const origin = new URL(req.url).origin;
  const links = await Promise.all(filesFor(ids).map(async f => ({ file: f, url: await signLink(env, origin, f, o) })));
  return json({ order_id: o, items: ids.map(id => PRODUCTS[id].name), links, expires_in_days: LINK_DAYS });
}

async function download(url, env) {
  const file = decodeURIComponent(url.pathname.slice(4));
  const o = url.searchParams.get('o') || '', exp = Number(url.searchParams.get('exp')), sig = url.searchParams.get('sig') || '';
  if (!ALL_FILES.includes(file)) return new Response('Not found', { status: 404 });
  if (!exp || exp < Date.now() / 1000) return new Response('This download link has expired. Open your order page again to get a fresh one.', { status: 410 });
  const expected = await hmacHex(env.DOWNLOAD_SECRET, `${file}|${o}|${exp}`);
  if (!safeEqual(expected, sig)) return new Response('Invalid link', { status: 403 });
  const obj = await env.FILES.get(file);
  if (!obj) return new Response('File missing. Please contact support.', { status: 404 });
  return new Response(obj.body, { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${file}"`, 'cache-control': 'private, no-store' } });
}

async function webhook(req, env) {
  const raw = await req.text();
  const expected = await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw);
  if (!safeEqual(expected, req.headers.get('x-razorpay-signature') || '')) return new Response('bad signature', { status: 400 });
  let evt = {};
  try { evt = JSON.parse(raw); } catch {}
  console.log('razorpay webhook', evt.event, evt.payload?.payment?.entity?.order_id);
  return new Response('ok');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/order' && req.method === 'POST') return createOrder(req, env);
    if (url.pathname === '/api/verify' && req.method === 'POST') return verify(req, env);
    if (url.pathname === '/api/webhook' && req.method === 'POST') return webhook(req, env);
    if (url.pathname.startsWith('/dl/') && req.method === 'GET') return download(url, env);
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
};
