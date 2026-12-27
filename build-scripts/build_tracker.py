import datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.comments import Comment

OUT = "/home/user/daf/assets/smallbiz-tracker/SmallBiz-Tracker-v1.0.0.xlsx"
N = 500  # data rows per sheet
F = "Arial"
INK = "1F2A37"; ACC = "0F766E"; SOFT = "E6F2F1"; INPUT = "FFF7D6"
hdr_font = Font(name=F, bold=True, color="FFFFFF", size=10)
hdr_fill = PatternFill("solid", fgColor=ACC)
in_fill = PatternFill("solid", fgColor=INPUT)
calc_fill = PatternFill("solid", fgColor="F3F4F6")
thin = Side(style="thin", color="D1D5DB")
box = Border(left=thin, right=thin, top=thin, bottom=thin)
body = Font(name=F, size=10, color=INK)
blue = Font(name=F, size=10, color="0000FF")
INR = '"₹"#,##0.00;("₹"#,##0.00);"-"'
INR0 = '"₹"#,##0;("₹"#,##0);"-"'
DATE = "dd-mmm-yyyy"
MON = "mmm yyyy"

wb = Workbook()

def title(ws, text, sub):
    ws["A1"] = text; ws["A1"].font = Font(name=F, bold=True, size=16, color=INK)
    ws["A2"] = sub; ws["A2"].font = Font(name=F, size=10, color="6B7280")
    ws.sheet_view.showGridLines = False

def header(ws, row, cols, widths):
    for i, (c, w) in enumerate(zip(cols, widths), start=1):
        cell = ws.cell(row=row, column=i, value=c)
        cell.font = hdr_font; cell.fill = hdr_fill; cell.border = box
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        ws.column_dimensions[cell.column_letter].width = w
    ws.row_dimensions[row].height = 30
    ws.freeze_panes = ws.cell(row=row + 1, column=1)

# ---------------- Start Here
st = wb.active; st.title = "Start Here"
title(st, "SmallBiz Tracker", "Sales, expenses, GST and stock for a small Indian business, in one workbook. v1.0.0")
st.column_dimensions["A"].width = 26; st.column_dimensions["B"].width = 90
rows = [
    ("How it works", ""),
    ("1. Settings", "Type your business name and the first day of your financial year (1-Apr is usual in India). Edit the category and payment lists if you like."),
    ("2. Sales", "One row per invoice line. Fill the yellow columns; grey columns calculate themselves."),
    ("3. Expenses", "One row per bill or payment. Put the GST shown on the bill in 'GST paid' if you can claim it."),
    ("4. Inventory", "List each item once with its opening stock. 'Sold' is read from the Sales sheet by item name, so spell items the same way."),
    ("5. Dashboard", "Month-by-month sales, expenses, profit and GST for the financial year in Settings. Nothing to type here."),
    ("", ""),
    ("Colour key", ""),
    ("Yellow cells", "Inputs: type here."),
    ("Grey cells", "Formulas: please don't overwrite them."),
    ("Blue text", "Example values. Each sheet has one example row (row 5): overwrite or delete it."),
    ("", ""),
    ("Capacity", f"{N} rows on Sales, Expenses and Inventory. Insert rows inside the table to add more; copy the grey formulas down."),
    ("GST note", "This tracker helps you keep records. It is not a GST return and not tax advice: check figures with your accountant or the GST portal before filing."),
    ("Works in", "Microsoft Excel 2010 or later, LibreOffice Calc 7+, and Google Sheets (File > Import)."),
]
for i, (a, b) in enumerate(rows, start=4):
    st.cell(row=i, column=1, value=a).font = Font(name=F, bold=bool(a and not b) or a.endswith("cells") or a[:2].strip(".").isdigit(), size=11 if not b else 10, color=INK)
    c = st.cell(row=i, column=2, value=b); c.font = body; c.alignment = Alignment(wrap_text=True, vertical="top")
st["A11"].fill = in_fill; st["A12"].fill = calc_fill; st["A13"].font = Font(name=F, size=10, color="0000FF", bold=True)

