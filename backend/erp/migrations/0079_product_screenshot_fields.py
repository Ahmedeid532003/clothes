from django.db import migrations, models
import django.db.models.deletion


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_product_screenshot_fields(apps, schema_editor):
    table = "erp_product"
    existing = _cols(schema_editor, table)
    statements = []
    if "item_id" not in existing:
        statements.append(
            "ALTER TABLE erp_product ADD COLUMN item_id char(32) NULL REFERENCES erp_productitem(id) DEFERRABLE INITIALLY DEFERRED"
        )
    if "reorder_qty" not in existing:
        statements.append(
            "ALTER TABLE erp_product ADD COLUMN reorder_qty decimal(12, 2) NOT NULL DEFAULT 0"
        )
    if "show_in_store" not in existing:
        statements.append(
            "ALTER TABLE erp_product ADD COLUMN show_in_store bool NOT NULL DEFAULT 1"
        )
    if "commission_type" not in existing:
        statements.append(
            "ALTER TABLE erp_product ADD COLUMN commission_type varchar(16) NOT NULL DEFAULT 'none'"
        )
    if "commission_value" not in existing:
        statements.append(
            "ALTER TABLE erp_product ADD COLUMN commission_value decimal(12, 2) NOT NULL DEFAULT 0"
        )
    if "main_image" not in existing:
        statements.append("ALTER TABLE erp_product ADD COLUMN main_image varchar(100) NULL")
    if "gallery" not in existing:
        statements.append("ALTER TABLE erp_product ADD COLUMN gallery text NOT NULL DEFAULT '[]'")
    with schema_editor.connection.cursor() as cursor:
        for sql in statements:
            cursor.execute(sql)


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0078_customer_lookup"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_product_screenshot_fields, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="product",
                    name="item",
                    field=models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="products",
                        to="erp.productitem",
                    ),
                ),
                migrations.AddField(
                    model_name="product",
                    name="reorder_qty",
                    field=models.DecimalField(
                        decimal_places=2,
                        default=0,
                        help_text="حد الطلب بالكمية (قطعة)",
                        max_digits=12,
                    ),
                ),
                migrations.AddField(
                    model_name="product",
                    name="show_in_store",
                    field=models.BooleanField(default=True),
                ),
                migrations.AddField(
                    model_name="product",
                    name="commission_type",
                    field=models.CharField(
                        choices=[
                            ("none", "بدون"),
                            ("fixed", "مبلغ ثابت"),
                            ("percent", "نسبة مئوية"),
                        ],
                        default="none",
                        max_length=16,
                    ),
                ),
                migrations.AddField(
                    model_name="product",
                    name="commission_value",
                    field=models.DecimalField(decimal_places=2, default=0, max_digits=12),
                ),
                migrations.AddField(
                    model_name="product",
                    name="main_image",
                    field=models.ImageField(blank=True, null=True, upload_to="products/%Y/%m/"),
                ),
                migrations.AddField(
                    model_name="product",
                    name="gallery",
                    field=models.JSONField(blank=True, default=list),
                ),
            ],
        ),
    ]
