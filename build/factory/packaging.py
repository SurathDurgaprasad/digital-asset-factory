"""Zips and checksum manifest."""
import hashlib
import json
import zipfile
from pathlib import Path

ZIP_TIME = (2026, 12, 1, 0, 0, 0)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def write_zip(zip_path: Path, entries):
    """entries: iterable of (arcname, source Path). Sorted, fixed timestamps."""
    zip_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for arcname, src in sorted(entries, key=lambda e: e[0]):
            info = zipfile.ZipInfo(arcname, date_time=ZIP_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            zf.writestr(info, Path(src).read_bytes())


def product_entries(product_dir: Path, files, prefix=""):
    missing = [f for f in files if not (product_dir / f).is_file()]
    if missing:
        raise FileNotFoundError(f"{product_dir.name}: missing {missing}")
    return [(f"{prefix}{f}", product_dir / f) for f in files]


def write_manifest(out: Path, paths, generated_at: str):
    entries = []
    for p in paths:
        rel = p.relative_to(out).as_posix()
        entries.append({"path": rel, "sha256": sha256_file(p), "bytes": p.stat().st_size})
    entries.sort(key=lambda e: e["path"])
    manifest = {"generatedAt": generated_at, "algorithm": "sha256", "files": entries}
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    (out / "SHA256SUMS.txt").write_text(
        "".join(f"{e['sha256']}  {e['path']}\n" for e in entries), encoding="utf-8"
    )
    return manifest
