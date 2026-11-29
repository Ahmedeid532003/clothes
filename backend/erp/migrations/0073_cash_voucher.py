import uuid

import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("erp", "0072_attendance_periods"),
    ]

    operations = [
        migrations.CreateModel(
            name="CashVoucher",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("code", models.CharField(max_length=30, unique=True)),
                (
                    "kind",
                    models.CharField(
                        choices=[
                            ("owner_withdrawal", "مسحوبات مالك"),
                            ("owner_deposit", "إيداع من مالك"),
                            ("bank_deposit", "إيداع بنكي"),
                        ],
                        db_index=True,
                        max_length=30,
                    ),
                ),
                ("voucher_date", models.DateField(default=django.utils.timezone.localdate)),
                ("party_name", models.CharField(blank=True, max_length=200)),
                ("amount", models.DecimalField(decimal_places=2, max_digits=14)),
                (
                    "channel",
                    models.CharField(
                        choices=[("vault", "خزينة"), ("bank", "حساب بنكي")],
                        default="vault",
                        max_length=10,
                    ),
                ),
                ("is_wallet_transfer", models.BooleanField(default=False)),
                ("wallet_name", models.CharField(blank=True, max_length=120)),
                ("is_insta", models.BooleanField(default=False)),
                ("insta_account", models.CharField(blank=True, max_length=120)),
                ("notes", models.TextField(blank=True)),
                (
                    "status",
                    models.CharField(
                        choices=[("posted", "مرحّل"), ("cancelled", "ملغى")],
                        default="posted",
                        max_length=20,
                    ),
                ),
                ("treasury_movement_id", models.UUIDField(blank=True, null=True)),
                ("bank_movement_id", models.UUIDField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "bank_account",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="cash_vouchers",
                        to="erp.bankaccount",
                    ),
                ),
                (
                    "created_by",
                    models.ForeignKey(
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="cash_vouchers_created",
                        to="erp.user",
                    ),
                ),
                (
                    "journal_entry",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="cash_vouchers",
                        to="erp.journalentry",
                    ),
                ),
                (
                    "treasury",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="cash_vouchers",
                        to="erp.treasury",
                    ),
                ),
            ],
            options={
                "verbose_name": "سند دفع / قبض",
                "verbose_name_plural": "سندات دفع / قبض",
                "ordering": ["-voucher_date", "-created_at"],
            },
        ),
    ]
