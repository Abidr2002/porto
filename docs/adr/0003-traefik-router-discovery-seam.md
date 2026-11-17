# 0003. Seal Traefik router discovery behind a structural adapter seam

Status: accepted

`portal/server.js` previously hardcoded `INFRA_ROUTERS` (`portal@docker`, `www-redirect@docker`, `fallback@docker`) and parsed Traefik `Host(...)` DSL strings directly inside catalog logic, while `templates/php-laravel/docker-compose.yml` hardcoded `APP_URL=https://project4.portfolio.com`.

We isolate Traefik HTTP fetching and `Host(...)` parsing inside `TraefikRouterAdapter` (exposing normalized `{ routerName, slug, host }` entries across the seam), replace `INFRA_ROUTERS` with structural filtering (ignoring internal providers, catch-all routes without `Host`, `BASE_DOMAIN`, `www.BASE_DOMAIN`, and optional `IGNORED_SUBDOMAINS`), and add Docker `healthcheck` directives for `traefik` and `portal`.

## Considered Options

- **Template generator for `templates/*`:** Rejected because each project template is copied standalone into external project repositories; keeping the 4 stack templates self-contained (while fixing `php-laravel` `APP_URL`) optimizes for copy-paste portability.
- **Custom Docker labels for infra exclusion:** Rejected because Traefik's `/api/http/routers` endpoint does not expose arbitrary Docker container labels, whereas structural domain filtering works natively on router rules.
