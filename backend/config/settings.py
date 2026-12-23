"""
Ma7alyErp — Django settings (local Postgres + Redis, no Docker).
"""
from datetime import timedelta
from pathlib import Path

import os

import environ
from corsheaders.defaults import default_headers

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DEBUG=(bool, True),
    ALLOWED_HOSTS=(list, ["localhost", "127.0.0.1"]),
    CORS_ALLOWED_ORIGINS=(list, ["http://localhost:8787", "http://127.0.0.1:8787", "http://localhost:3000", "http://127.0.0.1:3000"]),
    CSRF_TRUSTED_ORIGINS=(list, []),
    DEPLOY_GATE_ENABLED=(bool, False),
)

env_file = BASE_DIR / ".env"
if env_file.exists():
    # Local dev: .env overrides stale shell exports (Runsite/Neon) when DATABASE_URL unset
    if not os.environ.get("DATABASE_URL", "").strip():
        environ.Env.read_env(env_file, overwrite=True)
    else:
        environ.Env.read_env(env_file)

SECRET_KEY = env("SECRET_KEY", default="dev-only-change-in-production")
DEBUG = env("DEBUG")
ALLOWED_HOSTS = list(env("ALLOWED_HOSTS"))
_render_host = env("RENDER_EXTERNAL_HOSTNAME", default="")
if _render_host:
    ALLOWED_HOSTS.append(_render_host)
_koyeb_host = env("KOYEB_PUBLIC_DOMAIN", default="")
if _koyeb_host:
    ALLOWED_HOSTS.append(_koyeb_host)
_fly_app = os.environ.get("FLY_APP_NAME", "").strip()
if _fly_app:
    ALLOWED_HOSTS.append(f"{_fly_app}.fly.dev")
    ALLOWED_HOSTS.append(".fly.dev")

INSTALLED_APPS = [
    "jazzmin",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",
    "drf_spectacular",
    "core.apps.CoreConfig",
    "saas",
    "tenancy",
    "erp",
]

DEPLOY_GATE_ENABLED = env.bool("DEPLOY_GATE_ENABLED", default=False)
DEPLOY_ACCESS_CODE = env("DEPLOY_ACCESS_CODE", default="")

MIDDLEWARE = [
    "core.middleware.health_bypass.HealthBypassMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "core.middleware.deploy_gate.DeployGateMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "tenancy.middleware.TenantMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "saas.context_processors.admin_subscription_notifications",
            ],
        },
    },
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env("SAAS_DB_NAME", default="mahaly_saas"),
        "USER": env("DB_USER", default="postgres"),
        "PASSWORD": env("DB_PASSWORD", default="postgres"),
        "HOST": env("DB_HOST", default="127.0.0.1"),
        "PORT": env("DB_PORT", default="5432"),
    },
}

# Turso / libSQL (preferred for cloud). Accepts TURSO_* or libsql/https DATABASE_URL.
_turso_url = (
    os.environ.get("TURSO_DATABASE_URL", "").strip()
    or os.environ.get("TURSO_DB_URL", "").strip()
)
_turso_token = (
    os.environ.get("TURSO_AUTH_TOKEN", "").strip()
    or os.environ.get("TURSO_TOKEN", "").strip()
)
_database_url = os.environ.get("DATABASE_URL", "").strip()
_using_turso = False

def _looks_like_turso(url: str) -> bool:
    u = (url or "").lower()
    return u.startswith(("libsql://", "https://")) and (
        "turso.io" in u or "libsql.com" in u or u.startswith("libsql://")
    )

if _turso_url:
    if "://" not in _turso_url and not _turso_url.endswith((".db", ".sqlite", ".sqlite3")):
        # bare hostname → HTTPS Turso endpoint
        _turso_url = f"https://{_turso_url}"
    DATABASES["default"] = {
        "ENGINE": "django_libsql",
        "NAME": _turso_url,
        "AUTH_TOKEN": _turso_token,
        "OPTIONS": {"timeout": int(os.environ.get("TURSO_TIMEOUT", "60") or "60")},
    }
    _using_turso = True
elif _database_url and _looks_like_turso(_database_url):
    # Allow DATABASE_URL=libsql://.../?authToken=... (or TURSO_AUTH_TOKEN separately)
    from urllib.parse import parse_qs, urlparse, unquote

    parsed = urlparse(_database_url)
    qs = parse_qs(parsed.query)
    token_from_url = (qs.get("authToken") or qs.get("auth_token") or [""])[0]
    token = unquote(token_from_url) or _turso_token
    host = parsed.netloc or parsed.path
    name = f"https://{host}" if parsed.scheme in ("libsql", "https") else _database_url
    DATABASES["default"] = {
        "ENGINE": "django_libsql",
        "NAME": name.split("?")[0],
        "AUTH_TOKEN": token,
        "OPTIONS": {"timeout": int(os.environ.get("TURSO_TIMEOUT", "60") or "60")},
    }
    _using_turso = True
elif _database_url:
    # Legacy Neon / Postgres connection string
    DATABASES["default"] = env.db("DATABASE_URL")
    DATABASES["default"]["CONN_MAX_AGE"] = 600

