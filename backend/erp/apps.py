from django.apps import AppConfig
from django.db import DatabaseError


def _raise_if_turso_error(response):
    """Turso sometimes returns HTTP 200 with a SQLite error payload."""
    if not isinstance(response, dict):
        return
    code = str(response.get("code") or "")
    message = response.get("message")
    if message and (code.startswith("SQLITE") or "error" in code.lower()):
        raise DatabaseError(str(message))
    results = response.get("results")
    if results is None:
        results = (response.get("result") or {}).get("step_results") or []
    for step in results:
        if not isinstance(step, dict):
            continue
        err = step.get("error")
        if step.get("type") == "error" or err:
            raise DatabaseError(f"Turso batch: {err or step}")


def _surface_turso_batch_errors():
    try:
        from django_libsql.base import TursoHTTPConnection
    except Exception:
        return
    original = getattr(TursoHTTPConnection, "_flush_with_begin_commit", None)
    request = getattr(TursoHTTPConnection, "request", None)
    if original is None or request is None or getattr(original, "_mahaly_wrapped", False):
        return

    def _flush(self):
        response = original(self)
        _raise_if_turso_error(response)
        return response

    def _request(self, path, body):
        response = request(self, path, body)
        _raise_if_turso_error(response)
        return response

    _flush._mahaly_wrapped = True
    TursoHTTPConnection._flush_with_begin_commit = _flush
    TursoHTTPConnection.request = _request


class ErpConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "erp"
    verbose_name = "ERP"

    def ready(self):
        _surface_turso_batch_errors()
        from django.db.models.signals import post_save

        from erp.models import Branch
        from erp.services import branches as branch_service

        def _ensure_branch_pos(sender, instance, **kwargs):
            using = kwargs.get("using") or "default"
            if using != "tenant":
                return
            branch_service.ensure_branch_sale_warehouse(instance)

        post_save.connect(_ensure_branch_pos, sender=Branch, dispatch_uid="erp_branch_sale_warehouse")
