import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import testlens  # noqa: E402

SAMPLE = ROOT / "samples" / "checkout-suite.xml"


def _payload(html: str) -> dict:
    m = re.search(r'<script id="testlens-data" type="application/json">(.*?)</script>', html, re.S)
    return json.loads(m.group(1))


def test_parse_junit_counts():
    tests = testlens.parse_junit(SAMPLE)
    s = testlens.summarize(tests)
    assert (s["total"], s["passed"], s["failed"], s["error"], s["skipped"]) == (14, 10, 2, 1, 1)
    assert s["passRate"] == round(100 * 10 / 13, 1)


def test_tags_and_attachments_read_from_properties():
    t = next(t for t in testlens.parse_junit(SAMPLE) if t["name"] == "test_remove_item_recalculates_total")
    assert t["tags"] == ["cart", "regression"]
    assert t["attachments"] == ["artifacts/test_remove_item_recalculates_total.png"]


def test_report_is_self_contained_and_script_safe(tmp_path):
    evil = tmp_path / "evil.xml"
    evil.write_text('<testsuite name="s"><testcase classname="c" name="x&lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt;">'
                    '<failure message="&lt;!-- boom"/></testcase></testsuite>')
    out = tmp_path / "r.html"
    assert testlens.main([str(evil), "-o", str(out)]) == 0
    html = out.read_text()
    assert "</script><script>alert(1)" not in html
    assert _payload(html)["tests"][0]["name"] == "x</script><script>alert(1)</script>"
    assert "http://" not in html and "https://" not in html  # no external requests


def test_history_marks_flaky(tmp_path):
    hist = tmp_path / "h.json"
    good = tmp_path / "good.xml"
    good.write_text('<testsuite name="s"><testcase classname="c" name="t1"/></testsuite>')
    bad = tmp_path / "bad.xml"
    bad.write_text('<testsuite name="s"><testcase classname="c" name="t1"><failure message="x"/></testcase></testsuite>')
    out = tmp_path / "r.html"
    testlens.main([str(good), "-o", str(out), "--history", str(hist)])
    testlens.main([str(bad), "-o", str(out), "--history", str(hist)])
    data = _payload(out.read_text())
    assert len(data["history"]) == 2
    assert data["tests"][0]["flaky"] is True


def test_json_input_and_fail_flag(tmp_path):
    src = tmp_path / "r.json"
    src.write_text(json.dumps({"tests": [{"suite": "a", "name": "b", "status": "fail", "duration": 1.5}]}))
    out = tmp_path / "r.html"
    rc = subprocess.run([sys.executable, str(ROOT / "testlens.py"), str(src), "-o", str(out), "--fail-on-failure"]).returncode
    assert rc == 1
    assert _payload(out.read_text())["tests"][0]["status"] == "failed"
