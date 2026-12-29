'use strict';
/** Screenshots dist/previews/*.html (built from the real sample data) into site/assets/previews/*.png. */
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..');
const src = path.join(ROOT, 'dist', 'previews');
const out = path.join(ROOT, 'site', 'assets', 'previews');

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
    for (const file of fs.readdirSync(src).filter((f) => f.endsWith('.html'))) {
      await page.goto(pathToFileURL(path.join(src, file)).href);
      const png = path.join(out, file.replace(/\.html$/, '.png'));
      await page.screenshot({ path: png });
      console.log(`preview: ${path.relative(ROOT, png)}`);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
