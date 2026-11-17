import { useState } from "react";
import { getUiCopy } from "../i18n";
import type { Locale, OwnerProfile } from "../types";
import { sanitizeHttpUrl } from "../utils";
import { ArrowUpRightIcon, CheckIcon, CopyIcon } from "./Icons";

interface ContactSectionProps {
  profile: OwnerProfile | null;
  locale: Locale;
}

export function ContactSection({ profile, locale }: ContactSectionProps) {
  const copy = getUiCopy(locale);
  const [copied, setCopied] = useState(false);

  const email = profile?.email || "abid.romadhon@gmail.com";
  const githubHref = sanitizeHttpUrl(profile?.links?.github);
  const linkedinHref = sanitizeHttpUrl(profile?.links?.linkedin);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-t border-[var(--border)] bg-[var(--surface)] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2
              id="contact-heading"
              className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
            >
              {copy.contactHeading}
            </h2>
            <p className="mt-2 max-w-[58ch] text-base text-[var(--muted)]">
              {copy.contactLead}
            </p>
            <p className="mt-3 font-mono-spec text-sm font-medium text-[var(--ink)]">
              {email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${email}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-ink)] no-underline transition-colors hover:bg-[var(--accent-hover)]"
            >
              {copy.sendEmail}
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              {copied ? (
                <>
                  <CheckIcon className="h-4 w-4 text-[var(--accent)]" />
                  <span>{copy.emailCopied}</span>
                </>
              ) : (
                <>
                  <CopyIcon className="h-4 w-4" />
                  <span>{copy.copyEmail}</span>
                </>
              )}
            </button>

            {githubHref && (
              <a
                href={githubHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
              >
                <span>GitHub</span>
                <ArrowUpRightIcon className="h-4 w-4" />
              </a>
            )}

            {linkedinHref && (
              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
              >
                <span>LinkedIn</span>
                <ArrowUpRightIcon className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {copied ? copy.emailCopied : ""}
        </p>
      </div>
    </section>
  );
}
