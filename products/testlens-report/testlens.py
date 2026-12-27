#!/usr/bin/env python3
"""TestLens: turn JUnit XML (or TestLens JSON) results into one self-contained HTML report.

Usage:
  python testlens.py results.xml [more.xml ...] -o report.html
  python testlens.py results/ -o report.html --title "Nightly regression" --env "staging" \
      --history testlens-history.json

No third-party packages. Python 3.8+.
"""
from __future__ import annotations

import argparse
import datetime as _dt
import glob
import json
import os
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

__version__ = "1.0.0"
HERE = Path(__file__).resolve().parent
TEMPLATE = HERE / "template" / "report-template.html"
MARKER = "/*__TESTLENS_DATA__*/null"
MAX_TEXT = 8000  # characters kept per failure message / stack / output
HISTORY_KEEP = 30


def _num(v, default=0.0):
    try:
        return float(v)
    except (TypeError, ValueError):
        return default


def _clip(s: str | None) -> str:
    s = (s or "").strip()
    return s if len(s) <= MAX_TEXT else s[:MAX_TEXT] + "\n… (truncated)"


def parse_junit(path: Path) -> list[dict]:
    """Return a list of test dicts from one JUnit XML file."""
    tree = ET.parse(path)
    root = tree.getroot()
    suites = [root] if root.tag == "testsuite" else root.iter("testsuite")
    tests = []
    for suite in suites:
        sname = suite.get("name") or path.stem
        for case in suite.findall("testcase"):
            status, message, detail = "passed", "", ""
            for tag in ("failure", "error"):
                el = case.find(tag)
                if el is not None:
                    status = "failed" if tag == "failure" else "error"
                    message = el.get("message") or ""
                    detail = el.text or ""
                    break
            else:
                sk = case.find("skipped")
                if sk is not None:
                    status, message = "skipped", sk.get("message") or (sk.text or "")
            out = "\n".join(filter(None, [(case.findtext("system-out") or "").strip(),
                                           (case.findtext("system-err") or "").strip()]))
            props = {p.get("name"): p.get("value") for p in case.iter("property") if p.get("name")}
            tests.append({
                "suite": case.get("classname") or sname,
                "name": case.get("name") or "(unnamed)",
                "file": case.get("file") or "",
                "status": status,
                "duration": round(_num(case.get("time")), 3),
                "message": _clip(message),
                "detail": _clip(detail),
                "output": _clip(out),
                "tags": [t.strip() for t in (props.get("tags") or "").split(",") if t.strip()],
                "attachments": [v for k, v in props.items() if k.startswith("attachment")][:10],
            })
    return tests


