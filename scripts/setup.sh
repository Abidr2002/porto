#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="${KOMPILASI_ROOT_DIR:-$(cd "$SCRIPT_DIR/.." && pwd)}"
cd "$ROOT_DIR"

# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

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

run_preflight_checks ".env"

echo "Membangun dan menjalankan Kompilasi Infra Hub..."
docker compose up -d --build

echo ""
echo "Selesai! Status container saat ini:"
docker compose ps

