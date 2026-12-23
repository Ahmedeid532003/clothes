"""Ensure payroll payment / advance `code` columns exist and are backfilled.

Also marks stuck migrations 0079–0082 as applied when columns already exist
(Turso shared DB can drift when AddField hits duplicate column).
"""

from django.core.management.base import BaseCommand
from django.db import connection, transaction


def _table_cols(cursor, table: str) -> set[str]:
    cursor.execute(f"PRAGMA table_info({table})")
    return {row[1] for row in cursor.fetchall()}


def _ensure_column(cursor, table: str, column: str, ddl: str) -> bool:
    if column in _table_cols(cursor, table):
        return False
    cursor.execute(f"ALTER TABLE {table} ADD COLUMN {ddl}")
    return True


def _backfill(cursor, table: str, prefix: str) -> int:
    cursor.execute(
        f"SELECT id FROM {table} WHERE code IS NULL OR code = '' ORDER BY created_at, id"
    )
    rows = cursor.fetchall()
    for i, (pk,) in enumerate(rows, 1):
        cursor.execute(
            f"UPDATE {table} SET code = ? WHERE id = ?",
            [f"{prefix}-{i:04d}", pk],
        )
    return len(rows)


def _fake_migrations(cursor, names: list[str]) -> None:
    for name in names:
        cursor.execute(
            "SELECT 1 FROM django_migrations WHERE app = %s AND name = %s",
            ["erp", name],
        )
        if cursor.fetchone():
            continue
        cursor.execute(
            "INSERT INTO django_migrations (app, name, applied) VALUES (%s, %s, CURRENT_TIMESTAMP)",
            ["erp", name],
        )


class Command(BaseCommand):
    help = "Repair payroll payment/advance code columns and unstick erp migrations 0079-0082"

    def handle(self, *args, **options):
        with connection.cursor() as cursor:
            added_pay = _ensure_column(
                cursor,
                "erp_payrollpayment",
                "code",
                "code varchar(30) NOT NULL DEFAULT ''",
            )
            added_adv = _ensure_column(
                cursor,
                "erp_employeeadvance",
                "code",
                "code varchar(30) NOT NULL DEFAULT ''",
            )
            n_pay = _backfill(cursor, "erp_payrollpayment", "DSB")
            n_adv = _backfill(cursor, "erp_employeeadvance", "ADV")
            # Unique indexes (ignore if already present)
            for sql in (
                "CREATE UNIQUE INDEX IF NOT EXISTS erp_payrollpayment_code_uniq ON erp_payrollpayment(code)",
                "CREATE UNIQUE INDEX IF NOT EXISTS erp_employeeadvance_code_uniq ON erp_employeeadvance(code)",
            ):
                try:
                    cursor.execute(sql)
                except Exception as exc:  # noqa: BLE001 — Turso quirks
                    self.stdout.write(self.style.WARNING(f"index skip: {exc}"))

            # Unstick migration chain when schema already matches
            product_cols = _table_cols(cursor, "erp_product")
            if "item_id" in product_cols:
                _fake_migrations(
                    cursor,
                    [
                        "0079_product_screenshot_fields",
                        "0080_composite_classification",
                        "0081_price_adjustment_notes_bulk",
                        "0082_payroll_payment_advance_code",
                    ],
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"payroll code col added={added_pay} backfilled={n_pay}; "
                f"advance code col added={added_adv} backfilled={n_adv}"
            )
        )
