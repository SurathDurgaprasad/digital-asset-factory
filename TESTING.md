# Testing

## How to run

```powershell
npm run build:assets   # the starter and site checks read dist/, site/data/ and site/downloads/
npm test               # runs the four suites below in order, stops at the first failing suite
```

The same commands work on Linux and macOS: `scripts/py.js` finds `.venv/bin/python` there (or the
system `python3`).

Individual suites:

| Command | Runner | What it covers |
| --- | --- | --- |
| `npm run test:node` | `node --test` | local preview server, site check (catalogue, links, built zips) |
| `npm run test:py` | pytest (`.venv`) | builds every asset into a temp dir, then opens and inspects each file, the zips copied to `site/downloads/` and the MIT licence |
| `npm run test:starter` | `scripts/run-starter-test.js` | unzips the **built** `dist/zips/playwright-starter.zip` into `.tmp/` and runs its own Playwright tests; fails if any test fails, the count is not 5, or a test only passed on retry |
| `npm run test:e2e` | Playwright | the library opened from `file://` with all http(s) requests blocked (desktop, plus 2 tests on a Pixel 7 viewport) |

No test makes a real network call. The server tests bind to 127.0.0.1 on a random port and close it.
Formula results are checked by evaluating the workbooks with the `formulas` Python package
(LibreOffice is not installed on this machine).

## What is covered

**Assets (pytest, 45 tests; 4 of them need the `formulas` package and are skipped without it)**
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
  ends with example.com and every phone matches `+91 90000 000XX`; every zip ships the MIT
  licence (same text as the repository `LICENSE` and the site's licence page) and a README; the
  catalogue has no price fields; the build copies every zip into `site/downloads/` with a
  matching `SHA256SUMS.txt`.

**Preview server and site check (node:test, 11 tests, no packages needed)**
- Server: serves the index, blocks path traversal, has no API (the old `/api/checkout`,
  `/api/config` and `/download?token=` routes answer 405/404), serves a zip from `downloads/` as
  `application/zip` with no token.
- Site check: the shipped catalogue is valid and has no price, currency or discount fields; bad
  catalogues (unknown bundle product, duplicate id, missing `LICENSE.txt`) are rejected; every
  local link in `site/*.html` resolves; `--built` reports missing `catalog.js` and zips; no page
  loads cart, checkout or payment scripts or shows a rupee price.

**Playwright starter (5 tests, from the shipped zip)**: sign-in success, wrong password, empty
form, add/complete tasks updates the count, blank task ignored.

**Library (Playwright, 7 tests, 9 runs with the mobile project)**: four templates shown as free
with a download link to a zip that exists, preview images load, the download button downloads
`testlens.zip`, the bundle table shows template counts and links each bundle zip, no cart,
checkout, price or payment text and a working Star on GitHub link, product page claims/files/
checksum/download and the not-found state, FAQ and the MIT licence page.

## Open-source conversion run (Linux, Node 22, Python 3.13, 2026-12-29)

No `node_modules`, no `formulas` package and no Chromium on that machine:

```
python3 build/build_assets.py                 # 4 products, 3 bundles, catalog.js, site/downloads/
node --test "tests/node/*.test.js"            # tests 11, pass 11, fail 0
python3 -m pytest tests/python -q             # 41 passed, 4 skipped (formulas not installed)
node scripts/check-site.js --built            # Site check passed.
node --check site/js/*.js scripts/*.js        # no syntax errors
```

Not run there: `npm run test:starter` and `npm run test:e2e` (need `@playwright/test` and a
Chromium), `npm run build:previews` (same), and the 4 formula-evaluation tests. The e2e suite was
rewritten for the free library but has not been run yet.

No browser was available on that machine, so the new pages were checked by the Node tests, the
site check and by reading the code, not by screenshots. Run `npm run test:e2e` and look at the
home page at 1280 px and 390 px before the first public release.

Earlier runs (Windows 11, Node 24, Python 3.14, 2026-12-27) passed the Python, starter and
Playwright suites for the same template builders; their storefront tests have since been replaced.

## Known gaps

- The workbooks were not opened in Microsoft Excel. Formulas were checked with the `formulas`
  package, structure with openpyxl, and charts by inspecting the chart XML; how Excel draws the
  charts was not seen.
- DOCX files were checked structurally (python-docx) and through HTML previews, not rendered in
  Word. Most text is placeholder copy for the user to replace.
- Zip and manifest checksums change on every build because openpyxl/python-docx write fresh
  timestamps inside the Office files (zip entry times are fixed).
- `site/data/catalog.js` and `site/downloads/` are generated and git-ignored, so the site needs
  `npm run build:assets` before it shows anything (it says so on the page when the build is missing).
- During development, one browser close took about 30 s while another project on the machine was
  rendering video with the same headless chromium. It did not recur in the recorded runs; the
  starter runner has a 3-minute hard timeout so a hung browser cannot stall the suite forever.
