"""TestLens: test case workbook + test plan template + bug report template."""
from datetime import date
from pathlib import Path

from docx.shared import Pt
from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

from .common import (
    BODY_FONT, BORDER, LICENSE_TEXT, WRAP, field_table, new_document, placeholder,
    readme_text, set_widths, stamp_workbook, style_header_row,
)

MAX_ROW = 500
PRIORITIES = ["P1", "P2", "P3", "P4"]
TC_STATUSES = ["Not Run", "Pass", "Fail", "Blocked", "Skipped"]
SEVERITIES = ["Critical", "Major", "Minor", "Trivial"]
DEFECT_STATUSES = ["New", "Open", "In Progress", "Fixed", "Retest", "Closed", "Rejected"]

# Fictional sample project: "Kitebook", a made-up event-booking web app.
REQUIREMENTS = [
    ("REQ-01", "User can sign in with email and password"),
    ("REQ-02", "User can reset a forgotten password by email link"),
    ("REQ-03", "User can search events by city and date"),
    ("REQ-04", "User can book up to 6 seats in one order"),
    ("REQ-05", "Booking confirmation shows seat numbers and total"),
    ("REQ-06", "User can cancel a booking up to 24 hours before the event"),
    ("REQ-07", "Organiser can export the attendee list as CSV"),
]

TEST_CASES = [
    # id, req, module, title, pre, steps, expected, actual, prio, status, by, on, defect
    ("TC-001", "REQ-01", "Auth", "Sign in with valid credentials", "Account asha.demo@example.com exists",
     "1. Open /signin\n2. Enter valid email and password\n3. Click Sign in", "Dashboard opens with user's name in header",
     "As expected", "P1", "Pass", "Anika V.", date(2026, 11, 2), None),
    ("TC-002", "REQ-01", "Auth", "Sign in with wrong password", "Account exists",
     "1. Enter valid email, wrong password\n2. Click Sign in", "Inline error 'Email or password is incorrect'",
     "As expected", "P1", "Pass", "Anika V.", date(2026, 11, 2), None),
    ("TC-003", "REQ-01", "Auth", "Lock account after 5 failed attempts", "Account exists",
     "1. Fail sign in 5 times\n2. Try a 6th time with correct password", "Account locked message, email sent",
     "6th attempt succeeds", "P2", "Fail", "Anika V.", date(2026, 11, 3), "BUG-101"),
    ("TC-004", "REQ-02", "Auth", "Reset link arrives and works once", "Mail catcher running",
     "1. Request reset\n2. Open link\n3. Set new password\n4. Reopen link", "Second use shows 'link expired'",
     "As expected", "P2", "Pass", "Rohan I.", date(2026, 11, 3), None),
    ("TC-005", "REQ-03", "Search", "Search by city returns only that city", "Seed data loaded",
     "1. Choose city 'Sample City'\n2. Search", "Every result card shows Sample City",
     "As expected", "P2", "Pass", "Rohan I.", date(2026, 11, 4), None),
    ("TC-006", "REQ-03", "Search", "Date filter excludes past events", "Seed data has past events",
     "1. Pick today's date\n2. Search", "No event earlier than today", "Past event shown",
     "P2", "Fail", "Rohan I.", date(2026, 11, 4), "BUG-102"),
    ("TC-007", "REQ-04", "Booking", "Book 6 seats", "Event has 10 free seats",
     "1. Select 6 seats\n2. Pay with test card", "Order created with 6 seats", "As expected",
     "P1", "Pass", "Meera K.", date(2026, 11, 5), None),
    ("TC-008", "REQ-04", "Booking", "Seventh seat is refused", "Event has 10 free seats",
     "1. Try selecting a 7th seat", "Seat picker shows 'Maximum 6 seats per order'", "",
     "P2", "Blocked", "Meera K.", date(2026, 11, 5), None),
    ("TC-009", "REQ-05", "Booking", "Confirmation shows seats and total", "Order placed",
     "1. Open confirmation page", "Seat numbers and total match the order", "Total missing GST line",
     "P2", "Fail", "Meera K.", date(2026, 11, 6), "BUG-103"),
    ("TC-010", "REQ-06", "Booking", "Cancel 48 hours before event", "Order for event in 2 days",
     "1. Open order\n2. Click Cancel booking", "Order cancelled, refund note shown", "",
     "P2", "Not Run", None, None, None),
    ("TC-011", "REQ-06", "Booking", "Cancel within 24 hours is refused", "Order for event in 12 hours",
     "1. Open order\n2. Look for Cancel", "Cancel button disabled with reason", "",
     "P3", "Not Run", None, None, None),
    ("TC-012", "REQ-05", "Booking", "Confirmation email matches page", "Order placed",
     "1. Open confirmation email", "Same seats and total as the page", "As expected",
     "P3", "Pass", "Anika V.", date(2026, 11, 6), None),
]
# REQ-07 is intentionally left without cases so the matrix shows the "Not covered" state.

