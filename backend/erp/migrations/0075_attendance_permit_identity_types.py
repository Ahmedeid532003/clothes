import uuid

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("erp", "0074_uniq_active_root_expense_type_name"),
    ]

    operations = [
        migrations.CreateModel(
            name="AttendancePermitType",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("code", models.CharField(max_length=20, unique=True)),
                ("name", models.CharField(max_length=200)),
                (
                    "pay_mode",
                    models.CharField(
                        choices=[
                            ("full", "بأجر كامل"),
                            ("unpaid", "بدون أجر"),
                            ("custom", "بأجر مخصص"),
                        ],
                        default="full",
                        max_length=20,
                    ),
                ),
                ("custom_pay_label", models.CharField(blank=True, max_length=200)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ["code"],
            },
        ),
        migrations.CreateModel(
            name="IdentityDocumentType",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("code", models.CharField(max_length=20, unique=True)),
                ("name", models.CharField(max_length=200)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ["code"],
            },
        ),
    ]
