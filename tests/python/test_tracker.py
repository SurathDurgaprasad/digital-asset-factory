import zipfile

import openpyxl
import pytest

from helpers import evaluate_workbook

WB = "excel-tracker/QA_Execution_Tracker.xlsx"


@pytest.fixture(scope="module")
def wb(assets):
    return openpyxl.load_workbook(assets / WB)


@pytest.fixture(scope="module")
def log_rows(wb):
    ws = wb["Execution Log"]
    headers = [c.value for c in ws[1]]
    rows = []
    for r in range(2, ws.max_row + 1):
        if ws.cell(r, 1).value:
            rows.append(dict(zip(headers, [ws.cell(r, c).value for c in range(1, len(headers) + 1)])))
    return rows


def test_sheets(wb):
    assert wb.sheetnames == ["Dashboard", "Execution Log", "Setup"]


def test_execution_log_headers(wb):
    headers = [c.value for c in wb["Execution Log"][1]]
    assert headers == [
        "Run ID", "Test Case ID", "Title", "Module", "Cycle", "Tester",
        "Executed On", "Status", "Defect ID", "Notes",
    ]


def test_sample_project_is_present(wb, log_rows):
    assert len(log_rows) >= 25
    statuses = {r["Status"] for r in log_rows}
    assert {"Pass", "Fail", "Blocked", "Not Run"} <= statuses
    assert "fictional" in str(wb["Setup"]["B2"].value).lower()


def test_dashboard_counts_are_formulas(wb):
    ws = wb["Dashboard"]
    labels = {ws.cell(r, 1).value: ws.cell(r, 2).value for r in range(1, 20)}
    for label in ["Total runs", "Pass", "Fail", "Blocked", "Not Run", "Pass rate"]:
        assert label in labels, label
        assert str(labels[label]).startswith("="), f"{label} must be a formula"
    assert "COUNTIF" in labels["Pass"]


def test_dashboard_formulas_match_data(assets, wb, log_rows):
    values = evaluate_workbook(assets / WB)
    ws = wb["Dashboard"]
    row_of = {ws.cell(r, 1).value: r for r in range(1, 20)}
    count = lambda s: sum(1 for r in log_rows if r["Status"] == s)
    assert values["Dashboard", f"B{row_of['Total runs']}"] == len(log_rows)
    for s in ["Pass", "Fail", "Blocked", "Not Run"]:
        assert values["Dashboard", f"B{row_of[s]}"] == count(s), s
    executed = count("Pass") + count("Fail") + count("Blocked")
    assert values["Dashboard", f"B{row_of['Pass rate']}"] == pytest.approx(count("Pass") / executed)


def test_dashboard_by_module_table(assets, wb, log_rows):
    values = evaluate_workbook(assets / WB)
    ws = wb["Dashboard"]
    header_row = next(r for r in range(1, 40) if ws.cell(r, 1).value == "Module")
    assert [ws.cell(header_row, c).value for c in range(1, 6)] == ["Module", "Pass", "Fail", "Blocked", "Not Run"]
    r = header_row + 1
    seen = 0
    while ws.cell(r, 1).value:
        module = values["Dashboard", f"A{r}"]
        expected = sum(1 for x in log_rows if x["Module"] == module and x["Status"] == "Fail")
        assert values["Dashboard", f"C{r}"] == expected, module
        seen += 1
        r += 1
    assert seen == len({x["Module"] for x in log_rows})


def test_two_charts_on_dashboard(assets):
    with zipfile.ZipFile(assets / WB) as z:
        charts = [n for n in z.namelist() if n.startswith("xl/charts/chart")]
        assert len(charts) == 2
        xml = "".join(z.read(n).decode() for n in charts)
    # openpyxl writes the chart namespace as default, so match tag names without a prefix
    assert "pieChart>" in xml, "status chart should be a pie"
    assert "barChart>" in xml, "module chart should be a bar chart"
    assert "Dashboard" in xml  # series reference dashboard cells


def test_conditional_formatting_on_status(wb):
    cf = wb["Execution Log"].conditional_formatting
    ranges = [str(r.sqref) for r in cf]
    assert any(r.startswith("H2:H") for r in ranges), ranges
    rules = [rule for r in cf for rule in r.rules]
    formulas_text = " ".join(" ".join(rule.formula or []) for rule in rules)
    for word in ['"Pass"', '"Fail"', '"Blocked"']:
        assert word in formulas_text, word


def test_status_dropdown(wb):
    from helpers import validation_for

    dv = validation_for(wb["Execution Log"], "H2")
    assert dv is not None and dv.type == "list"
