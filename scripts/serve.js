'use strict';
/**
 * Local preview server (127.0.0.1 only): serves site/ exactly as GitHub Pages would, including the
 * free zips that `npm run build:assets` copies into site/downloads/. No API, no secrets.
 * `npm run serve`, stop with Ctrl+C. PORT sets the port (default 4173).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const SITE = path.resolve(__dirname, '..', 'site');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.zip': 'application/zip',
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff' });
  res.end(body);
}

function createAppServer({ root = SITE } = {}) {
  return http.createServer((req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) return send(res, 405, 'Method not allowed');
    const url = new URL(req.url, 'http://127.0.0.1');
    let rel;
    try {
      rel = decodeURIComponent(url.pathname);
    } catch {
      return send(res, 400, 'Bad path');
    }
    const file = path.resolve(root, '.' + (rel.endsWith('/') ? rel + 'index.html' : rel));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      return send(res, 404, 'Not found');
    }
    send(res, 200, req.method === 'HEAD' ? undefined : fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  createAppServer().listen(port, '127.0.0.1', () => {
    console.log(`Greenbar preview on http://127.0.0.1:${port}  (Ctrl+C to stop)`);
  });
}

module.exports = { createAppServer };
