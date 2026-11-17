# 0004. Parse .env as inert data and deepen provisioning scripts

Status: accepted

`scripts/create-db.sh` previously executed `source .env` in Bash (breaking on unquoted `&` in Docker Compose `.env` values such as `PORTFOLIO_TAGLINE`), printed unencoded passwords inside `DATABASE_URL`, and passed `MARIADB_ROOT_PASSWORD` via CLI `-p`, while `scripts/setup.sh` acted as a thin pass-through without preflight checks.

We extract shared shell helpers into `scripts/lib.sh` that parse `.env` purely as `KEY=VALUE` data, percent-encode `DATABASE_URL` passwords, pass MariaDB root credentials via `MARIADB_PWD`, and add preflight validation to `scripts/setup.sh` (`CLOUDFLARE_TUNNEL_TOKEN` when `tunnel` profile is active, `portal/projects.json` syntax, `docker compose config --quiet`, and non-default DB password warnings in production).

## Consequences

- `create-db.sh` remains scoped to `postgres` and `mariadb`; `redis` continues using the shared `REDIS_PASSWORD` without per-project ACL provisioning.
- Pure helpers in `scripts/lib.sh` can be tested locally without running Docker containers.
