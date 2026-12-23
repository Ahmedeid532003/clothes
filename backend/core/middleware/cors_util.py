"""Shared CORS header helpers for early middleware responses."""
from django.conf import settings
from django.utils.cache import patch_vary_headers


def apply_cors_headers(request, response):
    origin = (request.META.get("HTTP_ORIGIN") or "").strip()
    if not origin:
        return response
    allowed = set(getattr(settings, "CORS_ALLOWED_ORIGINS", []) or [])
    ok = origin in allowed
    if not ok:
        import re

        for pattern in getattr(settings, "CORS_ALLOWED_ORIGIN_REGEXES", []) or []:
            try:
                if re.match(pattern, origin):
                    ok = True
                    break
            except re.error:
                continue
    if ok:
        response["Access-Control-Allow-Origin"] = origin
        response["Access-Control-Allow-Credentials"] = "true"
        patch_vary_headers(response, ("Origin",))
    return response
