'use strict';
/**
 * Server-side order pricing. The amount charged always comes from config/catalog.json through
 * the same Cart logic the storefront uses (site/js/cart.js), never from a price the browser sends.
 */
const Cart = require('../site/js/cart.js');

const MAX_ITEMS = 10;

/**
 * @returns {{ ok: true, ids: string[], lines: object[], amountInr: number, amountPaise: number }
 *         | { ok: false, error: string }}
 */
function quoteOrder(catalog, items) {
  if (!Array.isArray(items) || items.length === 0) return { ok: false, error: 'empty-cart' };
  if (items.length > MAX_ITEMS) return { ok: false, error: 'too-many-items' };
  const cart = Cart.create(catalog);
  for (const id of items) {
    if (typeof id !== 'string') return { ok: false, error: 'unknown-item' };
    const r = cart.add(id);
    // A product already covered by a bundle in the same cart is a client error, not a silent drop.
    if (!r.ok) return { ok: false, error: r.reason };
  }
  const lines = cart.lines();
  const amountInr = cart.totalInr();
  return { ok: true, ids: lines.map((l) => l.id), lines, amountInr, amountPaise: amountInr * 100 };
}

module.exports = { quoteOrder, MAX_ITEMS };
