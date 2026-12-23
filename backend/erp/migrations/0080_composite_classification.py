from django.db import migrations, models
import django.db.models.deletion


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_composite_classification(apps, schema_editor):
    if "classification_id" in _cols(schema_editor, "erp_compositeproduct"):
        return
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(
            "ALTER TABLE erp_compositeproduct ADD COLUMN classification_id char(32) NULL "
            "REFERENCES erp_productclassification(id) DEFERRABLE INITIALLY DEFERRED"
        )


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0079_product_screenshot_fields"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_composite_classification, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="compositeproduct",
                    name="classification",
                    field=models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="composite_products",
                        to="erp.productclassification",
                    ),
                ),
            ],
        ),
    ]
