"""Isolated test settings: shared-DB mode so ERP migrates onto the default test DB."""

from config.settings import *  # noqa: F403

CLOUD_SHARED_DB = True

# Same physical DB as default (Fly CLOUD_SHARED_DB). MIRROR keeps legacy
# .using("tenant") callers working; erp_alias() resolves to "default".
_default = DATABASES["default"]  # noqa: F405
DATABASES["tenant"] = {  # noqa: F405
    **_default,
    "TEST": {"MIRROR": "default"},
}
