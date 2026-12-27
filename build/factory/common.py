"""Shared styling helpers and licence/readme text."""
from datetime import datetime

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

FONT = "Arial"
INK = "13233A"
HEADER_FILL = PatternFill("solid", fgColor="13233A")
HEADER_FONT = Font(name=FONT, bold=True, color="FFFFFF", size=10)
BODY_FONT = Font(name=FONT, size=10)
INPUT_FILL = PatternFill("solid", fgColor="FFF7D6")  # cells the buyer fills in
THIN = Side(style="thin", color="C9D2DC")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")
FIXED_TIME = datetime(2026, 12, 1, 9, 0, 0)  # stable document metadata

LICENSE_TEXT = """QA Template Shop - Licence (single buyer)

You may use these files for personal and commercial work: your own projects, your employer's
projects and client projects. You may edit them as much as you like.

You may not resell, sublicense, or share the original or edited template files as a template,
in a template marketplace, or in a free download. Sharing a filled-in document (for example a
test plan you wrote using the template) with your team or client is fine.

One licence covers one person. Teams buying for several people need one licence per person.

All sample names, companies, phone numbers and email addresses in these files are made up.

Files are provided as-is, without warranty.
"""


def style_header_row(ws, row=1):
    for cell in ws[row]:
        if cell.value is not None:
            cell.font = HEADER_FONT
            cell.fill = HEADER_FILL
            cell.alignment = Alignment(wrap_text=True, vertical="center")
            cell.border = BORDER


def set_widths(ws, widths):
    for col, w in widths.items():
        ws.column_dimensions[col].width = w


def stamp_workbook(wb, title):
    wb.properties.title = title
    wb.properties.creator = "QA Template Shop"
    wb.properties.created = FIXED_TIME
    wb.properties.modified = FIXED_TIME


def new_document(title):
    doc = Document()
    styles = doc.styles
    styles["Normal"].font.name = FONT
    styles["Normal"].font.size = Pt(11)
    styles["Normal"].element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    for name, size in [("Title", 24), ("Heading 1", 15), ("Heading 2", 12)]:
        st = styles[name]
        st.font.name = FONT
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor.from_string(INK)
        rfonts = st.element.rPr.rFonts if st.element.rPr is not None else None
        if rfonts is not None:
            for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
                if rfonts.get(qn(attr)) is not None:
                    del rfonts.attrib[qn(attr)]
            rfonts.set(qn("w:ascii"), FONT)
            rfonts.set(qn("w:hAnsi"), FONT)
    cp = doc.core_properties
    cp.title = title
    cp.author = "QA Template Shop"
    cp.created = FIXED_TIME
    cp.modified = FIXED_TIME
    cp.last_modified_by = "QA Template Shop"
    return doc


def placeholder(paragraph, text):
    """Grey italic hint text the buyer replaces."""
    run = paragraph.add_run(text)
    run.italic = True
    run.font.color.rgb = RGBColor(0x6B, 0x77, 0x85)
    return run


def shade_cell(cell, hex_fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tc_pr.append(shd)


def field_table(doc, rows, label_fill="E8EDF2"):
    table = doc.add_table(rows=0, cols=2)
    table.style = "Table Grid"
    for label, value in rows:
        cells = table.add_row().cells
        cells[0].text = label
        cells[0].paragraphs[0].runs[0].bold = True
        shade_cell(cells[0], label_fill)
        placeholder(cells[1].paragraphs[0], value)
    return table


def readme_text(name, lines):
    body = "\n".join(lines)
    return f"{name}\n{'=' * len(name)}\n\n{body}\n\nSample data in these files is made up. See LICENSE.txt for usage terms.\n"


def center(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return paragraph
