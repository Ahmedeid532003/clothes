"""
صفر بيانات ERP التشغيلية مع الإبقاء على المخطط + منصة SaaS + إمكانية الدخول.

على CLOUD_SHARED_DB (Neon): يفرّغ كل جداول erp_* .
لا يمس saas_* ولا django_migrations ولا يسقط قاعدة البيانات.

الافتراضي (--no-reseed): يبقي فقط مستخدم الدخول owner@demo.
مع --reseed: يعيد بذور الفرع/الموسم/شجرة الحسابات/الخزائن/أنواع المصروفات (غير مستحسن لمسح نظيف).
"""
from __future__ import annotations

from datetime import timedelta

from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, connections
from django.utils import timezone

from erp.models import Branch, Season, User
from erp.permissions_schema import full_permissions
from erp.services import branches as branch_service
from erp.services.accounting import ensure_default_expense_types
from erp.services.accounting_chart import ensure_default_chart
from erp.services.accounting_vouchers import ensure_default_treasuries
from saas.models import GlobalUsername, Plan, Subscription, Tenant
from tenancy.context import set_current_tenant
from tenancy.db_alias import erp_database_alias
from tenancy.services import ensure_tenant_connection, provision_tenant_database


class Command(BaseCommand):
    help = (
        "Wipe ALL erp_* rows (TRUNCATE, schema kept). Default --no-reseed keeps only "
        "SaaS tenant + owner login user. Use --reseed only if you want demo masters."
    )

    def add_arguments(self, parser):
        parser.add_argument("--slug", default="demo", help="Tenant slug to keep (default: demo)")
        parser.add_argument("--username", default="owner@demo")
        parser.add_argument("--password", default="demo1234")
        parser.add_argument("--name", default="Demo Fashion")
        parser.add_argument(
            "--yes",
            action="store_true",
            help="Required confirmation flag (no interactive prompt on Fly)",
        )
        parser.add_argument(
            "--no-reseed",
            action="store_true",
            default=True,
            help="After wipe: create ONLY owner user (default). No COA/treasuries/seasons/expense types.",
        )
        parser.add_argument(
            "--reseed",
            action="store_true",
            help="After wipe: also recreate branch/season/COA/treasuries/expense types (legacy demo).",
        )
        parser.add_argument(
            "--with-branch",
            action="store_true",
            help="With --no-reseed: also create one empty branch (code=main) linked to owner.",
        )

    def handle(self, *args, **options):
        if not options["yes"]:
            raise CommandError("Refusing to wipe without --yes")

        slug = options["slug"].strip().lower()
        username = options["username"].strip().lower()
        password = options["password"]
        # --reseed wins; otherwise --no-reseed (default True)
        do_reseed = bool(options.get("reseed"))
        no_reseed = not do_reseed
        with_branch = bool(options.get("with_branch")) or do_reseed

        call_command("seed_platform")

        # --- Truncate all erp_* tables (schema preserved) ---
        alias = erp_database_alias()
        conn = connections[alias]
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT tablename
                FROM pg_tables
                WHERE schemaname = 'public' AND tablename LIKE 'erp_%%'
                ORDER BY tablename
                """
            )
            tables = [row[0] for row in cur.fetchall()]

        if not tables:
            self.stdout.write(self.style.WARNING("No erp_* tables found — nothing to truncate."))
        else:
            self.stdout.write(f"Truncating {len(tables)} erp_* tables...")
            quoted = ", ".join('"' + t.replace('"', "") + '"' for t in tables)
            with conn.cursor() as cur:
                cur.execute(f"TRUNCATE {quoted} RESTART IDENTITY CASCADE")
            preview = ", ".join(tables[:8])
            extra = max(0, len(tables) - 8)
            self.stdout.write(
                self.style.SUCCESS(
                    f"Wiped: {preview}" + (f"... (+{extra} more)" if extra else "")
                )
            )

        # --- Ensure SaaS tenant + subscription + global username ---
        plan = Plan.objects.get(code="starter")
        tenant, created = Tenant.objects.get_or_create(
            slug=slug,
            defaults={
                "name": options["name"],
                "plan": plan,
                "status": Tenant.Status.PROVISIONING,
            },
        )
        if created or tenant.status == Tenant.Status.PROVISIONING:
            provision_tenant_database(tenant)
            tenant.status = Tenant.Status.ACTIVE
            tenant.save(update_fields=["status", "updated_at"])
        else:
            ensure_tenant_connection(tenant)
            if tenant.status != Tenant.Status.ACTIVE:
                tenant.status = Tenant.Status.ACTIVE
                tenant.save(update_fields=["status", "updated_at"])

        Subscription.objects.filter(tenant=tenant, is_current=True).update(is_current=False)
        Subscription.objects.create(
            tenant=tenant,
            plan=plan,
            starts_at=timezone.localdate(),
            ends_at=timezone.localdate() + timedelta(days=365),
            is_current=True,
        )

        GlobalUsername.objects.get_or_create(username=username, defaults={"tenant": tenant})
        gu = GlobalUsername.objects.get(username=username)
        if gu.tenant_id != tenant.pk:
            gu.tenant = tenant
            gu.save(update_fields=["tenant"])

        set_current_tenant(tenant)
        db = erp_database_alias()

        branch = None
        if with_branch:
            branch, _ = Branch.objects.using(db).get_or_create(
                code="main",
                defaults={"name_ar": "فرع", "name_en": "Branch"},
            )
            if do_reseed:
                branch_service.ensure_branch_sale_warehouse(branch)
                Season.objects.using(db).get_or_create(
                    code="2026-ss",
                    defaults={
                        "name_ar": "صيف 2026",
                        "name_en": "Summer 2026",
                        "is_open": True,
                        "is_current": True,
                    },
                )

        user = User.objects.using(db).filter(username=username).first()
        if user is None:
            user = User._default_manager.db_manager(db).create_user(
                username=username,
                password=password,
                full_name="Owner",
                default_branch=branch,
                is_owner=True,
                branch_access_mode=User.BranchAccessMode.ALL,
                permissions=full_permissions(),
                employee_code="EMP-001",
            )
        else:
            user.set_password(password)
            user.is_owner = True
            user.is_active = True
            user.default_branch = branch
            user.branch_access_mode = User.BranchAccessMode.ALL
            user.permissions = full_permissions()
            user.save(using=db)

        if do_reseed:
            ensure_default_chart()
            ensure_default_treasuries()
            ensure_default_expense_types()
        else:
            # Even on clean wipe: restore structural masters so Products/Customers CRUD works.
            # Does NOT seed demo products/invoices/customers.
            from erp.services.tenant_basics import ensure_operating_basics

            if not with_branch:
                branch, _ = Branch.objects.using(db).get_or_create(
                    code="main",
                    defaults={"name_ar": "فرع", "name_en": "Branch"},
                )
                user.default_branch = branch
                user.save(using=db, update_fields=["default_branch"])
            ensure_operating_basics()

        # Clear concurrent-login / session cache keys
        try:
            cache.clear()
            self.stdout.write(self.style.SUCCESS("Cache cleared."))
        except Exception as exc:  # noqa: BLE001 — best-effort on Fly locmem/redis
            self.stdout.write(self.style.WARNING(f"Cache clear skipped: {exc}"))

        connection.close()

        # Row counts for verification
        self.stdout.write("")
        self.stdout.write("--- erp_* row counts (non-zero only) ---")
        non_zero = []
        with connections[db].cursor() as cur:
            for t in tables:
                cur.execute(f'SELECT COUNT(*) FROM "{t.replace(chr(34), "")}"')
                n = cur.fetchone()[0]
                if n:
                    non_zero.append((t, n))
                    self.stdout.write(f"  {t}: {n}")
        if not non_zero:
            self.stdout.write("  (all erp_* empty — unexpected; owner should exist)")
        self.stdout.write(f"  tables with rows: {len(non_zero)} / {len(tables)}")

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("Wipe complete."))
        self.stdout.write("PRESERVED: saas_plan, saas_tenant, saas_subscription, saas_globalusername, schema/migrations")
        self.stdout.write("WIPED: all erp_* rows (products, stock, invoices, customers, journals, HR, COA, treasuries, …)")
        if no_reseed:
            kept = "owner user only"
            if with_branch and not do_reseed:
                kept = "owner user + empty branch (code=main), NO warehouse/season/COA/treasuries"
            self.stdout.write(f"KEPT AFTER WIPE: {kept}")
        else:
            self.stdout.write(
                "RESEEDED (--reseed): branch main + sale warehouse + season + owner + COA + treasuries + expense types"
            )
        self.stdout.write("")
        self.stdout.write("=== LOGIN (only credentials that survive wipe) ===")
        self.stdout.write(f"  Tenant slug : {slug}")
        self.stdout.write(f"  Header      : X-Tenant-Slug: {slug}")
        self.stdout.write(f"  Username    : {username}")
        self.stdout.write(f"  Password    : {password}")
        self.stdout.write(f"  Tables wiped: {len(tables)}")
        self.stdout.write("")
        self.stdout.write("HOW TO CREATE NEW DATA: use ERP screens / API POST — list endpoints no longer auto-seed demos.")
        self.stdout.write(
            "NOTE: first POS/sale/expense WRITE may still call ensure_default_treasuries/chart for GL wiring."
        )
