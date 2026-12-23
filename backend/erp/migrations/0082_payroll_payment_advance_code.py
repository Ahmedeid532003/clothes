from django.db import migrations, models


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_and_backfill_codes(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        if "code" not in _cols(schema_editor, "erp_payrollpayment"):
            cursor.execute(
                "ALTER TABLE erp_payrollpayment ADD COLUMN code varchar(30) NOT NULL DEFAULT ''"
            )
        if "code" not in _cols(schema_editor, "erp_employeeadvance"):
            cursor.execute(
                "ALTER TABLE erp_employeeadvance ADD COLUMN code varchar(30) NOT NULL DEFAULT ''"
            )

        cursor.execute(
            "SELECT id FROM erp_payrollpayment WHERE code IS NULL OR code = '' ORDER BY created_at, id"
        )
        for i, (pk,) in enumerate(cursor.fetchall(), 1):
            cursor.execute(
                "UPDATE erp_payrollpayment SET code = ? WHERE id = ?",
                [f"DSB-{i:04d}", pk],
            )

        cursor.execute(
            "SELECT id FROM erp_employeeadvance WHERE code IS NULL OR code = '' ORDER BY created_at, id"
        )
        for i, (pk,) in enumerate(cursor.fetchall(), 1):
            cursor.execute(
                "UPDATE erp_employeeadvance SET code = ? WHERE id = ?",
                [f"ADV-{i:04d}", pk],
            )

        for sql in (
            "CREATE UNIQUE INDEX IF NOT EXISTS erp_payrollpayment_code_uniq ON erp_payrollpayment(code)",
            "CREATE UNIQUE INDEX IF NOT EXISTS erp_employeeadvance_code_uniq ON erp_employeeadvance(code)",
        ):
            try:
                cursor.execute(sql)
            except Exception:
                pass


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0081_price_adjustment_notes_bulk"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_and_backfill_codes, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="payrollpayment",
                    name="code",
                    field=models.CharField(max_length=30, unique=True),
                ),
                migrations.AddField(
                    model_name="employeeadvance",
                    name="code",
                    field=models.CharField(max_length=30, unique=True),
                ),
            ],
        ),
    ]
