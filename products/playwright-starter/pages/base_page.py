"""Shared behaviour for every page object."""
from __future__ import annotations

from playwright.sync_api import Locator, Page, expect


class BasePage:
    path = "/"

    def __init__(self, page: Page, base_url: str):
        self.page = page
        self.base_url = base_url.rstrip("/")

    def open(self):
        self.page.goto(self.base_url + self.path)
        self.wait_until_ready()
        return self

    def wait_until_ready(self) -> None:
        """Override to wait for the element that proves the page is usable."""
        self.page.wait_for_load_state("domcontentloaded")

    def by_test_id(self, test_id: str) -> Locator:
        return self.page.get_by_test_id(test_id)

    def expect_url_ends_with(self, suffix: str) -> None:
        expect(self.page).to_have_url(self.base_url + suffix)
