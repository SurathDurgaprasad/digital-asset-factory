"""A tiny shop used by the example tests, so the framework runs offline out of the box.

Run it yourself:  python -m demo_app.server --port 8000
Pages: /  (login)  /products.html  /cart.html
API:   GET /api/health  GET /api/products  POST /api/login  POST /api/orders  GET /api/orders
Replace it with your own app by setting BASE_URL (see config/settings.py).
"""
from __future__ import annotations

import argparse
import json
import secrets
import threading
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

STATIC = Path(__file__).resolve().parent / "static"
PRODUCTS = [
    {"id": "p1", "name": "Masala chai, 250 g", "price": 240.0},
    {"id": "p2", "name": "Filter coffee, 500 g", "price": 520.0},
    {"id": "p3", "name": "Steel tumbler set", "price": 660.0},
    {"id": "p4", "name": "Brass dabara", "price": 899.0},
]
USERS = {"asha@example.com": "demo-pass-123"}
LOCKED = {"locked@example.com"}


class _State:
    def __init__(self):
        self.lock = threading.Lock()
        self.tokens: dict[str, str] = {}
        self.orders: dict[str, list] = {}


STATE = _State()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(STATIC), **kw)

    def log_message(self, *_):  # keep test output clean
        pass

    # ---- helpers
    def _json(self, code: int, body) -> None:
        raw = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if not n:
            return {}
        try:
            return json.loads(self.rfile.read(n))
        except ValueError:
            return None

    def _user(self):
        auth = self.headers.get("Authorization", "")
        token = auth[7:] if auth.startswith("Bearer ") else ""
        return STATE.tokens.get(token)

    # ---- routes
    def do_GET(self):
        if self.path == "/api/health":
            return self._json(200, {"status": "ok"})
        if self.path.startswith("/api/products"):
            q = self.path.partition("?q=")[2].lower()
            items = [p for p in PRODUCTS if q in p["name"].lower()] if q else PRODUCTS
            return self._json(200, {"items": items, "count": len(items)})
        if self.path == "/api/orders":
            user = self._user()
            if not user:
                return self._json(401, {"error": "login required"})
            return self._json(200, {"items": STATE.orders.get(user, [])})
        if self.path.startswith("/api/"):
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        body = self._body()
        if body is None:
            return self._json(400, {"error": "invalid JSON"})
        if self.path == "/api/login":
            email = str(body.get("email", "")).lower()
            if email in LOCKED:
                return self._json(423, {"error": "account locked"})
            if USERS.get(email) != body.get("password"):
                return self._json(401, {"error": "wrong email or password"})
            token = secrets.token_hex(16)
            with STATE.lock:
                STATE.tokens[token] = email
            return self._json(200, {"token": token})
        if self.path == "/api/orders":
            user = self._user()
            if not user:
                return self._json(401, {"error": "login required"})
            lines = body.get("items") or []
            prices = {p["id"]: p["price"] for p in PRODUCTS}
            if not lines or any(l.get("id") not in prices or int(l.get("qty", 0)) < 1 for l in lines):
                return self._json(422, {"error": "items must be known product ids with qty >= 1"})
            total = round(sum(prices[l["id"]] * int(l["qty"]) for l in lines), 2)
            with STATE.lock:
                order = {"id": f"ORD-{len(STATE.orders.get(user, [])) + 1:04d}", "items": lines, "total": total}
                STATE.orders.setdefault(user, []).append(order)
            return self._json(201, order)
        return self._json(HTTPStatus.NOT_FOUND, {"error": "not found"})


def start(port: int = 0) -> tuple[ThreadingHTTPServer, str]:
    """Start the demo app on a free port in a background thread. Returns (server, base_url)."""
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8000)
    srv, url = start(ap.parse_args().port)
    print(f"Demo shop running at {url}  (Ctrl+C to stop)")
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        srv.shutdown()