DEFECTS = [
    # id, title, tc, module, sev, prio, status, by, opened, closed, assigned
    ("BUG-101", "Account not locked after 5 failed sign-ins", "TC-003", "Auth", "Major", "P1", "Fixed",
     "Anika V.", date(2026, 11, 3), None, "Dev Team A"),
    ("BUG-102", "Past events appear when filtering by today", "TC-006", "Search", "Minor", "P3", "Closed",
     "Rohan I.", date(2026, 11, 4), date(2026, 11, 9), "Dev Team B"),
    ("BUG-103", "Confirmation page total omits GST line", "TC-009", "Booking", "Major", "P2", "Open",
     "Meera K.", date(2026, 11, 6), None, "Dev Team A"),
]


def _lists_sheet(wb):
    ws = wb.create_sheet("Lists")
    ws.append(["Priority", "Test Status", "Severity", "Defect Status"])
    columns = [PRIORITIES, TC_STATUSES, SEVERITIES, DEFECT_STATUSES]
    for i in range(max(len(c) for c in columns)):
        ws.append([c[i] if i < len(c) else None for c in columns])
    style_header_row(ws)
    set_widths(ws, {"A": 12, "B": 14, "C": 12, "D": 15})
    return ws


def _list_validation(ws, rng, source, prompt):
    dv = DataValidation(type="list", formula1=f"={source}", allow_blank=True, showDropDown=False)
    dv.error = f"Pick a value from the list ({source.split('!')[0]} sheet)."
    dv.errorTitle = "Not in list"
    dv.prompt = prompt
    dv.showErrorMessage = True
    dv.showInputMessage = True
    dv.add(rng)
    ws.add_data_validation(dv)


def _status_colors(ws, rng, first_cell):
    colors = {"Pass": "D7F0E0", "Fail": "F8D7D4", "Blocked": "FCE8C3"}
    for word, fill in colors.items():
        ws.conditional_formatting.add(
            rng, FormulaRule(formula=[f'{first_cell}="{word}"'], fill=PatternFill("solid", fgColor=fill))
        )


