import { Link } from "react-router-dom";
import { getUiCopy } from "../i18n";
import type { Locale, PortfolioProject } from "../types";
import { resolveProjectView } from "../utils";
import { ChevronRightIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";

interface HeroDossierProps {
  projects: PortfolioProject[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  locale: Locale;
}

export function HeroDossier({
  projects,
  loading,
  error,
  onRetry,
  locale,
}: HeroDossierProps) {
  const copy = getUiCopy(locale);
  const featuredItems = [...projects]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 4);

  return (
    <aside aria-label={copy.dossierTitle} className="w-full">
      <div className="mb-3">
        <h2 className="font-mono-spec text-xs font-medium tracking-wide text-[var(--muted)] uppercase">
          {copy.dossierTitle}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          {copy.dossierHint}
        </p>
      </div>

      {loading && projects.length === 0 ? (
        <div
          role="status"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]"
        >
          {copy.loadingState}
        </div>
      ) : error && projects.length === 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <p className="font-display text-base font-bold text-[var(--ink)]">
            {copy.errorTitle}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {copy.errorDescription}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            {copy.retryButton}
          </button>
        </div>
      ) : featuredItems.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
          {copy.emptyTitle}
        </div>
      ) : (
        <ol className="flex flex-col gap-3">
          {featuredItems.map((project, index) => {
            const view = resolveProjectView(project, locale);
            const num = String(index + 1).padStart(2, "0");

            return (
              <li key={project.slug}>
                <Link
                  to={`/projects/${encodeURIComponent(project.slug)}`}
                  className="group flex min-h-[72px] items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left no-underline transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-raised)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-spec text-xs font-medium text-[var(--muted)]">
                        {num}
                      </span>
                      <span className="font-display text-base font-bold tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)]">
                        {view.title}
                      </span>
                      <StatusBadge project={project} locale={locale} />
                    </div>
                    <p className="mt-1 truncate text-sm text-[var(--muted)]">
                      {view.tagline}
                    </p>
                  </div>

                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--ink)]" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
