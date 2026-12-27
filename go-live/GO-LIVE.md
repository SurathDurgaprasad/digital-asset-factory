# Going live: Digital Asset Factory

Everything in this folder is ready to deploy. What's left needs accounts in your name, which only you can open.

## What's here
- `site/` the storefront, order page (`order.html`), draft legal pages (`legal/`), 404 page, `robots.txt`, `_headers`. One settings file: `site/config.js`.
- `worker/` a Cloudflare Worker that serves the site and sells the downloads:
  creates a Razorpay order at the server's own prices (`src/catalog.js`), checks the payment signature, then hands out download links signed for 7 days that stream the zips from a private Cloudflare R2 bucket. Buyers can reopen their order page for fresh links.
  7 tests: `cd worker && npm test` (no accounts needed).
- `check_ready.py` run before every deploy: checks config, legal sign-off, that storefront prices match charged prices, and that every zip exists in `../downloads/`.

Uses the same Cloudflare and Razorpay accounts as the PelliVerse plan, so one set of sign-ups covers both.

## Running cost
Cloudflare Workers free plan and R2's free tier (10 GB) cover a store this size: about 2.5 MB of zips. Razorpay charges about 2% per payment plus 18% GST on that fee (about ₹7 on a ₹300 sale, about ₹130 on ₹5,500) and no setup fee, as noted in the PelliVerse hosting plan on Dec 26. A domain is optional at first: the Worker gets a free `workers.dev` address. A `.in` domain is about ₹616 plus GST a year.

## Accounts to open (you)
1. **Cloudflare** (free). If you've already opened it for PelliVerse, reuse it.
2. **Razorpay** business account. KYC asks for PAN, a bank account and a live website with terms, refund, privacy and contact details, so deploy first in demo mode (step 3 below) and give Razorpay that address. Use test mode until KYC is approved.
3. **Your accountant**: whether you need GST registration and what invoices to issue for digital sales.

## Steps
1. **Settings.** In `site/config.js` set `BUSINESS_NAME`, `SUPPORT_EMAIL` and `CITY`. Read the three pages in `site/legal/`, change what you disagree with, then set `LEGAL_REVIEWED: true`. Keep `MODE: 'demo'` for now.
2. **Tools.** Install Node.js 20 or later. Then:
   ```bash
   cd go-live/worker
   npm install
   npx wrangler login
   ```
3. **First deploy, still demo mode** (gives you a live address for Razorpay KYC):
   ```bash
   npx wrangler r2 bucket create daf-downloads
   npx wrangler deploy
   ```
   Wrangler prints the address, e.g. `https://digital-asset-factory.<your-subdomain>.workers.dev`.
4. **Upload the downloads** to the private bucket (repeat for each of the 6 zips):
   ```bash
   npx wrangler r2 object put daf-downloads/testlens-v1.0.0.zip --file ../../downloads/testlens-v1.0.0.zip --remote
   ```
5. **Secrets** (typed into your own terminal, never into chat or git). Start with Razorpay **test** keys:
   ```bash
   npx wrangler secret put RAZORPAY_KEY_ID
   npx wrangler secret put RAZORPAY_KEY_SECRET
   npx wrangler secret put RAZORPAY_WEBHOOK_SECRET   # any long random string; paste the same one in Razorpay
   npx wrangler secret put DOWNLOAD_SECRET           # long random string:
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
6. **Razorpay dashboard.** Add a webhook to `https://<your address>/api/webhook` for `payment.captured` and `order.paid`, with the webhook secret from step 5. Check that payment capture is automatic, so paid orders show as paid straight away.
7. **Switch on payments.** Set `MODE: 'razorpay'` in `site/config.js`, then `python ../check_ready.py` and `npx wrangler deploy`.
8. **Test on your phone** in test mode: buy the resume kit and a bundle with Razorpay's test UPI or card, check the order page, download every file, and check that a download link stops working once you change one character in it.
9. **Go live.** After KYC approval, put the **live** keys in with `secret put` again, deploy, make one real ₹300 purchase, then refund it from the Razorpay dashboard.
10. **Own domain (optional).** Cloudflare dashboard > Workers > digital-asset-factory > Domains & Routes.

## Changing a price
Change it in both `site/index.html` (the `P` and `B` lists) and `worker/src/catalog.js`, then run `check_ready.py`. It stops a deploy where the two disagree.

## Shipping an update (e.g. TestLens 1.0.1)
Upload the new zip under the same file name (step 4). Buyers get it the next time they open their order page.

## Simpler alternative: payment links
If you'd rather not run the Worker, set `MODE: 'links'` and paste one payment link per product into `LINKS` in `config.js`. The Buy buttons then open those links. Plain payment links usually don't deliver files by themselves, so choose a service that emails the file after payment, or you'll have to send each file by hand.

## Before the first real sale
- Run the Playwright UI tests once on your laptop (`pip install -r requirements.txt`, `python -m playwright install chromium`, `python -m pytest`). They couldn't run in the build environment because it had no browser.
- Open the store, every preview and the order page in Chrome and on a phone, in light and dark mode.
- Open both resume `.docx` files in Word or Google Docs.