def build_workbook(path: Path):
    wb = Workbook()
    readme = wb.active
    readme.title = "Read Me"
    rows = [
        ["TestLens workbook"],
        [],
        ["How to use"],
        ["1. Replace the sample 'Kitebook' rows (a made-up booking app) with your own requirements and test cases."],
        ["2. Columns with amber headers (Actual Result to Defect ID) are filled in during execution. Dropdowns come from the Lists sheet; edit that sheet to rename values."],
        ["3. Traceability Matrix counts linked, passed, failed and blocked cases per requirement by formula. Add a requirement row and copy the formulas down."],
        ["4. Defect Log 'Age (days)' counts from Reported On to Closed On, or to today while the defect is open."],
        [],
        ["Sheets"],
        ["Test Cases: one row per test case (validation set up to row 500)."],
        ["Defect Log: one row per defect, linked to a test case ID."],
        ["Traceability Matrix: requirement coverage, computed from Test Cases."],
        ["Lists: dropdown values."],
    ]
    for r in rows:
        readme.append(r)
    readme["A1"].font = Font(name="Arial", size=16, bold=True, color="13233A")
    for c in ("A3", "A9"):
        readme[c].font = Font(name="Arial", size=12, bold=True)
    readme.column_dimensions["A"].width = 120

    # --- Test Cases
    tc = wb.create_sheet("Test Cases")
    tc.append(["TC ID", "Requirement ID", "Module", "Title", "Preconditions", "Steps", "Expected Result",
               "Actual Result", "Priority", "Status", "Executed By", "Executed On", "Defect ID"])
    for row in TEST_CASES:
        tc.append(list(row))
    style_header_row(tc)
    set_widths(tc, {"A": 9, "B": 13, "C": 10, "D": 34, "E": 26, "F": 40, "G": 36, "H": 24, "I": 9,
                    "J": 10, "K": 13, "L": 12, "M": 10})
    for r in range(2, len(TEST_CASES) + 2):
        for c in range(1, 14):
            cell = tc.cell(r, c)
            cell.font = BODY_FONT
            cell.alignment = WRAP
            cell.border = BORDER
        tc.cell(r, 12).number_format = "yyyy-mm-dd"
    for col in ("H", "J", "K", "L", "M"):
        tc[f"{col}1"].fill = PatternFill("solid", fgColor="7A5C00")
    tc["J1"].comment = Comment("Fill in during execution. Values come from the Lists sheet.", "TestLens")
    tc.freeze_panes = "B2"
    tc.auto_filter.ref = f"A1:M{MAX_ROW}"
    _list_validation(tc, f"I2:I{MAX_ROW}", "Lists!$A$2:$A$5", "P1 = must fix before release")
    _list_validation(tc, f"J2:J{MAX_ROW}", "Lists!$B$2:$B$6", "Result of the latest run")
    date_dv = DataValidation(type="date", operator="greaterThan", formula1="DATE(2000,1,1)", allow_blank=True)
    date_dv.error = "Enter a date, for example 2026-11-02."
    date_dv.showErrorMessage = True
    date_dv.add(f"L2:L{MAX_ROW}")
    tc.add_data_validation(date_dv)
    for r in range(2, MAX_ROW + 1):
        tc.cell(r, 12).number_format = "yyyy-mm-dd"
    _status_colors(tc, f"J2:J{MAX_ROW}", "J2")

    # --- Defect Log
    dl = wb.create_sheet("Defect Log")
    dl.append(["Defect ID", "Title", "Linked Test Case", "Module", "Severity", "Priority", "Status",
               "Reported By", "Reported On", "Closed On", "Assigned To", "Age (days)"])
    for i, d in enumerate(DEFECTS, start=2):
        dl.append(list(d))
    for r in range(2, MAX_ROW + 1):
        dl.cell(r, 12).value = f'=IF(I{r}="","",IF(J{r}="",TODAY(),J{r})-I{r})'
        dl.cell(r, 12).number_format = "0"
        dl.cell(r, 9).number_format = "yyyy-mm-dd"
        dl.cell(r, 10).number_format = "yyyy-mm-dd"
    for r in range(2, len(DEFECTS) + 2):
        for c in range(1, 13):
            dl.cell(r, c).font = BODY_FONT
            dl.cell(r, c).border = BORDER
    style_header_row(dl)
    dl["L1"].comment = Comment("Formula: days from Reported On to Closed On, or to today if still open.", "TestLens")
    set_widths(dl, {"A": 10, "B": 44, "C": 15, "D": 10, "E": 10, "F": 9, "G": 12, "H": 13, "I": 12,
                    "J": 12, "K": 13, "L": 10})
    dl.freeze_panes = "B2"
    _list_validation(dl, f"E2:E{MAX_ROW}", "Lists!$C$2:$C$5", "Impact on the user")
    _list_validation(dl, f"F2:F{MAX_ROW}", "Lists!$A$2:$A$5", "Order to fix")
    _list_validation(dl, f"G2:G{MAX_ROW}", "Lists!$D$2:$D$8", "Where the defect is in its lifecycle")
    dl.conditional_formatting.add(
        f"E2:E{MAX_ROW}", FormulaRule(formula=['E2="Critical"'], fill=PatternFill("solid", fgColor="F8D7D4"),
                                      font=Font(bold=True, color="8A1C14")))

    # --- Traceability Matrix
    tm = wb.create_sheet("Traceability Matrix")
    tm.append(["Requirement ID", "Requirement", "Linked Cases", "Passed", "Failed", "Blocked", "Pass %", "Coverage"])
    rng_req = f"'Test Cases'!$B$2:$B${MAX_ROW}"
    rng_status = f"'Test Cases'!$J$2:$J${MAX_ROW}"
    for i, (rid, text) in enumerate(REQUIREMENTS, start=2):
        tm.append([
            rid, text,
            f"=COUNTIF({rng_req},A{i})",
            f'=COUNTIFS({rng_req},A{i},{rng_status},"Pass")',
            f'=COUNTIFS({rng_req},A{i},{rng_status},"Fail")',
            f'=COUNTIFS({rng_req},A{i},{rng_status},"Blocked")',
            f"=IF(C{i}=0,0,D{i}/C{i})",
            f'=IF(C{i}=0,"Not covered",IF(D{i}=C{i},"Covered, all passing",IF(E{i}>0,"Covered, failing","Covered, in progress")))',
        ])
        tm.cell(i, 7).number_format = "0%"
        for c in range(1, 9):
            tm.cell(i, c).font = BODY_FONT
            tm.cell(i, c).border = BORDER
    style_header_row(tm)
    set_widths(tm, {"A": 15, "B": 52, "C": 13, "D": 9, "E": 9, "F": 9, "G": 9, "H": 22})
    last = len(REQUIREMENTS) + 1
    tm.conditional_formatting.add(f"H2:H{last}", FormulaRule(formula=['H2="Not covered"'], fill=PatternFill("solid", fgColor="F8D7D4")))
    tm.conditional_formatting.add(f"H2:H{last}", FormulaRule(formula=['H2="Covered, failing"'], fill=PatternFill("solid", fgColor="FCE8C3")))
    tm.conditional_formatting.add(f"H2:H{last}", FormulaRule(formula=['H2="Covered, all passing"'], fill=PatternFill("solid", fgColor="D7F0E0")))
    tm.freeze_panes = "C2"

    _lists_sheet(wb)
    stamp_workbook(wb, "TestLens workbook")
    wb.save(path)


