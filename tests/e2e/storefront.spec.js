// Free library end-to-end tests. Pages are opened from disk (file://) after `npm run build:assets`:
// no server, and every http(s) request is blocked.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SITE = path.join(__dirname, '..', '..', 'site');
const site = (page) => {
  const [file, query] = page.split('?');
  return pathToFileURL(path.join(SITE, file)).href + (query ? `?${query}` : '');
};
const exists = (href) => fs.existsSync(path.join(SITE, decodeURI(href)));

test.beforeEach(async ({ page }) => {
  // Fail any test that tries to reach the network.
  await page.route(/^https?:\/\//, (route) => route.abort());
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('home lists the four templates as free downloads @mobile', async ({ page }) => {
  await page.goto(site('index.html'));
  const rows = page.getByTestId('product-row');
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    await expect(row).toContainText('Free');
    await expect(row).not.toContainText('₹');
    const href = await row.getByTestId('download').getAttribute('href');
    expect(href).toMatch(/^downloads\/[a-z-]+\.zip$/);
    expect(exists(href)).toBe(true);
  }
});

test('preview screenshots load', async ({ page }) => {
  await page.goto(site('index.html'));
  const imgs = page.getByTestId('product-row').locator('img');
  await expect(imgs).toHaveCount(4);
  for (const img of await imgs.all()) {
    await expect(img).toHaveJSProperty('complete', true);
    expect(await img.evaluate((el) => el.naturalWidth)).toBeGreaterThan(100);
  }
});

test('the download button downloads the zip', async ({ page }) => {
  await page.goto(site('index.html'));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('product-row').filter({ hasText: 'TestLens' }).getByTestId('download').click(),
  ]);
  expect(download.suggestedFilename()).toBe('testlens.zip');
});

test('bundle table shows what each bundle holds and links its zip', async ({ page }) => {
  await page.goto(site('index.html'));
  const table = page.getByRole('table', { name: 'Bundle comparison' });
  await expect(table).toBeVisible();
  const starter = table.getByTestId('col-starter-bundle');
  await expect(starter.getByTestId('bundle-count')).toHaveText('2 templates');
  await expect(starter.getByTestId('bundle-size')).toContainText('One zip');
  const href = await table.getByTestId('col-all-in').getByRole('link', { name: /Download All-in/ }).getAttribute('href');
  expect(href).toBe('downloads/bundles/all-in.zip');
  expect(exists(href)).toBe(true);
});

test('no cart, checkout or price anywhere on the home page @mobile', async ({ page }) => {
  await page.goto(site('index.html'));
  const text = (await page.locator('body').innerText()).toLowerCase();
  // The template previews show made-up sample apps (a wallet's "Payments" module, a resume
  // line about payment apps), so look for shopping words, not the topic of a sample.
  for (const word of ['add to cart', 'your cart', 'checkout', '₹', 'buy now', 'pay now', 'price']) expect(text).not.toContain(word);
  await expect(page.getByRole('link', { name: 'Star on GitHub' }).first()).toHaveAttribute('href', 'https://github.com/SurathDurgaprasad/digital-asset-factory');
});

test('product page shows claims, files, checksum and a download; unknown id shows a way back', async ({ page }) => {
  await page.goto(site('product.html?id=playwright-starter'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Playwright starter');
  await expect(page.getByTestId('claims').locator('li')).toHaveCount(3);
  await expect(page.getByTestId('file-list')).toContainText('playwright.config.ts');
  await expect(page.getByTestId('free')).toContainText('Free');
  await expect(page.getByTestId('download')).toHaveAttribute('href', 'downloads/playwright-starter.zip');
  await expect(page.getByTestId('sha256')).toHaveText(/^[0-9a-f]{64}$/);

  await page.goto(site('product.html?id=nope'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Template not found');
  await expect(page.getByRole('link', { name: 'See all templates' })).toBeVisible();
});

test('FAQ and the MIT licence are on the page and the full licence opens', async ({ page }) => {
  await page.goto(site('index.html'));
  await expect(page.getByRole('heading', { name: 'Questions' })).toBeVisible();
  await page.getByText('Can I use these at work?').click();
  await expect(page.getByText(/MIT licence lets you use/)).toBeVisible();
  await page.getByRole('link', { name: 'Read the licence' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Licence');
  await expect(page.locator('main')).toContainText('Permission is hereby granted, free of charge');
});
