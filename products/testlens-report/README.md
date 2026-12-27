# TestLens v1.0.0: HTML test report dashboard

Turn the JUnit XML your test runner already writes into **one self-contained HTML report** you can open offline, attach to a CI run, or email. No server, no database, no CDN, no npm. One Python file, standard library only.

## What the report shows
- Verdict badge, pass rate, passed / failed / skipped counts and total time
- Result mix bar and a per-suite table (failing suites first)
- Slowest tests
- Pass-rate trend across your last 30 runs, and **flaky** tags for tests that both passed and failed in the last 10 runs (needs `--history`)
- Every test with search, status filters and sorting; click a test for its failure message, stack trace, captured output and attachment links
- **Copy summary** button: a Markdown summary ready to paste into a pull request, Slack or Teams
- Light and dark themes, works on a phone, prints cleanly

## Quick start
```bash
python testlens.py samples/checkout-suite.xml -o report.html --title "Checkout regression"
```
Open `report.html` in any browser. `samples/sample-report.html` is a ready-made example.

## Options
| Option | What it does |
|---|---|
| `inputs` | One or more JUnit XML / TestLens JSON files, folders (searched recursively) or globs |
| `-o, --output` | Report file to write (default `testlens-report.html`) |
| `--title` | Report heading |
| `--env` | Environment label, e.g. `staging` (or set `TESTLENS_ENV`) |
| `--build` | Build label, e.g. `#142` (or set `TESTLENS_BUILD`) |
| `--history FILE` | Keeps the last 30 runs in FILE for the trend chart and flaky detection. Keep the file between CI runs (cache or artifact). |
| `--fail-on-failure` | Exit with code 1 when any test failed, so a CI step can fail |

## Getting JUnit XML from your runner
| Runner | Setting |
|---|---|
| pytest / pytest-playwright | `pytest --junitxml=test-results/junit.xml` |
| Playwright Test (JS/TS) | `reporter: [['junit', { outputFile: 'test-results/junit.xml' }]]` |
| Jest | `jest-junit` reporter |
| Maven Surefire / Gradle | `target/surefire-reports/*.xml` or `build/test-results/test/*.xml` |
| Robot Framework | `robot --xunit junit.xml` |
| Eggplant / any other tool | write the TestLens JSON format below |

Tags and attachments: add `<property name="tags" value="smoke,cart"/>` and `<property name="attachment1" value="artifacts/shot.png"/>` inside a `<testcase>` (pytest: `record_property("tags", "smoke")`).

## TestLens JSON format
```json
{"tests": [
  {"suite": "Checkout", "name": "Guest pays by UPI", "status": "failed", "duration": 9.8,
   "message": "Timeout waiting for 'Payment successful'", "detail": "stack trace…", "output": "",
   "tags": ["smoke"], "attachments": ["screens/upi.png"], "file": "checkout.suite"}
]}
```
`status` is one of `passed`, `failed`, `error`, `skipped` (`pass`/`fail` also accepted). `duration` is in seconds.

## GitHub Actions
```yaml
- name: Build TestLens report
  if: always()
  run: python tools/testlens/testlens.py test-results/junit.xml -o test-results/report.html --title "${{ github.repository }}" --build "#${{ github.run_number }}"
- uses: actions/upload-artifact@v4
  if: always()
  with: { name: test-report, path: test-results/report.html }
```
For trends in CI, restore `testlens-history.json` from `actions/cache` before the step and pass `--history testlens-history.json`.

## Customise
The look lives in `template/report-template.html` (plain CSS variables at the top: colours for passed, failed, error, skipped and accent). Keep the `/*__TESTLENS_DATA__*/null` marker in place.

## Safety
Test names and messages are escaped before display and the embedded data cannot break out of its script tag. Reports contain whatever your test output contains, so don't publish reports from runs that print secrets.

## Requirements
Python 3.8+ to build the report. Any current browser to view it. Run the self-tests with `python -m pytest tests`.
