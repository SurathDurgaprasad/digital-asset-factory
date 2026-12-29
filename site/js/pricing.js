/* Pricing helpers shared by the storefront (browser global `Pricing`) and Node tests (CommonJS). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Pricing = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function productMap(catalog) {
    return Object.fromEntries(catalog.products.map((p) => [p.id, p]));
  }

  function bundleQuote(catalog, bundleId) {
    const bundle = catalog.bundles.find((b) => b.id === bundleId);
    if (!bundle) throw new Error(`Unknown bundle: ${bundleId}`);
    const products = productMap(catalog);
    const componentTotalInr = bundle.products.reduce((sum, id) => {
      if (!products[id]) throw new Error(`Bundle ${bundleId} references unknown product ${id}`);
      return sum + products[id].priceInr;
    }, 0);
    const savingInr = componentTotalInr - bundle.priceInr;
    return {
      bundleId,
      priceInr: bundle.priceInr,
      componentTotalInr,
      savingInr,
      savingPercent: componentTotalInr > 0 ? Math.floor((savingInr / componentTotalInr) * 100) : 0,
    };
  }

  /** Returns a list of human-readable problems; an empty list means the catalog is sound. */
  function validateCatalog(catalog) {
    const errors = [];
    const products = productMap(catalog);
    const cap = catalog.maxBundleDiscountPercent ?? 40;
    for (const p of catalog.products) {
      if (!Number.isInteger(p.priceInr) || p.priceInr <= 0) errors.push(`${p.id}: price must be a positive whole rupee amount`);
    }
    for (const b of catalog.bundles) {
      const unknown = b.products.filter((id) => !products[id]);
      if (unknown.length) {
        errors.push(`${b.id}: unknown product(s) ${unknown.join(', ')}`);
        continue;
      }
      if (b.products.length < 2) errors.push(`${b.id}: a bundle needs at least two products`);
      const q = bundleQuote(catalog, b.id);
      if (q.priceInr >= q.componentTotalInr) {
        errors.push(`${b.id}: bundle price ${q.priceInr} is not cheaper than its products (${q.componentTotalInr})`);
      } else if ((q.savingInr / q.componentTotalInr) * 100 > cap) {
        errors.push(`${b.id}: discount of ${q.savingPercent}% is deeper than the ${cap}% cap`);
      }
    }
    return errors;
  }

  function formatInr(amount) {
    const s = String(Math.round(amount));
    if (s.length <= 3) return `₹${s}`;
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return `₹${rest},${last3}`;
  }

  return { bundleQuote, validateCatalog, formatInr, productMap };
});
