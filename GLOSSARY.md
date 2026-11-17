# Kompilasi

Multi-project portfolio infrastructure hub that aggregates independent containerized applications under one root domain and automatic single-level subdomains, backed by a shared reverse proxy and internal database engines.

## Language

**ProjectSlug**:
A single-label subdomain identifier (for example, `ims` or `inquiry-tagihan`) that uniquely identifies a portfolio application across routing and metadata configuration.
_Avoid_: app id, key, subdomain host

**PortfolioProject**:
A containerized web application showcased on the hub, combining live reachability status with optional descriptive metadata such as title, category, tags, and repository link.
_Avoid_: service, app, item

**ProjectCatalog**:
The consolidated showcase of `PortfolioProject` entries, produced by reconciling live routing visibility with optional offline project metadata.
_Avoid_: project list, router registry, directory

**FallbackPage**:
The HTTP 404 response served when a request targets an unregistered or offline `ProjectSlug` subdomain instead of an active `PortfolioProject`.
_Avoid_: error page, 404 container, catch-all page
