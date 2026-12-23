"""ERP DB alias — re-export for service modules.

Under CLOUD_SHARED_DB, ERP must use "default" (same physical DB) instead of a
second "tenant" connection. See tenancy.db_alias.erp_database_alias.
"""

from tenancy.db_alias import erp_database_alias as erp_alias

__all__ = ["erp_alias"]
