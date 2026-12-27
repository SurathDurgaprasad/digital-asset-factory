import formulas
import openpyxl
import pytest
from docx import Document

from helpers import evaluate_workbook, headings, validation_for

WB = "testlens/TestLens_Workbook.xlsx"


@pytest.fixture(scope="module")
def wb(assets):
    return openpyxl.load_workbook(assets / WB)


def test_workbook_has_expected_sheets(wb):
    assert wb.sheetnames == ["Read Me", "Test Cases", "Defect Log", "Traceability Matrix", "Lists"]


def test_test_cases_headers(wb):
    headers = [c.value for c in wb["Test Cases"][1]]
    assert headers[:13] == [
        "TC ID", "Requirement ID", "Module", "Title", "Preconditions", "Steps",
        "Expected Result", "Actual Result", "Priority", "Status", "Executed By",
        "Executed On", "Defect ID",
    ]


def test_test_cases_has_sample_rows(wb):
    ws = wb["Test Cases"]
    ids = [ws.cell(r, 1).value for r in range(2, ws.max_row + 1) if ws.cell(r, 1).value]
    assert len(ids) >= 10
    assert all(i.startswith("TC-") for i in ids)


@pytest.mark.parametrize(
    "sheet,col,source",
    [
        ("Test Cases", "I", "Lists!$A$2:$A$5"),   # priority
        ("Test Cases", "J", "Lists!$B$2:$B$6"),   # status
        ("Defect Log", "E", "Lists!$C$2:$C$5"),   # severity
        ("Defect Log", "F", "Lists!$A$2:$A$5"),   # priority
        ("Defect Log", "G", "Lists!$D$2:$D$8"),   # defect status
    ],
)
def test_dropdown_validations(wb, sheet, col, source):
    dv = validation_for(wb[sheet], f"{col}2")
    assert dv is not None, f"no validation on {sheet}!{col}2"
    assert dv.type == "list"
    assert dv.formula1.replace("=", "") == source
    assert dv is validation_for(wb[sheet], f"{col}500"), "validation should cover rows to 500"


def test_date_validation_on_executed_on(wb):
    dv = validation_for(wb["Test Cases"], "L2")
    assert dv is not None and dv.type == "date"


def test_lists_sheet_values(wb):
    ws = wb["Lists"]
    col = lambda c, n: [ws[f"{c}{r}"].value for r in range(2, 2 + n)]
    assert col("A", 4) == ["P1", "P2", "P3", "P4"]
    assert col("B", 5) == ["Not Run", "Pass", "Fail", "Blocked", "Skipped"]
    assert col("C", 4) == ["Critical", "Major", "Minor", "Trivial"]
    assert col("D", 7) == ["New", "Open", "In Progress", "Fixed", "Retest", "Closed", "Rejected"]


def test_traceability_uses_formulas(wb):
    ws = wb["Traceability Matrix"]
    assert [c.value for c in ws[1]][:8] == [
        "Requirement ID", "Requirement", "Linked Cases", "Passed", "Failed", "Blocked", "Pass %", "Coverage",
    ]
    assert ws["C2"].value.startswith("=COUNTIF(")
    assert ws["D2"].value.startswith("=COUNTIFS(")
    assert "Pass" in ws["D2"].value


def test_defect_age_formula(wb):
    assert wb["Defect Log"]["L2"].value.startswith("=IF(")


def test_traceability_formulas_compute_correct_counts(assets, wb):
    """Evaluate the formulas and compare with counts taken straight from the sample data."""
    values = evaluate_workbook(assets / WB)
    tc = wb["Test Cases"]
    rows = [(tc.cell(r, 2).value, tc.cell(r, 10).value) for r in range(2, tc.max_row + 1) if tc.cell(r, 1).value]
    tm = wb["Traceability Matrix"]
    checked = 0
    for r in range(2, tm.max_row + 1):
        req = tm.cell(r, 1).value
        if not req:
            continue
        linked = sum(1 for q, _ in rows if q == req)
        passed = sum(1 for q, s in rows if q == req and s == "Pass")
        failed = sum(1 for q, s in rows if q == req and s == "Fail")
        assert values["Traceability Matrix", f"C{r}"] == linked, req
        assert values["Traceability Matrix", f"D{r}"] == passed, req
        assert values["Traceability Matrix", f"E{r}"] == failed, req
        checked += 1
    assert checked >= 5
    # at least one requirement is deliberately uncovered so the "Not covered" state is visible
    assert "Not covered" in [values["Traceability Matrix", f"H{r}"] for r in range(2, tm.max_row + 1)]


def test_closed_defect_age_is_days_between(assets, wb):
    values = evaluate_workbook(assets / WB)
    ws = wb["Defect Log"]
    for r in range(2, ws.max_row + 1):
        opened, closed = ws.cell(r, 9).value, ws.cell(r, 10).value
        if opened and closed:
            assert values["Defect Log", f"L{r}"] == (closed - opened).days
            return
    pytest.fail("sample data should contain at least one closed defect")


def test_test_plan_sections(assets):
    doc = Document(assets / "testlens/TestLens_Test_Plan_Template.docx")
    h = headings(doc, level=1)
    expected = [
        "Introduction", "Scope", "Test Items", "Features to Be Tested", "Features Not to Be Tested",
        "Approach", "Entry and Exit Criteria", "Suspension and Resumption Criteria", "Test Deliverables",
        "Test Environment", "Schedule", "Roles and Responsibilities", "Risks and Contingencies", "Approvals",
    ]
    assert h == expected
    assert doc.tables, "test plan should include at least one table (schedule / approvals)"


def test_bug_report_sections(assets):
    doc = Document(assets / "testlens/TestLens_Bug_Report_Template.docx")
    h = headings(doc, level=1)
    for section in ["Summary", "Environment", "Steps to Reproduce", "Expected Result", "Actual Result", "Attachments"]:
        assert section in h
    fields = [row.cells[0].text for row in doc.tables[0].rows]
    for f in ["Defect ID", "Severity", "Priority", "Status", "Linked Test Case"]:
        assert f in fields
