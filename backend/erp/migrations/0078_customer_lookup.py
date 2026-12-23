import uuid

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0077_shipping_company"),
    ]

    operations = [
        migrations.CreateModel(
            name="CustomerLookup",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                (
                    "kind",
                    models.CharField(
                        choices=[
                            ("city", "مدينة"),
                            ("region", "منطقة"),
                            ("lawyer", "محامي"),
                        ],
                        db_index=True,
                        max_length=20,
                    ),
                ),
                ("code", models.CharField(max_length=40)),
                ("name_ar", models.CharField(max_length=200)),
                ("name_en", models.CharField(blank=True, max_length=200)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "verbose_name": "تصنيف عميل إضافي",
                "verbose_name_plural": "تصنيفات العملاء الإضافية",
                "ordering": ["kind", "code"],
            },
        ),
        migrations.AddConstraint(
            model_name="customerlookup",
            constraint=models.UniqueConstraint(
                fields=("kind", "code"), name="uniq_customer_lookup_kind_code"
            ),
        ),
    ]
