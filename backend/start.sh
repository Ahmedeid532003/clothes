#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [ "${SKIP_STARTUP_MIGRATE:-false}" != "true" ]; then
  # Turso schema can drift (duplicate columns) — never block boot on migrate.
  python manage.py migrate --noinput || true
  python manage.py repair_payroll_payment_codes || true
  python manage.py migrate --noinput || true
  if [ "${CLOUD_SHARED_DB:-false}" != "true" ]; then
    python manage.py migrate_all_tenants || true
  fi
fi

# gthread: health checks + HR fan-out can overlap without blocking the only worker
# (sync workers under Turso latency caused Fly "no good candidate" → Vercel 504).
exec gunicorn config.wsgi:application \
  --bind "0.0.0.0:${PORT:-8080}" \
  --worker-class gthread \
  --workers "${WEB_CONCURRENCY:-2}" \
  --threads "${WEB_THREADS:-4}" \
  --timeout 120 \
  --graceful-timeout 30 \
  --keep-alive 5 \
  --access-logfile - \
  --error-logfile -
