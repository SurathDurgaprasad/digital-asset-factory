from __future__ import annotations

from playwright.sync_api import expect

from .base_page import BasePage


class ProductsPage(BasePage):
    path = "/products.html"

    def wait_until_ready(self) -> None:
        expect(self.by_test_id("product").first).to_be_visible()

    @property
    def cart_count(self):
        return self.by_test_id("cart-count")

    def product(self, name: str):
        return self.by_test_id("product").filter(has_text=name)

    def add_to_cart(self, name: str, times: int = 1) -> None:
        button = self.product(name).get_by_role("button", name="Add to cart")
        for _ in range(times):
            button.click()

    def go_to_cart(self):
        from .cart_page import CartPage
        self.page.get_by_role("link", name="Cart").click()
        cart = CartPage(self.page, self.base_url)
        cart.wait_until_ready()
        return cart
