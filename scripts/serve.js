'use strict';
/**
 * Local preview server (127.0.0.1 only): serves site/, a disabled checkout API and the signed
 * download stub. `npm run serve`, stop with Ctrl+C. Reads DOWNLOAD_SIGNING_SECRET and PAYMENT_*
 * from the environment (or a local .env file); nothing is hardcoded.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createDeliveryService } = require('../src/delivery/delivery.js');
const { getPaymentProvider } = require('../src/payments/index.js');
const catalog = require('../config/catalog.json');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };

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

function createAppServer({ env = { ...loadDotEnv(), ...process.env } } = {}) {
  let delivery = null;
  try {
    delivery = createDeliveryService({ env, catalog, distDir: path.join(ROOT, 'dist') });
  } catch (e) {
    console.warn(`Download links disabled: ${e.message}`);
  }
  const payments = getPaymentProvider(env);

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/api/checkout') {
      const r = await payments.createCheckout({});
      return send(res, 503, JSON.stringify(r), 'application/json');
    }

    if (url.pathname === '/download') {
      if (!delivery) return send(res, 503, 'Downloads are not configured (set DOWNLOAD_SIGNING_SECRET).');
      const r = delivery.resolveDownload(url.searchParams.get('token'));
      if (r.status !== 200) return send(res, r.status, r.error);
      if (!fs.existsSync(r.file)) return send(res, 404, 'File not built yet. Run "npm run build:assets".');
      res.writeHead(200, {
        'content-type': 'application/zip',
        'content-disposition': `attachment; filename="${path.basename(r.file)}"`,
        'cache-control': 'no-store',
      });
      return fs.createReadStream(r.file).pipe(res);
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