TEST_PLAN_SECTIONS = [
    ("Introduction", "State the product, release and purpose of this plan in two or three sentences. Example: 'This plan covers functional and regression testing of Kitebook release 2.4.'"),
    ("Scope", "List what is in scope for this release and the test levels that apply (unit, integration, system, UAT)."),
    ("Test Items", "Builds, services and documents under test, with version numbers."),
    ("Features to Be Tested", "One line per feature, using the requirement IDs from the TestLens workbook (REQ-01, REQ-02...)."),
    ("Features Not to Be Tested", "What is out of scope and why (for example: third-party payment page, tested by the vendor)."),
    ("Approach", "Test types and techniques: risk-based prioritisation, boundary values, exploratory sessions, automation coverage, regression strategy."),
    ("Entry and Exit Criteria", "Entry: build deployed to QA, smoke test passes, test data loaded. Exit: all P1 cases pass, no open Critical defects, pass rate at or above the agreed target."),
    ("Suspension and Resumption Criteria", "When testing stops (for example: smoke test fails, environment down more than 4 hours) and what must be true to restart."),
    ("Test Deliverables", "Test cases, execution results, defect log, traceability matrix, test summary report."),
    ("Test Environment", "URLs, browsers and devices, test accounts (use example.com addresses), data refresh schedule."),
    ("Schedule", "Milestones and dates. Fill in the table below."),
    ("Roles and Responsibilities", "Who writes, runs, reviews and signs off. Fill in the table below."),
    ("Risks and Contingencies", "Each risk with likelihood, impact and the plan if it happens."),
    ("Approvals", "Sign-off by the people named below."),
]


