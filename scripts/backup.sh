#!/bin/bash
set -euo pipefail
umask 077

set -a
source .env
set +a

BKP_DIR="${1:?Missing BKP_DIR as an argument}"
BKP_FILE="$BKP_DIR/notifier-$(date +%Y%m%d-%H%M%S).sql"

mkdir -p "$BKP_DIR"
trap 'rm -f "$BKP_FILE.tmp"' ERR
# Grava em .tmp e só renomeia no sucesso, para não deixar dump parcial
docker exec notifier-db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" > "$BKP_FILE.tmp"
mv "$BKP_FILE.tmp" "$BKP_FILE"
echo "Backup saved to $BKP_FILE"
