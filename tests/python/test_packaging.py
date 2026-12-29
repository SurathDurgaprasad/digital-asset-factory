import hashlib
import json
import re
import zipfile
from pathlib import Path

import openpyxl
import pytest
from docx import Document

from helpers import docx_text


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def test_each_product_has_a_zip_with_exactly_the_listed_files(built, catalog):
    for p in catalog["products"]:
        z = built / "zips" / f"{p['id']}.zip"
        assert z.exists(), z
        with zipfile.ZipFile(z) as zf:
            assert zf.testzip() is None
            names = sorted(n for n in zf.namelist() if not n.endswith("/"))
        assert names == sorted(p["files"]), p["id"]


def test_starter_zip_excludes_build_junk(built):
    with zipfile.ZipFile(built / "zips" / "playwright-starter.zip") as zf:
        for n in zf.namelist():
            assert not re.search(r"node_modules|test-results|playwright-report", n), n


def test_bundle_zips_contain_each_product_folder(built, catalog):
    products = {p["id"]: p for p in catalog["products"]}
    for b in catalog["bundles"]:
        with zipfile.ZipFile(built / "zips" / "bundles" / f"{b['id']}.zip") as zf:
            names = set(zf.namelist())
        expected = {f"{pid}/{f}" for pid in b["products"] for f in products[pid]["files"]}
        assert names == expected, b["id"]


def test_manifest_checksums_match_files(built):
    manifest = json.loads((built / "manifest.json").read_text(encoding="utf-8"))
    entries = manifest["files"]
    assert len(entries) >= 4 + 3  # product zips + bundle zips at minimum
    for e in entries:
        path = built / e["path"]
        assert path.exists(), e["path"]
        assert e["sha256"] == sha256(path), e["path"]
        assert e["bytes"] == path.stat().st_size


def test_sha256sums_file_matches_manifest(built):
    manifest = json.loads((built / "manifest.json").read_text(encoding="utf-8"))
    lines = (built / "SHA256SUMS.txt").read_text(encoding="utf-8").strip().splitlines()
    assert len(lines) == len(manifest["files"])
    for line, e in zip(lines, manifest["files"]):
        assert line == f"{e['sha256']}  {e['path']}"


def test_manifest_lists_all_zips(built, catalog):
    manifest = json.loads((built / "manifest.json").read_text(encoding="utf-8"))
    paths = {e["path"] for e in manifest["files"]}
    for p in catalog["products"]:
        assert f"zips/{p['id']}.zip" in paths
    for b in catalog["bundles"]:
        assert f"zips/bundles/{b['id']}.zip" in paths


def test_catalog_is_exported_for_the_library_site(built, catalog):
    js = (built / "site-data" / "catalog.js").read_text(encoding="utf-8")
    assert js.startswith("window.CATALOG = ")
    data = json.loads(js[len("window.CATALOG = "):].rstrip().rstrip(";"))
    assert data["bundles"] == catalog["bundles"]
    assert set(data["checksums"]) == {p["id"] for p in catalog["products"]}
    assert set(data["bundleChecksums"]) == {b["id"] for b in catalog["bundles"]}
    for entry in [*data["checksums"].values(), *data["bundleChecksums"].values()]:
        assert re.fullmatch(r"[0-9a-f]{64}", entry["sha256"]) and entry["bytes"] > 0


def test_catalog_has_no_prices(catalog):
    """Everything in the library is a free download: no price fields anywhere in the catalogue."""
    text = json.dumps(catalog).lower()
    for word in ("price", "currency", "inr", "discount"):
        assert word not in text, word


def test_build_publishes_free_downloads_into_the_site(tmp_path, catalog):
    import shutil

    import build_assets
    from factory.pipeline import build_all

    out = build_all(tmp_path / "dist", catalog)
    site = tmp_path / "site"
    site.mkdir()
    downloads = build_assets.publish_downloads(out, site)
    for p in catalog["products"]:
        assert (downloads / f"{p['id']}.zip").read_bytes() == (out / "zips" / f"{p['id']}.zip").read_bytes()
    for b in catalog["bundles"]:
        assert (downloads / "bundles" / f"{b['id']}.zip").is_file()
    sums = (downloads / "SHA256SUMS.txt").read_text(encoding="utf-8").splitlines()
    assert len(sums) == len(catalog["products"]) + len(catalog["bundles"])
    for line in sums:
        digest, rel = line.split("  ")
        assert sha256(downloads / rel) == digest
    shutil.rmtree(out)


EMAIL = re.compile(r"[\w.+-]+@([\w-]+\.)+[\w-]+")
PHONE = re.compile(r"\+\d[\d ]{8,}\d")


def _all_text(assets):
    for path in assets.rglob("*"):
        if path.suffix == ".docx":
            yield path, docx_text(Document(path))
        elif path.suffix == ".xlsx":
            wb = openpyxl.load_workbook(path)
            yield path, "\n".join(str(c.value) for ws in wb for row in ws.iter_rows() for c in row if c.value is not None)
        elif path.suffix in {".txt", ".md", ".html", ".ts", ".json", ".yml"}:
            yield path, path.read_text(encoding="utf-8")


def test_sample_data_uses_only_placeholder_emails_and_phones(assets):
    for path, text in _all_text(assets):
        for m in EMAIL.finditer(text):
            assert m.group(0).endswith("example.com"), f"{path.name}: {m.group(0)}"
        for m in PHONE.finditer(text):
            assert re.fullmatch(r"\+91 90000 000\d\d", m.group(0)), f"{path.name}: {m.group(0)}"


def test_every_product_ships_the_mit_licence_and_readme(assets, catalog):
    for p in catalog["products"]:
        lic = (assets / p["id"] / "LICENSE.txt").read_text(encoding="utf-8")
        assert lic.startswith("MIT License")
        assert "Copyright (c) 2026 Surath Durgaprasad" in lic
        assert "free of charge" in lic
        assert "single buyer" not in lic.lower() and "may not resell" not in lic.lower()
        assert any((assets / p["id"] / name).is_file() for name in ("README.txt", "README.md")), p["id"]


def test_licence_matches_the_repository_licence():
    from factory.common import LICENSE_TEXT

    repo = (Path(__file__).resolve().parents[2] / "LICENSE").read_text(encoding="utf-8")
    assert repo.strip() == LICENSE_TEXT.strip()


def test_library_licence_page_matches_shipped_licence():
    import html

    from factory.common import LICENSE_TEXT

    page = html.unescape((Path(__file__).resolve().parents[2] / "site" / "license.html").read_text(encoding="utf-8"))
    page = " ".join(page.split())
    for line in LICENSE_TEXT.strip().splitlines():
        if line.strip():
            assert line.strip() in page, line
