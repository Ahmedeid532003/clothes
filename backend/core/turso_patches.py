"""
Turso / django-libsql compatibility patches.

1) Rowcount: remote UPDATE sometimes reports 0 → Django aborts update_fields.
2) Write buffering inside atomic(): INSERT without RETURNING can be held in a
   buffer and lost on connection recycle / failed batch commit, while the API
   already returned 201 from the in-memory model. Force immediate writes.
"""
from __future__ import annotations


def apply():
    try:
        import django_libsql.base as libsql_base
    except Exception:
        return

    cursor_cls = getattr(libsql_base, "TursoCursor", None)
    if cursor_cls is None:
        for name in dir(libsql_base):
            obj = getattr(libsql_base, name)
            if (
                isinstance(obj, type)
                and hasattr(obj, "_process_response")
                and hasattr(obj, "execute")
            ):
                cursor_cls = obj
                break
    if cursor_cls is None or getattr(cursor_cls, "_mahaly_rowcount_patch", False):
        return

    _orig_process = cursor_cls._process_response
    _orig_execute = cursor_cls.execute
    _orig_executemany = getattr(cursor_cls, "executemany", None)

    def _process_response(self, data):
        result = _orig_process(self, data)
        try:
            sql = (getattr(self, "_last_sql", None) or "").lstrip().upper()
        except Exception:
            sql = ""
        if self._rowcount == 0 and sql.startswith(("UPDATE", "DELETE", "INSERT")):
            self._rowcount = 1
        return result

    def execute(self, sql, params=None):
        # Bypass transaction write-buffering: execute every statement now.
        conn = getattr(self, "connection", None)
        saved_level = None
        if conn is not None and getattr(conn, "in_transaction", False):
            saved_level = getattr(conn, "_transaction_level", 0)
            try:
                conn._transaction_level = 0
            except Exception:
                saved_level = None
        self._last_sql = sql or ""
        try:
            return _orig_execute(self, sql, params)
        finally:
            if conn is not None and saved_level is not None:
                try:
                    conn._transaction_level = saved_level
                except Exception:
                    pass

    cursor_cls.execute = execute
    cursor_cls._process_response = _process_response
    if _orig_executemany is not None:

        def executemany(self, sql, param_list):
            conn = getattr(self, "connection", None)
            saved_level = None
            if conn is not None and getattr(conn, "in_transaction", False):
                saved_level = getattr(conn, "_transaction_level", 0)
                try:
                    conn._transaction_level = 0
                except Exception:
                    saved_level = None
            self._last_sql = sql or ""
            try:
                return _orig_executemany(self, sql, param_list)
            finally:
                if conn is not None and saved_level is not None:
                    try:
                        conn._transaction_level = saved_level
                    except Exception:
                        pass

        cursor_cls.executemany = executemany

    cursor_cls._mahaly_rowcount_patch = True
