# Digital Asset Factory

A small store of original downloadable products, made once and sold many times. Built 26 Dec 2026.
Storefront demo (private to the owner): https://claude.ai/artifact/R8LXrvtkSWN5cqpHJqXmbn

## Products
| Product | What it is | Price | Licence | Download |
|---|---|---|---|---|
| TestLens | JUnit XML to one self-contained HTML report: trend, flaky tags, Markdown summary | ₹1,500 | Team | downloads/testlens-v1.0.0.zip |
| Playwright Python Starter | pytest + Playwright framework: page objects, API client, data-driven tests, CI, Docker, bundled demo shop | ₹3,000 | Team | downloads/playwright-python-starter-v1.0.0.zip |
| Aurora Portfolio | Animated one-page portfolio site, plain HTML/CSS/JS, content in one file | ₹2,000 | Commercial | downloads/aurora-portfolio-v1.0.0.zip |
| ClearPath Resume Kit | Two ATS-safe .docx styles, print-ready HTML, PDF, writing guide | ₹300 | Personal | downloads/clearpath-resume-kit-v1.0.0.zip |
| SmallBiz Tracker | Excel sales, expenses, GST and stock tracker with dashboard, 5,100+ formulas, no macros | ₹400 | Single business | downloads/smallbiz-tracker-v1.0.0.zip |
| QA Automation Bundle | Playwright starter with TestLens already in tools/testlens | ₹3,800 (save ₹700) | Team | downloads/qa-automation-bundle-v1.0.0.zip |
| Everything Bundle | All five | ₹5,500 (save ₹1,700) | each product's own | the five zips |

Prices are rounded on purpose: for a new, unknown seller a round price signals quality better than ₹499-style endings.

## Folders
- `products/` the source of each product (what goes in the zip). Each has README.md (usage guide), LICENSE.txt and CHANGELOG.md.
- `downloads/` the zips a buyer receives.
- `storefront/` the demo store: `index.html` plus `demos/` (live previews). Plain HTML, no build step. Buy and Checkout buttons are placeholders.
- `go-live/` the deploy-ready package: storefront with checkout, order page, draft legal pages, a Cloudflare Worker for Razorpay payments and signed downloads, and GO-LIVE.md with the steps.
- `build-scripts/` scripts that regenerate the Excel tracker and the resume files (paths inside point at the original build folder; change `OUT`/paths before rerunning), and a jsdom page check.

## What was checked
- Excel tracker: recalculated in LibreOffice, 5,146 formulas, 0 errors; example row flows through to Inventory and Dashboard correctly.
- TestLens: 5 self-tests pass (parsing, escaping of hostile test names, history and flaky detection, JSON input, exit codes); sample report runs in a simulated browser (jsdom) with no script errors.
- Playwright starter: all 11 API tests pass against the bundled demo shop; all 22 tests collect. The bundle's TestLens step builds a report from that run.
- Portfolio and storefront: scripts run in jsdom without errors; portfolio renders all sections.
- Resume: both .docx files reopen with the expected headings, no tables or images; PDF is 2 A4 pages.

## Not yet checked (no real browser was available in the build environment)
- The 11 Playwright UI tests have not been run in a real browser.
- Portfolio, storefront and resume HTML have not been viewed in a real browser or on a phone.
- The .docx files have not been opened in Microsoft Word or Google Docs.

## To start selling
Follow `go-live/GO-LIVE.md`. In short: open Cloudflare and Razorpay accounts (the same ones PelliVerse uses), fill `site/config.js`, approve the legal pages, upload the zips, add keys, deploy, then test-buy on a phone. Ask your accountant about GST before taking payments.
