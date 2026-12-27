"""Fixtures shared by every test.

- settings:   environment config (config/settings.py)
- base_url:   your app, or the bundled demo shop started on a free port
- api:        a logged-out API client; api_user: one that is signed in
- login_page / signed_in: page objects ready to use
pytest-playwright supplies page, context, browser and the --headed/--browser/--slowmo options.
"""
from __future__ import annotations

import pytest
from playwright.sync_api import Page, Playwright, expect

from api.client import ShopApi
from config.settings import load_settings
from pages.login_page import LoginPage
from pages.products_page import ProductsPage


@pytest.fixture(scope="session")
def settings():
    return load_settings()


@pytest.fixture(scope="session")
def base_url(settings):
    """Overrides pytest-base-url's fixture so page.goto('/...') also works."""
    if not settings.uses_demo_app:
        yield settings.base_url
        return
    from demo_app.server import start
    server, url = start()
    yield url
    server.shutdown()


@pytest.fixture(scope="session")
def api_url(settings, base_url):
    return settings.api_url or base_url + "/api"


@pytest.fixture(autouse=True)
def _timeouts(request, settings):
    """Apply one timeout to every page and expect() call."""
    expect.set_options(timeout=settings.default_timeout_ms)
    if "page" in request.fixturenames:
        request.getfixturevalue("page").set_default_timeout(settings.default_timeout_ms)


@pytest.fixture
def api(playwright: Playwright, api_url, settings):
    client = ShopApi(playwright, api_url, settings.default_timeout_ms)
    yield client
    client.dispose()


@pytest.fixture
def api_user(api, settings):
    resp = api.login(settings.user_email, settings.user_password)
    assert resp.ok, f"login failed: {resp.status} {resp.text()}"
    return api


@pytest.fixture
def login_page(page: Page, base_url) -> LoginPage:
    return LoginPage(page, base_url).open()


@pytest.fixture
def signed_in(login_page: LoginPage, settings, base_url) -> ProductsPage:
    login_page.sign_in(settings.user_email, settings.user_password)
    products = ProductsPage(login_page.page, base_url)
    products.wait_until_ready()
    return products
