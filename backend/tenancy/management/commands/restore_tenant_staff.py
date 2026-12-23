"""Re-activate soft-deactivated HR users for one or all tenants."""

from __future__ import annotations

from django.core.management.base import BaseCommand

from erp.models import User
from erp.db import erp_alias
from saas.models import Tenant


class Command(BaseCommand):
    help = "Restore (re-activate) deactivated employee/user rows for a tenant slug."

    def add_arguments(self, parser):
        parser.add_argument(
            "--slug",
            default="",
            help="Tenant slug (default: all tenants).",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Only print counts; do not write.",
        )

    def handle(self, *args, **options):
        slug = (options.get("slug") or "").strip().lower()
        dry = bool(options.get("dry_run"))
        tenants = Tenant.objects.all().order_by("slug")
        if slug:
            tenants = tenants.filter(slug__iexact=slug)
        if not tenants.exists():
            self.stderr.write(self.style.ERROR(f"No tenant matched slug={slug!r}"))
            return

        total = 0
        for tenant in tenants:
            qs = User.objects.using(erp_alias()).filter(
                is_active=False,
                username__iendswith=f"@{tenant.slug}",
            )
            n = qs.count()
            self.stdout.write(f"{tenant.slug}: inactive={n}")
            if dry or n == 0:
                total += n
                continue
            updated = qs.update(is_active=True)
            total += updated
            self.stdout.write(self.style.SUCCESS(f"  reactivated={updated}"))

        active = User.objects.using(erp_alias()).filter(is_active=True).count()
        self.stdout.write(self.style.SUCCESS(f"done total_reactivated={total} active_now={active}"))
