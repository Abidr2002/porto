#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LIB_SH="$SCRIPT_DIR/lib.sh"

TMP_ROOT="$(mktemp -d)"
trap 'rm -rf "$TMP_ROOT"' EXIT

PASS_COUNT=0
FAIL_COUNT=0

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf 'PASS: %s\n' "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  printf 'FAIL: %s\n' "$1" >&2
  if [[ $# -gt 1 ]]; then
    printf '  %s\n' "$2" >&2
  fi
}

assert_eq() {
  local actual="$1"
  local expected="$2"
  local label="$3"
  if [[ "$actual" == "$expected" ]]; then
    pass "$label"
  else
    fail "$label" "expected=[$expected] actual=[$actual]"
  fi
}

assert_contains() {
  local haystack="$1"
  local needle="$2"
  local label="$3"
  if [[ "$haystack" == *"$needle"* ]]; then
    pass "$label"
  else
    fail "$label" "expected output to contain [$needle], got [$haystack]"
  fi
}

assert_not_contains() {
  local haystack="$1"
  local needle="$2"
  local label="$3"
  if [[ "$haystack" != *"$needle"* ]]; then
    pass "$label"
  else
    fail "$label" "expected output NOT to contain [$needle], got [$haystack]"
  fi
}

# Slice 1: parse_env inert KEY=VALUE parsing
test_parse_env_inert_values() {
  local env_file="$TMP_ROOT/slice1.env"
  cat > "$env_file" <<'EOF'
# Comment line
   # Indented comment

PORTFOLIO_TAGLINE=Kumpulan project & eksperimen $(echo PWNED) $HOME
QUOTED_DOUBLE="hello world & $VAR"
QUOTED_SINGLE='single & $LITERAL'
MISMATCHED_QUOTES="unclosed
PASSWORD_HASH=abc#123=xyz
EOF

  local out
  out="$(
    # shellcheck source=/dev/null
    source "$LIB_SH"
    parse_env "$env_file"
    printf '%s\n%s\n%s\n%s\n%s' \
      "$PORTFOLIO_TAGLINE" \
      "$QUOTED_DOUBLE" \
      "$QUOTED_SINGLE" \
      "$MISMATCHED_QUOTES" \
      "$PASSWORD_HASH"
  )"

  local expected
  expected=$'Kumpulan project & eksperimen $(echo PWNED) $HOME\nhello world & $VAR\nsingle & $LITERAL\n"unclosed\nabc#123=xyz'
  assert_eq "$out" "$expected" "parse_env parses inert values, quotes, comments, and special chars"
}

# Slice 2: uri_encode percent-encoding for DATABASE_URL passwords
test_uri_encode_special_chars() {
  local out
  out="$(
    # shellcheck source=/dev/null
    source "$LIB_SH"
    uri_encode 'p@ss:w/o#r%d &?=+!~_.-AZ09'
  )"
  assert_eq "$out" "p%40ss%3Aw%2Fo%23r%25d%20%26%3F%3D%2B%21~_.-AZ09" "uri_encode percent-encodes reserved URI characters and spaces"
}

make_mock_docker() {
  local bin_dir="$1"
  local log_file="$2"
  mkdir -p "$bin_dir"
  cat > "$bin_dir/docker" <<EOF
#!/usr/bin/env bash
printf '%s\n' "\$*" >> "$log_file"
if [[ "\${MOCK_DOCKER_FAIL:-0}" == "1" ]]; then
  exit 1
fi
exit 0
EOF
  chmod +x "$bin_dir/docker"
}

