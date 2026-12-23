"""Concurrent login limit respects plan.max_concurrent_users."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase

from erp.views import (
    _clear_concurrent_session,
    _register_concurrent_session,
    _tenant_sessions_key,
)


class ConcurrentLoginLimitTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self.tenant = SimpleNamespace(
            slug="demo",
            plan=SimpleNamespace(max_concurrent_users=2),
        )

    def test_allows_up_to_limit_distinct_users(self):
        self.assertTrue(_register_concurrent_session(self.tenant, "u1"))
        self.assertTrue(_register_concurrent_session(self.tenant, "u2"))
        self.assertFalse(_register_concurrent_session(self.tenant, "u3"))

    def test_same_user_relogin_allowed(self):
        self.assertTrue(_register_concurrent_session(self.tenant, "u1"))
        self.assertTrue(_register_concurrent_session(self.tenant, "u1"))

    def test_logout_frees_slot(self):
        self.assertTrue(_register_concurrent_session(self.tenant, "u1"))
        self.assertTrue(_register_concurrent_session(self.tenant, "u2"))
        _clear_concurrent_session("demo", "u1")
        self.assertTrue(_register_concurrent_session(self.tenant, "u3"))
        ids = cache.get(_tenant_sessions_key("demo"))
        self.assertEqual(set(ids), {"u2", "u3"})

    def test_cache_failure_does_not_block_login(self):
        with patch("erp.views.cache.get", side_effect=RuntimeError("down")):
            self.assertTrue(_register_concurrent_session(self.tenant, "u1"))
