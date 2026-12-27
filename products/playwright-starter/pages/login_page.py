from __future__ import annotations

from playwright.sync_api import expect

from .base_page import BasePage


class LoginPage(BasePage):
    path = "/"

    def wait_until_ready(self) -> None:
        expect(self.page.get_by_role("heading", name="Sign in")).to_be_visible()

    @property
    def error(self):
        return self.by_test_id("login-error")

    def sign_in(self, email: str, password: str) -> None:
        self.page.get_by_label("Email").fill(email)
        self.page.get_by_label("Password").fill(password)
        self.page.get_by_role("button", name="Sign in").click()
