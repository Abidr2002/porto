#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="${KOMPILASI_ROOT_DIR:-$(cd "$SCRIPT_DIR/.." && pwd)}"
cd "$ROOT_DIR"

# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

usage() {
  cat <<'EOF'
Pemakaian:
  ./scripts/create-db.sh <postgres|mariadb> <nama_db> <nama_user> <password>

Contoh:
  ./scripts/create-db.sh postgres project1_db project1_user Rahasia123
  ./scripts/create-db.sh mariadb  project2_db project2_user Rahasia123
EOF
  exit 1
}

if [[ $# -ne 4 ]]; then
  usage
fi

ENGINE="$1"
DB_NAME="$2"
DB_USER="$3"
DB_PASS="$4"

if [[ ! "$DB_NAME" =~ ^[a-zA-Z0-9_]+$ ]] || [[ ! "$DB_USER" =~ ^[a-zA-Z0-9_]+$ ]]; then
  echo "Error: nama_db dan nama_user hanya boleh berisi huruf, angka, dan underscore (_)." >&2
  exit 1
fi

if [[ -f .env ]]; then
  parse_env .env
fi

case "$ENGINE" in
  postgres)
    PG_ADMIN="${POSTGRES_USER:-postgres}"
    echo "Membuat user & database PostgreSQL '$DB_NAME'..."
    docker exec -i kompilasi_postgres psql -U "$PG_ADMIN" -v ON_ERROR_STOP=1 \
      -v db_name="$DB_NAME" -v db_user="$DB_USER" -v db_pass="$DB_PASS" <<'SQL'
SELECT format('CREATE USER %I WITH PASSWORD %L', :'db_user', :'db_pass')
WHERE NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = :'db_user')\gexec

SELECT format('CREATE DATABASE %I OWNER %I', :'db_name', :'db_user')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db_name')\gexec

SELECT format('GRANT ALL PRIVILEGES ON DATABASE %I TO %I', :'db_name', :'db_user')\gexec
SQL
    ENCODED_PASS="$(uri_encode "$DB_PASS")"
    echo "Sukses! Connection string internal (dari container di db_net):"
    echo "  DATABASE_URL=postgresql://${DB_USER}:${ENCODED_PASS}@kompilasi_postgres:5432/${DB_NAME}"
    ;;

  mariadb)
    ROOT_PASS="${MARIADB_ROOT_PASSWORD:-mariadb}"
    SAFE_PASS="${DB_PASS//\'/\'\'}"
    echo "Membuat user & database MariaDB '$DB_NAME'..."
    docker exec -i -e MARIADB_PWD="$ROOT_PASS" kompilasi_mariadb mariadb -u root <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'%' IDENTIFIED BY '${SAFE_PASS}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'%';
FLUSH PRIVILEGES;
SQL
    echo "Sukses! Connection details internal (dari container di db_net):"
    echo "  DB_HOST=kompilasi_mariadb"
    echo "  DB_PORT=3306"
    echo "  DB_DATABASE=${DB_NAME}"
    echo "  DB_USERNAME=${DB_USER}"
    echo "  DB_PASSWORD=${DB_PASS}"
    ;;

  *)
    usage
    ;;
esac

