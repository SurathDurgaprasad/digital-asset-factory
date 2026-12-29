# Going live: Greenbar (digital-asset-factory)

Ported from the cloud build's `go-live/` package and adapted to this build: the Worker serves `site/`, prices come from `config/catalog.json` (the same file the storefront reads), and the checkout, payment check and download code is `src/store-api.js`, shared with the local preview server.

Nothing has been deployed. Every step below that needs an account is for the owner.

## What's here

- `worker/index.mjs` and `wrangler.toml`: a Cloudflare Worker that serves the storefront and runs the store API:
  - `POST /api/checkout` creates a Razorpay order at catalogue prices (the browser only sends item ids),
  - `POST /api/verify` checks the Razorpay signature, reads the order back from Razorpay and returns one signed download link per product (bundles expand),
  - `GET /download?token=` streams `zips/<product-id>.zip` from a private R2 bucket while the link is valid (24 hours; the order page gives fresh links whenever it is opened),
  - `POST /api/webhook` checks Razorpay's webhook signature and logs the event.
- `site/order.html`: the page buyers land on after paying. It can be bookmarked.
- `site/legal/terms.html`, `refunds.html`, `privacy.html`: **drafts** that show a yellow "draft" banner until `LEGAL_REVIEWED` is true. Business name, support email and city come from `site/config.js`.
- `scripts/check-ready.js` (`npm run check:ready`): run before every deploy. It fails while the settings are empty, the legal pages are not signed off, a zip is missing or `support@example.com` is still on a page.

Until `PAYMENT_PROVIDER = "razorpay"` is set in `wrangler.toml` and the Razorpay keys are in, the deployed store stays in demo mode: the cart shows "Payments not configured" and no order can be placed.

## Running cost

Cloudflare's Workers free plan and R2's free tier (10 GB) cover a store this size (the four zips are well under 10 MB). Razorpay charges about 2% per payment plus 18% GST on that fee and no setup fee (as noted in the cloud build's plan, December 2026; check Razorpay's current pricing). A domain is optional at first: the Worker gets a free `workers.dev` address.

## Accounts to open (owner)

1. **Cloudflare** (free).
2. **Razorpay** business account. KYC asks for PAN, a bank account and a live website with terms, refund, privacy and contact details, so deploy first in demo mode (step 3) and give Razorpay that address. Use test mode until KYC is approved.
3. **Your accountant**: whether you need GST registration and what invoices to issue for digital sales.

## Steps

1. **Settings.** In `site/config.js` set `BUSINESS_NAME`, `SUPPORT_EMAIL` and `CITY`. Replace `support@example.com` in the page footers. Read the three pages in `site/legal/`, change what you disagree with, then set `LEGAL_REVIEWED: true`.
2. **Build.** `npm install`, set up Python (see README.md), then `npm run build:assets`. This writes `dist/zips/*.zip` and `site/data/catalog.js`, which the deployed site needs.
3. **First deploy, still demo mode** (gives you a live address for Razorpay KYC). Wrangler is not a project dependency, so `npx` fetches it:
   ```bash
   npx wrangler@4 login
   npx wrangler@4 r2 bucket create daf-downloads
   npx wrangler@4 deploy
   ```
4. **Upload the zips** to the private bucket, one per product:
   ```bash
   # Linux/macOS
   for id in testlens excel-tracker qa-resume-kit playwright-starter; do
     npx wrangler@4 r2 object put "daf-downloads/zips/$id.zip" --file "dist/zips/$id.zip" --remote
   done
   ```
   ```powershell
   # Windows PowerShell
   foreach ($id in 'testlens','excel-tracker','qa-resume-kit','playwright-starter') {
     npx wrangler@4 r2 object put "daf-downloads/zips/$id.zip" --file "dist/zips/$id.zip" --remote }
   ```
5. **Secrets** (typed into your own terminal, never into chat or git). Start with Razorpay **test** keys:
   ```bash
   npx wrangler@4 secret put PAYMENT_PUBLIC_KEY        # Razorpay key id (rzp_test_...)
   npx wrangler@4 secret put PAYMENT_SECRET_KEY        # Razorpay key secret
   npx wrangler@4 secret put PAYMENT_WEBHOOK_SECRET    # any long random string; paste the same one in Razorpay
   npx wrangler@4 secret put DOWNLOAD_SIGNING_SECRET   # 32+ random characters, e.g.:
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
6. **Razorpay dashboard.** Add a webhook to `https://<your address>/api/webhook` for `payment.captured` and `order.paid`, with the webhook secret from step 5. Check that payment capture is automatic, so paid orders show as paid straight away.
7. **Switch on payments.** Set `PAYMENT_PROVIDER = "razorpay"` under `[vars]` in `wrangler.toml`, run `npm run check:ready`, then `npx wrangler@4 deploy`.
8. **Test on your phone** in test mode: buy one product and one bundle with Razorpay's test UPI or card, check the order page, download every file, and check that a download link stops working once you change one character in it.
9. **Go live.** After KYC approval, put the **live** keys in with `secret put` again, deploy, make one real purchase, then refund it from the Razorpay dashboard.
10. **Own domain (optional).** Cloudflare dashboard > Workers > digital-asset-factory > Domains & Routes.

## Changing a price

Change it in `config/catalog.json` only, then `npm run build:assets` and `npm test`. The storefront and the Worker both read that file, and `validateCatalog` refuses a bundle that is not cheaper than its parts.

## Shipping an update

Rebuild, then upload the new zip under the same key (step 4). Buyers get it the next time they open their order page.

## Trying the checkout locally

`npm run serve` runs the same store API on http://127.0.0.1:4173. With `PAYMENT_PROVIDER=razorpay` and Razorpay **test** keys in `.env`, the cart's Checkout button opens Razorpay's test checkout. The automated tests use a fake Razorpay and never touch the network.
