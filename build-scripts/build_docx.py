#!/usr/bin/env python3
"""Build the ClearPath Resume Kit Word templates.

Outputs (into the product folder given as argv[1], default
/home/user/daf/assets/resume-template):
  resume.docx         - Classic style: accent name, thin rules under section headings
  resume-modern.docx  - Modern style: shaded header band (paragraph shading)

ATS rules kept in both:
  * single column, no tables, no text boxes, no images, no header/footer text
  * real Title / Heading 1 / Heading 2 / List Bullet styles
  * standard section names, plain-text contact line
"""
import sys
from pathlib import Path

from docx import Document
from docx.enum.text import WD_TAB_ALIGNMENT, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, Cm, RGBColor

sys.path.insert(0, str(Path(__file__).resolve().parent))
import resume_content as C  # noqa: E402

OUT_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/home/user/daf/assets/resume-template")

FONT = "Calibri"
BODY_PT = 10.5
TEXT = RGBColor(0x22, 0x22, 0x22)
MUTED = RGBColor(0x55, 0x5B, 0x63)

PAGE_W, PAGE_H = Cm(21.0), Cm(29.7)
MARGIN_LR, MARGIN_TB = Cm(1.8), Cm(1.5)
TEXT_W = PAGE_W - 2 * MARGIN_LR

THEMES = {
    "classic": {
        "accent": RGBColor(0x1F, 0x5F, 0x7A),   # deep teal
        "rule": "1F5F7A",
        "band": None,
    },
    "modern": {
        "accent": RGBColor(0x1E, 0x3A, 0x5F),   # navy
        "rule": "1E3A5F",
        "band": "1E3A5F",                        # header band fill
    },
}


# ---------- low-level XML helpers ----------

def set_style_font(style, name=FONT, size=None, bold=None, color=None, italic=None):
    """Set font on a style, removing theme-font attributes so the name sticks."""
    f = style.font
    f.name = name
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        if rfonts.get(qn(attr)) is not None:
            del rfonts.attrib[qn(attr)]
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)
    if size is not None:
        f.size = Pt(size)
    if bold is not None:
        f.bold = bold
    if italic is not None:
        f.italic = italic
    if color is not None:
        f.color.rgb = color
        c = rpr.find(qn("w:color"))
        for attr in ("w:themeColor", "w:themeShade", "w:themeTint"):
            if c is not None and c.get(qn(attr)) is not None:
                del c.attrib[qn(attr)]


def _ppr_child(ppr, tag):
    el = ppr.find(qn(tag))
    if el is None:
        el = OxmlElement(tag)
        ppr.append(el)
    return el


def _reorder_ppr(ppr):
    """Keep pPr children in schema order (Word is strict about this)."""
    order = ["w:pStyle", "w:keepNext", "w:keepLines", "w:pageBreakBefore", "w:framePr",
             "w:widowControl", "w:numPr", "w:suppressLineNumbers", "w:pBdr", "w:shd",
             "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap",
             "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN",
             "w:bidi", "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind",
             "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc",
             "w:textDirection", "w:textAlignment", "w:textboxTightWrap",
             "w:outlineLvl", "w:divId", "w:cnfStyle", "w:rPr", "w:sectPr", "w:pPrChange"]
    rank = {qn(t): i for i, t in enumerate(order)}
    kids = list(ppr)
    for k in kids:
        ppr.remove(k)
    for k in sorted(kids, key=lambda e: rank.get(e.tag, 99)):
        ppr.append(k)


def set_border(ppr, sides, color, sz=6, space=1):
    pbdr = ppr.find(qn("w:pBdr"))
    if pbdr is not None:
        ppr.remove(pbdr)
    pbdr = OxmlElement("w:pBdr")
    for side in ("top", "left", "bottom", "right"):
        if side in sides:
            b = OxmlElement(f"w:{side}")
            b.set(qn("w:val"), "single")
            b.set(qn("w:sz"), str(sz))
            b.set(qn("w:space"), str(space))
            b.set(qn("w:color"), color)
            pbdr.append(b)
    ppr.append(pbdr)
    _reorder_ppr(ppr)


def clear_border(ppr):
    pbdr = ppr.find(qn("w:pBdr"))
    if pbdr is not None:
        ppr.remove(pbdr)