# ---------------- Settings
se = wb.create_sheet("Settings")
title(se, "Settings", "Yellow cells are yours to change.")
se.column_dimensions["A"].width = 30; se.column_dimensions["B"].width = 26
se.column_dimensions["D"].width = 24; se.column_dimensions["E"].width = 4; se.column_dimensions["F"].width = 20; se.column_dimensions["H"].width = 14
settings = [("Business name", "Sunrise Traders"), ("Financial year starts", dt.date(2026, 4, 1)), ("GSTIN (optional)", ""), ("Currency", "INR (₹)")]
for i, (k, v) in enumerate(settings, start=4):
    se.cell(row=i, column=1, value=k).font = Font(name=F, bold=True, size=10, color=INK)
    c = se.cell(row=i, column=2, value=v); c.fill = in_fill; c.border = box; c.font = blue
se["B5"].number_format = DATE
se["B5"].comment = Comment("First day of your financial year. The Dashboard shows 12 months from here.", "SmallBiz Tracker")
lists = {"D": ("Expense categories", ["Rent", "Salaries", "Raw material", "Stock purchase", "Electricity", "Internet & phone", "Transport", "Marketing", "Software", "Repairs", "Bank charges", "Other"]),
         "F": ("Payment modes", ["UPI", "Cash", "Bank transfer", "Card", "Cheque", "Credit"]),
         "H": ("GST rates", [0, 0.05, 0.12, 0.18, 0.28])}
for col, (name, items) in lists.items():
    c = se[f"{col}9"]; c.value = name; c.font = hdr_font; c.fill = hdr_fill; c.border = box
    for j, it in enumerate(items, start=10):
        cell = se[f"{col}{j}"]; cell.value = it; cell.fill = in_fill; cell.border = box; cell.font = body
        if col == "H": cell.number_format = "0%"
    for j in range(10 + len(items), 26):
        cell = se[f"{col}{j}"]; cell.fill = in_fill; cell.border = box
se["A9"] = "Lists used by drop-downs"; se["A9"].font = Font(name=F, bold=True, size=10, color=INK)
se["A10"] = "Add items in the empty yellow cells below each list (up to row 25)."; se["A10"].font = body
se["A10"].alignment = Alignment(wrap_text=True)

# ---------------- Sales
sa = wb.create_sheet("Sales")
title(sa, "Sales", "One row per invoice line. Yellow = type, grey = automatic.")
cols = ["Date", "Invoice no.", "Customer", "Item", "Qty", "Rate (₹)", "GST rate", "Taxable value (₹)", "GST (₹)", "Invoice total (₹)", "Payment mode", "Paid?", "Month"]
header(sa, 4, cols, [13, 12, 22, 24, 7, 11, 9, 15, 12, 15, 14, 8, 11])
ex = [dt.date(2026, 4, 3), "INV-001", "Lakshmi Stores", "Basmati rice 5 kg", 10, 520, 0.05, None, None, None, "UPI", "Yes"]
for r in range(5, 5 + N):
    for c in range(1, 14):
        cell = sa.cell(row=r, column=c); cell.border = box; cell.font = body
        cell.fill = in_fill if c in (1, 2, 3, 4, 5, 6, 7, 11, 12) else calc_fill
    sa[f"A{r}"].number_format = DATE; sa[f"F{r}"].number_format = INR; sa[f"G{r}"].number_format = "0%"
    sa[f"H{r}"] = f'=IF(OR(E{r}="",F{r}=""),"",E{r}*F{r})'; sa[f"H{r}"].number_format = INR
    sa[f"I{r}"] = f'=IF(H{r}="","",ROUND(H{r}*N(G{r}),2))'; sa[f"I{r}"].number_format = INR
    sa[f"J{r}"] = f'=IF(H{r}="","",H{r}+I{r})'; sa[f"J{r}"].number_format = INR
    sa[f"M{r}"] = f'=IF(A{r}="","",DATE(YEAR(A{r}),MONTH(A{r}),1))'; sa[f"M{r}"].number_format = MON
