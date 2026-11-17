# Kompilasi

Multi-project portfolio infrastructure hub and personal engineering showcase that aggregates independent containerized applications under one root domain and single-level subdomains, alongside standalone software projects and the owner's professional profile.

## Language

**OwnerProfile**:
The verified professional identity of the portfolio owner (name, headline, bio, skills, internships, education, certifications, and public contact channels) presented on the landing page.
_Avoid_: user bio, resume block, author card

**ProjectSlug**:
A single-label subdomain identifier (for example, `ims` or `inquiry-tagihan`) that uniquely identifies a portfolio application across routing, metadata configuration, and project detail routes.
_Avoid_: app id, key, subdomain host

**PortfolioProject**:
A software application showcased on the hub, either hosted as a containerized web application with live reachability status or presented as a standalone/mobile showcase entry, enriched with optional bilingual descriptive metadata (summary, problem, architecture, highlights, role, year, tags, and repository link).
_Avoid_: service, app, item

**ProjectCatalog**:
The consolidated showcase of `PortfolioProject` entries, produced by reconciling live routing visibility with project metadata.
_Avoid_: project list, router registry, directory

**FallbackPage**:
The HTTP 404 response served when a request targets an unregistered or offline `ProjectSlug` subdomain instead of an active hosted `PortfolioProject`.
_Avoid_: error page, 404 container, catch-all page
