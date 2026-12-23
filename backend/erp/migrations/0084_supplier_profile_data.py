from django.db import migrations, models


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_profile_data(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cols = _cols(schema_editor, "erp_supplier")
        if "profile_data" not in cols:
            cursor.execute(
                "ALTER TABLE erp_supplier ADD COLUMN profile_data text NOT NULL DEFAULT '{}'"
            )


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0083_account_categories_fields"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_profile_data, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="supplier",
                    name="profile_data",
                    field=models.JSONField(blank=True, default=dict),
                ),
            ],
        ),
    ]
