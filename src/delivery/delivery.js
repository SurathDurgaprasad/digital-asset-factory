'use strict';
/**
 * Download delivery stub. After a (future) confirmed payment, issueLinks() creates one signed,
 * expiring link per purchased product; resolveDownload() checks a token and maps it to a zip.
 * Nothing here sends email or talks to the network.
 */
const path = require('node:path');
const { createDownloadToken, verifyDownloadToken, getSigningSecret } = require('./tokens.js');

function createDeliveryService({ env = process.env, catalog, now = () => Date.now(), ttlSeconds = 900, distDir = 'dist' }) {
  const secret = getSigningSecret(env);
  const products = new Set(catalog.products.map((p) => p.id));
  const bundles = Object.fromEntries(catalog.bundles.map((b) => [b.id, b]));

  function expand(itemIds) {
    const out = new Set();
    for (const id of itemIds) {
      if (products.has(id)) out.add(id);
      else if (bundles[id]) bundles[id].products.forEach((p) => out.add(p));
      else throw new Error(`Unknown item: ${id}`);
    }
    return [...out];
  }

  function issueLinks(orderId, itemIds) {
    const t = now();
    return expand(itemIds).map((assetId) => ({
      assetId,
      url: `/download?token=${createDownloadToken({ assetId, orderId, ttlSeconds }, { secret, now: t })}`,
      expiresAt: new Date(t + ttlSeconds * 1000).toISOString(),
    }));
  }

  function resolveDownload(token) {
    const r = verifyDownloadToken(token, { secret, now: now() });
    if (!r.valid) {
      return r.reason === 'expired'
        ? { status: 410, error: 'This download link has expired. Ask for a new one from your order page.' }
        : { status: 403, error: 'This download link is not valid.' };
    }
    if (!products.has(r.payload.assetId)) return { status: 404, error: 'Unknown file.' };
    return {
      status: 200,
      assetId: r.payload.assetId,
      file: path.join(distDir, 'zips', `${r.payload.assetId}.zip`),
      orderId: r.payload.orderId,
    };
  }

  return { issueLinks, resolveDownload };
}

module.exports = { createDeliveryService };
