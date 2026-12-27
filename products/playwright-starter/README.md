# Playwright Python Starter v1.0.0

A clean, ready-to-run test automation framework: **Playwright + pytest**, page objects, an API client, data-driven tests, environment config, CI and Docker. It ships with a small demo shop so every example test runs on day one, with no app of your own and no internet needed after install.

## What's inside
```
config/          settings.py (env vars > config/<TEST_ENV>.env > defaults), local.env, staging.env.example
pages/           BasePage, LoginPage, ProductsPage, CartPage (page object model)
api/client.py    ShopApi: one place for base URL, auth token and headers (Playwright APIRequestContext)
data/            login_cases.json, cart_cases.csv (test data kept out of code)
utils/data.py    load_json / load_csv helpers
tests/ui/        login and cart journeys (smoke + regression markers)
tests/api/       products and orders API tests (api marker, no browser needed)
demo_app/        tiny shop + JSON API the examples run against (python -m demo_app.server)
.github/workflows/tests.yml   push/PR smoke run, nightly full run, artifacts upload
Dockerfile, Makefile, pytest.ini
```
22 example tests: 11 UI, 11 API.

## Quick start (Windows, macOS, Linux)
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m playwright install chromium
python -m pytest            # all tests, headless
python -m pytest -m smoke --headed --slowmo 300   # watch the smoke tests
python -m pytest -m api     # API only
```
Results land in `test-results/`: `junit.xml`, plus a screenshot, video and trace for every failed test. Open a trace with `python -m playwright show-trace test-results/artifacts/<test>/trace.zip`.

## Point it at your own app
1. Copy `config/staging.env.example` to `config/staging.env` and set `BASE_URL` (and `API_URL` if the API lives elsewhere).
2. Run `TEST_ENV=staging python -m pytest` (PowerShell: `$env:TEST_ENV="staging"; python -m pytest`).
3. Replace the page objects in `pages/` with your screens. Keep locators inside page objects; tests should read like steps.
4. Delete `demo_app/` and the example tests once your own tests are in.

Secrets: never commit passwords. In CI, set `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` as repository secrets and `BASE_URL`/`TEST_ENV` as variables; the workflow already reads them.

## Conventions this framework follows
- **Locators:** prefer `get_by_role`, `get_by_label` and `get_by_test_id`; avoid CSS chains and XPath.
- **Waiting:** no `sleep`. Use `expect(...)` web-first assertions; one default timeout is set in `config/*.env`.
- **One page object per screen**, returning the next page object when a step navigates (`ProductsPage.go_to_cart()`).
- **Data-driven cases** live in `data/`, parametrized with readable ids (`test_login_errors[locked-account]`).
- **Markers:** `smoke` (every push), `regression` (nightly), `api` (fast, no browser).
- **Isolation:** each test gets a fresh browser context from pytest-playwright, so tests can run in any order.

## Running in parallel
`pip install pytest-xdist` then `python -m pytest -n auto`. The demo app starts once per worker on its own port.

## CI
`.github/workflows/tests.yml` runs smoke tests on every push and pull request, and everything nightly. It uploads `test-results/` as an artifact. If you also bought **TestLens**, copy its folder to `tools/testlens/` and the workflow builds an HTML report automatically (`make report` does the same locally).

## Docker
```bash
docker build -t pw-suite .
docker run --rm -e BASE_URL=https://staging.your-app.example pw-suite -m smoke
```

## Requirements
Python 3.9+. Chromium by default; run Firefox or WebKit with `--browser firefox` / `--browser webkit` after `python -m playwright install firefox webkit`.

## Support
Questions or a bug in the template: reply to your purchase email with the version number from this file.
