import pytest

pytestmark = pytest.mark.api


def test_orders_need_login(api):
    assert api.orders().status == 401
    assert api.create_order([{"id": "p1", "qty": 1}]).status == 401


@pytest.mark.smoke
def test_create_order_returns_201_and_total(api_user):
    resp = api_user.create_order([{"id": "p1", "qty": 2}, {"id": "p3", "qty": 1}])
    assert resp.status == 201, resp.text()
    order = resp.json()
    assert order["id"].startswith("ORD-")
    assert order["total"] == 240.0 * 2 + 660.0
    assert any(o["id"] == order["id"] for o in api_user.orders().json()["items"])


@pytest.mark.parametrize("items", [[], [{"id": "nope", "qty": 1}], [{"id": "p1", "qty": 0}]],
                         ids=["empty", "unknown-product", "zero-qty"])
def test_invalid_orders_rejected(api_user, items):
    assert api_user.create_order(items).status == 422


def test_wrong_password_is_401(api):
    assert api.login("asha@example.com", "wrong").status == 401