def build_test_plan(path: Path):
    doc = new_document("Test Plan Template")
    doc.add_paragraph("Test Plan", style="Title")
    field_table(doc, [
        ("Project", "Project or product name"),
        ("Release / version", "e.g. 2.4.0"),
        ("Document owner", "Name, role"),
        ("Last updated", "YYYY-MM-DD"),
        ("Status", "Draft / In review / Approved"),
    ])
    for title, hint in TEST_PLAN_SECTIONS:
        doc.add_heading(title, level=1)
        placeholder(doc.add_paragraph(), hint)
        if title == "Schedule":
            t = doc.add_table(rows=1, cols=3)
            t.style = "Table Grid"
            for c, h in zip(t.rows[0].cells, ["Milestone", "Owner", "Date"]):
                c.text = h
            for m in ["Test plan approved", "Test cases ready", "Execution cycle 1", "Regression", "Sign-off"]:
                cells = t.add_row().cells
                cells[0].text = m
        if title == "Roles and Responsibilities":
            t = doc.add_table(rows=1, cols=3)
            t.style = "Table Grid"
            for c, h in zip(t.rows[0].cells, ["Role", "Name", "Responsibilities"]):
                c.text = h
            for role in ["QA lead", "Test engineer", "Developer", "Product owner"]:
                t.add_row().cells[0].text = role
        if title == "Risks and Contingencies":
            t = doc.add_table(rows=1, cols=4)
            t.style = "Table Grid"
            for c, h in zip(t.rows[0].cells, ["Risk", "Likelihood", "Impact", "Contingency"]):
                c.text = h
            t.add_row().cells[0].text = "Test environment unavailable"
            t.add_row().cells[0].text = "Late delivery of build"
        if title == "Approvals":
            t = doc.add_table(rows=1, cols=4)
            t.style = "Table Grid"
            for c, h in zip(t.rows[0].cells, ["Name", "Role", "Signature", "Date"]):
                c.text = h
            for _ in range(3):
                t.add_row()
    doc.save(path)


def build_bug_report(path: Path):
    doc = new_document("Bug Report Template")
    doc.add_paragraph("Bug Report", style="Title")
    field_table(doc, [
        ("Defect ID", "BUG-000 (match the TestLens Defect Log)"),
        ("Title", "Short, specific: what fails, where, under which condition"),
        ("Reported By", "Name"),
        ("Reported On", "YYYY-MM-DD"),
        ("Severity", "Critical / Major / Minor / Trivial"),
        ("Priority", "P1 / P2 / P3 / P4"),
        ("Status", "New / Open / In Progress / Fixed / Retest / Closed / Rejected"),
        ("Linked Test Case", "TC-000"),
        ("Assigned To", "Name or team"),
    ])
    sections = [
        ("Summary", "One or two sentences a developer can read without opening anything else."),
        ("Environment", "Build/version, URL, browser and version, OS, device, test account (an example.com address)."),
        ("Steps to Reproduce", "Numbered steps from a known starting point. One action per step."),
        ("Expected Result", "What should happen, quoting the requirement ID if there is one."),
        ("Actual Result", "What happened instead, including exact error text."),
        ("Frequency", "Always / Intermittent (x of y attempts) / Once."),
        ("Attachments", "Screenshot, screen recording, console log, HAR file, Playwright trace."),
        ("Notes", "Workaround, related defects, first build where it appeared."),
    ]
    for title, hint in sections:
        doc.add_heading(title, level=1)
        p = doc.add_paragraph()
        placeholder(p, hint)
        p.paragraph_format.space_after = Pt(18)
    doc.save(path)


def build(out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    build_workbook(out_dir / "TestLens_Workbook.xlsx")
    build_test_plan(out_dir / "TestLens_Test_Plan_Template.docx")
    build_bug_report(out_dir / "TestLens_Bug_Report_Template.docx")
    (out_dir / "README.txt").write_text(readme_text("TestLens", [
        "Files:",
        "  TestLens_Workbook.xlsx             Test Cases, Defect Log, Traceability Matrix, Lists",
        "  TestLens_Test_Plan_Template.docx   14-section test plan with schedule, roles, risk and approval tables",
        "  TestLens_Bug_Report_Template.docx  Bug report with a field table and 8 sections",
        "",
        "Open the workbook in Excel 2016 or later, LibreOffice Calc or Google Sheets.",
        "Start on the 'Read Me' sheet.",
    ]), encoding="utf-8")
    (out_dir / "LICENSE.txt").write_text(LICENSE_TEXT, encoding="utf-8")
