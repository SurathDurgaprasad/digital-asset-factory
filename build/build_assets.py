"""Entry point for `npm run build:assets`: builds dist/ and copies storefront data into site/."""
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from factory.pipeline import ROOT, build_all, load_catalog  # noqa: E402



def main():
    catalog = load_catalog()
    # Refuse to build with a broken price list (same rules as site/js/pricing.js).
    names = {p["id"]: p["priceInr"] for p in catalog["products"]}
    for b in catalog["bundles"]:
        total = sum(names[p] for p in b["products"])
        if b["priceInr"] >= total:
            sys.exit(f"Bundle {b['id']} ({b['priceInr']}) is not cheaper than its products ({total}).")
    out = ROOT / "dist"
    build_all(out, catalog, log=print)
    (ROOT / "site" / "data").mkdir(parents=True, exist_ok=True)
    shutil.copy2(out / "site-data" / "catalog.js", ROOT / "site" / "data" / "catalog.js")
    print(f"manifest: {out / 'manifest.json'}")
    print("storefront data: site/data/catalog.js")


if __name__ == "__main__":
    main()
