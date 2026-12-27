"""Environment-driven settings.

Precedence: real environment variables > config/<TEST_ENV>.env file > defaults.
Pick an environment with TEST_ENV=staging (reads config/staging.env).
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

CONFIG_DIR = Path(__file__).resolve().parent


def _read_env_file(name: str) -> dict[str, str]:
    path = CONFIG_DIR / f"{name}.env"
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, val = line.partition("=")
        values[key.strip()] = val.strip().strip('"').strip("'")
    return values


@dataclass(frozen=True)
class Settings:
    env: str
    base_url: str          # empty means "start the bundled demo app"
    api_url: str
    default_timeout_ms: int
    user_email: str
    user_password: str

    @property
    def uses_demo_app(self) -> bool:
        return not self.base_url


def load_settings() -> Settings:
    env = os.environ.get("TEST_ENV", "local")
    file_vals = _read_env_file(env)

    def get(key: str, default: str = "") -> str:
        return os.environ.get(key, file_vals.get(key, default))

    base = get("BASE_URL").rstrip("/")
    return Settings(
        env=env,
        base_url=base,
        api_url=(get("API_URL") or (base + "/api" if base else "")).rstrip("/"),
        default_timeout_ms=int(get("DEFAULT_TIMEOUT_MS", "8000")),
        user_email=get("TEST_USER_EMAIL", "asha@example.com"),
        user_password=get("TEST_USER_PASSWORD", "demo-pass-123"),
    )
