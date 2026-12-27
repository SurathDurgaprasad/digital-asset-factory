from __future__ import annotations

from playwright.sync_api import expect

from .base_page import BasePage


class CartPage(BasePage):
    path = "/cart.html"

    def wait_until_ready(self) -> None:
        expect(self.page.get_by_role("heading", name="Your cart")).to_be_visible()

    @property
    def total(self):
        return self.by_test_id("cart-total")

    @property
    def status(self):
        return self.by_test_id("order-status")

    def lines(self):
        return self.by_test_id("cart-line")

    def remove(self, name: str) -> None:
        self.lines().filter(has_text=name).get_by_role("button", name="Remove").click()

    def place_order(self) -> None:
        self.page.get_by_role("button", name="Place order").click()
