import django.db.models.deletion
import uuid
from django.db import migrations, models


def _dedupe_active_sizes(apps, schema_editor):
    ProductSize = apps.get_model("erp", "ProductSize")
    alias = schema_editor.connection.alias
    seen = {}
    qs = ProductSize.objects.using(alias).filter(is_active=True).order_by("created_at", "code")
    for row in qs:
        key = (row.name_ar or "").replace("\\", "").strip().casefold()
        if not key:
            continue
        if key in seen:
            row.is_active = False
            row.save(using=alias, update_fields=["is_active"])
        else:
            seen[key] = row.pk
            cleaned = (row.name_ar or "").replace("\\", "").strip()
            if cleaned != row.name_ar:
                row.name_ar = cleaned
                row.name_en = (row.name_en or "").replace("\\", "").strip() or cleaned
                row.save(using=alias, update_fields=["name_ar", "name_en"])


def _noop(apps, schema_editor):
    return


class Migration(migrations.Migration):

    dependencies = [
        ("erp", "0075_attendance_permit_identity_types"),
    ]

    operations = [
        migrations.CreateModel(
            name="ProductItem",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("code", models.CharField(max_length=30, unique=True)),
                ("name_ar", models.CharField(max_length=200)),
                ("name_en", models.CharField(blank=True, max_length=200)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "section",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="catalog_items",
                        to="erp.productsection",
                    ),
                ),
            ],
            options={
                "verbose_name": "بند صنف",
                "verbose_name_plural": "بنود الأصناف",
                "ordering": ["code"],
                "abstract": False,
            },
        ),
        migrations.CreateModel(
            name="ProductUnit",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("code", models.CharField(max_length=30, unique=True)),
                ("name_ar", models.CharField(max_length=200)),
                ("name_en", models.CharField(blank=True, max_length=200)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "verbose_name": "وحدة صنف",
                "verbose_name_plural": "وحدات الأصناف",
                "ordering": ["code"],
                "abstract": False,
            },
        ),
        migrations.RunPython(_dedupe_active_sizes, _noop),
    ]
