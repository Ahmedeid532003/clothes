"""إعادة ضبط كلمة مرور مالك منشأة (إصلاح دخول demo)."""

from django.core.management.base import BaseCommand, CommandError

from erp.db import erp_alias
from erp.models import User
from saas.models import GlobalUsername, Tenant
from tenancy.context import set_current_tenant
from tenancy.services import ensure_tenant_connection


class Command(BaseCommand):
    help = "Reset tenant owner username/password so login works again"

    def add_arguments(self, parser):
        parser.add_argument("--slug", default="demo")
        parser.add_argument("--username", default="owner@demo")
        parser.add_argument("--password", default="demo1234")

    def handle(self, *args, **options):
        slug = options["slug"].strip().lower()
        username = options["username"].strip().lower()
        password = options["password"]

        tenant = Tenant.objects.filter(slug=slug).first()
        if not tenant:
            raise CommandError(f"Tenant {slug} not found")

        ensure_tenant_connection(tenant)
        set_current_tenant(tenant)
        db = erp_alias()

        user = User.objects.using(db).filter(username=username).first()
        if not user:
            user = User._default_manager.db_manager(db).create_user(
                username=username,
                password=password,
                full_name="مالك النظام",
                is_owner=True,
                is_active=True,
                branch_access_mode=User.BranchAccessMode.ALL,
            )
            self.stdout.write(self.style.WARNING(f"Created user {username}"))
        else:
            user.set_password(password)
            user.is_active = True
            user.is_owner = True
            user.branch_access_mode = User.BranchAccessMode.ALL
            user.save(
                using=db,
                update_fields=[
                    "password",
                    "is_active",
                    "is_owner",
                    "branch_access_mode",
                    "updated_at",
                ],
            )
            self.stdout.write(self.style.SUCCESS(f"Updated user {username}"))

        gu, _ = GlobalUsername.objects.get_or_create(
            username=username, defaults={"tenant": tenant}
        )
        if gu.tenant_id != tenant.pk:
            gu.tenant = tenant
            gu.save(update_fields=["tenant"])

        ok = User.objects.using(db).get(username=username).check_password(password)
        self.stdout.write(f"slug={slug} username={username} password_ok={ok}")
        if not ok:
            raise CommandError("Password check failed after reset")
