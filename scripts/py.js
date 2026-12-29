'use strict';
/**
 * Runs Python from the project's .venv on any OS (Windows: .venv\Scripts\python.exe,
 * Linux/macOS: .venv/bin/python), falling back to the system python3/python when there is no
 * .venv. Usage: node scripts/py.js <args...>   e.g. node scripts/py.js -m pytest tests/python -q
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const venv = process.platform === 'win32'
  ? path.join(ROOT, '.venv', 'Scripts', 'python.exe')
  : path.join(ROOT, '.venv', 'bin', 'python');
const candidates = fs.existsSync(venv) ? [venv] : process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python'];

for (const exe of candidates) {
  const r = spawnSync(exe, process.argv.slice(2), { stdio: 'inherit', cwd: ROOT });
  if (r.error && r.error.code === 'ENOENT') continue;
  process.exit(r.status ?? 1);
}
console.error('Python not found. Create the virtual environment first (see README.md).');
process.exit(1);
