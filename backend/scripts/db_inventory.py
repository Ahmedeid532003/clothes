"""Print ERP DB inventory (no secrets). Run: python manage.py shell < scripts/db_inventory.py
or: python scripts/db_inventory.py via manage.py runscript alternative.
"""
from django.apps import apps
from django.db import connection

labels = {"erp", "tenancy", "saas", "core"}
models = [m for m in apps.get_models() if m._meta.app_label in labels]
tables = sorted({m._meta.db_table for m in models})
fk_count = 0
for m in models:
    for f in m._meta.get_fields():
        if getattr(f, "many_to_one", False) or getattr(f, "one_to_one", False):
            if getattr(f, "related_model", None) is not None and not f.auto_created:
                fk_count += 1
        if getattr(f, "many_to_many", False) and not f.auto_created:
            fk_count += 1

print("MODEL_COUNT", len(models))
print("TABLE_COUNT", len(tables))
print("FK_LIKE_FIELDS", fk_count)
print("APPS", ",".join(sorted(labels & {m._meta.app_label for m in models})))
print("TABLES_BEGIN")
for t in tables:
    print(t)
print("TABLES_END")

with connection.cursor() as c:
    c.execute("SELECT 1")
    print("DB_PING", c.fetchone()[0])
