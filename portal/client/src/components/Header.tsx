import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getUiCopy } from "../i18n";
import type { Locale, OwnerProfile, Theme } from "../types";
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from "./Icons";

interface HeaderProps {
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  theme: Theme;
  onToggleTheme: () => void;
  profile: OwnerProfile | null;
}

export function Header({
  locale,
  onChangeLocale,
  theme,
  onToggleTheme,
  profile,
}: HeaderProps) {
  const copy = getUiCopy(locale);
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const brandName = (profile?.shortName || "Abid Romadhon").toUpperCase();
  const email = profile?.email || null;
  const isHome = location.pathname === "/";

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return;
    closeBtnRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        menuBtnRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navItems = [
    { href: isHome ? "#projects" : "/#projects", label: copy.navProjects },
    { href: isHome ? "#experience" : "/#experience", label: copy.navExperience },
    { href: isHome ? "#contact" : "/#contact", label: copy.navContact },
  ];

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg)]">
      <a href="#main-content" className="skip-link">
        {copy.skipToContent}
      </a>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 font-mono-spec text-xs font-medium tracking-wider text-[var(--ink)] no-underline hover:text-[var(--accent)] sm:text-sm"
        >
          <span>{brandName}</span>
          <span className="hidden text-[var(--muted)] sm:inline" aria-hidden="true">
            //
          </span>
          <span className="hidden text-[var(--muted)] sm:inline">
            {copy.brandTag}
          </span>
        </Link>

        {/* Desktop navigation & utility switches */}
        <nav
          aria-label={locale === "id" ? "Navigasi utama" : "Primary navigation"}
          className="hidden items-center gap-2 md:flex"
        >
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                {isHome ? (
                  <a
                    href={item.href}
                    className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-[var(--ink)] no-underline transition-colors hover:text-[var(--accent)]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    to={item.href}
                    className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-[var(--ink)] no-underline transition-colors hover:text-[var(--accent)]"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
            {email && (
              <li>
                <a
                  href={`mailto:${email}`}
                  className="inline-flex min-h-[44px] items-center px-3 font-mono-spec text-xs text-[var(--muted)] no-underline transition-colors hover:text-[var(--ink)]"
                >
                  {email}
                </a>
              </li>
            )}
          </ul>

          <div
            className="ml-2 flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5"
            role="group"
            aria-label={copy.langLabel}
          >
            <button
              type="button"
              onClick={() => onChangeLocale("id")}
              aria-pressed={locale === "id"}
              className={`min-h-[38px] min-w-[38px] rounded px-2.5 font-mono-spec text-xs font-medium transition-colors ${
                locale === "id"
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onChangeLocale("en")}
              aria-pressed={locale === "en"}
              className={`min-h-[38px] min-w-[38px] rounded px-2.5 font-mono-spec text-xs font-medium transition-colors ${
                locale === "en"
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "light" ? copy.themeToDark : copy.themeToLight}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            {theme === "light" ? (
              <>
                <MoonIcon className="h-4 w-4" />
                <span>{copy.themeDarkShort}</span>
              </>
            ) : (
              <>
                <SunIcon className="h-4 w-4" />
                <span>{copy.themeLightShort}</span>
              </>
            )}
          </button>
        </nav>

        {/* Mobile quick controls + explicit labeled menu button */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => onChangeLocale(locale === "id" ? "en" : "id")}
            aria-label={
              locale === "id"
                ? "Switch language to English"
                : "Ganti bahasa ke Indonesia"
            }
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 font-mono-spec text-xs font-medium text-[var(--ink)]"
          >
            {locale.toUpperCase()}
          </button>
          <button
            ref={menuBtnRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)]"
          >
            <MenuIcon className="h-4 w-4" />
            <span>{copy.menuButton}</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-4 md:hidden"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono-spec text-xs text-[var(--muted)]">
              {copy.brandTag}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                menuBtnRef.current?.focus();
              }}
              aria-label={copy.closeMenu}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--border)] text-[var(--ink)]"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                {isHome ? (
                  <a
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center rounded-md px-3 text-base font-medium text-[var(--ink)] no-underline hover:bg-[var(--bg)]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    to={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center rounded-md px-3 text-base font-medium text-[var(--ink)] no-underline hover:bg-[var(--bg)]"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
            {email && (
              <li>
                <a
                  href={`mailto:${email}`}
                  className="flex min-h-[44px] items-center rounded-md px-3 font-mono-spec text-sm text-[var(--accent)] no-underline hover:bg-[var(--bg)]"
                >
                  {email}
                </a>
              </li>
            )}
          </ul>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "light" ? copy.themeToDark : copy.themeToLight}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-medium text-[var(--ink)]"
            >
              {theme === "light" ? (
                <>
                  <MoonIcon className="h-4 w-4" />
                  <span>{copy.themeDarkShort}</span>
                </>
              ) : (
                <>
                  <SunIcon className="h-4 w-4" />
                  <span>{copy.themeLightShort}</span>
                </>
              )}
            </button>
            <div
              className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg)] p-0.5"
              role="group"
              aria-label={copy.langLabel}
            >
              <button
                type="button"
                onClick={() => onChangeLocale("id")}
                aria-pressed={locale === "id"}
                className={`min-h-[44px] min-w-[44px] rounded px-3 font-mono-spec text-xs font-medium ${
                  locale === "id"
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--muted)]"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => onChangeLocale("en")}
                aria-pressed={locale === "en"}
                className={`min-h-[44px] min-w-[44px] rounded px-3 font-mono-spec text-xs font-medium ${
                  locale === "en"
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--muted)]"
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