DATABASE_ROUTERS = ["tenancy.router.TenantRouter"]

TENANT_DB_PREFIX = env("TENANT_DB_PREFIX", default="mahaly_t_")
# Shared single DB for SaaS + tenant ERP (Turso / Neon / managed cloud)
CLOUD_SHARED_DB = env.bool("CLOUD_SHARED_DB", default=False) and (
    _using_turso or bool(_database_url)
)
if CLOUD_SHARED_DB:
    DATABASES["tenant"] = DATABASES["default"].copy()

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "ar"
TIME_ZONE = "Africa/Cairo"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [BASE_DIR / "static"]
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# SaaS super-admin uses Django's built-in User on the default DB.
# Tenant ERP users live in each tenant database (erp.User).
AUTH_USER_MODEL = "auth.User"

CORS_ALLOWED_ORIGINS = list(env("CORS_ALLOWED_ORIGINS"))
# Always allow production frontends (direct Fly calls + Vercel previews)
_production_origins = [
    "https://mahalyerp.pages.dev",
    "https://kipu-web-seven.vercel.app",
]
for _origin in _production_origins:
    if _origin not in CORS_ALLOWED_ORIGINS:
        CORS_ALLOWED_ORIGINS.append(_origin)

CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = list(env("CSRF_TRUSTED_ORIGINS") or CORS_ALLOWED_ORIGINS)
for _origin in _production_origins:
    if _origin not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(_origin)

# Allow Cloudflare Pages / Netlify / Vercel preview URLs even when env is stale
# (Fly edge errors without ACAO look like CORS in the browser).
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://.*\.netlify\.app$",
    r"^https://.*\.pages\.dev$",
    r"^https://.*\.vercel\.app$",
    r"^https://kipu-web-seven\.vercel\.app$",
    # Local Vite (`npm run dev` / `dev:online`) against Fly API
    r"^http://(localhost|127\.0\.0\.1):8787$",
    r"^http://(localhost|127\.0\.0\.1):3000$",
]

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

CORS_ALLOW_HEADERS = (
    *default_headers,
    "x-tenant-slug",
    "x-branch-id",
    "x-mahaly-deploy-key",
)

USE_REDIS = env.bool("USE_REDIS", default=False)
REDIS_URL = env("REDIS_URL", default="redis://127.0.0.1:6379/0")

if USE_REDIS:
    CACHES = {
        "default": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"},
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "mahaly-local",
        }
    }

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "erp.authentication.TenantJWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_PAGINATION_CLASS": "core.pagination.StandardPagination",
    "PAGE_SIZE": 25,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "core.exceptions.api_exception_handler",
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Ma7alyErp API",
    "DESCRIPTION": "SaaS + ERP REST API",
    "VERSION": "1.0.0",
}

# Tenant ERP JWT claims
JWT_TENANT_CLAIM = "tenant_slug"
JWT_BRANCH_CLAIM = "branch_id"

# ── Django Admin (Jazzmin) ─────────────────────────────────────────────
JAZZMIN_SETTINGS = {
    "site_title": "Ma7alyERP",
    "site_header": "Ma7alyERP",
    "site_brand": "Ma7alyERP",
    "welcome_sign": "مرحباً بك في لوحة تحكم المنصة",
    "copyright": "Ma7alyERP",
    "search_model": ["saas.Tenant", "auth.User"],
    "topmenu_links": [
        {"name": "لوحة التحكم", "url": "admin:index"},
        {"name": "API Docs", "url": "/api/docs/", "new_window": True},
    ],
    "show_sidebar": True,
    "navigation_expanded": True,
    "order_with_respect_to": ["saas", "auth"],
    "icons": {
        "auth": "fas fa-users-cog",
        "auth.user": "fas fa-user-shield",
        "auth.group": "fas fa-users",
        "saas.Tenant": "fas fa-store",
        "saas.Plan": "fas fa-tags",
        "saas.Subscription": "fas fa-calendar-check",
        "saas.GlobalUsername": "fas fa-at",
        "saas.PaymentRecord": "fas fa-credit-card",
    },
    "default_icon_parents": "fas fa-folder",
    "default_icon_children": "fas fa-circle",
    "custom_css": "admin/css/ma7aly_admin.css",
    "custom_js": "admin/js/ma7aly_calendar_fix.js",
    "show_ui_builder": False,
    "changeform_format": "horizontal_tabs",
}

# على HTTP (بدون SSL) المتصفح يتجاهل COOP — نوقف التحذير في الكونسول
SECURE_CROSS_ORIGIN_OPENER_POLICY = None

JAZZMIN_UI_TWEAKS = {
    "navbar": "navbar-dark navbar-primary",
    "sidebar": "sidebar-dark-primary",
    "sidebar_fixed": True,
    "navbar_fixed": True,
    "footer_fixed": False,
    "theme": "default",
    "button_classes": {
        "primary": "btn-primary",
        "secondary": "btn-secondary",
        "info": "btn-info",
        "warning": "btn-warning",
        "danger": "btn-danger",
        "success": "btn-success",
    },
}
