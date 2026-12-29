"""Entry point for `npm run build:assets`: builds dist/, then copies the library data and the
free download zips into site/ (site/data/catalog.js and site/downloads/)."""
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from factory.packaging import sha256_file  # noqa: E402
from factory.pipeline import ROOT, build_all, load_catalog  # noqa: E402



def check_catalog(catalog):
    """Refuse to build with a broken catalogue (same rules as scripts/check-site.js)."""
    ids = [p["id"] for p in catalog["products"]]
    if len(ids) != len(set(ids)):
        sys.exit("Product ids in config/catalog.json must be unique.")
    for b in catalog["bundles"]:
        unknown = [p for p in b["products"] if p not in ids]
        if unknown:
            sys.exit(f"Bundle {b['id']} lists unknown product(s): {', '.join(unknown)}")


def publish_downloads(out: Path, site: Path):
    """Copy the built zips into site/downloads/ so the static site can link to them directly."""
    downloads = site / "downloads"
    if downloads.exists():
        shutil.rmtree(downloads)
    shutil.copytree(out / "zips", downloads)
    zips = sorted(downloads.rglob("*.zip"))
    (downloads / "SHA256SUMS.txt").write_text(
        "".join(f"{sha256_file(z)}  {z.relative_to(downloads).as_posix()}\n" for z in zips), encoding="utf-8"
    )
    return downloads


def main():
    catalog = load_catalog()
    check_catalog(catalog)
    out = ROOT / "dist"
    build_all(out, catalog, log=print)
    site = ROOT / "site"
    (site / "data").mkdir(parents=True, exist_ok=True)
    shutil.copy2(out / "site-data" / "catalog.js", site / "data" / "catalog.js")
    publish_downloads(out, site)
    print(f"manifest: {out / 'manifest.json'}")
    print("library data: site/data/catalog.js")
    print("free downloads: site/downloads/")


if __name__ == "__main__":
    main()
