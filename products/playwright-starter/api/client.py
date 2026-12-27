"""Thin wrapper over Playwright's APIRequestContext: one place for auth headers and base URL."""
from __future__ import annotations

from playwright.sync_api import APIRequestContext, APIResponse, Playwright


class ShopApi:
    def __init__(self, playwright: Playwright, api_url: str, timeout_ms: int = 8000):
        self._ctx: APIRequestContext = playwright.request.new_context(
            base_url=api_url.rstrip("/") + "/", timeout=timeout_ms,
            extra_http_headers={"Accept": "application/json"})
        self.token: str | None = None

    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}

    def health(self) -> APIResponse:
        return self._ctx.get("health")

    def products(self, query: str = "") -> APIResponse:
        return self._ctx.get("products", params={"q": query} if query else None)

    def login(self, email: str, password: str) -> APIResponse:
        resp = self._ctx.post("login", data={"email": email, "password": password})
        if resp.ok:
            self.token = resp.json()["token"]
        return resp

    def create_order(self, items: list[dict]) -> APIResponse:
        return self._ctx.post("orders", data={"items": items}, headers=self._headers())

    def orders(self) -> APIResponse:
        return self._ctx.get("orders", headers=self._headers())

    def dispose(self) -> None:
        self._ctx.dispose()
