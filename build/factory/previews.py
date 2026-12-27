"""HTML previews built from the same sample data as the real files. scripts/render-previews.js
screenshots them into site/assets/previews/*.png."""
from html import escape
from pathlib import Path

from . import resume_kit, testlens, tracker

CSS = """
*{box-sizing:border-box} body{margin:0;font:13px/1.4 Arial,sans-serif;color:#13233a;background:#fff;width:1200px;height:750px;overflow:hidden}
.bar{background:#1d6f42;color:#fff;padding:6px 12px;font-size:12px;display:flex;gap:18px}
.bar b{font-weight:700}.tabs{display:flex;gap:2px;background:#e6e9ed;padding:4px 8px 0}
.tabs span{padding:5px 14px;background:#d3d8de;border-radius:4px 4px 0 0;font-size:12px}.tabs .on{background:#fff;font-weight:700}
table{border-collapse:collapse;width:100%}th{background:#13233a;color:#fff;text-align:left;padding:6px 8px;font-size:12px}
td{border:1px solid #d6dde4;padding:5px 8px;font-size:12px;vertical-align:top}
.Pass{background:#d7f0e0;color:#1f7a4d;font-weight:700}.Fail{background:#f8d7d4;color:#b3261e;font-weight:700}
.Blocked{background:#fce8c3;color:#8a5a00;font-weight:700}.wrap{padding:14px}
.kpis{display:flex;gap:12px;margin-bottom:14px}.kpi{border:1px solid #d6dde4;padding:10px 14px;min-width:150px}
.kpi b{display:block;font-size:26px}.page{background:#fff;box-shadow:0 1px 6px #0003;padding:36px 44px;width:560px;height:700px;overflow:hidden}
.desk{background:#e6e9ed;height:750px;display:flex;gap:30px;justify-content:center;align-items:flex-start;padding-top:24px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:12px;letter-spacing:.04em;border-bottom:1px solid #9aa7b4;margin:14px 0 6px;padding-bottom:2px}
.term{background:#13233a;color:#e6edf3;font:13px/1.5 Consolas,monospace;padding:18px;height:750px;display:grid;grid-template-columns:300px 1fr;gap:24px}
.ok{color:#7ee2a8}.dim{color:#8ea0b3}pre{margin:0;white-space:pre-wrap}
"""


def _doc(body):
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}</body></html>"


def testlens_html():
    rows = "".join(
        f"<tr><td>{tc[0]}</td><td>{tc[1]}</td><td>{tc[2]}</td><td>{escape(tc[3])}</td><td>{escape(tc[6])}</td>"
        f"<td>{tc[8]}</td><td class='{tc[9].replace(' ', '')}'>{tc[9]}</td><td>{tc[12] or ''}</td></tr>"
        for tc in testlens.TEST_CASES
    )
    return _doc(
        "<div class='bar'><b>TestLens_Workbook.xlsx</b><span>Status column: dropdown from Lists sheet</span></div>"
        "<div class='tabs'><span>Read Me</span><span class='on'>Test Cases</span><span>Defect Log</span>"
        "<span>Traceability Matrix</span><span>Lists</span></div><div class='wrap'><table><tr><th>TC ID</th>"
        "<th>Requirement ID</th><th>Module</th><th>Title</th><th>Expected Result</th><th>Priority</th><th>Status</th>"
        f"<th>Defect ID</th></tr>{rows}</table></div>"
    )


