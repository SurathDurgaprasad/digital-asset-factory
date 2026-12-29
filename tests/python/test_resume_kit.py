import pytest
from docx import Document

from helpers import docx_text, headings

KIT = "qa-resume-kit"


@pytest.mark.parametrize("name", ["QA_Resume_Classic.docx", "QA_Resume_Modern.docx"])
def test_resume_has_core_sections(assets, name):
    doc = Document(assets / KIT / name)
    text = docx_text(doc).upper()
    for section in ["SUMMARY", "SKILLS", "EXPERIENCE", "PROJECTS", "EDUCATION", "CERTIFICATIONS"]:
        assert section in text, f"{name} missing {section}"


def test_resume_styles_differ(assets):
    classic = Document(assets / KIT / "QA_Resume_Classic.docx")
    modern = Document(assets / KIT / "QA_Resume_Modern.docx")
    assert len(classic.tables) == 0, "classic is single-column, no layout tables"
    assert len(modern.tables) >= 1, "modern uses a two-column layout table"
    assert len(modern.tables[0].columns) == 2


@pytest.mark.parametrize("name", ["QA_Resume_Classic.docx", "QA_Resume_Modern.docx"])
def test_resume_uses_placeholder_contact_details(assets, name):
    text = docx_text(Document(assets / KIT / name))
    assert "@example.com" in text
    assert "+91 90000 000" in text


def test_ats_checklist(assets):
    doc = Document(assets / KIT / "ATS_Keyword_Checklist.docx")
    h = headings(doc, level=1)
    for group in ["Manual Testing", "Test Automation", "API Testing", "Performance Testing", "Tools and Process"]:
        assert group in h
    boxes = docx_text(doc).count("☐")
    assert boxes >= 40, f"expected 40+ checkbox items, got {boxes}"


def test_bullet_guide(assets):
    doc = Document(assets / KIT / "Bullet_Writing_Guide.docx")
    h = headings(doc, level=1)
    assert "The formula" in h
    assert "Weak to strong rewrites" in h
    rewrites = doc.tables[0]
    assert [c.text for c in rewrites.rows[0].cells] == ["Weak", "Strong"]
    assert len(rewrites.rows) >= 8
