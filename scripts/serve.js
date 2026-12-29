'use strict';
/**
 * Local preview server (127.0.0.1 only): serves site/ plus the store API in src/store-api.js
 * (the same code the Cloudflare Worker runs). Checkout stays off unless PAYMENT_PROVIDER=razorpay
 * and Razorpay keys are set. `npm run serve`, stop with Ctrl+C. Reads DOWNLOAD_SIGNING_SECRET and PAYMENT_*
 * from the environment (or a local .env file); nothing is hardcoded.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { createStoreApi } = require('../src/store-api.js');
const catalog = require('../config/catalog.json');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const DIST = path.join(ROOT, 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

function loadDotEnv(file = path.join(ROOT, '.env')) {
  const env = {};
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff' });
  res.end(body);
}

function createAppServer({ env = { ...loadDotEnv(), ...process.env }, fetch } = {}) {
  const api = createStoreApi({
    env,
    catalog,
    fetch,
    getFile: async (assetId) => {
      const file = path.join(DIST, 'zips', `${assetId}.zip`);
      return fs.existsSync(file) ? fs.readFileSync(file) : null;
    },
  });
  if (!api.delivery) console.warn('Download links disabled: set DOWNLOAD_SIGNING_SECRET (see .env.example).');

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');

    if (url.pathname.startsWith('/api/') || url.pathname === '/download') {
      try {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
        const request = new Request(url, { method: req.method, headers: req.headers, body });
        const response = await api.handle(request);
        res.writeHead(response.status, Object.fromEntries(response.headers));
        if (!response.body) return res.end();
        return Readable.fromWeb(response.body).pipe(res);
      } catch (e) {
        console.error(e);
        return send(res, 500, 'Server error');
      }
    }

    let rel;
    try {
      rel = decodeURIComponent(url.pathname);
    } catch {
      return send(res, 400, 'Bad path');
    }
    const file = path.resolve(SITE, '.' + (rel.endsWith('/') ? rel + 'index.html' : rel));
    if (!file.startsWith(SITE + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      return send(res, 404, 'Not found');
    }
    send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  createAppServer().listen(port, '127.0.0.1', () => {
    console.log(`Greenbar preview on http://127.0.0.1:${port}  (Ctrl+C to stop)`);
  });
}

module.exports = { createAppServer, loadDotEnv };
