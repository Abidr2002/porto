import { Link } from "react-router-dom";
import { ArrowLeftIcon } from "../components/Icons";
import { getUiCopy } from "../i18n";
import type { Locale } from "../types";

interface NotFoundPageProps {
  locale: Locale;
}

export function NotFoundPage({ locale }: NotFoundPageProps) {
  const copy = getUiCopy(locale);

  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <span className="inline-block rounded border border-[var(--border)] px-2.5 py-0.5 font-mono-spec text-xs text-[var(--muted)]">
          404
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          {locale === "id" ? "Halaman tidak ditemukan" : "Page not found"}
        </h1>
        <p className="mt-2 max-w-[55ch] text-base text-[var(--muted)]">
          {locale === "id"
            ? "Alamat yang Anda tuju tidak tersedia di portal ini."
            : "The requested route is not available on this portal."}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] no-underline hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>{copy.backHome}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
