import pytest
from playwright.sync_api import expect

from pages.products_page import ProductsPage
from utils.data import load_json


@pytest.mark.smoke
def test_valid_user_reaches_products(login_page, settings, base_url):
    login_page.sign_in(settings.user_email, settings.user_password)
    products = ProductsPage(login_page.page, base_url)
    products.wait_until_ready()
    products.expect_url_ends_with("/products.html")


@pytest.mark.regression
@pytest.mark.parametrize("case", load_json("login_cases.json"), ids=lambda c: c["id"])
def test_login_errors(login_page, case):
    login_page.sign_in(case["email"], case["password"])
    expect(login_page.error).to_have_text(case["message"])
