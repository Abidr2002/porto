import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowUpRightIcon, ChevronRightIcon } from "../components/Icons";
import { StatusBadge } from "../components/StatusBadge";
import { getUiCopy } from "../i18n";
import type { Locale, OwnerProfile, PortfolioProject } from "../types";
import {
  resolveLocalizedText,
  resolveProjectView,
  sanitizeHttpUrl,
} from "../utils";

interface ProjectDetailPageProps {
  profile: OwnerProfile | null;
  projects: PortfolioProject[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  locale: Locale;
}

export function ProjectDetailPage({
  profile,
  projects,
  loading,
  error,
  onRetry,
  locale,
}: ProjectDetailPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const copy = getUiCopy(locale);

  const decodedSlug = slug ? decodeURIComponent(slug).toLowerCase() : "";
  const projectIndex = projects.findIndex(
    (item) => item.slug.toLowerCase() === decodedSlug
  );
  const project = projectIndex >= 0 ? projects[projectIndex] : null;
  const view = project ? resolveProjectView(project, locale) : null;

  useEffect(() => {
    const ownerShort = profile?.shortName || "Abid Romadhon";
    if (loading && projects.length === 0) {
      document.title = ownerShort;
      return;
    }
    if (view) {
      document.title = `${view.title} | ${ownerShort}`;
    } else {
      document.title = `${copy.projectNotFoundTitle} | ${ownerShort}`;
    }
  }, [loading, projects.length, view, profile, copy.projectNotFoundTitle]);

  if (loading && projects.length === 0) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="status"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--muted)]"
        >
          {copy.loadingState}
        </div>
      </main>
    );
  }

  if (error && projects.length === 0) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8"
        >
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            {copy.errorTitle}
          </h1>
          <p className="mt-2 text-base text-[var(--muted)]">
            {copy.errorDescription}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              {copy.retryButton}
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border)] px-4 text-sm font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>{copy.backHome}</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!project || !view) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
            {copy.projectNotFoundTitle}
          </h1>
          <p className="mt-2 max-w-[55ch] text-base text-[var(--muted)]">
            {copy.projectNotFoundBody}
          </p>
          <div className="mt-6">
            <Link
              to="/#projects"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] no-underline hover:bg-[var(--accent-hover)]"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>{copy.backToCatalog}</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const liveHref = sanitizeHttpUrl(project.url);
  const repoHref = sanitizeHttpUrl(project.repo);
  const prevProject = projectIndex > 0 ? projects[projectIndex - 1] : null;
  const nextProject =
    projectIndex < projects.length - 1 ? projects[projectIndex + 1] : null;

  const typeLabel = project.kind
    ? copy.statusLabels[project.kind] || project.category
    : project.category;

  return (
    <main id="main-content" className="flex-1">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <nav aria-label={locale === "id" ? "Navigasi kembali" : "Breadcrumb"} className="mb-6">
          <Link
            to="/#projects"
            className="inline-flex min-h-[44px] items-center gap-2 font-mono-spec text-xs font-medium text-[var(--muted)] no-underline hover:text-[var(--ink)]"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>{copy.backHome}</span>
          </Link>
        </nav>

        {/* Project Header Card */}
        <header className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge project={project} locale={locale} />
            <span className="font-mono-spec text-xs text-[var(--muted)]">
              {project.category}
            </span>
            {project.year && (
              <span className="font-mono-spec text-xs text-[var(--muted)]">
                · {project.year}
              </span>
            )}
            <span className="font-mono-spec text-xs text-[var(--muted)]">
              · /{project.slug}
            </span>
          </div>

          <h1 className="mt-4 font-display text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.1] font-extrabold tracking-[-0.025em] text-[var(--ink)]">
            {view.title}
          </h1>

          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            {view.summary}
          </p>

          <dl className="mt-6 grid gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-3">
            {view.role && (
              <div>
                <dt className="font-mono-spec text-xs text-[var(--muted)] uppercase">
                  {copy.projectRoleLabel}
                </dt>
                <dd className="mt-1 text-sm font-medium text-[var(--ink)]">
                  {view.role}
                </dd>
              </div>
            )}

            <div>
              <dt className="font-mono-spec text-xs text-[var(--muted)] uppercase">
                {copy.projectTypeLabel}
              </dt>
              <dd className="mt-1 text-sm font-medium text-[var(--ink)]">
                {typeLabel}
              </dd>
            </div>

            {project.host && (
              <div>
                <dt className="font-mono-spec text-xs text-[var(--muted)] uppercase">
                  {copy.projectHostLabel}
                </dt>
                <dd className="mt-1 font-mono-spec text-sm text-[var(--ink)] break-all">
                  {project.host}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            {liveHref && project.status === "online" && (
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] no-underline transition-colors hover:bg-[var(--accent-hover)]"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-5 text-sm font-semibold text-[var(--ink)] no-underline hover:border-[var(--ink)]"
              >
                <span>{copy.viewRepo}</span>
                <ArrowUpRightIcon className="h-4 w-4" />
              </a>
            )}
          </div>

          {project.status === "offline" && (
            <p className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--muted)]">
              {copy.projectOfflineNote}
            </p>
          )}

          {project.status === "standalone" && !liveHref && (
            <p className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--muted)]">
              {copy.projectStandaloneNote}
            </p>
          )}
        </header>

        {/* Technical Breakdown */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-display text-lg font-bold tracking-tight">
                {copy.projectProblemHeading}
              </h2>
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-[var(--muted)]">
                {view.problem}
              </p>
            </section>

            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-display text-lg font-bold tracking-tight">
                {copy.projectArchitectureHeading}
              </h2>
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-[var(--muted)]">
                {view.architecture}
              </p>
            </section>

            {view.highlights.length > 0 && (
              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="font-display text-lg font-bold tracking-tight">
                  {copy.projectHighlightsHeading}
                </h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-[var(--muted)]">
                  {view.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            )}

            {Array.isArray(project.screenshots) &&
              project.screenshots.length > 0 && (
                <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                  <h2 className="font-display text-lg font-bold tracking-tight">
                    {copy.projectGalleryHeading}
                  </h2>
                  <div className="mt-4 grid gap-4">
                    {project.screenshots.map((shot) => (
                      <figure
                        key={shot.src}
                        className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg)]"
                      >
                        <img
                          src={shot.src}
                          alt={
                            resolveLocalizedText(shot.alt, locale) || view.title
                          }
                          width={1280}
                          height={720}
                          loading="lazy"
                          className="h-auto w-full object-cover"
                        />
                        {shot.caption && (
                          <figcaption className="px-4 py-2.5 text-sm text-[var(--muted)]">
                            {resolveLocalizedText(shot.caption, locale)}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                </section>
              )}
          </div>

          {/* Right sidebar: Stack & Specs */}
          <aside className="lg:col-span-4">
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="font-display text-lg font-bold tracking-tight">
                {copy.projectStackHeading}
              </h2>

              {project.tags.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg)] px-3 py-1.5 font-mono-spec text-xs font-medium text-[var(--ink)]"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-[var(--muted)]">{project.category}</p>
              )}
            </section>
          </aside>
        </div>

        {/* Prev / Next Project Navigation */}
        {(prevProject || nextProject) && (
          <nav
            aria-label={locale === "id" ? "Navigasi antar proyek" : "Project pagination"}
            className="mt-10 grid gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2"
          >
            <div>
              {prevProject && (
                <Link
                  to={`/projects/${encodeURIComponent(prevProject.slug)}`}
                  className="group flex min-h-[72px] items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 no-underline hover:border-[var(--ink)]"
                >
                  <ArrowLeftIcon className="h-4 w-4 shrink-0 text-[var(--muted)] group-hover:text-[var(--ink)]" />
                  <div className="min-w-0">
                    <span className="block font-mono-spec text-xs text-[var(--muted)]">
                      {copy.projectPrevLabel}
                    </span>
                    <span className="mt-0.5 block truncate font-display text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {resolveProjectView(prevProject, locale).title}
                    </span>
                  </div>
                </Link>
              )}
            </div>

            <div>
              {nextProject && (
                <Link
                  to={`/projects/${encodeURIComponent(nextProject.slug)}`}
                  className="group flex min-h-[72px] items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-right no-underline hover:border-[var(--ink)]"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block font-mono-spec text-xs text-[var(--muted)]">
                      {copy.projectNextLabel}
                    </span>
                    <span className="mt-0.5 block truncate font-display text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {resolveProjectView(nextProject, locale).title}
                    </span>
                  </div>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-[var(--muted)] group-hover:text-[var(--ink)]" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </main>
  );
}
