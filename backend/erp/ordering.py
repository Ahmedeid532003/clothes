"""List order: oldest records first, newest last.

Sliced queries still keep the newest window, then reverse it for display
so recent rows are not dropped.
"""

from __future__ import annotations


def _plain(field: str) -> str:
    return field[1:] if field.startswith("-") else field


def oldest_first(qs, *fields: str, limit: int | None = None):
    names = tuple(_plain(field) for field in fields) or ("created_at",)
    if limit is None:
        return qs.order_by(*names)
    newest = list(qs.order_by(*[f"-{name}" for name in names])[:limit])
    newest.reverse()
    return newest
