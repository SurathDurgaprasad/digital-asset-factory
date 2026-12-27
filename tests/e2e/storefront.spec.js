const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const site = (page) => {
  const [file, query] = page.split('?');
  return pathToFileURL(path.join(__dirname, '..', '..', 'site', file)).href + (query ? `?${query}` : '');
};

test.beforeEach(async ({ page }) => {
  // Fail any test that tries to reach the network.
  await page.route(/^https?:\/\//, (route) => route.abort());
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('home lists the four products with INR prices @mobile', async ({ page }) => {
  await page.goto(site('index.html'));
  const products = page.getByTestId('product-row');
  await expect(products).toHaveCount(4);
  await expect(products.filter({ hasText: 'TestLens' })).toContainText('₹800');
  await expect(products.filter({ hasText: 'Playwright starter' })).toContainText('₹1,000');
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

test('bundle comparison shows price, sum of parts and saving', async ({ page }) => {
  await page.goto(site('index.html'));
  const table = page.getByRole('table', { name: 'Bundle comparison' });
  await expect(table).toBeVisible();
  const starter = table.getByTestId('col-starter-bundle');
  await expect(starter.getByTestId('bundle-price')).toHaveText('₹1,000');
  await expect(starter.getByTestId('bundle-parts')).toHaveText('₹1,300');
  await expect(starter.getByTestId('bundle-saving')).toHaveText('Save ₹300 (23%)');
  await expect(table.getByTestId('col-all-in').getByTestId('bundle-saving')).toHaveText('Save ₹900 (31%)');
});

test('adding a product updates the cart count and cart page total', async ({ page }) => {
  await page.goto(site('index.html'));
  await page.getByTestId('product-row').filter({ hasText: 'TestLens' }).getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  await page.getByRole('link', { name: /Cart/ }).click();
  await expect(page.getByTestId('cart-line')).toHaveCount(1);
  await expect(page.getByTestId('cart-total')).toHaveText('₹800');
});

test('cart suggests a cheaper bundle and swaps it in', async ({ page }) => {
  await page.goto(site('product.html?id=testlens'));
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto(site('product.html?id=excel-tracker'));
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto(site('cart.html'));
  await expect(page.getByTestId('cart-total')).toHaveText('₹1,300');
  const suggestion = page.getByTestId('bundle-suggestion');
  await expect(suggestion).toContainText('Starter bundle');
  await expect(suggestion).toContainText('₹300');
  await suggestion.getByRole('button', { name: 'Switch to Starter bundle' }).click();
  await expect(page.getByTestId('cart-line')).toHaveCount(1);
  await expect(page.getByTestId('cart-total')).toHaveText('₹1,000');
});

test('checkout is disabled with a payments-not-configured notice @mobile', async ({ page }) => {
  await page.goto(site('product.html?id=qa-resume-kit'));
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto(site('cart.html'));
  const checkout = page.getByRole('button', { name: 'Checkout' });
  await expect(checkout).toBeDisabled();
  await expect(page.getByTestId('checkout-status')).toContainText('Payments not configured');
});

test('product page shows claims, files and price; unknown id shows a way back', async ({ page }) => {
  await page.goto(site('product.html?id=playwright-starter'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Playwright starter');
  await expect(page.getByTestId('claims').locator('li')).toHaveCount(3);
  await expect(page.getByTestId('file-list')).toContainText('playwright.config.ts');
  await expect(page.getByTestId('price')).toHaveText('₹1,000');
  await expect(page.getByTestId('sha256')).toHaveText(/^[0-9a-f]{64}$/);

  await page.goto(site('product.html?id=nope'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Template not found');
  await expect(page.getByRole('link', { name: 'See all templates' })).toBeVisible();
});

test('a bundle in the cart blocks adding a product it already includes', async ({ page }) => {
  await page.goto(site('index.html'));
  await page.getByTestId('col-all-in').getByRole('button', { name: 'Add All-in to cart' }).click();
  await page.getByTestId('product-row').filter({ hasText: 'TestLens' }).getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('status')).toContainText('already included in All-in');
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('FAQ and licence terms are on the page and the full licence opens', async ({ page }) => {
  await page.goto(site('index.html'));
  await expect(page.getByRole('heading', { name: 'Questions' })).toBeVisible();
  await page.getByText('Can I use these at work?').click();
  await expect(page.getByText(/personal and commercial/).first()).toBeVisible();
  await page.getByRole('link', { name: 'Read the full licence' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Licence');
  await expect(page.locator('main')).toContainText('may not resell');
});
