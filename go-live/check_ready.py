#!/usr/bin/env python3
"""Pre-launch check: run `python check_ready.py` from the go-live folder before every deploy."""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
problems, notes = [], []
cfg = (HERE / "site" / "config.js").read_text(encoding="utf-8")
mode = re.search(r"MODE:\s*'(\w+)'", cfg).group(1)
mail = re.search(r"SUPPORT_EMAIL:\s*'([^']*)'", cfg).group(1)
city = re.search(r"CITY:\s*'([^']*)'", cfg).group(1)
if mode == "demo":
    problems.append("config.js MODE is 'demo': Buy buttons won't take payment")
if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", mail):
    problems.append("config.js SUPPORT_EMAIL is empty or not an email address")
if not city:
    problems.append("config.js CITY is empty (used in the terms)")
if not re.search(r"LEGAL_REVIEWED:\s*true", cfg):
    problems.append("config.js LEGAL_REVIEWED is not true: read legal/*.html first")
if mode == "links":
    for pid, url in re.findall(r"'?([\w-]+)'?:\s*'([^']*)'", cfg.split("LINKS:")[1].split("}")[0]):
        if not url.startswith("https://"):
            problems.append(f"config.js LINKS.{pid} has no https:// payment link")

# prices shown on the storefront must match the prices the Worker charges
site = (HERE / "site" / "index.html").read_text(encoding="utf-8")
shown = dict(re.findall(r"\{id:'([\w-]+)', name:'[^']*', kind:'[^']*', price:(\d+)", site))
shown.update({"b-" + k: v for k, v in re.findall(r"\{id:'(qa|all)', name:'[^']*', price:(\d+)", site)})
cat = (HERE / "worker" / "src" / "catalog.js").read_text(encoding="utf-8")
charged = dict(re.findall(r"'?([\w-]+)'?:\s*\{ name: '[^']*',\s*price: (\d+)", cat))
for pid in sorted(set(shown) | set(charged)):
    if shown.get(pid) != charged.get(pid):
        problems.append(f"price mismatch for {pid}: storefront {shown.get(pid)} vs worker {charged.get(pid)}")

files = re.findall(r"'([\w.-]+\.zip)'", cat)
dl = HERE.parent / "downloads"
for f in sorted(set(files)):
    if not (dl / f).exists():
        problems.append(f"downloads/{f} is missing (the Worker sells it)")
notes.append(f"mode: {mode}; {len(charged)} products priced; {len(set(files))} zip files referenced")

print("\n".join("  " + n for n in notes))
if problems:
    print("NOT READY:\n" + "\n".join(" - " + p for p in problems))
    sys.exit(1)
print("READY")
