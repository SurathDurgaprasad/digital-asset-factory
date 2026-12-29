# Testing

## How to run

```powershell
npm run build:assets   # the starter, preview and storefront checks read dist/ and site/data/
npm test               # runs the four suites below in order, stops at the first failing suite
```

The same commands work on Linux and macOS: `scripts/py.js` finds `.venv/bin/python` there (or the
system `python3`).

Individual suites:

| Command | Runner | What it covers |
| --- | --- | --- |
| `npm run test:node` | `node --test` | pricing, cart, download tokens, delivery, payments, local server, checkout with a fake Razorpay, the Worker entry, check-ready |
| `npm run test:py` | pytest (`.venv`) | builds every asset into a temp dir, then opens and inspects each file |
| `npm run test:starter` | `scripts/run-starter-test.js` | unzips the **built** `dist/zips/playwright-starter.zip` into `.tmp/` and runs its own Playwright tests; fails if any test fails, the count is not 5, or a test only passed on retry |
| `npm run test:e2e` | Playwright | the storefront opened from `file://` with all http(s) requests blocked (desktop, plus 2 tests on a Pixel 7 viewport) |

No test makes a real network call. The server tests bind to 127.0.0.1 on a random port and close it.
Formula results are checked by evaluating the workbooks with the `formulas` Python package
(LibreOffice is not installed on this machine).

## What is covered

**Assets (pytest, 42 tests; 4 of them need the `formulas` package and are skipped without it)**
- TestLens workbook: exact sheet names and headers; at least 10 sample cases; list validations on
  priority, status, severity, defect status pointing at the Lists sheet and reaching row 500; date
  validation; Lists values; traceability formulas are COUNTIF/COUNTIFS, and their **evaluated**
  results equal counts taken from the sample rows; one requirement is "Not covered"; defect age for a
  closed defect equals the days between the dates.
- Test plan DOCX: the 14 Heading 1 sections in order, plus tables. Bug report DOCX: required
  sections and field table rows.
- Tracker: sheet names, log headers, 30-run sample with all four statuses, dashboard cells are
  formulas whose evaluated values match the data (totals, each status, pass rate, per-module fails),
  two charts (pie + bar) in the file, conditional formatting rules for Pass/Fail/Blocked, status
  dropdown.
- Resume kit: both resumes have all core sections and placeholder contact details; classic has no
  layout tables, modern has a 2-column table; ATS checklist groups and 40+ checkboxes; bullet guide
  sections and an 8+ row weak/strong table.
- Packaging: each product zip contains exactly its catalog file list and passes `testzip`; the
  starter zip has no node_modules/test output; bundle zips contain each product folder; every
  manifest SHA-256 and size matches the file on disk; `SHA256SUMS.txt` matches the manifest; the
  storefront `catalog.js` carries the bundles and zip checksums; every email in every built file
  ends with example.com and every phone matches `+91 90000 000XX`; licence and readme present; the
  storefront licence page matches the shipped licence text.

**Pricing, cart, tokens, delivery, payments, server, checkout, check-ready (node:test, 62 tests)**
- Bundle prices are exactly ₹1,000 / ₹1,200 / ₹2,000, sums of parts ₹1,300 / ₹1,600 / ₹2,900,
  each bundle strictly cheaper than its parts, discount within the 40% cap, All-in contains every
  product; validation rejects bad bundles and unknown products; Indian digit grouping (`₹1,23,456`).
- Cart: totals, one line per item, bundle replaces the products it includes, a product already in
  a cart bundle is refused, cheaper-bundle suggestion, storage round trip and garbage input.
- Tokens: valid token, valid up to the expiry second and `expired` one second later, tampered
  asset id, tampered (extended) expiry, flipped signature character, wrong secret, malformed input,
  unique nonces, TTL bounds, missing or short `DOWNLOAD_SIGNING_SECRET`.
- Delivery: bundles expand to one link per product, valid token maps to the zip, 410 when expired,
  403 when tampered, unknown items refused, refuses to start without the secret.
- Payments: disabled with or without keys, returns `PAYMENTS_NOT_CONFIGURED`, never exposes the
  secret key; every env var name is in `.env.example`.
- Server: serves the index, blocks path traversal, `/api/checkout` answers 503, download 403 for a
  tampered or junk token, valid token returns a real zip.
- Checkout (`tests/node/checkout.test.js`, 10 tests, Razorpay faked with an injected `fetch`):
  server-side quote from the catalogue (overlapping or unknown carts refused); Razorpay only with
  `PAYMENT_PROVIDER=razorpay` and both keys, secrets never on the provider object or in
  `/api/config`; order created at catalogue price in paise whatever price the browser sends; bad
  JSON 400, bad cart 422, provider failure 502; forged payment signature 400, unpaid order 409 with
  retry, paid order gets one link per product and the zip downloads; tampered tokens 403; webhook
  signature checked; 503 `PAYMENTS_NOT_CONFIGURED` while off; the Worker entry sends API paths to
  R2 (`zips/<id>.zip`) and everything else to the static assets.
