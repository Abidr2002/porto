import { getUiCopy } from "../i18n";
import type { Locale, LocalizedProfile } from "../types";

interface ExperienceSectionProps {
  profile: LocalizedProfile | null;
  locale: Locale;
}

export function ExperienceSection({ profile, locale }: ExperienceSectionProps) {
  const copy = getUiCopy(locale);

  if (!profile) {
    return null;
  }

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="border-t border-[var(--border)] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Summary + Technical Capabilities */}
          <div className="lg:col-span-5">
            <h2
              id="experience-heading"
              className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
            >
              {copy.aboutHeading}
            </h2>
            <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-[var(--muted)]">
              {profile.summary}
            </p>

            <h3 className="mt-8 font-mono-spec text-xs font-medium tracking-wide text-[var(--muted)] uppercase">
              {copy.skillsHeading}
            </h3>
            <dl className="mt-3 divide-y divide-[var(--border-subtle)] border-y border-[var(--border)]">
              {profile.skillGroups.map((group) => (
                <div
                  key={group.label}
                  className="grid gap-1.5 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4"
                >
                  <dt className="text-sm font-semibold text-[var(--ink)]">
                    {group.label}
                  </dt>
                  <dd className="text-sm text-[var(--muted)]">
                    {group.items.join(" · ")}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right column: Internships + Education + Certifications */}
          <div className="lg:col-span-7">
            <h3 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              {copy.experienceHeading}
            </h3>

            <div className="mt-6 space-y-6">
              <div>
                <h4 className="font-mono-spec text-xs font-medium tracking-wide text-[var(--muted)] uppercase">
                  {copy.internshipsTitle}
                </h4>
                <div className="mt-3 space-y-4">
                  {profile.experiences.map((exp) => (
                    <article
                      key={`${exp.company}-${exp.period}`}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <h5 className="font-display text-lg font-bold text-[var(--ink)]">
                            {exp.company}
                          </h5>
                          <p className="text-sm font-medium text-[var(--accent)]">
                            {exp.role}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="font-mono-spec text-xs text-[var(--ink)]">
                            {exp.period}
                          </p>
                          <p className="text-xs text-[var(--muted)]">
                            {exp.location}
                          </p>
                        </div>
                      </div>
                      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm text-[var(--muted)]">
                        {exp.highlights.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h4 className="font-mono-spec text-xs font-medium tracking-wide text-[var(--muted)] uppercase">
                    {copy.educationTitle}
                  </h4>
                  <p className="mt-2 font-display text-base font-bold text-[var(--ink)]">
                    {profile.education.institution}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[var(--ink)]">
                    {profile.education.degree} ({profile.education.gpa})
                  </p>
                  <p className="mt-1 font-mono-spec text-xs text-[var(--muted)]">
                    {profile.education.period} · {profile.education.location}
                  </p>
                  <p className="mt-3 text-sm text-[var(--muted)]">
                    {profile.education.focus}
                  </p>
                </article>

                <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h4 className="font-mono-spec text-xs font-medium tracking-wide text-[var(--muted)] uppercase">
                    {copy.certificationsTitle}
                  </h4>
                  <ul className="mt-2 space-y-4">
                    {profile.certifications.map((cert) => (
                      <li key={cert.title}>
                        <p className="font-display text-sm font-bold text-[var(--ink)]">
                          {cert.title}
                        </p>
                        <p className="mt-0.5 font-mono-spec text-xs text-[var(--muted)]">
                          {cert.issuer} · {cert.period}
                        </p>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          {cert.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