# Slice 3: create-db.sh inert .env loading, percent-encoded DATABASE_URL, MARIADB_PWD
test_create_db_postgres_with_special_env_and_password() {
  local ws="$TMP_ROOT/ws_createdb_pg"
  local bin_dir="$TMP_ROOT/bin_createdb_pg"
  local log_file="$TMP_ROOT/docker_pg.log"
  mkdir -p "$ws"
  cat > "$ws/.env" <<'EOF'
PORTFOLIO_TAGLINE=Project & Eksperimen $(exit 99)
POSTGRES_USER=pg_custom_admin
EOF
  make_mock_docker "$bin_dir" "$log_file"

  local out
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/create-db.sh" postgres my_app_db my_app_user 'p@ss:w/o#r%d 1' 2>&1
  )"

  assert_contains "$out" "DATABASE_URL=postgresql://my_app_user:p%40ss%3Aw%2Fo%23r%25d%201@kompilasi_postgres:5432/my_app_db" \
    "create-db.sh postgres prints percent-encoded DATABASE_URL despite unquoted & in .env"

  local docker_calls
  docker_calls="$(cat "$log_file")"
  assert_contains "$docker_calls" "psql -U pg_custom_admin" \
    "create-db.sh postgres passes POSTGRES_USER from parsed .env to psql"
}

test_create_db_mariadb_uses_mariadb_pwd_env() {
  local ws="$TMP_ROOT/ws_createdb_maria"
  local bin_dir="$TMP_ROOT/bin_createdb_maria"
  local log_file="$TMP_ROOT/docker_maria.log"
  mkdir -p "$ws"
  cat > "$ws/.env" <<'EOF'
PORTFOLIO_TAGLINE=A & B
MARIADB_ROOT_PASSWORD=root&pass#1
EOF
  make_mock_docker "$bin_dir" "$log_file"

  local out
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/create-db.sh" mariadb app_db app_user "sec'ret" 2>&1
  )"

  assert_contains "$out" "DB_DATABASE=app_db" "create-db.sh mariadb prints connection details"

  local docker_calls
  docker_calls="$(cat "$log_file")"
  assert_contains "$docker_calls" "exec -i -e MARIADB_PWD=root&pass#1 kompilasi_mariadb mariadb -u root" \
    "create-db.sh mariadb passes MARIADB_PWD via docker exec -e"
  assert_not_contains "$docker_calls" " -p" \
    "create-db.sh mariadb does not pass password via -p CLI flag"
}

# Slice 4: setup.sh preflight tunnel token validation
test_setup_fails_when_tunnel_profile_missing_token() {
  local ws="$TMP_ROOT/ws_setup_tunnel_fail"
  local bin_dir="$TMP_ROOT/bin_setup_tunnel_fail"
  local log_file="$TMP_ROOT/docker_tunnel_fail.log"
  mkdir -p "$ws/portal"
  cat > "$ws/.env" <<'EOF'
BASE_DOMAIN=localhost
PORTFOLIO_TAGLINE=A & B
COMPOSE_PROFILES=postgres,tunnel,redis
CLOUDFLARE_TUNNEL_TOKEN=
EOF
  printf '{"projects":{}}\n' > "$ws/portal/projects.json"
  make_mock_docker "$bin_dir" "$log_file"

  local out rc=0
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/setup.sh" 2>&1
  )" || rc=$?

  assert_eq "$rc" "1" "setup.sh exits 1 when tunnel profile is active without CLOUDFLARE_TUNNEL_TOKEN"
  assert_contains "$out" "CLOUDFLARE_TUNNEL_TOKEN" "setup.sh reports missing CLOUDFLARE_TUNNEL_TOKEN"
  local docker_calls=""
  [[ -f "$log_file" ]] && docker_calls="$(cat "$log_file")"
  assert_not_contains "$docker_calls" "up -d --build" "setup.sh aborts before docker compose up on missing tunnel token"
}