- Check-ready (`tests/node/check-ready.test.js`, 3 tests): passes on a complete fixture, lists
  missing settings, sign-off and zips, and fails on this repository while its placeholders remain.

**Playwright starter (5 tests, from the shipped zip)**: sign-in success, wrong password, empty
form, add/complete tasks updates the count, blank task ignored.

**Storefront (Playwright, 11 tests)**: four products with INR prices, preview images load,
bundle comparison prices/sums/savings, add to cart updates the badge and cart total, bundle
suggestion swaps in the Starter bundle, checkout button disabled with "Payments not configured",
product page claims/files/price/SHA-256 and the not-found state, a bundle blocks a duplicate
product, FAQ opens and the full licence page loads.

## Latest run (2026-12-27)

`npm run build:assets` followed by `npm test`, exit code 0, about 24 s:

```
built testlens: 5 files -> testlens.zip
built excel-tracker: 3 files -> excel-tracker.zip
built qa-resume-kit: 6 files -> qa-resume-kit.zip
built playwright-starter: 12 files -> playwright-starter.zip
built bundle starter-bundle: 8 files
built bundle career-bundle: 18 files
built bundle all-in: 26 files

test:node     ℹ tests 49  ℹ pass 49  ℹ fail 0
test:py       42 passed in 6.32s
test:starter  5 passed (2.3s)
              Starter check OK: 5/5 passed from the shipped zip, no retries needed.
test:e2e      11 passed (5.2s)
```

Total: **107 passed, 0 failed.**

## Run on Linux, Node 22.24, Python 3.13 (2026-12-29)

No `node_modules`, no `formulas` package and no Chromium on that machine, so only part of the
suite could run:

```
python3 build/build_assets.py                      # built all 4 products and 3 bundles, manifest, catalog.js
node --test "tests/node/*.test.js"                 # tests 62, pass 62, fail 0
node scripts/py.js -m pytest tests/python -q       # 38 passed, 4 skipped (formulas not installed)
```

Not run there: `npm run test:starter` and `npm run test:e2e` (need `@playwright/test` from
`npm install` and a Chromium), `scripts/render-previews.js` (same), and the 4 formula-evaluation
tests (need `pip install formulas`). Nothing in the Node suite needs Node 24: all 62 tests pass
on Node 22.24.

The new checkout UI on the cart page (enabled only when served over http(s) and `/api/config`
says payments are on) and `site/order.html` have no browser test yet; the e2e suite opens pages
from `file://`, where checkout always stays off.

## Manual checks done

- Looked at screenshots of the home page (desktop 1280 px and mobile 390 px), the bundle
  comparison and the cart with the bundle suggestion and disabled checkout.
- Looked at the generated preview images of the tracker dashboard and both resume layouts.
- Printed the evaluated dashboard values (30 runs: 18 pass, 7 fail, 3 blocked, 2 not run, pass
  rate 64.3%) and the traceability coverage column, and checked them against the sample data.
- Red/green: every suite was run and seen failing (modules or builders missing) before the code
  was written; the first starter run failed on an empty `APP_URL` and the fixture was fixed to
  treat empty env values as unset.

## Known gaps

- The workbooks were not opened in Microsoft Excel. Formulas were checked with the `formulas`
  package, structure with openpyxl, and charts by inspecting the chart XML; how Excel draws the
  charts was not seen.
- DOCX files were checked structurally (python-docx) and through HTML previews, not rendered in
  Word. Most text is placeholder copy for the buyer to replace.
- No live payment provider, order store, or email delivery of download links: by design for this
  build. `issueLinks` would be called after a confirmed payment once one exists.
- Zip and manifest checksums change on every build because openpyxl/python-docx write fresh
  timestamps inside the Office files (zip entry times are fixed).
- `site/data/catalog.js` is generated and git-ignored, so the storefront needs `npm run build:assets`
  before it shows anything.
- During development, one browser close took about 30 s while another project on the machine was
  rendering video with the same headless chromium. It did not recur in the recorded runs; the
  starter runner has a 3-minute hard timeout so a hung browser cannot stall the suite forever.

## Run on Linux with packages installed (2026-12-29)

Node 24.24, Python 3.13, on a cloud machine with each project's listed packages installed.

`npm ci`, then `npm run test:node`: 62 passed. `npm run test:py`: 42 passed. Not run: `npm run build:assets` (preview images), `npm run test:starter` and `npm run test:e2e`, which need Playwright Chromium; browser downloads are blocked on that machine.
