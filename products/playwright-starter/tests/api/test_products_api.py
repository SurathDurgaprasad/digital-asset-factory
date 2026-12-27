import pytest

pytestmark = pytest.mark.api


@pytest.mark.smoke
def test_health(api):
    resp = api.health()
    assert resp.status == 200
    assert resp.json() == {"status": "ok"}


def test_products_have_name_and_price(api):
    items = api.products().json()["items"]
    assert items, "catalogue is empty"
    for p in items:
        assert p["name"].strip()
        assert p["price"] > 0
        assert round(p["price"], 2) == p["price"]


@pytest.mark.parametrize("query,expected", [("chai", 1), ("COFFEE", 1), ("zzz", 0)])
def test_search(api, query, expected):
    body = api.products(query).json()
    assert body["count"] == expected == len(body["items"])