test_setup_passes_when_tunnel_profile_has_token() {
  local ws="$TMP_ROOT/ws_setup_tunnel_ok"
  local bin_dir="$TMP_ROOT/bin_setup_tunnel_ok"
  local log_file="$TMP_ROOT/docker_tunnel_ok.log"
  mkdir -p "$ws/portal"
  cat > "$ws/.env" <<'EOF'
BASE_DOMAIN=localhost
PORTFOLIO_TAGLINE=A & B
COMPOSE_PROFILES=postgres,tunnel
CLOUDFLARE_TUNNEL_TOKEN=secret-token-123
EOF
  printf '{"projects":{}}\n' > "$ws/portal/projects.json"
  make_mock_docker "$bin_dir" "$log_file"

  local out rc=0
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/setup.sh" 2>&1
  )" || rc=$?

  assert_eq "$rc" "0" "setup.sh exits 0 when tunnel profile has CLOUDFLARE_TUNNEL_TOKEN"
  local docker_calls=""
  [[ -f "$log_file" ]] && docker_calls="$(cat "$log_file")"
  assert_contains "$docker_calls" "compose up -d --build" "setup.sh runs docker compose up -d --build after preflight passes"
}

# Slice 5: portal/projects.json syntax validation
test_setup_fails_on_invalid_projects_json() {
  local ws="$TMP_ROOT/ws_setup_bad_json"
  local bin_dir="$TMP_ROOT/bin_setup_bad_json"
  local log_file="$TMP_ROOT/docker_bad_json.log"
  mkdir -p "$ws/portal"
  cat > "$ws/.env" <<'EOF'
BASE_DOMAIN=localhost
COMPOSE_PROFILES=postgres
EOF
  printf '{ invalid json\n' > "$ws/portal/projects.json"
  make_mock_docker "$bin_dir" "$log_file"

  local out rc=0
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/setup.sh" 2>&1
  )" || rc=$?

  assert_eq "$rc" "1" "setup.sh exits 1 on malformed portal/projects.json"
  assert_contains "$out" "projects.json" "setup.sh mentions projects.json on JSON syntax error"
  local docker_calls=""
  [[ -f "$log_file" ]] && docker_calls="$(cat "$log_file")"
  assert_not_contains "$docker_calls" "up -d --build" "setup.sh aborts before docker compose up on malformed JSON"
}

test_validate_json_python3_fallback_and_no_parser() {
  local valid_json="$TMP_ROOT/valid.json"
  local invalid_json="$TMP_ROOT/invalid.json"
  printf '{"projects":{"ims":{"title":"IMS"}}}\n' > "$valid_json"
  printf '{broken\n' > "$invalid_json"

  local fake_py_bin="$TMP_ROOT/fake_py_bin"
  local py_log="$TMP_ROOT/py.log"
  mkdir -p "$fake_py_bin"
  cat > "$fake_py_bin/python3" <<EOF
#!/usr/bin/env bash
printf '%s\n' "\$*" >> "$py_log"
# Fail on invalid.json, succeed on valid.json
if [[ "\$*" == *"invalid.json"* ]]; then
  exit 1
fi
exit 0
EOF
  chmod +x "$fake_py_bin/python3"

  local rc_ok=0 rc_bad=0 rc_none=0
  (
    PATH="$fake_py_bin:/usr/bin"
    # shellcheck source=/dev/null
    source "$LIB_SH"
    validate_json_file "$valid_json"
  ) >/dev/null 2>&1 || rc_ok=$?

  (
    PATH="$fake_py_bin:/usr/bin"
    # shellcheck source=/dev/null
    source "$LIB_SH"
    validate_json_file "$invalid_json"
  ) >/dev/null 2>&1 || rc_bad=$?

  (
    PATH="$TMP_ROOT/empty_bin:/usr/bin"
    # shellcheck source=/dev/null
    source "$LIB_SH"
    validate_json_file "$invalid_json"
  ) >/dev/null 2>&1 || rc_none=$?

  assert_eq "$rc_ok" "0" "validate_json_file falls back to python3 and passes valid JSON"
  assert_eq "$rc_bad" "1" "validate_json_file fails via python3 on invalid JSON"
  assert_eq "$rc_none" "0" "validate_json_file skips gracefully when neither node nor python3 is available"
}

