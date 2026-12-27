"""QA resume kit: two resume styles, ATS keyword checklist, bullet-writing guide (all DOCX)."""
from pathlib import Path

from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

from .common import INK, LICENSE_TEXT, new_document, readme_text, shade_cell

PERSON = {
    "name": "Asha Example",
    "title": "QA Engineer, Automation",
    "phone": "+91 90000 00012",
    "email": "asha.example@example.com",
    "city": "Sample City, India",
    "link": "portfolio.example.com/asha",
}
SUMMARY = ("QA engineer with 4 years testing web and mobile payment apps. Built a Playwright + TypeScript "
           "suite of 320 tests that runs on every pull request in 9 minutes, and cut escaped defects by a third "
           "by adding risk-based regression to each release.")
SKILLS = {
    "Testing": "Test planning, test case design, exploratory testing, regression, UAT support, defect triage",
    "Automation": "Playwright, TypeScript, Selenium WebDriver, Java, page object model, CI pipelines",
    "API": "Postman, REST Assured, contract checks, JSON schema validation",
    "Tools": "Jira, TestRail, Git, GitHub Actions, SQL, Chrome DevTools",
}
EXPERIENCE = [
    ("QA Engineer", "Northstar Fintech (sample company)", "2024 - present", [
        "Built a Playwright + TypeScript suite of 320 UI and API tests that runs on every pull request in 9 minutes.",
        "Cut flaky test reruns from 14% to 2% by replacing fixed waits with web-first assertions and test-scoped data.",
        "Led risk-based regression for 11 monthly releases; escaped defects fell from 9 to 6 per quarter.",
    ]),
    ("Associate Test Engineer", "Acme Test Labs (sample company)", "2022 - 2024", [
        "Wrote and ran 600+ manual test cases for a booking web app across Chrome, Firefox and Safari.",
        "Logged 210 defects with reproducible steps and traces; 93% were accepted on first review.",
        "Automated the 40-case smoke pack with Selenium and Java, saving 5 hours per release.",
    ]),
]
PROJECTS = [
    ("Playwright starter framework", "Page objects, fixtures and trace-on-retry setup reused by 3 product teams."),
    ("API contract checks", "JSON schema checks in CI that caught 12 breaking changes before release."),
]
EDUCATION = [("B.Tech, Computer Science", "Sample Institute of Technology", "2022")]
CERTS = ["ISTQB Certified Tester Foundation Level (CTFL)", "Sample Cloud Practitioner (placeholder)"]


def _hint(doc_or_cell, text):
    p = doc_or_cell.add_paragraph()
    r = p.add_run(text)
    r.italic = True
    r.font.size = Pt(8.5)
    r.font.color.rgb = RGBColor(0x6B, 0x77, 0x85)
    return p


def _section(container, title, color=INK, size=11.5):
    p = container.add_paragraph()
    r = p.add_run(title.upper())
    r.bold = True
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(color)
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(3)
    _bottom_border(p)
    return p


def _bottom_border(paragraph):
    p_pr = paragraph._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    for k, v in {"w:val": "single", "w:sz": "6", "w:space": "1", "w:color": "9AA7B4"}.items():
        bottom.set(qn(k), v)
    bdr.append(bottom)
    p_pr.append(bdr)


