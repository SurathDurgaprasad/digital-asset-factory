"""Excel tracker: QA test execution tracker with a formula-driven dashboard and charts."""
from datetime import date, timedelta
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import BarChart, PieChart, Reference
from openpyxl.formatting.rule import CellIsRule, ColorScaleRule, FormulaRule
from openpyxl.styles import Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

from .common import (
    BODY_FONT, BORDER, LICENSE_TEXT, readme_text, set_widths, stamp_workbook, style_header_row,
)

MAX_ROW = 1000
STATUSES = ["Pass", "Fail", "Blocked", "Not Run"]
MODULES = ["Onboarding", "Wallet", "Payments", "Rewards", "Profile"]
TESTERS = ["Anika V.", "Rohan I.", "Meera K."]

# Fictional sample project: "Paylite", a made-up wallet app. Statuses are a fixed pattern so
# the sample is reproducible.
_PATTERN = ["Pass", "Pass", "Fail", "Pass", "Blocked", "Pass", "Not Run", "Pass", "Pass", "Fail"]


def sample_runs():
    runs = []
    start = date(2026, 11, 16)
    titles = {
        "Onboarding": ["Sign up with mobile number", "OTP retry limit", "KYC document upload", "Terms acceptance", "Skip tutorial", "Resume half-finished signup"],
        "Wallet": ["Add money by test card", "Balance updates after top-up", "Transaction history paging", "Download statement PDF", "Low balance warning", "Currency shown as INR"],
        "Payments": ["Pay merchant by QR", "Payment timeout handling", "Refund to wallet", "Duplicate payment guard", "Split bill with 3 people", "Payment receipt email"],
        "Rewards": ["Cashback credited", "Reward expiry notice", "Scratch card reveal", "Referral code applied", "Rewards balance total", "Opt out of rewards emails"],
        "Profile": ["Change display name", "Update email to example.com address", "Set app PIN", "Biometric unlock toggle", "Delete account request", "Logout from all devices"],
    }
    n = 0
    for mi, module in enumerate(MODULES):
        for ti, title in enumerate(titles[module]):
            status = _PATTERN[(n + mi) % len(_PATTERN)]
            run_date = start + timedelta(days=n // 6)
            runs.append({
                "Run ID": f"R-{n + 1:03d}",
                "Test Case ID": f"PL-{module[:3].upper()}-{ti + 1:02d}",
                "Title": title,
                "Module": module,
                "Cycle": "Cycle 1" if n < 15 else "Cycle 2",
                "Tester": TESTERS[n % 3],
                "Executed On": None if status == "Not Run" else run_date,
                "Status": status,
                "Defect ID": f"PL-BUG-{200 + n}" if status == "Fail" else None,
                "Notes": "Waiting on test card sandbox" if status == "Blocked" else None,
            })
            n += 1
    return runs


HEADERS = ["Run ID", "Test Case ID", "Title", "Module", "Cycle", "Tester", "Executed On", "Status", "Defect ID", "Notes"]


def build_workbook(path: Path):
    wb = Workbook()
    dash = wb.active
    dash.title = "Dashboard"
    log = wb.create_sheet("Execution Log")
    setup = wb.create_sheet("Setup")

    # --- Setup
    setup["A1"], setup["B1"] = "Setting", "Value"
    setup["A2"], setup["B2"] = "Project", "Paylite wallet app (fictional sample project)"
    setup["A3"], setup["B3"] = "Release", "3.1.0"
    setup["A4"], setup["B4"] = "Target pass rate", 0.9
    setup["B4"].number_format = "0%"
    setup["A6"] = "Statuses"
    setup["B6"] = "Modules"
    for i, s in enumerate(STATUSES):
        setup.cell(7 + i, 1, s)
    for i, m in enumerate(MODULES):
        setup.cell(7 + i, 2, m)
    setup["D1"] = "Edit the yellow cells. Statuses (A7:A10) feed the Status dropdown; modules (B7:B11) feed the Module dropdown and the dashboard table."
    for c in ("B2", "B3", "B4"):
        setup[c].fill = PatternFill("solid", fgColor="FFF7D6")
    style_header_row(setup)
    for c in ("A6", "B6"):
        setup[c].font = Font(name="Arial", bold=True)
    set_widths(setup, {"A": 18, "B": 46, "D": 60})

    # --- Execution Log
    log.append(HEADERS)
    runs = sample_runs()
    for run in runs:
        log.append([run[h] for h in HEADERS])
    style_header_row(log)
    for r in range(2, MAX_ROW + 1):
        log.cell(r, 7).number_format = "yyyy-mm-dd"
    for r in range(2, len(runs) + 2):
        for c in range(1, len(HEADERS) + 1):
            log.cell(r, c).font = BODY_FONT
            log.cell(r, c).border = BORDER
    set_widths(log, {"A": 8, "B": 13, "C": 36, "D": 12, "E": 9, "F": 11, "G": 12, "H": 10, "I": 12, "J": 32})
    log.freeze_panes = "A2"
    log.auto_filter.ref = f"A1:J{MAX_ROW}"
    dv = DataValidation(type="list", formula1="=Setup!$A$7:$A$10", allow_blank=True)
    dv.error, dv.errorTitle, dv.showErrorMessage = "Pick Pass, Fail, Blocked or Not Run.", "Unknown status", True
    dv.add(f"H2:H{MAX_ROW}")
    log.add_data_validation(dv)
    dvm = DataValidation(type="list", formula1="=Setup!$B$7:$B$11", allow_blank=True)
    dvm.add(f"D2:D{MAX_ROW}")
    log.add_data_validation(dvm)
    status_rng = f"H2:H{MAX_ROW}"
    fills = {"Pass": ("D7F0E0", "1F7A4D"), "Fail": ("F8D7D4", "B3261E"), "Blocked": ("FCE8C3", "8A5A00")}
    for word, (bg, fg) in fills.items():
        log.conditional_formatting.add(
            status_rng,
            FormulaRule(formula=[f'$H2="{word}"'], fill=PatternFill("solid", fgColor=bg), font=Font(bold=True, color=fg)),
        )
    # A failed run with no defect ID is flagged so nothing gets lost.
    log.conditional_formatting.add(
        f"I2:I{MAX_ROW}",
        FormulaRule(formula=['AND($H2="Fail",$I2="")'], fill=PatternFill("solid", fgColor="F8D7D4")),
    )

    # --- Dashboard
    S = f"'Execution Log'!$H$2:$H${MAX_ROW}"
    M = f"'Execution Log'!$D$2:$D${MAX_ROW}"
    dash["A1"] = "=\"Test execution dashboard: \"&Setup!B2"
    dash["A1"].font = Font(name="Arial", size=15, bold=True, color="13233A")
    dash["A2"] = "Every number on this sheet is a formula over the Execution Log. Do not type over them."
    dash["A2"].font = Font(name="Arial", size=9, italic=True, color="6B7785")
    dash["A4"], dash["B4"] = "Metric", "Value"
    metrics = [
        ("Total runs", f"=COUNTA('Execution Log'!$A$2:$A${MAX_ROW})"),
        ("Pass", f'=COUNTIF({S},"Pass")'),
        ("Fail", f'=COUNTIF({S},"Fail")'),
        ("Blocked", f'=COUNTIF({S},"Blocked")'),
        ("Not Run", f'=COUNTIF({S},"Not Run")'),
        ("Executed", "=B6+B7+B8"),
        ("Pass rate", "=IF(B10=0,0,B6/B10)"),
        ("Target pass rate", "=Setup!B4"),
        ("Open failures without defect ID", f"=COUNTIFS({S},\"Fail\",'Execution Log'!$I$2:$I${MAX_ROW},\"\")"),
    ]
    for i, (label, formula) in enumerate(metrics, start=5):
        dash.cell(i, 1, label).font = BODY_FONT
        dash.cell(i, 2, formula).font = Font(name="Arial", size=10, bold=True)
        dash.cell(i, 1).border = dash.cell(i, 2).border = BORDER
    dash["B11"].number_format = "0.0%"
    dash["B12"].number_format = "0%"
    style_header_row(dash, 4)
    dash.conditional_formatting.add("B11", FormulaRule(formula=["$B$11>=$B$12"], fill=PatternFill("solid", fgColor="D7F0E0")))
    dash.conditional_formatting.add("B11", FormulaRule(formula=["$B$11<$B$12"], fill=PatternFill("solid", fgColor="F8D7D4")))
    dash.conditional_formatting.add("B13", CellIsRule(operator="greaterThan", formula=["0"], fill=PatternFill("solid", fgColor="FCE8C3")))

    hdr = 16
    dash.cell(hdr, 1, "Module")
    for j, s in enumerate(STATUSES, start=2):
        dash.cell(hdr, j, s)
    dash.cell(hdr, 6, "Pass rate")
    style_header_row(dash, hdr)
    for i, module in enumerate(MODULES, start=hdr + 1):
        dash.cell(i, 1, f"=Setup!B{7 + MODULES.index(module)}")
        for j, s in enumerate(STATUSES, start=2):
            dash.cell(i, j, f'=COUNTIFS({M},$A{i},{S},"{s}")')
        dash.cell(i, 6, f"=IF(SUM(B{i}:D{i})=0,0,B{i}/SUM(B{i}:D{i}))").number_format = "0%"
        for c in range(1, 7):
            dash.cell(i, c).font = BODY_FONT
            dash.cell(i, c).border = BORDER
    last = hdr + len(MODULES)
    dash.conditional_formatting.add(
        f"F{hdr + 1}:F{last}",
        ColorScaleRule(start_type="num", start_value=0, start_color="F8D7D4", end_type="num", end_value=1, end_color="D7F0E0"),
    )
    set_widths(dash, {"A": 30, "B": 12, "C": 10, "D": 10, "E": 10, "F": 11})

    pie = PieChart()
    pie.title = "Runs by status"
    pie.add_data(Reference(dash, min_col=2, min_row=6, max_row=9), titles_from_data=False)
    pie.set_categories(Reference(dash, min_col=1, min_row=6, max_row=9))
    pie.height, pie.width = 7.5, 11
    _tidy(pie)
    dash.add_chart(pie, "H4")

    bar = BarChart()
    bar.type = "col"
    bar.grouping = "stacked"
    bar.overlap = 100
    bar.title = "Results by module"
    bar.add_data(Reference(dash, min_col=2, max_col=5, min_row=hdr, max_row=last), titles_from_data=True)
    bar.set_categories(Reference(dash, min_col=1, min_row=hdr + 1, max_row=last))
    bar.y_axis.title = "Runs"
    bar.height, bar.width = 8, 16
    _tidy(bar)
    bar.x_axis.delete = False
    bar.y_axis.delete = False
    bar.y_axis.title.overlay = False
    dash.add_chart(bar, "H20")

    stamp_workbook(wb, "QA execution tracker")
    wb.save(path)
    return runs


def _tidy(chart):
    chart.roundedCorners = False
    if chart.legend is not None:
        chart.legend.position = "b"
        chart.legend.overlay = False
    if chart.title is not None and hasattr(chart.title, "overlay"):
        chart.title.overlay = False


def build(out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    build_workbook(out_dir / "QA_Execution_Tracker.xlsx")
    (out_dir / "README.txt").write_text(readme_text("Excel tracker", [
        "File: QA_Execution_Tracker.xlsx",
        "",
        "Sheets:",
        "  Dashboard      Pass/Fail/Blocked/Not Run counts, pass rate vs target, per-module table, 2 charts",
        "  Execution Log  One row per test run. Status is a dropdown and colours itself.",
        "  Setup          Project name, release, target pass rate, status and module lists",
        "",
        "To start your own project: clear rows 2 onwards on Execution Log, edit Setup, then log runs.",
        "The sample project 'Paylite' is made up.",
    ]), encoding="utf-8")
    (out_dir / "LICENSE.txt").write_text(LICENSE_TEXT, encoding="utf-8")
