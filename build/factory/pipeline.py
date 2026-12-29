"""Build every product, zip each one, build bundle zips, write checksums and the library's data."""
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

from . import previews, resume_kit, testlens, tracker
from .common import LICENSE_TEXT
from .packaging import product_entries, sha256_file, write_manifest, write_zip

ROOT = Path(__file__).resolve().parents[2]
TEMPLATE_DIR = ROOT / "templates" / "playwright-starter"
JUNK = {"node_modules", "test-results", "playwright-report", "blob-report", ".cache"}


def load_catalog():
    return json.loads((ROOT / "config" / "catalog.json").read_text(encoding="utf-8"))


def build_playwright_starter(out_dir: Path):
    if out_dir.exists():
        shutil.rmtree(out_dir)
    shutil.copytree(TEMPLATE_DIR, out_dir, ignore=lambda d, names: [n for n in names if n in JUNK])
    (out_dir / "LICENSE.txt").write_text(LICENSE_TEXT, encoding="utf-8")


BUILDERS = {
    "testlens": testlens.build,
    "excel-tracker": tracker.build,
    "qa-resume-kit": resume_kit.build,
    "playwright-starter": build_playwright_starter,
}


def build_all(out: Path, catalog=None, log=lambda *_: None):
    catalog = catalog or load_catalog()
    out = Path(out)
    for sub in ("assets", "zips", "previews", "site-data"):
        if (out / sub).exists():
            shutil.rmtree(out / sub)
    products = {p["id"]: p for p in catalog["products"]}
    missing = set(products) - set(BUILDERS)
    if missing:
        raise RuntimeError(f"No builder for: {sorted(missing)}")

    outputs = []
    for pid, product in products.items():
        pdir = out / "assets" / pid
        BUILDERS[pid](pdir)
        entries = product_entries(pdir, product["files"])
        zpath = out / "zips" / f"{pid}.zip"
        write_zip(zpath, entries)
        outputs += [src for _, src in entries] + [zpath]
        log(f"built {pid}: {len(entries)} files -> {zpath.name}")

    for bundle in catalog["bundles"]:
        entries = []
        for pid in bundle["products"]:
            entries += product_entries(out / "assets" / pid, products[pid]["files"], prefix=f"{pid}/")
        zpath = out / "zips" / "bundles" / f"{bundle['id']}.zip"
        write_zip(zpath, entries)
        outputs.append(zpath)
        log(f"built bundle {bundle['id']}: {len(entries)} files")

    generated = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    write_manifest(out, outputs, generated)

    previews.write_previews(out / "previews", TEMPLATE_DIR)

    site_catalog = dict(catalog)
    def stats(zpath):
        return {"sha256": sha256_file(zpath), "bytes": zpath.stat().st_size}

    site_catalog["checksums"] = {pid: stats(out / "zips" / f"{pid}.zip") for pid in products}
    site_catalog["bundleChecksums"] = {
        b["id"]: stats(out / "zips" / "bundles" / f"{b['id']}.zip") for b in catalog["bundles"]
    }
    site_catalog["generatedAt"] = generated
    (out / "site-data").mkdir(parents=True, exist_ok=True)
    (out / "site-data" / "catalog.js").write_text(
        "window.CATALOG = " + json.dumps(site_catalog, indent=2, ensure_ascii=False) + ";\n", encoding="utf-8"
    )
    return out
