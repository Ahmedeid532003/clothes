"""Force local sqlite so data-integrity tests never touch Turso/production."""

import os

# Strip cloud DB env BEFORE importing settings so DATABASES stays sqlite.
for _key in (
    "TURSO_DATABASE_URL",
    "TURSO_DB_URL",
    "TURSO_AUTH_TOKEN",
    "TURSO_TOKEN",
    "DATABASE_URL",
):
    os.environ.pop(_key, None)

os.environ["CLOUD_SHARED_DB"] = "true"

from config.settings import *  # noqa: E402,F403

CLOUD_SHARED_DB = True

DATABASES = {  # noqa: F811
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "audit_test.sqlite3",  # noqa: F405
        "TEST": {"NAME": ":memory:"},
    }
}
DATABASES["tenant"] = {
    **DATABASES["default"],
    "TEST": {"MIRROR": "default"},
}