for c, v in enumerate(ex, start=1):
    if v is not None:
        sa.cell(row=5, column=c, value=v).font = blue
last = 4 + N
dv = DataValidation(type="list", formula1="=Settings!$H$10:$H$25", allow_blank=True); sa.add_data_validation(dv); dv.add(f"G5:G{last}")
dv2 = DataValidation(type="list", formula1="=Settings!$F$10:$F$25", allow_blank=True); sa.add_data_validation(dv2); dv2.add(f"K5:K{last}")
dv3 = DataValidation(type="list", formula1='"Yes,No"', allow_blank=True); sa.add_data_validation(dv3); dv3.add(f"L5:L{last}")
dvd = DataValidation(type="date", operator="greaterThan", formula1="DATE(2000,1,1)", allow_blank=True, showErrorMessage=True, error="Please type a date, e.g. 03-Apr-2026"); sa.add_data_validation(dvd); dvd.add(f"A5:A{last}")
sa.conditional_formatting.add(f"L5:L{last}", CellIsRule(operator="equal", formula=['"No"'], fill=PatternFill("solid", fgColor="FDE2E2"), font=Font(name=F, color="B91C1C", bold=True)))
sa.auto_filter.ref = f"A4:M{last}"

# ---------------- Expenses
ep = wb.create_sheet("Expenses")
title(ep, "Expenses", "One row per bill or payment. Put claimable GST from the bill in 'GST paid'.")
cols = ["Date", "Vendor", "Category", "Description", "Amount before GST (₹)", "GST paid (₹)", "Total (₹)", "Payment mode", "Month"]
header(ep, 4, cols, [13, 22, 18, 30, 16, 13, 14, 14, 11])
ex = [dt.date(2026, 4, 5), "Ravi Properties", "Rent", "Shop rent, April", 15000, 0, None, "Bank transfer"]
for r in range(5, 5 + N):
    for c in range(1, 10):
        cell = ep.cell(row=r, column=c); cell.border = box; cell.font = body
        cell.fill = in_fill if c in (1, 2, 3, 4, 5, 6, 8) else calc_fill
    ep[f"A{r}"].number_format = DATE; ep[f"E{r}"].number_format = INR; ep[f"F{r}"].number_format = INR
    ep[f"G{r}"] = f'=IF(E{r}="","",E{r}+N(F{r}))'; ep[f"G{r}"].number_format = INR
    ep[f"I{r}"] = f'=IF(A{r}="","",DATE(YEAR(A{r}),MONTH(A{r}),1))'; ep[f"I{r}"].number_format = MON
for c, v in enumerate(ex, start=1):
    if v is not None:
        ep.cell(row=5, column=c, value=v).font = blue
dv = DataValidation(type="list", formula1="=Settings!$D$10:$D$25", allow_blank=True); ep.add_data_validation(dv); dv.add(f"C5:C{last}")
dv2 = DataValidation(type="list", formula1="=Settings!$F$10:$F$25", allow_blank=True); ep.add_data_validation(dv2); dv2.add(f"H5:H{last}")
dvd2 = DataValidation(type="date", operator="greaterThan", formula1="DATE(2000,1,1)", allow_blank=True, showErrorMessage=True, error="Please type a date"); ep.add_data_validation(dvd2); dvd2.add(f"A5:A{last}")
ep.auto_filter.ref = f"A4:I{last}"

