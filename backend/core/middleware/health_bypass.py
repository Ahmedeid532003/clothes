"""Respond to load-balancer health probes before tenant/API middleware."""
from django.db import connection
from django.http import JsonResponse

from core.middleware.cors_util import apply_cors_headers


def _probe_path(request) -> str:
    return (request.path_info or request.path or "").rstrip("/") or "/"


class HealthBypassMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = _probe_path(request)
        if path in ("/api/v1/health", "/"):
            # Always return HTTP 200 for Fly liveness, but report Turso when reachable.
            db_status = "skipped"
            try:
                with connection.cursor() as cursor:
                    cursor.execute("SELECT 1")
                db_status = "connected"
            except Exception:
                db_status = "unavailable"
            response = JsonResponse({"status": "ok", "database": db_status})
            return apply_cors_headers(request, response)
        return self.get_response(request)