def _bullet(container, text):
    p = container.add_paragraph(text, style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    return p


def _margins(doc, cm=1.8):
    for s in doc.sections:
        s.left_margin = s.right_margin = Cm(cm)
        s.top_margin = s.bottom_margin = Cm(1.5)


def build_classic(path: Path):
    doc = new_document("QA Resume - Classic")
    _margins(doc)
    p = doc.add_paragraph()
    r = p.add_run(PERSON["name"])
    r.bold, r.font.size = True, Pt(20)
    p.add_run(f"\n{PERSON['title']}").font.size = Pt(12)
    doc.add_paragraph(f"{PERSON['city']} | {PERSON['phone']} | {PERSON['email']} | {PERSON['link']}")
    _hint(doc, "Replace every line with your own details. Keep it to one page for under 8 years of experience.")
    _section(doc, "Summary")
    doc.add_paragraph(SUMMARY)
    _section(doc, "Skills")
    for k, v in SKILLS.items():
        p = doc.add_paragraph()
        p.add_run(f"{k}: ").bold = True
        p.add_run(v)
        p.paragraph_format.space_after = Pt(1)
    _section(doc, "Experience")
    for role, company, dates, bullets in EXPERIENCE:
        p = doc.add_paragraph()
        p.add_run(f"{role}, {company}").bold = True
        p.add_run(f"    {dates}")
        p.paragraph_format.space_after = Pt(1)
        for b in bullets:
            _bullet(doc, b)
    _section(doc, "Projects")
    for name, desc in PROJECTS:
        p = doc.add_paragraph()
        p.add_run(f"{name}: ").bold = True
        p.add_run(desc)
    _section(doc, "Education")
    for deg, inst, yr in EDUCATION:
        doc.add_paragraph(f"{deg}, {inst}, {yr}")
    _section(doc, "Certifications")
    for c in CERTS:
        _bullet(doc, c)
    doc.save(path)


def build_modern(path: Path):
    doc = new_document("QA Resume - Modern")
    _margins(doc, 1.3)
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    side, main = table.rows[0].cells
    side.width, main.width = Cm(6.0), Cm(12.4)
    for col, w in zip(table.columns, (Cm(6.0), Cm(12.4))):
        col.width = w
    shade_cell(side, "E8EDF2")

    p = side.paragraphs[0]
    r = p.add_run(PERSON["name"])
    r.bold, r.font.size = True, Pt(17)
    r.font.color.rgb = RGBColor.from_string(INK)
    side.add_paragraph(PERSON["title"])
    _section(side, "Contact", size=10)
    for k in ("phone", "email", "city", "link"):
        side.add_paragraph(PERSON[k]).paragraph_format.space_after = Pt(1)
    _section(side, "Skills", size=10)
    for k, v in SKILLS.items():
        sp = side.add_paragraph()
        sp.add_run(k).bold = True
        side.add_paragraph(v).paragraph_format.space_after = Pt(4)
    _section(side, "Education", size=10)
    for deg, inst, yr in EDUCATION:
        side.add_paragraph(f"{deg}\n{inst}, {yr}")
    _section(side, "Certifications", size=10)
    for c in CERTS:
        side.add_paragraph(c).paragraph_format.space_after = Pt(2)

    main.paragraphs[0].add_run(" ")
    _section(main, "Summary")
    main.add_paragraph(SUMMARY)
    _section(main, "Experience")
    for role, company, dates, bullets in EXPERIENCE:
        mp = main.add_paragraph()
        mp.add_run(role).bold = True
        mp.add_run(f"\n{company}, {dates}").italic = True
        for b in bullets:
            _bullet(main, b)
    _section(main, "Projects")
    for name, desc in PROJECTS:
        mp = main.add_paragraph()
        mp.add_run(f"{name}: ").bold = True
        mp.add_run(desc)
    _hint(main, "Two-column layouts read well by people. For portals that parse resumes automatically, send the Classic version.")
    doc.save(path)


ATS_GROUPS = {
    "Manual Testing": ["Test planning", "Test case design", "Test scenarios", "Exploratory testing", "Regression testing",
                       "Smoke testing", "Sanity testing", "Functional testing", "UAT", "Boundary value analysis",
                       "Equivalence partitioning", "Defect lifecycle", "Root cause analysis"],
    "Test Automation": ["Playwright", "Selenium WebDriver", "Cypress", "TypeScript", "JavaScript", "Java", "Python",
                        "Page object model", "Test fixtures", "BDD", "Cucumber", "Flaky test reduction", "Parallel execution"],
    "API Testing": ["REST APIs", "Postman", "REST Assured", "JSON schema validation", "Contract testing",
                    "HTTP status codes", "Authentication tokens", "GraphQL"],
    "Performance Testing": ["JMeter", "k6", "Load testing", "Stress testing", "Response time percentiles", "Throughput"],
    "Tools and Process": ["Jira", "TestRail", "Git", "GitHub Actions", "Jenkins", "CI/CD", "Agile", "Scrum",
                          "SQL", "Docker", "Traceability matrix", "Test metrics"],
}


def build_ats_checklist(path: Path):
    doc = new_document("ATS Keyword Checklist for QA Engineers")
    doc.add_paragraph("ATS keyword checklist for QA engineers", style="Title")
    doc.add_paragraph(
        "Tick a keyword only if you can talk about it in an interview and it appears in the job advert. "
        "Use the exact spelling from the advert (for example 'Playwright', not 'PW'). Put each ticked keyword "
        "in a skills line and, where you can, in an experience bullet that shows a result.")
    for group, words in ATS_GROUPS.items():
        doc.add_heading(group, level=1)
        t = doc.add_table(rows=1, cols=3)
        t.style = "Table Grid"
        for c, h in zip(t.rows[0].cells, ["In advert", "Keyword", "Where it appears on my resume"]):
            c.text = h
            c.paragraphs[0].runs[0].bold = True
        for w in words:
            cells = t.add_row().cells
            cells[0].text = "☐"
            cells[1].text = w
    doc.add_heading("Format checks", level=1)
    for item in ["File is DOCX or PDF with real text, not a scanned image",
                 "Section headings use common words: Summary, Skills, Experience, Education",
                 "No text inside images, headers or text boxes",
                 "Dates use one format throughout (e.g. 2024 - present)",
                 "File name: Firstname_Lastname_QA_Resume.docx"]:
        doc.add_paragraph(f"☐ {item}")
    doc.save(path)


REWRITES = [
    ("Responsible for testing the app.", "Tested 4 releases of a booking web app across 3 browsers, logging 85 defects with reproducible steps."),
    ("Wrote automation scripts.", "Automated a 40-case smoke pack in Playwright, cutting release checks from 5 hours to 20 minutes."),
    ("Worked on API testing.", "Added JSON schema checks for 27 REST endpoints in CI, catching 12 breaking changes before release."),
    ("Fixed flaky tests.", "Cut flaky reruns from 14% to 2% by replacing fixed waits with web-first assertions."),
    ("Did regression testing.", "Ran risk-based regression for 11 monthly releases; escaped defects fell from 9 to 6 per quarter."),
    ("Good communication skills.", "Ran a weekly 15-minute defect triage with 2 dev teams, bringing median fix time from 6 to 3 days."),
    ("Used Jira and TestRail.", "Set up a TestRail-to-Jira traceability view so product owners could see coverage per requirement."),
    ("Helped new team members.", "Wrote a 1-page onboarding guide and paired with 3 new testers; each ran tests unaided in week one."),
]


def build_bullet_guide(path: Path):
    doc = new_document("Resume Bullet Writing Guide for QA Engineers")
    doc.add_paragraph("Writing resume bullets that show results", style="Title")
    doc.add_heading("The formula", level=1)
    doc.add_paragraph("Action verb + what you tested or built + how + the measurable result.")
    doc.add_paragraph("Example: 'Automated (action) the checkout smoke pack (what) with Playwright and fixtures (how), "
                      "cutting release checks from 5 hours to 20 minutes (result).'")
    doc.add_heading("Finding your numbers", level=1)
    for q in ["How many test cases, defects, releases, endpoints or devices?",
              "How long did something take before and after your change?",
              "What share of defects were accepted, fixed, or caught before release?",
              "How many people or teams used what you built?"]:
        doc.add_paragraph(q, style="List Bullet")
    doc.add_paragraph("If you do not have an exact number, use an honest estimate you can explain ('about 200'). "
                      "Never invent a figure.")
    doc.add_heading("Weak to strong rewrites", level=1)
    t = doc.add_table(rows=1, cols=2)
    t.style = "Table Grid"
    t.rows[0].cells[0].text, t.rows[0].cells[1].text = "Weak", "Strong"
    for c in t.rows[0].cells:
        c.paragraphs[0].runs[0].bold = True
    for weak, strong in REWRITES:
        cells = t.add_row().cells
        cells[0].text, cells[1].text = weak, strong
    doc.add_heading("Verbs that suit QA work", level=1)
    doc.add_paragraph("Automated, designed, traced, triaged, reproduced, isolated, reduced, validated, "
                      "profiled, documented, coached, prioritised, migrated, stabilised.")
    doc.add_heading("Checklist before you send", level=1)
    for item in ["Each bullet starts with a verb", "At least half the bullets have a number",
                 "No bullet longer than two lines", "Tools named exactly as in the job advert"]:
        doc.add_paragraph(f"☐ {item}")
    doc.save(path)


def build(out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    build_classic(out_dir / "QA_Resume_Classic.docx")
    build_modern(out_dir / "QA_Resume_Modern.docx")
    build_ats_checklist(out_dir / "ATS_Keyword_Checklist.docx")
    build_bullet_guide(out_dir / "Bullet_Writing_Guide.docx")
    (out_dir / "README.txt").write_text(readme_text("QA resume kit", [
        "Files:",
        "  QA_Resume_Classic.docx       One-column layout. Send this to job portals that parse resumes.",
        "  QA_Resume_Modern.docx        Two-column layout with a sidebar. Use for referrals and direct emails.",
        "  ATS_Keyword_Checklist.docx   52 keywords in 5 groups plus format checks",
        "  Bullet_Writing_Guide.docx    The action + method + result formula and 8 weak-to-strong rewrites",
        "",
        "The sample person 'Asha Example' and both companies are made up. Replace everything.",
    ]), encoding="utf-8")
    (out_dir / "LICENSE.txt").write_text(LICENSE_TEXT, encoding="utf-8")
