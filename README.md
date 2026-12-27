# digital-asset-factory

A storefront and build pipeline for downloadable QA (software testing) templates, sold one by one
or in bundles, priced in INR. The shop is called **Greenbar** in the UI.

The pipeline really builds the products (xlsx, docx, a runnable Playwright project), zips them,
writes a SHA-256 manifest, and screenshots previews of the real files for the storefront.
Checkout is a **disabled stub**: no payment provider is wired up and no order can be placed.

## Products

| Id | Name | Price | What is in the zip |
| --- | --- | --- | --- |
| `testlens` | TestLens | ₹800 | `TestLens_Workbook.xlsx` (Read Me, Test Cases, Defect Log, Traceability Matrix, Lists; dropdown + date validation, COUNTIF/COUNTIFS coverage formulas, defect age formula, conditional formatting), `TestLens_Test_Plan_Template.docx` (14 sections), `TestLens_Bug_Report_Template.docx` |
| `excel-tracker` | Excel tracker | ₹500 | `QA_Execution_Tracker.xlsx`: Dashboard (pass/fail/blocked/not-run counts, pass rate vs target, per-module table, all formulas; pie + stacked bar chart), Execution Log (30 runs of a made-up "Paylite" app, status dropdown, conditional formatting), Setup |
| `qa-resume-kit` | QA resume kit | ₹600 | Classic (one column) and Modern (two column) resume DOCX, ATS keyword checklist DOCX (52 keywords), bullet-writing guide DOCX |
| `playwright-starter` | Playwright starter | ₹1,000 | Playwright + TypeScript project: page objects, fixtures, config with retries/trace-on-first-retry, a demo HTML app, 5 sample tests, GitHub Actions workflow (text file, never run here), README |

Bundles (config in `config/catalog.json`):

| Bundle | Contains | Price | Sum of parts | Saving |
| --- | --- | --- | --- | --- |
| Starter bundle | TestLens + Excel tracker | ₹1,000 | ₹1,300 | ₹300 (23%) |
| Career bundle | QA resume kit + Playwright starter | ₹1,200 | ₹1,600 | ₹400 (25%) |
| All-in | all four | ₹2,000 | ₹2,900 | ₹900 (31%) |

Pricing follows the digital-product-pricing guidance: rounded rupee prices (a new, unknown seller
signals quality with round numbers), bundle discounts capped at 40% (`maxBundleDiscountPercent`),
and `validateCatalog` rejects any bundle that is not cheaper than its parts. Product copy keeps to
three claims per product, price sits below the preview image, and no invented social proof
(view counts, reviews) is shown.

All sample people, companies, phone numbers (`+91 90000 000XX`) and emails (`@example.com`) are
made up. A test scans every built file for this.

## Setup (Windows 11, Node 24, Python 3.14)

```powershell
npm install                                   # @playwright/test 1.62.1 (matches the preinstalled chromium-1234)
python -m venv .venv
.venv\Scripts\python.exe -m pip install openpyxl python-docx pytest formulas
copy .env.example .env                        # then set DOWNLOAD_SIGNING_SECRET (only needed for npm run serve)
```

Do not run `playwright install`: the pinned version uses the chromium build already on this machine.

## Usage

```powershell
npm run build:assets   # builds dist/ + site/data/catalog.js + site/assets/previews/*.png
npm test               # all four test suites (see TESTING.md)
npm run serve          # optional local preview on http://127.0.0.1:4173, stop with Ctrl+C
```

The storefront also works straight from disk: open `site/index.html` in a browser after
`npm run build:assets` (it needs `site/data/catalog.js`, which the build writes).

Build output:

```
dist/
  assets/<product-id>/...          the individual files
  zips/<product-id>.zip            one zip per product (exactly the files listed in the catalog)
  zips/bundles/<bundle-id>.zip     one folder per product inside
  manifest.json                    sha256 + size of every file and zip
  SHA256SUMS.txt                   same, in sha256sum format
  previews/*.html                  preview pages rendered from the real sample data
```

## Environment variables

| Name | Used by | Notes |
| --- | --- | --- |
| `DOWNLOAD_SIGNING_SECRET` | `src/delivery` | HMAC-SHA256 key for download tokens, at least 32 characters. Required to issue or check links. |
| `PAYMENT_PROVIDER`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET` | `src/payments` | Read from env only. Even when set, this build keeps checkout disabled (`PAYMENTS_NOT_CONFIGURED`). The secret key is never stored on the provider object. |
| `PORT` | `scripts/serve.js` | Default 4173, binds to 127.0.0.1 only. |

No secret is hardcoded anywhere; `.env` is git-ignored and `.env.example` holds placeholders.

## Architecture

```
config/catalog.json        single source of truth: products, files, claims, INR prices, bundles
build/
  build_assets.py          entry point for npm run build:assets
  factory/
    testlens.py            workbook (openpyxl) + test plan + bug report (python-docx)
    tracker.py             execution tracker workbook, dashboard formulas, charts
    resume_kit.py          2 resumes, ATS checklist, bullet guide
    pipeline.py            runs builders, zips, bundle zips, manifest, storefront catalog.js
    packaging.py           zip writer (sorted entries, fixed timestamps) + SHA-256 manifest
    previews.py            HTML previews from the same sample data
templates/playwright-starter/   source of the Playwright starter product
scripts/
  render-previews.js       screenshots dist/previews/*.html -> site/assets/previews/*.png
  run-starter-test.js      unzips the BUILT starter and runs its own tests
  serve.js                 local preview server: static site, /api/checkout (503), /download?token=
src/
  delivery/tokens.js       createDownloadToken / verifyDownloadToken (HMAC, expiry, timing-safe compare)
  delivery/delivery.js     issueLinks (expands bundles, one link per product) / resolveDownload (200/403/410)
  payments/index.js        payment provider interface; only a disabled provider exists
site/                      static storefront (index, product?id=, cart, licence), plain scripts
  js/pricing.js, js/cart.js  shared with Node tests (UMD)
tests/
  node/                    node:test: pricing, cart, tokens, delivery, payments, server
  python/                  pytest: every asset opens, sheets/sections/formulas/validation/charts, zips, manifest
  e2e/                     Playwright: storefront from file://, network blocked
```

Download token format: `base64url(JSON{assetId, orderId, iat, exp, nonce}).base64url(HMAC-SHA256)`.
Valid for 1 second to 7 days (default 15 minutes). Expired links return 410, any tampering 403.

## Things the owner should confirm before going live

- Licence text (`build/factory/common.py`, mirrored in `site/license.html`) and the FAQ answer about
  broken files are placeholder business copy.
- `support@example.com` is a placeholder address.
- A real payment provider, order storage and email delivery of links are not implemented.
