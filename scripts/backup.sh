#!/usr/bin/env bash
# Daily MySQL dump with rotation. Designed to be safe in a cron job:
#   - errors abort the script
#   - the dump is written to a tmp file first then atomically renamed
#   - older dumps beyond $KEEP_DAYS are pruned
#   - exit code 0 only when everything succeeded
#
# Usage:
#   ./scripts/backup.sh                       # uses env defaults
#   BACKUP_DIR=/srv/backups KEEP_DAYS=14 ./scripts/backup.sh
#
# Required env (or sane defaults below):
#   MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DB
#   BACKUP_DIR, KEEP_DAYS
#
# Cron example (every day at 02:30 server time, log to /var/log/trader-backup.log):
#   30 2 * * * /opt/trader-community/scripts/backup.sh >> /var/log/trader-backup.log 2>&1

set -euo pipefail

MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_USER="${MYSQL_USER:-root}"
MYSQL_PASSWORD="${MYSQL_PASSWORD:?MYSQL_PASSWORD required}"
MYSQL_DB="${MYSQL_DB:-trader_community}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"

mkdir -p "$BACKUP_DIR"

TS="$(date -u +%Y%m%d-%H%M%S)"
OUT="$BACKUP_DIR/${MYSQL_DB}-${TS}.sql.gz"
TMP="${OUT}.tmp"

echo "[$(date -u +%FT%TZ)] Dumping $MYSQL_DB → $OUT"

# Use a temp credentials file so the password never appears in `ps`
CREDFILE="$(mktemp)"
trap 'rm -f "$CREDFILE"' EXIT
cat > "$CREDFILE" <<EOF
[client]
host=$MYSQL_HOST
port=$MYSQL_PORT
user=$MYSQL_USER
password=$MYSQL_PASSWORD
EOF

mysqldump \
  --defaults-extra-file="$CREDFILE" \
  --single-transaction \
  --quick \
  --routines \
  --triggers \
  --events \
  --set-gtid-purged=OFF \
  --add-drop-database \
  --databases "$MYSQL_DB" \
  | gzip -9 > "$TMP"

mv "$TMP" "$OUT"

SIZE="$(du -h "$OUT" | cut -f1)"
echo "[$(date -u +%FT%TZ)] Done: $OUT ($SIZE)"

# Rotation: keep the most recent $KEEP_DAYS files
echo "[$(date -u +%FT%TZ)] Pruning dumps older than $KEEP_DAYS days"
find "$BACKUP_DIR" -maxdepth 1 -type f -name "${MYSQL_DB}-*.sql.gz" -mtime "+$KEEP_DAYS" -print -delete || true

echo "[$(date -u +%FT%TZ)] Backup OK"
