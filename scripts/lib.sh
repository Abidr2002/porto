#!/usr/bin/env bash
# Shared shell helpers for Kompilasi provisioning scripts.

# Trim leading and trailing ASCII whitespace.
trim_whitespace() {
  local s="$1"
  s="${s#"${s%%[![:space:]]*}"}"
  s="${s%"${s##*[![:space:]]}"}"
  printf '%s' "$s"
}

# Parse a .env file purely as inert KEY=VALUE data without shell execution.
parse_env() {
  local env_file="$1"
  if [[ ! -f "$env_file" ]]; then
    printf 'Error: environment file not found: %s\n' "$env_file" >&2
    return 1
  fi

  local line key val trimmed
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    # Trim leading whitespace for blank/comment detection
    trimmed="${line#"${line%%[![:space:]]*}"}"
    [[ -z "$trimmed" || "$trimmed" == \#* ]] && continue
    [[ "$trimmed" != *=* ]] && continue

    key="${trimmed%%=*}"
    val="${trimmed#*=}"

    # Allow optional leading 'export ' and trim surrounding whitespace around key
    key="${key#export }"
    key="$(trim_whitespace "$key")"

    if [[ ! "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
      continue
    fi

    # Trim matching outer single or double quotes without expanding contents
    if [[ ${#val} -ge 2 ]]; then
      if [[ "${val:0:1}" == '"' && "${val: -1}" == '"' ]]; then
        val="${val:1:${#val}-2}"
      elif [[ "${val:0:1}" == "'" && "${val: -1}" == "'" ]]; then
        val="${val:1:${#val}-2}"
      fi
    fi

    export "$key=$val"
  done < "$env_file"
}

# Percent-encode a string for safe use in URI userinfo (RFC 3986 unreserved pass-through).
uri_encode() {
  local LC_ALL=C
  local input="$1"
  local i len="${#input}" ch
  for (( i = 0; i < len; i++ )); do
    ch="${input:i:1}"
    case "$ch" in
      [a-zA-Z0-9.~_-]) printf '%s' "$ch" ;;
      *) printf '%%%02X' "'$ch" ;;
    esac
  done
}

# Check whether a comma-separated COMPOSE_PROFILES string contains a target profile.
has_compose_profile() {
  local profiles_csv="${1:-}"
  local target="$2"
  local item trimmed
  local IFS=','
  for item in $profiles_csv; do
    trimmed="$(trim_whitespace "$item")"
    if [[ "$trimmed" == "$target" ]]; then
      return 0
    fi
  done
  return 1
}

# Ensure CLOUDFLARE_TUNNEL_TOKEN is non-empty when the tunnel profile is active.
validate_tunnel_token() {
  if has_compose_profile "${COMPOSE_PROFILES:-}" "tunnel"; then
    local token
    token="$(trim_whitespace "${CLOUDFLARE_TUNNEL_TOKEN:-}")"
    if [[ -z "$token" ]]; then
      printf 'Error: CLOUDFLARE_TUNNEL_TOKEN wajib diisi saat profile "tunnel" aktif di COMPOSE_PROFILES.\n' >&2
      return 1
    fi
  fi
  return 0
}

# Validate JSON syntax of a file when node or python3 is available.
validate_json_file() {
  local json_file="$1"
  [[ -f "$json_file" ]] || return 0

  if command -v node >/dev/null 2>&1; then
    if ! node -e 'const fs = require("fs"); JSON.parse(fs.readFileSync(process.argv[1], "utf8"));' "$json_file" >/dev/null 2>&1; then
      printf 'Error: JSON tidak valid di %s.\n' "$json_file" >&2
      return 1
    fi
    return 0
  fi

  local python3_bin
  python3_bin="$(command -v python3 2>/dev/null || true)"
  if [[ -n "$python3_bin" && "$python3_bin" != */WindowsApps/* ]]; then
    if ! "$python3_bin" -c 'import json, sys; json.load(open(sys.argv[1], encoding="utf-8"))' "$json_file" >/dev/null 2>&1; then
      printf 'Error: JSON tidak valid di %s.\n' "$json_file" >&2
      return 1
    fi
    return 0
  fi

  return 0
}

# Warn if BASE_DOMAIN is non-localhost and DB passwords still match .env.example defaults.
warn_default_db_passwords() {
  local domain="${BASE_DOMAIN:-localhost}"
  local normalized_domain
  normalized_domain="$(trim_whitespace "$domain" | tr '[:upper:]' '[:lower:]')"
  [[ "$normalized_domain" == "localhost" || -z "$normalized_domain" ]] && return 0

  local entry var placeholder current
  local defaults=(
    "POSTGRES_PASSWORD=ubah_password_postgres_yang_kuat"
    "MARIADB_ROOT_PASSWORD=ubah_password_mariadb_yang_kuat"
    "REDIS_PASSWORD=ubah_password_redis_yang_kuat"
  )
  for entry in "${defaults[@]}"; do
    var="${entry%%=*}"
    placeholder="${entry#*=}"
    current="${!var:-}"
    if [[ "$current" == "$placeholder" ]]; then
      printf 'Warning: %s masih menggunakan nilai contoh (.env.example) untuk BASE_DOMAIN=%s. Segera ganti dengan password yang kuat.\n' \
        "$var" "$domain" >&2
    fi
  done
  return 0
}

# Validate Docker Compose configuration without starting containers.
validate_compose_config() {
  local docker_cmd="${DOCKER_CMD:-docker}"
  if ! "$docker_cmd" compose config --quiet; then
    printf 'Error: konfigurasi Docker Compose tidak valid (docker compose config --quiet gagal).\n' >&2
    return 1
  fi
  return 0
}

# Run preflight validation checks using parsed environment values.
run_preflight_checks() {
  local env_file="${1:-.env}"
  local projects_json="${2:-portal/projects.json}"
  parse_env "$env_file"
  validate_tunnel_token
  validate_json_file "$projects_json"
  warn_default_db_passwords
  validate_compose_config
}
