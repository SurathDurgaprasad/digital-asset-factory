"""Test helpers: formula evaluation (via the `formulas` package), validation lookup, docx headings."""
from functools import lru_cache
from pathlib import Path

import pytest
from openpyxl.worksheet.cell_range import CellRange


@lru_cache(maxsize=8)
def _evaluate(path_str):
    # Imported here so the structural tests still run where `formulas` is not installed;
    # only the tests that check evaluated formula results are skipped then.
    formulas = pytest.importorskip("formulas", reason="pip install formulas to evaluate workbook formulas")
    model = formulas.ExcelModel().loads(path_str).finish()
    solution = model.calculate()
    out = {}
    for key, ranged in solution.items():
        # keys look like "'[TestLens_Workbook.xlsx]TEST CASES'!A1" (sheet upper-cased)
        k = str(key)
        if "]" not in k or "!" not in k:
            continue
        sheet = k.split("]", 1)[1].rsplit("!", 1)[0].rstrip("'")
        cell = k.rsplit("!", 1)[1]
        if ":" in cell:
            continue
        v = ranged.value
        try:
            v = v.item() if hasattr(v, "item") else v[0][0]
        except Exception:
            pass
        if hasattr(v, "item"):
            v = v.item()
        out[(sheet.upper(), cell.upper())] = v
    return out


class _Values:
    def __init__(self, raw):
        self.raw = raw

    def __getitem__(self, key):
        sheet, cell = key
        v = self.raw[(sheet.upper(), cell.upper())]
        if isinstance(v, float) and v.is_integer():
            return int(v)
        return v


def evaluate_workbook(path: Path):
    return _Values(_evaluate(str(path)))


def validation_for(ws, coord):
    for dv in ws.data_validations.dataValidation:
        for rng in dv.sqref.ranges:
            if coord in CellRange(rng.coord):
                return dv
    return None


def headings(doc, level=1):
    name = f"Heading {level}"
    return [p.text.strip() for p in doc.paragraphs if p.style is not None and p.style.name == name]


def docx_text(doc):
    parts = [p.text for p in doc.paragraphs]
    for t in doc.tables:
        for row in t.rows:
            for c in row.cells:
                parts.append(c.text)
    return "\n".join(parts)