def set_shading(ppr, fill):
    shd = _ppr_child(ppr, "w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    _reorder_ppr(ppr)


def set_char_spacing(style, twentieths):
    rpr = style.element.get_or_add_rPr()
    sp = rpr.find(qn("w:spacing"))
    if sp is None:
        sp = OxmlElement("w:spacing")
        rpr.append(sp)
    sp.set(qn("w:val"), str(twentieths))


# ---------- styles ----------

def configure_styles(doc, theme):
    accent = theme["accent"]
    st = doc.styles

    normal = st["Normal"]
    set_style_font(normal, size=BODY_PT, color=TEXT)
    pf = normal.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(2)
    pf.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    pf.line_spacing = 1.08

    title = st["Title"]
    set_style_font(title, size=24 if theme["band"] else 22, bold=True,
                   color=RGBColor(0xFF, 0xFF, 0xFF) if theme["band"] else accent)
    set_char_spacing(title, 0)
    tpf = title.paragraph_format
    tpf.space_before = Pt(0)
    tpf.space_after = Pt(0)
    tpf.line_spacing = 1.0
    clear_border(title.element.get_or_add_pPr())

    h1 = st["Heading 1"]
    set_style_font(h1, size=11.5, bold=True, color=accent)
    h1.font.all_caps = True
    set_char_spacing(h1, 15)
    hpf = h1.paragraph_format
    hpf.space_before = Pt(11)
    hpf.space_after = Pt(4)
    hpf.keep_with_next = True
    hpf.line_spacing = 1.0
    set_border(h1.element.get_or_add_pPr(), ("bottom",), theme["rule"],
               sz=8 if theme["band"] else 6, space=2)

    h2 = st["Heading 2"]
    set_style_font(h2, size=BODY_PT + 0.5, bold=True, color=TEXT)
    h2pf = h2.paragraph_format
    h2pf.space_before = Pt(6)
    h2pf.space_after = Pt(0)
    h2pf.keep_with_next = True
    h2pf.line_spacing = 1.0
    h2pf.tab_stops.add_tab_stop(TEXT_W, WD_TAB_ALIGNMENT.RIGHT)

    lb = st["List Bullet"]
    set_style_font(lb, size=BODY_PT, color=TEXT)
    lpf = lb.paragraph_format
    lpf.space_after = Pt(1.5)
    lpf.left_indent = Cm(0.55)
    lpf.first_line_indent = Cm(-0.4)

    # Small helper style for the organisation / location line under each role.
    from docx.enum.style import WD_STYLE_TYPE
    meta = st.add_style("Role Meta", WD_STYLE_TYPE.PARAGRAPH)
    meta.base_style = normal
    set_style_font(meta, size=BODY_PT, italic=False, color=accent)
    meta.paragraph_format.space_after = Pt(2)
    meta.paragraph_format.keep_with_next = True

    note = st.add_style("Sample Note", WD_STYLE_TYPE.PARAGRAPH)
    note.base_style = normal
    set_style_font(note, size=8, italic=True, color=MUTED)
    note.paragraph_format.space_before = Pt(10)


# ---------- content blocks ----------

def add_header(doc, theme):
    band = theme["band"]
    name = doc.add_paragraph(C.NAME, style="Title")
    headline = doc.add_paragraph()
    hr = headline.add_run(C.HEADLINE)
    hr.font.size = Pt(12)
    hr.bold = True
    contact = doc.add_paragraph()
    cr = contact.add_run(" | ".join(C.CONTACT))
    cr.font.size = Pt(9 if band else 9.5)

    if band:
        white = RGBColor(0xFF, 0xFF, 0xFF)
        hr.font.color.rgb = RGBColor(0xD6, 0xE4, 0xF0)
        cr.font.color.rgb = white
        for p in (name, headline, contact):
            ppr = p._p.get_or_add_pPr()
            set_shading(ppr, band)
            # Same-colour borders on all sides give the band inner padding;
            # identical borders on adjacent paragraphs merge into one block.
            set_border(ppr, ("top", "left", "bottom", "right"), band, sz=24, space=8)
            p.paragraph_format.left_indent = Cm(0.35)
            p.paragraph_format.right_indent = Cm(0.35)
            p.paragraph_format.space_after = Pt(0)
        headline.paragraph_format.space_before = Pt(2)
        contact.paragraph_format.space_before = Pt(3)
    else:
        hr.font.color.rgb = TEXT
        cr.font.color.rgb = MUTED
        headline.paragraph_format.space_before = Pt(2)
        headline.paragraph_format.space_after = Pt(1)


def add_section(doc, title):
    doc.add_paragraph(title, style="Heading 1")


def add_role_heading(doc, left, right):
    p = doc.add_paragraph(style="Heading 2")
    p.add_run(left)
    if right:
        r = p.add_run("\t" + right)
        r.bold = False
        r.font.color.rgb = MUTED


def add_bullets(doc, items):
    for b in items:
        doc.add_paragraph(b, style="List Bullet")


def build(theme_key, filename):
    theme = THEMES[theme_key]
    doc = Document()

    sec = doc.sections[0]
    sec.page_width, sec.page_height = PAGE_W, PAGE_H
    sec.left_margin = sec.right_margin = MARGIN_LR
    sec.top_margin = sec.bottom_margin = MARGIN_TB
    sec.header_distance = sec.footer_distance = Cm(0.8)

    configure_styles(doc, theme)
    add_header(doc, theme)

    add_section(doc, "Summary")
    doc.add_paragraph(C.SUMMARY)

    add_section(doc, "Skills")
    for label, items in C.SKILLS:
        p = doc.add_paragraph()
        p.add_run(label + ": ").bold = True
        p.add_run(items)

    add_section(doc, "Experience")
    for job in C.EXPERIENCE:
        add_role_heading(doc, job["title"], job["dates"])
        doc.add_paragraph(f'{job["org"]}, {job["location"]}', style="Role Meta")
        add_bullets(doc, job["bullets"])

    add_section(doc, "Projects")
    for pr in C.PROJECTS:
        add_role_heading(doc, pr["name"], pr["detail"])
        add_bullets(doc, pr["bullets"])

    add_section(doc, "Education")
    for ed in C.EDUCATION:
        add_role_heading(doc, ed["degree"], ed["dates"])
        doc.add_paragraph(f'{ed["org"]}, {ed["location"]}', style="Role Meta")

    add_section(doc, "Certifications")
    add_bullets(doc, C.CERTIFICATIONS)

    doc.add_paragraph(C.SAMPLE_NOTE, style="Sample Note")

    cp = doc.core_properties
    cp.title = f"{C.NAME} – Resume (ClearPath Resume Kit sample)"
    cp.author = "Digital Asset Factory"
    cp.last_modified_by = "Digital Asset Factory"
    cp.subject = "ClearPath Resume Kit v1.0.0"
    cp.keywords = "resume, ATS, test automation, QA, software engineer"
    cp.comments = "Template sample. All names, employers and figures are fictional."

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / filename
    doc.save(out)
    print("wrote", out)


if __name__ == "__main__":
    build("classic", "resume.docx")
    build("modern", "resume-modern.docx")
