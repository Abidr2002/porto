# 04: Harden env parsing, DB credentials, and setup preflight scripts

**What to build:** Replace unsafe Bash `source .env` loading with a shared inert `KEY=VALUE` helper module, percent-encode PostgreSQL connection passwords, pass MariaDB root credentials via environment variable instead of CLI flags, deepen the setup script with preflight environment and configuration validation, and cover the shell helper behavior with local automated tests requiring no Docker daemon.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] A shared shell helper module parses `.env` purely as `KEY=VALUE` data (handling comments, surrounding quotes, spaces, and unquoted `&` or `$` without shell execution) and is used by both the setup and database provisioning scripts.
- [x] PostgreSQL `DATABASE_URL` output percent-encodes special characters in the generated password (`@`, `:`, `/`, `#`, `%`, spaces) so valid URIs are always printed.
- [x] MariaDB provisioning passes the root password inside the container execution via `MARIADB_PWD` rather than a `-p` CLI flag, while keeping database provisioning scoped to PostgreSQL and MariaDB.
- [x] The setup script performs preflight checks before building/starting containers: verifies `CLOUDFLARE_TUNNEL_TOKEN` is non-empty when the `tunnel` profile is active, validates project metadata JSON syntax when a parser (`node` or `python3`) is available, runs `docker compose config --quiet`, and warns when `BASE_DOMAIN` is not `localhost` while database passwords still match `.env.example` defaults.
- [x] Automated local tests exercise `.env` parsing with unquoted `&`, URI password percent-encoding, and setup preflight pass/failure cases using temporary fixtures without a running Docker daemon.

## Comments

- Resolved on `feat/kompilasi-architecture-hardening` (`c749a46` merged at `f5ef823`, refined after `/code-review` in `a3ccd8e`).
