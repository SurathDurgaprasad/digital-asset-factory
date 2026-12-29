# Greenbar: free QA templates for software testers

Free, open-source templates for testers (a test case workbook, an Excel execution tracker, a QA
resume kit and a Playwright starter project), plus the scripts that build every file.

<!-- Add a screenshot here: docs/screenshot.png (the home page with the template shelf). -->

**Live demo:** coming soon (GitHub Pages link placeholder)

Every template is a direct download: no account, no sign-up, nothing to pay. The files are built by
Python scripts, zipped with a SHA-256 checksum and checked by an automated test suite before they
reach the site. Everything is under the [MIT licence](LICENSE).

## What is in the library

| Id | Template | What is in the zip |
| --- | --- | --- |
| `testlens` | TestLens | `TestLens_Workbook.xlsx` (Read Me, Test Cases, Defect Log, Traceability Matrix, Lists; dropdown + date validation, COUNTIF/COUNTIFS coverage formulas, defect age formula, conditional formatting), `TestLens_Test_Plan_Template.docx` (14 sections), `TestLens_Bug_Report_Template.docx` |
| `excel-tracker` | Excel tracker | `QA_Execution_Tracker.xlsx`: Dashboard (pass/fail/blocked/not-run counts, pass rate vs target, per-module table, all formulas; pie + stacked bar chart), Execution Log (30 runs of a made-up "Paylite" app, status dropdown, conditional formatting), Setup |
| `qa-resume-kit` | QA resume kit | Classic (one column) and Modern (two column) resume DOCX, ATS keyword checklist DOCX (52 keywords), bullet-writing guide DOCX |
| `playwright-starter` | Playwright starter | Playwright + TypeScript project: page objects, fixtures, config with retries/trace-on-first-retry, a demo HTML app, 5 sample tests, GitHub Actions workflow, README |

Bundles (one zip with a folder per template, set in `config/catalog.json`): **Starter bundle**
(TestLens + Excel tracker), **Career bundle** (QA resume kit + Playwright starter) and **All-in**
(all four).

All sample people, companies, phone numbers (`+91 90000 000XX`) and emails (`@example.com`) are
made up. A test scans every built file for this.

## Features

- Direct downloads from a static site: plain links to `downloads/<id>.zip`, nothing to sign in to.
- Every template page lists the files in the zip and the zip's SHA-256 checksum;
  `downloads/SHA256SUMS.txt` lists them all.
- Preview pictures are screenshots of the real files with the sample data.
- No cookies, no analytics, no forms: the site is HTML, CSS and two plain scripts.
- Works from disk (`file://`), from a local preview server, or on GitHub Pages under `/<repo>/`.

### AI and API keys

The library has no AI features, so it needs no API key, Claude or otherwise, and sends nothing
anywhere. If an AI feature is added later, it should use the visitor's own key and keep it in their
browser (see CONTRIBUTING.md).

## Run it locally

Needs Node.js 22 or newer and Python 3 (tested with 3.13 and 3.14).

```bash
git clone https://github.com/SurathDurgaprasad/digital-asset-factory.git
cd digital-asset-factory
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt     # Windows: .venv\Scripts\python.exe -m pip install -r requirements.txt
npm run build:assets      # builds dist/, site/data/catalog.js and site/downloads/*.zip
npm run serve             # http://127.0.0.1:4173 (Ctrl+C to stop)
```

`npm run build:assets` and `npm run serve` need no npm packages. You can also open
`site/index.html` straight from disk after the build.

The npm scripts find Python through `scripts/py.js`: `.venv\Scripts\python.exe` on Windows,
`.venv/bin/python` elsewhere, or the system `python3` when there is no `.venv`.

## Run the tests

```bash
npm run test:node         # node:test, no packages needed
npm run test:py           # pytest: builds every asset into a temp dir and inspects each file
npm run check:site        # catalogue and every local link in site/*.html (add -- --built after a build)

npm install               # @playwright/test 1.62.1, only for the next two
npx playwright install chromium
npm run test:starter      # unzips the built Playwright starter and runs its own 5 tests
npm run test:e2e          # the site opened from file://, network blocked
npm run build:previews    # re-renders site/assets/previews/*.png from dist/previews/
```

`npm test` runs all four suites. 4 pytest tests evaluate workbook formulas and are skipped unless
`pip install formulas` is done. See [TESTING.md](TESTING.md).

## Deploy for free

**GitHub Pages.** `.github/workflows/pages.yml` builds the templates on a clean runner from
`requirements.txt`, runs the tests and `check-site --built`, and publishes `site/` (with the zips)
on every push to `main`. Once the repository is public, turn it on in Settings > Pages >
Build and deployment > Source: **GitHub Actions**. The site then lives at
`https://surathdurgaprasad.github.io/digital-asset-factory/`. While the repository is private the
deploy steps are skipped, so the workflow does not fail.

There is no backend to host: the library is static files only. `.github/workflows/test.yml` runs
the tests on every push and pull request.

## Project structure

```
config/catalog.json        the templates and bundles: names, claims, file lists, previews
build/
  build_assets.py          npm run build:assets: builds dist/, copies catalog.js and zips into site/
  factory/
    testlens.py            workbook (openpyxl) + test plan + bug report (python-docx)
    tracker.py             execution tracker workbook, dashboard formulas, charts
    resume_kit.py          2 resumes, ATS checklist, bullet guide
    pipeline.py            runs builders, zips, bundle zips, manifest, site catalog.js
    packaging.py           zip writer (sorted entries, fixed timestamps) + SHA-256 manifest
    previews.py            HTML previews from the same sample data
    common.py              shared styles and the MIT licence text put in every zip
templates/playwright-starter/   source of the Playwright starter
scripts/
  serve.js                 local preview server for site/ (127.0.0.1 only)
  check-site.js            catalogue and link check, --built also checks the zips
  render-previews.js       screenshots dist/previews/*.html -> site/assets/previews/*.png
  run-starter-test.js      unzips the BUILT starter and runs its own tests
  py.js                    runs .venv's Python on Windows, Linux or macOS
site/                      the static library: index, product?id=, licence
  js/app.js                renders the shelf, template rows, bundle table and template pages
  js/shelf.js              template colours and the drawn objects on the home page shelf
  css/styles.css           the look: rani-pink wall, marigold shelf, Archivo from Google Fonts
  data/catalog.js          written by the build (git-ignored)
  downloads/               written by the build (git-ignored): <id>.zip, bundles/<id>.zip, SHA256SUMS.txt
tests/
  node/                    node:test: preview server, site check
  python/                  pytest: every asset opens, sheets/sections/formulas/validation/charts, zips, licence
  e2e/                     Playwright: the library from file://, network blocked
.github/workflows/         pages.yml (deploy), test.yml (CI)
```

Build output in `dist/`: `assets/<id>/...`, `zips/<id>.zip`, `zips/bundles/<id>.zip`,
`manifest.json`, `SHA256SUMS.txt` and `previews/*.html`.

## Contributing

Ideas for new templates, fixes and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
Report a broken file or suggest a template in
[GitHub Issues](https://github.com/SurathDurgaprasad/digital-asset-factory/issues).

## Licence

[MIT](LICENSE), Copyright (c) 2026 Surath Durgaprasad. The same licence is in `LICENSE.txt`
inside every zip.