# Slice 6: docker compose config --quiet preflight check
test_setup_runs_compose_config_quiet_and_aborts_on_failure() {
  local ws="$TMP_ROOT/ws_setup_cfg_fail"
  local bin_dir="$TMP_ROOT/bin_setup_cfg_fail"
  local log_file="$TMP_ROOT/docker_cfg_fail.log"
  mkdir -p "$ws/portal"
  cat > "$ws/.env" <<'EOF'
BASE_DOMAIN=localhost
COMPOSE_PROFILES=postgres
EOF
  printf '{"projects":{}}\n' > "$ws/portal/projects.json"

  mkdir -p "$bin_dir"
  cat > "$bin_dir/docker" <<EOF
#!/usr/bin/env bash
printf '%s\n' "\$*" >> "$log_file"
if [[ "\$*" == "compose config --quiet" ]]; then
  echo "invalid compose config" >&2
  exit 1
fi
exit 0
EOF
  chmod +x "$bin_dir/docker"

  local out rc=0
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/setup.sh" 2>&1
  )" || rc=$?

  assert_eq "$rc" "1" "setup.sh exits 1 when docker compose config --quiet fails"
  local docker_calls
  docker_calls="$(cat "$log_file")"
  assert_contains "$docker_calls" "compose config --quiet" "setup.sh runs docker compose config --quiet during preflight"
  assert_not_contains "$docker_calls" "up -d --build" "setup.sh aborts before docker compose up when compose config fails"
}

# Slice 7: production default DB password warnings + edge cases
test_setup_warns_on_default_db_passwords_in_production() {
  local ws="$TMP_ROOT/ws_setup_prod_warn"
  local bin_dir="$TMP_ROOT/bin_setup_prod_warn"
  local log_file="$TMP_ROOT/docker_prod_warn.log"
  mkdir -p "$ws/portal"
  cat > "$ws/.env" <<'EOF'
BASE_DOMAIN=portfolio.example.com
COMPOSE_PROFILES=postgres,mariadb,redis
POSTGRES_PASSWORD=ubah_password_postgres_yang_kuat
MARIADB_ROOT_PASSWORD=ubah_password_mariadb_yang_kuat
REDIS_PASSWORD=ubah_password_redis_yang_kuat
EOF
  printf '{"projects":{}}\n' > "$ws/portal/projects.json"
  make_mock_docker "$bin_dir" "$log_file"

  local out rc=0
  out="$(
    KOMPILASI_ROOT_DIR="$ws" PATH="$bin_dir:$PATH" \
      "$SCRIPT_DIR/setup.sh" 2>&1
  )" || rc=$?

  assert_eq "$rc" "0" "setup.sh still succeeds after warning about default DB passwords"
  assert_contains "$out" "POSTGRES_PASSWORD" "setup.sh warns on default POSTGRES_PASSWORD when BASE_DOMAIN != localhost"
  assert_contains "$out" "MARIADB_ROOT_PASSWORD" "setup.sh warns on default MARIADB_ROOT_PASSWORD when BASE_DOMAIN != localhost"
  assert_contains "$out" "REDIS_PASSWORD" "setup.sh warns on default REDIS_PASSWORD when BASE_DOMAIN != localhost"
}

