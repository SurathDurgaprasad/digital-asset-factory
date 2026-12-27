import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "build"))


@pytest.fixture(scope="session")
def catalog():
    return json.loads((ROOT / "config" / "catalog.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="session")
def built(tmp_path_factory):
    """Run the full asset build once into a temp dir and return the output root."""
    from factory.pipeline import build_all

    out = tmp_path_factory.mktemp("dist")
    build_all(out)
    return out


@pytest.fixture(scope="session")
def assets(built):
    return built / "assets"
