import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getUiCopy } from "../i18n";
import type { Locale, PortfolioProject } from "../types";
import { resolveProjectView, sanitizeHttpUrl } from "../utils";
import { ArrowUpRightIcon, ChevronRightIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";
import { getProjectStatusBadge } from "../utils";

interface ProjectCatalogProps {
  projects: PortfolioProject[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  locale: Locale;
}

export function ProjectCatalog({
  projects,
  loading,
  error,
  onRetry,
  locale,
}: ProjectCatalogProps) {
  const copy = getUiCopy(locale);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(projects.map((p) => p.category).filter(Boolean))
    );
    return unique;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (activeCategory !== "all" && project.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const view = resolveProjectView(project, locale);
      const haystack = [
        view.title,
        view.tagline,
        view.summary,
        project.slug,
        project.category,
        ...project.tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [projects, activeCategory, query, locale]);

  const featuredList = filtered.filter((p) => p.featured);
  const supportingList = filtered.filter((p) => !p.featured);

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="border-t border-[var(--border)] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="projects-heading"
              className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
            >
              {copy.catalogHeading}
            </h2>
            <p className="mt-2 max-w-[60ch] text-base text-[var(--muted)]">
              {copy.catalogSubheading}
            </p>
          </div>

          <div className="w-full md:w-80">
            <label
              htmlFor="project-search"
              className="mb-1.5 block font-mono-spec text-xs font-medium text-[var(--muted)]"
            >
              {copy.searchLabel}
            </label>
            <input
              id="project-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
          </div>
        </div>

        {categories.length > 1 && (
          <div
            className="mt-6 flex flex-wrap gap-2"
            role="group"
            aria-label={locale === "id" ? "Filter kategori proyek" : "Project category filter"}
          >
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              aria-pressed={activeCategory === "all"}
              className={`min-h-[44px] rounded-lg border px-4 text-sm font-medium transition-colors ${
                activeCategory === "all"
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]"
              }`}
            >
              {copy.filterAll}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                aria-pressed={activeCategory === cat}
                className={`min-h-[44px] rounded-lg border px-4 text-sm font-medium transition-colors ${
                  activeCategory === cat
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div className="mt-8" aria-live="polite">
          {loading && projects.length === 0 ? (
            <div
              role="status"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]"
            >
              {copy.loadingState}
            </div>
          ) : error && projects.length === 0 ? (
            <div
              role="alert"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8"
            >
              <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                {copy.errorTitle}
              </h3>
              <p className="mt-2 max-w-[55ch] text-sm text-[var(--muted)]">
                {copy.errorDescription}
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                {copy.retryButton}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
              <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                {copy.emptyTitle}
              </h3>
              <p className="mt-2 max-w-[55ch] text-sm text-[var(--muted)]">
                {copy.emptyDescription}
              </p>
              {(query || activeCategory !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveCategory("all");
                  }}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  {copy.resetFilters}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {featuredList.length > 0 && (
                <div className="space-y-4">
                  {featuredList.map((project, idx) => {
                    const view = resolveProjectView(project, locale);
                    const badge = getProjectStatusBadge(project, locale);
                    const showCategory =
                      Boolean(project.category) &&
                      project.category.toLowerCase() !== badge.text.toLowerCase();
                    const liveHref = sanitizeHttpUrl(project.url);
                    const repoHref = sanitizeHttpUrl(project.repo);
                    const detailPath = `/projects/${encodeURIComponent(project.slug)}`;

                    return (
                      <article
                        key={project.slug}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--ink)] sm:p-6"
                      >
                        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
                          <div className="lg:col-span-8">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono-spec text-xs font-medium text-[var(--muted)]">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <StatusBadge project={project} locale={locale} />
                              {showCategory && (
                                <span className="font-mono-spec text-xs text-[var(--muted)]">
                                  {project.category}
                                </span>
                              )}
                              {project.host && (
                                <span className="font-mono-spec text-xs text-[var(--muted)]">
                                  {project.host}
                                </span>
                              )}
                            </div>

                            <h3 className="mt-2.5 font-display text-xl font-bold tracking-tight sm:text-2xl">
                              <Link
                                to={detailPath}
                                className="text-[var(--ink)] no-underline hover:text-[var(--accent)]"
                              >
                                {view.title}
                              </Link>
                            </h3>

                            {view.role && (
                              <p className="mt-1 text-sm font-medium text-[var(--accent)]">
                                {view.role}
                              </p>
                            )}

                            <p className="mt-3 max-w-[65ch] text-base text-[var(--muted)]">
                              {view.summary}
                            </p>

                            {project.tags.length > 0 && (
                              <ul className="mt-4 flex flex-wrap gap-1.5">
                                {project.tags.map((tag) => (
                                  <li
                                    key={tag}
                                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] px-2.5 py-1 font-mono-spec text-xs text-[var(--ink)]"
                                  >
                                    {tag}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="flex flex-col gap-2.5 lg:col-span-4 lg:items-end">
                            <Link
                              to={detailPath}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--bg)] no-underline transition-opacity hover:opacity-90 lg:w-auto"
                            >
                              <span>{copy.viewCaseStudy}</span>
                              <ChevronRightIcon className="h-4 w-4" />
                            </Link>

                            {liveHref && project.status === "online" && (
                              <a
                                href={liveHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] no-underline transition-colors hover:bg-[var(--accent-hover)] lg:w-auto"
                              >
                                <span>{copy.openLiveApp}</span>
                                <ArrowUpRightIcon className="h-4 w-4" />
                              </a>
                            )}

                            {repoHref && (
                              <a
                                href={repoHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-4 text-sm font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)] lg:w-auto"
                              >
                                <span>{copy.viewRepo}</span>
                                <ArrowUpRightIcon className="h-4 w-4" />
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {supportingList.length > 0 && (
                <div
                  className={
                    supportingList.length === 1
                      ? "grid gap-4"
                      : "grid gap-4 md:grid-cols-2"
                  }
                >
                  {supportingList.map((project) => {
                    const view = resolveProjectView(project, locale);
                    const badge = getProjectStatusBadge(project, locale);
                    const showCategory =
                      Boolean(project.category) &&
                      project.category.toLowerCase() !== badge.text.toLowerCase();
                    const liveHref = sanitizeHttpUrl(project.url);
                    const detailPath = `/projects/${encodeURIComponent(project.slug)}`;

                    return (
                      <article
                        key={project.slug}
                        className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--ink)]"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <StatusBadge project={project} locale={locale} />
                            {(showCategory || project.year) && (
                              <span className="font-mono-spec text-xs text-[var(--muted)]">
                                {[
                                  showCategory ? project.category : null,
                                  project.year || null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 font-display text-lg font-bold tracking-tight">
                            <Link
                              to={detailPath}
                              className="text-[var(--ink)] no-underline hover:text-[var(--accent)]"
                            >
                              {view.title}
                            </Link>
                          </h3>

                          <p className="mt-2 text-sm text-[var(--muted)]">
                            {view.summary}
                          </p>

                          {project.tags.length > 0 && (
                            <ul className="mt-3 flex flex-wrap gap-1.5">
                              {project.tags.slice(0, 5).map((tag) => (
                                <li
                                  key={tag}
                                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] px-2 py-0.5 font-mono-spec text-xs text-[var(--ink)]"
                                >
                                  {tag}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
                          <Link
                            to={detailPath}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-semibold text-[var(--ink)] no-underline hover:border-[var(--ink)]"
                          >
                            <span>{copy.viewCaseStudy}</span>
                            <ChevronRightIcon className="h-4 w-4" />
                          </Link>

                          {liveHref && project.status === "online" && (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-sm font-semibold text-[var(--accent-ink)] no-underline hover:bg-[var(--accent-hover)]"
                            >
                              <span>{copy.openLiveApp}</span>
                              <ArrowUpRightIcon className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
