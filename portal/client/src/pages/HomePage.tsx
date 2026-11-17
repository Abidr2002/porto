import { ContactSection } from "../components/ContactSection";
import { ExperienceSection } from "../components/ExperienceSection";
import { HeroDossier } from "../components/HeroDossier";
import { ArrowUpRightIcon } from "../components/Icons";
import { ProjectCatalog } from "../components/ProjectCatalog";
import { getUiCopy } from "../i18n";
import type { Locale, OwnerProfile, PortfolioProject } from "../types";
import { resolveLocalizedProfile, sanitizeHttpUrl } from "../utils";

interface HomePageProps {
  profile: OwnerProfile | null;
  projects: PortfolioProject[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  locale: Locale;
}

export function HomePage({
  profile,
  projects,
  loading,
  error,
  onRetry,
  locale,
}: HomePageProps) {
  const copy = getUiCopy(locale);
  const localizedProfile = resolveLocalizedProfile(profile, locale);

  const ownerName = profile?.name || "Ahmad Hauzan Abid Romadhon";
  const ownerRole =
    localizedProfile?.role || "Fullstack Developer & Junior Programmer";
  const heroThesis =
    localizedProfile?.heroThesis ||
    "Membangun sistem web terdistribusi, backend aman transaksi, dan aplikasi mobile offline-first.";
  const email = profile?.email || "abid.romadhon@gmail.com";
  const githubHref = sanitizeHttpUrl(profile?.links?.github);

  return (
    <main id="main-content" className="flex-1">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left column (55% / 7 cols): Nameplate, Role, Thesis, Primary Actions */}
          <div className="lg:col-span-7">
            <h1 className="font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--ink)]">
              {ownerName}
            </h1>

            <p className="mt-4 font-display text-lg font-semibold text-[var(--ink)] sm:text-xl">
              {ownerRole}
            </p>

            <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              {heroThesis}
            </p>

            {localizedProfile?.availability && (
              <p className="mt-4 font-mono-spec text-xs font-medium text-[var(--muted)]">
                {localizedProfile.location} · {localizedProfile.availability}
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#projects"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] no-underline transition-colors hover:bg-[var(--accent-hover)]"
              >
                {copy.heroPrimaryCta}
              </a>

              <a
                href={`mailto:${email}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--ink)] no-underline transition-colors hover:border-[var(--ink)]"
              >
                {copy.heroSecondaryCta}
              </a>

              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--ink)] no-underline transition-colors hover:border-[var(--ink)]"
                >
                  <span>GitHub</span>
                  <ArrowUpRightIcon className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Right column (45% / 5 cols): Clickable System Dossier */}
          <div className="lg:col-span-5">
            <HeroDossier
              projects={projects}
              loading={loading}
              error={error}
              onRetry={onRetry}
              locale={locale}
            />
          </div>
        </div>
      </section>

      <ProjectCatalog
        projects={projects}
        loading={loading}
        error={error}
        onRetry={onRetry}
        locale={locale}
      />

      <ExperienceSection profile={localizedProfile} locale={locale} />

      <ContactSection profile={profile} locale={locale} />
    </main>
  );
}