# ---------------- Inventory
iv = wb.create_sheet("Inventory")
title(iv, "Inventory", "List each item once. 'Sold' comes from the Sales sheet, matched by item name.")
cols = ["SKU", "Item (same spelling as Sales)", "Unit", "Opening stock", "Stock added", "Sold", "In stock", "Reorder at", "Cost per unit (₹)", "Stock value (₹)", "Status"]
header(iv, 4, cols, [10, 28, 8, 11, 11, 9, 10, 10, 14, 15, 13])
ex = ["SKU-01", "Basmati rice 5 kg", "bag", 40, 20, None, None, 15, 430]
for r in range(5, 5 + N):
    for c in range(1, 12):
        cell = iv.cell(row=r, column=c); cell.border = box; cell.font = body
        cell.fill = in_fill if c in (1, 2, 3, 4, 5, 8, 9) else calc_fill
    iv[f"F{r}"] = f'=IF(B{r}="","",SUMIFS(Sales!$E$5:$E${last},Sales!$D$5:$D${last},B{r}))'
    iv[f"G{r}"] = f'=IF(B{r}="","",N(D{r})+N(E{r})-N(F{r}))'
    iv[f"J{r}"] = f'=IF(OR(B{r}="",I{r}=""),"",MAX(0,G{r})*I{r})'; iv[f"J{r}"].number_format = INR0
    iv[f"I{r}"].number_format = INR
    iv[f"K{r}"] = f'=IF(B{r}="","",IF(G{r}<=0,"Out of stock",IF(AND(H{r}<>"",G{r}<=H{r}),"Reorder","OK")))'
for c, v in enumerate(ex, start=1):
    if v is not None:
        iv.cell(row=5, column=c, value=v).font = blue
iv.conditional_formatting.add(f"K5:K{last}", CellIsRule(operator="equal", formula=['"Reorder"'], fill=PatternFill("solid", fgColor="FEF3C7"), font=Font(name=F, color="92400E", bold=True)))
iv.conditional_formatting.add(f"K5:K{last}", CellIsRule(operator="equal", formula=['"Out of stock"'], fill=PatternFill("solid", fgColor="FDE2E2"), font=Font(name=F, color="B91C1C", bold=True)))
iv.auto_filter.ref = f"A4:K{last}"

# ---------------- Dashboard
db = wb.create_sheet("Dashboard", 1)
title(db, "Dashboard", "")
db["A2"] = '=Settings!B4&"  ·  Financial year from "&TEXT(Settings!B5,"dd-mmm-yyyy")'
db["A2"].font = Font(name=F, size=10, color="6B7280")
widths = [14, 16, 16, 16, 16, 16, 16, 16]
for i, w in enumerate(widths, start=1):
    db.column_dimensions[chr(64 + i)].width = w
# KPI tiles row 4-5
kpis = [("Sales (excl. GST)", "=SUM(B10:B21)"), ("Expenses (excl. GST)", "=SUM(D10:D21)"), ("Profit", "=SUM(F10:F21)"), ("Net GST payable", "=SUM(G10:G21)"), ("Unpaid invoices", f'=SUMIFS(Sales!$J$5:$J${last},Sales!$L$5:$L${last},"No")'), ("Items to reorder", f'=COUNTIF(Inventory!$K$5:$K${last},"Reorder")+COUNTIF(Inventory!$K$5:$K${last},"Out of stock")')]
for i, (lab, f) in enumerate(kpis):
    col = 2 + i  # B..G
    L = db.cell(row=4, column=col, value=lab); L.font = Font(name=F, size=9, color="FFFFFF", bold=True); L.fill = PatternFill("solid", fgColor=INK); L.alignment = Alignment(horizontal="center", wrap_text=True)
    V = db.cell(row=5, column=col, value=f); V.font = Font(name=F, size=14, bold=True, color=ACC); V.fill = PatternFill("solid", fgColor=SOFT); V.alignment = Alignment(horizontal="center")
    V.number_format = "0" if lab == "Items to reorder" else INR0
db.row_dimensions[4].height = 28; db.row_dimensions[5].height = 30
cols = ["Month", "Sales (₹)", "GST collected (₹)", "Expenses (₹)", "GST paid (₹)", "Profit (₹)", "Net GST payable (₹)", "Invoices"]
for i, c in enumerate(cols, start=1):
    cell = db.cell(row=9, column=i, value=c); cell.font = hdr_font; cell.fill = hdr_fill; cell.border = box
    cell.alignment = Alignment(horizontal="center", wrap_text=True)
