#!/usr/bin/env bash
# Restore a gzipped MySQL dump. Idempotent within a single DB.
#
# Usage:
#   ./scripts/restore.sh ./backups/trader_community-20260524-023000.sql.gz
#
# Required env:
#   MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <dump.sql.gz>" >&2
  exit 2
fi

DUMP="$1"
if [ ! -f "$DUMP" ]; then
  echo "Dump not found: $DUMP" >&2
  exit 2
fi

MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_USER="${MYSQL_USER:-root}"
MYSQL_PASSWORD="${MYSQL_PASSWORD:?MYSQL_PASSWORD required}"

CREDFILE="$(mktemp)"
trap 'rm -f "$CREDFILE"' EXIT
cat > "$CREDFILE" <<EOF
[client]
host=$MYSQL_HOST
port=$MYSQL_PORT
user=$MYSQL_USER
password=$MYSQL_PASSWORD
EOF

echo "[$(date -u +%FT%TZ)] Restoring $DUMP"
gunzip -c "$DUMP" | mysql --defaults-extra-file="$CREDFILE"
echo "[$(date -u +%FT%TZ)] Restore OK"
