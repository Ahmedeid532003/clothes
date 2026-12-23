from django.db import migrations, models


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_price_adjustment_fields(apps, schema_editor):
    existing = _cols(schema_editor, "erp_priceadjustment")
    with schema_editor.connection.cursor() as cursor:
        if "notes" not in existing:
            cursor.execute(
                "ALTER TABLE erp_priceadjustment ADD COLUMN notes text NOT NULL DEFAULT ''"
            )
        if "is_bulk" not in existing:
            cursor.execute(
                "ALTER TABLE erp_priceadjustment ADD COLUMN is_bulk bool NOT NULL DEFAULT 0"
            )


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0080_composite_classification"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_price_adjustment_fields, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="priceadjustment",
                    name="notes",
                    field=models.TextField(blank=True, default=""),
                ),
                migrations.AddField(
                    model_name="priceadjustment",
                    name="is_bulk",
                    field=models.BooleanField(default=False),
                ),
            ],
        ),
    ]
