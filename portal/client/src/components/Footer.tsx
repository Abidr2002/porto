import { getUiCopy } from "../i18n";
import type { Locale, OwnerProfile } from "../types";
import { sanitizeHttpUrl } from "../utils";
import { ArrowUpRightIcon } from "./Icons";

interface FooterProps {
  profile: OwnerProfile | null;
  locale: Locale;
}

export function Footer({ profile, locale }: FooterProps) {
  const copy = getUiCopy(locale);
  const domain = profile?.domain || "abidromadhon.web.id";
  const githubHref = sanitizeHttpUrl(profile?.links?.github);

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-medium text-[var(--ink)]">{copy.footerNote}</p>
          <p className="mt-0.5 font-mono-spec text-xs">{domain}</p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          {githubHref && (
            <a
              href={githubHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 font-mono-spec text-xs font-medium text-[var(--ink)] no-underline hover:text-[var(--accent)]"
            >
              <span>GitHub</span>
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </a>
          )}

          <a
            href="#main-content"
            className="inline-flex min-h-[44px] items-center font-mono-spec text-xs font-medium text-[var(--ink)] no-underline hover:text-[var(--accent)]"
          >
            {copy.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
