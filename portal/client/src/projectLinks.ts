import type { PortfolioProject, ProjectScreenshot } from "./types";

/**
 * Validate and normalize an HTTP/HTTPS URL, returning null for unsafe or malformed values.
 */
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

/**
 * Validate and normalize an image/media source (http/https URL or single-slash root-relative path).
 */
export function sanitizeMediaSrc(rawSrc: string | null | undefined): string | null {
  if (!rawSrc || typeof rawSrc !== "string") return null;
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/") &&
    !/^\/[\\/]/.test(trimmed) &&
    !/\s/.test(trimmed)
  ) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}

/**
 * Return the safe launch URL for any non-offline project (online hosted or standalone with liveUrl).
 */
export function getLaunchableUrl(
  project: Pick<PortfolioProject, "status" | "url">
): string | null {
  if (project.status === "offline") {
    return null;
  }
  return sanitizeHttpUrl(project.url);
}

/**
 * Filter project screenshots to entries with safe image sources.
 */
export function getSafeScreenshots(
  project: Partial<Pick<PortfolioProject, "screenshots">>
): ProjectScreenshot[] {
  if (!Array.isArray(project.screenshots)) {
    return [];
  }

  return project.screenshots.reduce<ProjectScreenshot[]>((acc, shot) => {
    if (!shot || typeof shot !== "object") return acc;
    const safeSrc = sanitizeMediaSrc(shot.src);
    if (safeSrc) {
      acc.push({ ...shot, src: safeSrc });
    }
    return acc;
  }, []);
}
