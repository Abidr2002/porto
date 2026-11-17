#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: Docker belum terpasang di VM ini." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: Docker Compose plugin belum tersedia." >&2
  exit 1
fi

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "File .env baru dibuat dari .env.example."
  echo "Silakan edit .env terlebih dahulu (BASE_DOMAIN, password DB, CLOUDFLARE_TUNNEL_TOKEN),"
  echo "lalu jalankan ulang ./scripts/setup.sh"
  exit 0
fi

echo "Membangun dan menjalankan Kompilasi Infra Hub..."
docker compose up -d --build

echo ""
echo "Selesai! Status container saat ini:"
docker compose ps

