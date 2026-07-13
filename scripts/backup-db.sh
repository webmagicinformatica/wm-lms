#!/usr/bin/env bash
set -euo pipefail

# Weekly Postgres dump, uploaded to Blob storage, overwriting last week's file.
# Expects POSTGRES_USER, POSTGRES_DB, AZURE_STORAGE_CONNECTION_STRING and
# AZURE_STORAGE_CONTAINER in the environment (sourced from .env by cron).

DUMP_FILE="/tmp/lms-backup.sql.gz"

docker compose -f /opt/wm-lms/docker-compose.prod.yml exec -T postgres \
  pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$DUMP_FILE"

az storage blob upload \
  --connection-string "$AZURE_STORAGE_CONNECTION_STRING" \
  --container-name "$AZURE_STORAGE_CONTAINER" \
  --name "backups/lms-weekly.sql.gz" \
  --file "$DUMP_FILE" \
  --overwrite

rm -f "$DUMP_FILE"