test_setup_no_warning_on_localhost_or_custom_passwords() {
  local ws_local="$TMP_ROOT/ws_setup_localhost"
  local ws_upper_local="$TMP_ROOT/ws_setup_upper_localhost"
  local ws_custom="$TMP_ROOT/ws_setup_custom"
  local bin_dir="$TMP_ROOT/bin_setup_nowarn"
  local log_file="$TMP_ROOT/docker_nowarn.log"
  mkdir -p "$ws_local/portal" "$ws_upper_local/portal" "$ws_custom/portal"
  make_mock_docker "$bin_dir" "$log_file"

  cat > "$ws_local/.env" <<'EOF'
BASE_DOMAIN=localhost
COMPOSE_PROFILES=postgres
POSTGRES_PASSWORD=ubah_password_postgres_yang_kuat
EOF
  printf '{"projects":{}}\n' > "$ws_local/portal/projects.json"

  cat > "$ws_upper_local/.env" <<'EOF'
BASE_DOMAIN=LOCALHOST
COMPOSE_PROFILES=postgres
POSTGRES_PASSWORD=ubah_password_postgres_yang_kuat
EOF
  printf '{"projects":{}}\n' > "$ws_upper_local/portal/projects.json"

  cat > "$ws_custom/.env" <<'EOF'
BASE_DOMAIN=portfolio.example.com
COMPOSE_PROFILES=postgres,mariadb,redis
POSTGRES_PASSWORD=strong_pg_pass
MARIADB_ROOT_PASSWORD=strong_maria_pass
REDIS_PASSWORD=strong_redis_pass
EOF
  printf '{"projects":{}}\n' > "$ws_custom/portal/projects.json"

  local out_local out_upper_local out_custom
  out_local="$(KOMPILASI_ROOT_DIR="$ws_local" PATH="$bin_dir:$PATH" "$SCRIPT_DIR/setup.sh" 2>&1)"
  out_upper_local="$(KOMPILASI_ROOT_DIR="$ws_upper_local" PATH="$bin_dir:$PATH" "$SCRIPT_DIR/setup.sh" 2>&1)"
  out_custom="$(KOMPILASI_ROOT_DIR="$ws_custom" PATH="$bin_dir:$PATH" "$SCRIPT_DIR/setup.sh" 2>&1)"

  assert_not_contains "$out_local" "POSTGRES_PASSWORD" "setup.sh does not warn on default password when BASE_DOMAIN=localhost"
  assert_not_contains "$out_upper_local" "POSTGRES_PASSWORD" "setup.sh does not warn on default password when BASE_DOMAIN=LOCALHOST"
  assert_not_contains "$out_custom" "POSTGRES_PASSWORD" "setup.sh does not warn when production passwords are customized"
}

test_create_db_rejects_unsupported_engine_and_parse_env_handles_crlf() {
  local rc=0
  "$SCRIPT_DIR/create-db.sh" redis app_db app_user secret >/dev/null 2>&1 || rc=$?
  assert_eq "$rc" "1" "create-db.sh remains scoped to postgres/mariadb and rejects redis"

  local crlf_env="$TMP_ROOT/crlf.env"
  printf 'BASE_DOMAIN=example.com\r\nPORTFOLIO_TAGLINE=A & B\r\n' > "$crlf_env"
  local parsed
  parsed="$(
    # shellcheck source=/dev/null
    source "$LIB_SH"
    parse_env "$crlf_env"
    printf '%s|%s' "$BASE_DOMAIN" "$PORTFOLIO_TAGLINE"
  )"
  assert_eq "$parsed" "example.com|A & B" "parse_env strips CRLF line endings cleanly"
}

test_parse_env_inert_values
test_uri_encode_special_chars
test_create_db_postgres_with_special_env_and_password
test_create_db_mariadb_uses_mariadb_pwd_env
test_setup_fails_when_tunnel_profile_missing_token
test_setup_passes_when_tunnel_profile_has_token
test_setup_fails_on_invalid_projects_json
test_validate_json_python3_fallback_and_no_parser
test_setup_runs_compose_config_quiet_and_aborts_on_failure
test_setup_warns_on_default_db_passwords_in_production
test_setup_no_warning_on_localhost_or_custom_passwords
test_create_db_rejects_unsupported_engine_and_parse_env_handles_crlf

printf '\nSummary: %d passed, %d failed\n' "$PASS_COUNT" "$FAIL_COUNT"
[[ "$FAIL_COUNT" -eq 0 ]]
