'use strict';
/**
 * Extracts the BUILT Playwright starter zip (dist/zips/playwright-starter.zip) into .tmp/ and runs
 * its own sample tests with the locally installed @playwright/test + preinstalled chromium.
 * Fails unless every test passes on the first attempt (no flaky retries).
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const zip = path.join(ROOT, 'dist', 'zips', 'playwright-starter.zip');
const work = path.join(ROOT, '.tmp', 'starter-run');
const EXPECTED_TESTS = 5;

if (!fs.existsSync(zip)) {
  console.error(`Missing ${zip}. Run "npm run build:assets" first.`);
  process.exit(1);
}
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });

// scripts/py.js picks .venv's Python on Windows, Linux or macOS (or the system python3).
const unzip = spawnSync(process.execPath, [path.join(__dirname, 'py.js'), '-I', '-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zip, work], {
  stdio: 'inherit',
});
if (unzip.status !== 0) process.exit(unzip.status ?? 1);

function starterEnv() {
  // Run exactly as a buyer would locally: not CI, and against the bundled demo page.
  const env = { ...process.env };
  for (const k of ['CI', 'APP_URL', 'TEST_USER_EMAIL', 'TEST_USER_PASSWORD', 'FORCE_COLOR', 'NO_COLOR']) delete env[k];
  return env;
}

const cli = path.join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
const run = spawnSync(process.execPath, [cli, 'test', '--reporter=list'], {
  cwd: work,
  encoding: 'utf8',
  env: starterEnv(),
  timeout: 180_000, // never leave a hung browser behind
});
process.stdout.write(run.stdout);
process.stderr.write(run.stderr);

const passed = Number((run.stdout.match(/(\d+) passed/) || [])[1] || 0);
const flaky = /\d+ flaky/.test(run.stdout);
if (run.status !== 0 || passed !== EXPECTED_TESTS || flaky) {
  console.error(`\nStarter check FAILED: exit=${run.status} passed=${passed}/${EXPECTED_TESTS} flaky=${flaky}`);
  process.exit(1);
}
console.log(`\nStarter check OK: ${passed}/${EXPECTED_TESTS} passed from the shipped zip, no retries needed.`);
fs.rmSync(work, { recursive: true, force: true });
