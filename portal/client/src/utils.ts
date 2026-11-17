import { UI_COPY } from "./i18n";
import type { Locale, LocalizedProfile, OwnerProfile, PortfolioProject } from "./types";

export function sanitizeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function resolveLocalizedProfile(
  profile: OwnerProfile | null,
  locale: Locale
): LocalizedProfile | null {
  if (!profile || !profile.locales) return null;
  return profile.locales[locale] || profile.locales.id || profile.locales.en || null;
}

export function resolveProjectView(project: PortfolioProject, locale: Locale) {
  const localized =
    project.locales?.[locale] ||
    project.locales?.id ||
    project.locales?.en ||
    null;

  const title = localized?.title || project.title;
  const summary = localized?.summary || project.description;
  const tagline =
    localized?.tagline ||
    (project.tags.length > 0 ? project.tags.slice(0, 3).join(" + ") : project.category);

  const fallbackProblem =
    locale === "id"
      ? "Aplikasi ini berjalan dalam ekosistem Kompilasi dan terdokumentasi otomatis melalui katalog proyek."
      : "This application runs inside the Kompilasi ecosystem and is indexed dynamically by the project catalog.";

  const fallbackArchitecture =
    project.tags.length > 0
      ? locale === "id"
        ? `Dibangun menggunakan ${project.tags.join(", ")}.`
        : `Built with ${project.tags.join(", ")}.`
      : summary;

  return {
    title,
    tagline,
    role: localized?.role || null,
    summary,
    problem: localized?.problem || fallbackProblem,
    architecture: localized?.architecture || fallbackArchitecture,
    highlights: Array.isArray(localized?.highlights) ? localized.highlights : [],
  };
}

export function getProjectStatusBadge(project: PortfolioProject, locale: Locale) {
  const labels = UI_COPY[locale].statusLabels;
  if (project.status === "online") {
    return { text: labels.online, tone: "online" as const };
  }
  if (project.status === "offline") {
    return { text: labels.offline, tone: "offline" as const };
  }
  if (project.kind === "mobile") {
    return { text: labels.mobile, tone: "neutral" as const };
  }
  return { text: labels.external, tone: "neutral" as const };
}

export function resolveLocalizedText(
  value: Record<Locale, string> | string | undefined,
  locale: Locale
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[locale] || value.id || value.en || "";
}