def parse_json(path: Path) -> list[dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    raw = data.get("tests", data) if isinstance(data, dict) else data
    tests = []
    for t in raw:
        status = str(t.get("status", "passed")).lower()
        if status not in ("passed", "failed", "error", "skipped"):
            status = "failed" if status in ("fail", "broken") else "passed" if status == "pass" else "skipped"
        tests.append({
            "suite": str(t.get("suite", "default")), "name": str(t.get("name", "(unnamed)")),
            "file": str(t.get("file", "")), "status": status, "duration": round(_num(t.get("duration")), 3),
            "message": _clip(t.get("message")), "detail": _clip(t.get("detail")), "output": _clip(t.get("output")),
            "tags": [str(x) for x in t.get("tags", [])], "attachments": [str(x) for x in t.get("attachments", [])][:10],
        })
    return tests


def collect(inputs: list[str]) -> list[Path]:
    files: list[Path] = []
    for item in inputs:
        p = Path(item)
        if p.is_dir():
            files += sorted(p.rglob("*.xml")) + sorted(p.rglob("*.json"))
        else:
            matches = [Path(m) for m in glob.glob(item)]
            files += matches if matches else [p]
    seen, uniq = set(), []
    for f in files:
        if f.resolve() not in seen and f.name != "testlens-history.json":
            seen.add(f.resolve()); uniq.append(f)
    return uniq


def summarize(tests: list[dict]) -> dict:
    s = {k: 0 for k in ("passed", "failed", "error", "skipped")}
    for t in tests:
        s[t["status"]] += 1
    s["total"] = len(tests)
    s["duration"] = round(sum(t["duration"] for t in tests), 2)
    executed = s["total"] - s["skipped"]
    s["passRate"] = round(100.0 * s["passed"] / executed, 1) if executed else 0.0
    return s


def update_history(path: Path, run: dict, tests: list[dict]) -> list[dict]:
    hist = []
    if path.exists():
        try:
            hist = json.loads(path.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            print(f"warning: could not read {path}; starting a new history", file=sys.stderr)
    entry = {"at": run["generatedAt"], "label": run.get("build") or run["generatedAt"][:16].replace("T", " "),
             **{k: run["summary"][k] for k in ("total", "passed", "failed", "error", "skipped", "duration", "passRate")},
             "outcomes": {f'{t["suite"]}::{t["name"]}': t["status"][0] for t in tests}}
    hist = (hist + [entry])[-HISTORY_KEEP:]
    path.write_text(json.dumps(hist, separators=(",", ":")), encoding="utf-8")
    return hist


def flaky_keys(hist: list[dict], window: int = 10) -> set[str]:
    """A test is flaky when it both passed and failed within the last `window` runs."""
    seen: dict[str, set] = {}
    for h in hist[-window:]:
        for k, o in h.get("outcomes", {}).items():
            seen.setdefault(k, set()).add("p" if o == "p" else "f" if o in "fe" else "s")
    return {k for k, v in seen.items() if {"p", "f"} <= v}


def build(args) -> int:
    files = collect(args.inputs)
    if not files:
        print("error: no result files found", file=sys.stderr); return 2
    tests: list[dict] = []
    for f in files:
        if not f.exists():
            print(f"error: {f} not found", file=sys.stderr); return 2
        try:
            tests += parse_json(f) if f.suffix.lower() == ".json" else parse_junit(f)
        except (ET.ParseError, ValueError) as e:
            print(f"error: cannot parse {f}: {e}", file=sys.stderr); return 2
    run = {
        "tool": f"TestLens {__version__}", "title": args.title, "env": args.env, "build": args.build,
        "generatedAt": _dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "sources": [f.name for f in files], "summary": summarize(tests),
    }
    hist = update_history(Path(args.history), run, tests) if args.history else []
    flaky = flaky_keys(hist)
    for t in tests:
        t["flaky"] = f'{t["suite"]}::{t["name"]}' in flaky
    payload = {"run": run, "tests": tests,
               "history": [{k: v for k, v in h.items() if k != "outcomes"} for h in hist]}
    html = TEMPLATE.read_text(encoding="utf-8")
    if MARKER not in html:
        print("error: template marker missing", file=sys.stderr); return 2
    blob = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    blob = blob.replace("<", "\\u003c")  # keep the data inert inside <script>
    html = html.replace(MARKER, blob).replace("<title>TestLens report</title>",
                                             f"<title>{_escape(args.title)} · TestLens</title>")
    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    s = run["summary"]
    print(f"TestLens: {s['total']} tests, {s['passed']} passed, {s['failed'] + s['error']} failed, "
          f"{s['skipped']} skipped, pass rate {s['passRate']}% -> {out}")
    if args.fail_on_failure and (s["failed"] + s["error"]):
        return 1
    return 0


def _escape(s: str) -> str:
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="testlens", description=__doc__.splitlines()[0])
    ap.add_argument("inputs", nargs="+", help="JUnit XML or TestLens JSON files, folders or globs")
    ap.add_argument("-o", "--output", default="testlens-report.html")
    ap.add_argument("--title", default="Test report")
    ap.add_argument("--env", default=os.environ.get("TESTLENS_ENV", ""), help="environment label, e.g. staging")
    ap.add_argument("--build", default=os.environ.get("TESTLENS_BUILD", ""), help="build or run label, e.g. #142")
    ap.add_argument("--history", help="JSON file that keeps the last 30 runs for trends and flaky detection")
    ap.add_argument("--fail-on-failure", action="store_true", help="exit 1 when any test failed")
    ap.add_argument("--version", action="version", version=f"TestLens {__version__}")
    return build(ap.parse_args(argv))


if __name__ == "__main__":
    sys.exit(main())