def tracker_html():
    runs = tracker.sample_runs()
    count = {s: sum(1 for r in runs if r["Status"] == s) for s in tracker.STATUSES}
    executed = count["Pass"] + count["Fail"] + count["Blocked"]
    rate = count["Pass"] / executed if executed else 0
    kpis = "".join(f"<div class='kpi'>{s}<b>{count[s]}</b></div>" for s in tracker.STATUSES)
    mod_rows = ""
    for m in tracker.MODULES:
        cells = "".join(
            f"<td>{sum(1 for r in runs if r['Module'] == m and r['Status'] == s)}</td>" for s in tracker.STATUSES
        )
        mod_rows += f"<tr><td>{m}</td>{cells}</tr>"
    bars = ""
    for s, color in [("Pass", "#1f7a4d"), ("Fail", "#b3261e"), ("Blocked", "#c98a1b"), ("Not Run", "#9aa7b4")]:
        bars += f"<div style='display:flex;align-items:center;gap:8px;margin:6px 0'><span style='width:70px'>{s}</span>" \
                f"<span style='height:22px;width:{count[s] * 22}px;background:{color}'></span>{count[s]}</div>"
    return _doc(
        "<div class='bar'><b>QA_Execution_Tracker.xlsx</b><span>Every number below is a formula over the Execution Log</span></div>"
        "<div class='tabs'><span class='on'>Dashboard</span><span>Execution Log</span><span>Setup</span></div>"
        f"<div class='wrap'><h1>Test execution dashboard: Paylite wallet app (fictional)</h1>"
        f"<div class='kpis'><div class='kpi'>Total runs<b>{len(runs)}</b></div>{kpis}"
        f"<div class='kpi'>Pass rate<b>{rate:.1%}</b></div></div>"
        "<div style='display:grid;grid-template-columns:1fr 1fr;gap:24px'><table><tr><th>Module</th><th>Pass</th><th>Fail</th>"
        f"<th>Blocked</th><th>Not Run</th></tr>{mod_rows}</table><div><b>Runs by status</b>{bars}</div></div></div>"
    )


def resume_html():
    p = resume_kit.PERSON
    exp = "".join(
        f"<p><b>{r}, {c}</b> {d}</p><ul>" + "".join(f"<li>{escape(b)}</li>" for b in bl) + "</ul>"
        for r, c, d, bl in resume_kit.EXPERIENCE
    )
    skills = "".join(f"<p><b>{k}:</b> {escape(v)}</p>" for k, v in resume_kit.SKILLS.items())
    classic = (f"<div class='page'><h1>{p['name']}</h1><div>{p['title']}</div><div>{p['city']} | {p['phone']} | {p['email']}</div>"
               f"<h2>SUMMARY</h2><p>{resume_kit.SUMMARY}</p><h2>SKILLS</h2>{skills}<h2>EXPERIENCE</h2>{exp}</div>")
    modern = (f"<div class='page' style='display:grid;grid-template-columns:170px 1fr;gap:18px;padding:0'>"
              f"<div style='background:#e8edf2;padding:30px 16px'><h1 style='font-size:19px'>{p['name']}</h1><div>{p['title']}</div>"
              f"<h2>CONTACT</h2><div>{p['phone']}</div><div>{p['email']}</div><h2>SKILLS</h2>"
              + "".join(f"<p><b>{k}</b><br>{escape(v)}</p>" for k, v in resume_kit.SKILLS.items()) +
              f"</div><div style='padding:30px 20px 0 0'><h2>SUMMARY</h2><p>{resume_kit.SUMMARY}</p><h2>EXPERIENCE</h2>{exp}</div></div>")
    return _doc(f"<div class='desk'>{classic}{modern}</div>")


def starter_html(template_dir: Path):
    spec = (template_dir / "tests" / "login.spec.ts").read_text(encoding="utf-8")
    tree = "\n".join([
        "playwright-starter/", "├─ .github/workflows/playwright.yml", "├─ demo-app/index.html",
        "├─ fixtures/test-fixtures.ts", "├─ pages/", "│  ├─ LoginPage.ts", "│  └─ TaskBoardPage.ts",
        "├─ tests/login.spec.ts", "├─ playwright.config.ts", "├─ tsconfig.json", "├─ package.json", "└─ README.md",
    ])
    run = "\n".join([
        "<span class='dim'>$ npm test</span>", "Running 5 tests using 5 workers",
        "<span class='ok'>  ✓</span> sign in › valid account reaches the task board",
        "<span class='ok'>  ✓</span> sign in › wrong password shows an error and stays on sign in",
        "<span class='ok'>  ✓</span> sign in › empty form asks for both fields",
        "<span class='ok'>  ✓</span> task board › adding and completing tasks updates the open count",
        "<span class='ok'>  ✓</span> task board › blank tasks are ignored",
        "", "<span class='ok'>  5 passed</span>",
    ])
    return _doc(f"<div class='term'><pre>{escape(tree)}\n\n{run}</pre><pre>{escape(spec[:1500])}</pre></div>")


def write_previews(out_dir: Path, template_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    pages = {
        "testlens": testlens_html(),
        "excel-tracker": tracker_html(),
        "qa-resume-kit": resume_html(),
        "playwright-starter": starter_html(template_dir),
    }
    for pid, html in pages.items():
        (out_dir / f"{pid}.html").write_text(html, encoding="utf-8")
    return list(pages)
