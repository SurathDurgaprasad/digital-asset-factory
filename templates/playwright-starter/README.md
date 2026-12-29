# Playwright starter (TypeScript)

A minimal Playwright + TypeScript project that passes on its first run. It tests a small demo
page shipped in `demo-app/`, so you need no server, account or network access to try it.

## Run it

```bash
npm install
npx playwright install chromium   # first time only, downloads the browser
npm test
```

Expected result: `5 passed`. Open the HTML report with `npm run report`.

## What is inside

| Path | What it does |
| --- | --- |
| `playwright.config.ts` | Retries (1 locally, 2 on CI), trace on first retry, screenshot and video on failure, HTML report |
| `pages/LoginPage.ts`, `pages/TaskBoardPage.ts` | Page objects. Locators use roles and labels so they survive CSS changes |
| `fixtures/test-fixtures.ts` | Custom fixtures: `appUrl`, `account`, `loginPage`, `boardPage`, and `signedIn` (a page already past sign-in) |
| `tests/login.spec.ts` | Five sample tests: sign-in success, wrong password, empty form, add/complete tasks, blank task |
| `demo-app/index.html` | The demo app under test (sign-in form and task board, plain HTML/JS) |
| `.github/workflows/playwright.yml` | GitHub Actions workflow: install, run, upload the report |

## Point it at your own app

1. Set `APP_URL` to your sign-in page, and `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` to a test
   account (use environment variables or your CI secret store; never commit passwords).
2. Update the locators in `pages/` to match your app.
3. Add a page object per screen and a fixture per reusable state (like `signedIn`).

## Debugging a failure

A failed test is retried once. The retry records a trace: open it with
`npx playwright show-trace test-results/<test-folder>/trace.zip`, or from the HTML report.

## Licence

MIT licence: free to use, change and share (see `LICENSE.txt`). Sample accounts use example.com
addresses and are made up.
