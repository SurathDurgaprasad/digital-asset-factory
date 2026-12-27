import pytest
from playwright.sync_api import expect

from utils.data import load_csv


@pytest.mark.smoke
def test_add_items_updates_badge(signed_in):
    signed_in.add_to_cart("Masala chai", times=2)
    expect(signed_in.cart_count).to_have_text("2")


@pytest.mark.regression
@pytest.mark.parametrize("case", load_csv("cart_cases.csv"), ids=lambda c: c["id"])
def test_cart_total(signed_in, case):
    signed_in.add_to_cart(case["product"], times=int(case["qty"]))
    cart = signed_in.go_to_cart()
    expect(cart.total).to_have_text(case["expected_total"])


@pytest.mark.regression
def test_remove_item_recalculates_total(signed_in):
    signed_in.add_to_cart("Masala chai")
    signed_in.add_to_cart("Brass dabara")
    cart = signed_in.go_to_cart()
    cart.remove("Brass dabara")
    expect(cart.lines()).to_have_count(1)
    expect(cart.total).to_have_text("₹240.00")


@pytest.mark.smoke
def test_place_order(signed_in):
    signed_in.add_to_cart("Filter coffee")
    cart = signed_in.go_to_cart()
    cart.place_order()
    expect(cart.status).to_have_text(__import__("re").compile(r"Order ORD-\d{4} placed"))
