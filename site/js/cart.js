/* Cart logic shared by the storefront (browser global `Cart`) and Node tests (CommonJS).
   One licence per buyer, so each product or bundle appears at most once. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Cart = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function create(catalog, saved) {
    const products = Object.fromEntries(catalog.products.map((p) => [p.id, p]));
    const bundles = Object.fromEntries(catalog.bundles.map((b) => [b.id, b]));
    const isKnown = (id) => Boolean(products[id] || bundles[id]);
    let ids = [];

    if (typeof saved === 'string') {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) parsed.filter((x) => typeof x === 'string').forEach((id) => add(id));
      } catch {
        /* ignore corrupt storage */
      }
    }

    function coveringBundle(productId) {
      return ids.find((id) => bundles[id] && bundles[id].products.includes(productId));
    }

    function add(id) {
      if (!isKnown(id)) return { ok: false, reason: 'unknown-item' };
      if (ids.includes(id)) return { ok: false, reason: 'already-in-cart' };
      if (products[id]) {
        const bundleId = coveringBundle(id);
        if (bundleId) return { ok: false, reason: 'included-in-bundle', bundleId };
        ids.push(id);
        return { ok: true, replaced: [] };
      }
      const covered = bundles[id].products;
      const replaced = ids.filter((x) => covered.includes(x));
      // A smaller bundle fully inside the new one is also replaced.
      const replacedBundles = ids.filter((x) => bundles[x] && bundles[x].products.every((p) => covered.includes(p)));
      const drop = [...replaced, ...replacedBundles];
      ids = ids.filter((x) => !drop.includes(x));
      ids.push(id);
      return { ok: true, replaced: drop };
    }

    function remove(id) {
      ids = ids.filter((x) => x !== id);
    }

    function lines() {
      return ids.map((id) => {
        const item = products[id] || bundles[id];
        return { id, name: item.name, kind: products[id] ? 'product' : 'bundle', priceInr: item.priceInr };
      });
    }

    function totalInr() {
      return lines().reduce((s, l) => s + l.priceInr, 0);
    }

    function productIdsInCart() {
      const set = new Set();
      for (const id of ids) (products[id] ? [id] : bundles[id].products).forEach((p) => set.add(p));
      return set;
    }

    /** Cheapest bundle that covers everything in the cart, if it costs less than the cart. */
    function suggestBundle() {
      const wanted = productIdsInCart();
      if (wanted.size === 0) return null;
      const current = totalInr();
      const options = catalog.bundles
        .filter((b) => !ids.includes(b.id) && [...wanted].every((p) => b.products.includes(p)) && b.priceInr < current)
        .sort((a, b) => a.priceInr - b.priceInr);
      if (!options.length) return null;
      return { bundleId: options[0].id, name: options[0].name, priceInr: options[0].priceInr, savingInr: current - options[0].priceInr };
    }

    function clear() {
      ids = [];
    }

    function serialise() {
      return JSON.stringify(ids);
    }

    return { add, remove, lines, totalInr, suggestBundle, serialise, clear };
  }

  return { create };
});
