from django.db import migrations, models


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_extra_units(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cols = _cols(schema_editor, "erp_product")
        if "extra_units" not in cols:
            cursor.execute(
                "ALTER TABLE erp_product ADD COLUMN extra_units text NOT NULL DEFAULT '[]'"
            )


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0084_supplier_profile_data"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_extra_units, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="product",
                    name="extra_units",
                    field=models.JSONField(blank=True, default=list),
                ),
            ],
        ),
    ]
