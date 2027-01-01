#!/usr/bin/env bash
# Backup harian database SQLite + folder uploads, retensi 14 hari.
# Dipanggil oleh cron: 0 2 * * * /home/pdipa/htdocs/pdip-banjarnegara.id/scripts/backup.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB="$APP_DIR/backend/prisma/dev.db"
UPLOADS="$APP_DIR/backend/uploads"
DEST="/home/pdipa/backups"
KEEP_DAYS=14
STAMP="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$DEST/databases" "$DEST/uploads"

if [ -f "$DB" ]; then
  # .backup SQLite: aman walau backend sedang menulis
  sqlite3 "$DB" ".backup '$DEST/databases/dev-$STAMP.db'"
  gzip -f "$DEST/databases/dev-$STAMP.db"
  echo "[$(date '+%F %T')] DB backup -> $DEST/databases/dev-$STAMP.db.gz"
else
  echo "[$(date '+%F %T')] DB tidak ditemukan: $DB" >&2
fi

if [ -d "$UPLOADS" ]; then
  tar -czf "$DEST/uploads/uploads-$STAMP.tar.gz" -C "$APP_DIR/backend" uploads
  echo "[$(date '+%F %T')] Uploads backup -> $DEST/uploads/uploads-$STAMP.tar.gz"
fi

# Hapus backup lebih tua dari KEEP_DAYS hari
find "$DEST/databases" -name 'dev-*.db.gz' -mtime +$KEEP_DAYS -delete 2>/dev/null || true
find "$DEST/uploads" -name 'uploads-*.tar.gz' -mtime +$KEEP_DAYS -delete 2>/dev/null || true

echo "[$(date '+%F %T')] Backup selesai. Retensi: $KEEP_DAYS hari."