db.row_dimensions[9].height = 30
db["A8"] = "Month by month"; db["A8"].font = Font(name=F, bold=True, size=12, color=INK)
S = f"Sales!$M$5:$M${last}"; E = f"Expenses!$I$5:$I${last}"
for k in range(12):
    r = 10 + k
    db[f"A{r}"] = f"=EDATE(Settings!$B$5,{k})"; db[f"A{r}"].number_format = MON
    db[f"B{r}"] = f"=SUMIFS(Sales!$H$5:$H${last},{S},A{r})"
    db[f"C{r}"] = f"=SUMIFS(Sales!$I$5:$I${last},{S},A{r})"
    db[f"D{r}"] = f"=SUMIFS(Expenses!$E$5:$E${last},{E},A{r})"
    db[f"E{r}"] = f"=SUMIFS(Expenses!$F$5:$F${last},{E},A{r})"
    db[f"F{r}"] = f"=B{r}-D{r}"
    db[f"G{r}"] = f"=C{r}-E{r}"
    db[f"H{r}"] = f'=COUNTIFS({S},A{r},Sales!$B$5:$B${last},"<>")'
    for c in range(1, 9):
        cell = db.cell(row=r, column=c); cell.border = box; cell.font = body; cell.fill = calc_fill
        if 2 <= c <= 7: cell.number_format = INR0
tr = 22
db[f"A{tr}"] = "Year total"
for c in "BCDEFGH":
    db[f"{c}{tr}"] = f"=SUM({c}10:{c}21)"; db[f"{c}{tr}"].number_format = INR0 if c != "H" else "0"
for c in range(1, 9):
    cell = db.cell(row=tr, column=c); cell.font = Font(name=F, bold=True, size=10, color=INK); cell.fill = PatternFill("solid", fgColor=SOFT); cell.border = box
db["A24"] = "Expenses by category"; db["A24"].font = Font(name=F, bold=True, size=12, color=INK)
for i, c in enumerate(["Category", "This year (₹)", "Share"], start=1):
    cell = db.cell(row=25, column=i, value=c); cell.font = hdr_font; cell.fill = hdr_fill; cell.border = box
for j in range(12):
    r = 26 + j
    db[f"A{r}"] = f'=IF(Settings!$D${10+j}="","",Settings!$D${10+j})'
    db[f"B{r}"] = f'=IF(A{r}="","",SUMIFS(Expenses!$E$5:$E${last},Expenses!$C$5:$C${last},A{r},{E},">="&Settings!$B$5,{E},"<"&EDATE(Settings!$B$5,12)))'
    db[f"C{r}"] = f'=IF(OR(A{r}="",$D$22=0),"",B{r}/$D$22)'
    db[f"B{r}"].number_format = INR0; db[f"C{r}"].number_format = "0.0%"
    for c in range(1, 4):
        cell = db.cell(row=r, column=c); cell.border = box; cell.font = body; cell.fill = calc_fill
db["E24"] = "Note: GST figures are a record-keeping aid, not a GST return. Check with your accountant before filing."
db["E24"].font = Font(name=F, size=9, italic=True, color="6B7280")

ch = BarChart(); ch.type = "col"; ch.title = "Sales vs expenses"; ch.y_axis.title = "₹"
ch.add_data(Reference(db, min_col=2, min_row=9, max_row=21), titles_from_data=True)
ch.add_data(Reference(db, min_col=4, min_row=9, max_row=21), titles_from_data=True)
ch.set_categories(Reference(db, min_col=1, min_row=10, max_row=21))
ln = LineChart(); ln.add_data(Reference(db, min_col=6, min_row=9, max_row=21), titles_from_data=True)
ch += ln
ch.roundedCorners = False; ch.legend.overlay = False; ch.title.overlay = False; ch.y_axis.title.overlay = False
ch.x_axis.delete = False; ch.y_axis.delete = False; ch.x_axis.number_format = MON
ch.height = 8; ch.width = 20
db.add_chart(ch, "E26")

for ws in wb.worksheets:
    ws.sheet_properties.tabColor = ACC if ws.title in ("Start Here", "Dashboard") else "94A3B8"
wb.active = 0
wb.save(OUT)
print("saved", OUT)
