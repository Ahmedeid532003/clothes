from django.db import migrations, models


def _cols(schema_editor, table: str) -> set[str]:
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"PRAGMA table_info({table})")
        return {row[1] for row in cursor.fetchall()}


def add_category_fields(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        bank_cols = _cols(schema_editor, "erp_bank")
        if "address" not in bank_cols:
            cursor.execute(
                "ALTER TABLE erp_bank ADD COLUMN address varchar(400) NOT NULL DEFAULT ''"
            )
        if "notes" not in bank_cols:
            cursor.execute(
                "ALTER TABLE erp_bank ADD COLUMN notes text NOT NULL DEFAULT ''"
            )

        card_cols = _cols(schema_editor, "erp_cardmerchantaccount")
        if "branch_name" not in card_cols:
            cursor.execute(
                "ALTER TABLE erp_cardmerchantaccount ADD COLUMN branch_name varchar(200) NOT NULL DEFAULT ''"
            )

        wallet_cols = _cols(schema_editor, "erp_ewalletaccount")
        if "responsible_name" not in wallet_cols:
            cursor.execute(
                "ALTER TABLE erp_ewalletaccount ADD COLUMN responsible_name varchar(200) NOT NULL DEFAULT ''"
            )


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("erp", "0082_payroll_payment_advance_code"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(add_category_fields, noop_reverse),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="bank",
                    name="address",
                    field=models.CharField(max_length=400, blank=True, default=""),
                ),
                migrations.AddField(
                    model_name="bank",
                    name="notes",
                    field=models.TextField(blank=True, default=""),
                ),
                migrations.AddField(
                    model_name="cardmerchantaccount",
                    name="branch_name",
                    field=models.CharField(max_length=200, blank=True, default=""),
                ),
                migrations.AddField(
                    model_name="ewalletaccount",
                    name="responsible_name",
                    field=models.CharField(max_length=200, blank=True, default=""),
                ),
            ],
        ),
    ]
