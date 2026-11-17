import type { Locale, PortfolioProject } from "../types";
import { getProjectStatusBadge } from "../utils";

interface StatusBadgeProps {
  project: PortfolioProject;
  locale: Locale;
}

export function StatusBadge({ project, locale }: StatusBadgeProps) {
  const { text, tone } = getProjectStatusBadge(project, locale);

  if (tone === "online") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--online-bg)] px-2.5 py-0.5 font-mono-spec text-xs font-medium text-[var(--online-ink)]">
        <span
          className="h-1.5 w-1.5 rounded-full bg-current"
          aria-hidden="true"
        />
        {text}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--offline-bg)] px-2 py-0.5 font-mono-spec text-xs font-medium text-[var(--offline-ink)]">
      {text}
    </span>
  );
}
