// Cloudflare Worker for the Greenbar store (ported from the cloud build's go-live Worker).
// It serves site/ as static assets and runs the same store API as the local preview server
// (src/store-api.js): Razorpay checkout at catalogue prices, payment verification, signed
// download links, and downloads streamed from a private R2 bucket (binding FILES, keys
// zips/<product-id>.zip).
//
// Secrets (wrangler secret put NAME, never in git): PAYMENT_PUBLIC_KEY (Razorpay key id),
// PAYMENT_SECRET_KEY, PAYMENT_WEBHOOK_SECRET, DOWNLOAD_SIGNING_SECRET.
// Var: PAYMENT_PROVIDER = "razorpay" switches checkout on. See GO-LIVE.md.
import catalog from '../config/catalog.json' with { type: 'json' };
import storeApi from '../src/store-api.js';

const { createStoreApi } = storeApi;

let cached;
function apiFor(env) {
  // Bindings and secrets are fixed for the life of an isolate, so build the API once.
  if (!cached || cached.env !== env) {
    cached = {
      env,
      api: createStoreApi({
        env,
        catalog,
        getFile: async (assetId) => {
          const obj = await env.FILES.get(`zips/${assetId}.zip`);
          return obj ? obj.body : null;
        },
      }),
    };
  }
  return cached.api;
}

export default {
  async fetch(request, env) {
    const response = await apiFor(env).handle(request);
    return response ?? env.ASSETS.fetch(request);
  },
};
