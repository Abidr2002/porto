import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import type {
  Locale,
  OwnerProfile,
  PortfolioProject,
  ProfileApiResponse,
  ProjectCatalogSnapshot,
  Theme,
} from "./types";

function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem("kompilasi-lang");
    if (saved === "id" || saved === "en") return saved;
  } catch {
    // ignore storage errors
  }
  return "id";
}

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem("kompilasi-theme");
    if (saved === "dark" || saved === "light") return saved;
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
  } catch {
    // ignore storage errors
  }
  return "light";
}

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function PortalShell() {
  const location = useLocation();
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("kompilasi-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("lang", locale);
    try {
      localStorage.setItem("kompilasi-lang", locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  useEffect(() => {
    if (location.pathname === "/") {
      const ownerName = profile?.name || "Ahmad Hauzan Abid Romadhon";
      document.title =
        locale === "id"
          ? `${ownerName} | Fullstack Developer`
          : `${ownerName} | Fullstack Developer`;
    }
  }, [location.pathname, profile, locale]);

  const loadData = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    }
    try {
      const [projectsRes, profileRes] = await Promise.all([
        fetch("/api/projects", { cache: "no-store" }),
        fetch("/api/profile", { cache: "no-store" }),
      ]);

      if (!projectsRes.ok) {
        throw new Error(`HTTP ${projectsRes.status}`);
      }

      const projectsPayload =
        (await projectsRes.json()) as ProjectCatalogSnapshot;
      setProjects(
        Array.isArray(projectsPayload.projects) ? projectsPayload.projects : []
      );

      if (profileRes.ok) {
        const profilePayload = (await profileRes.json()) as ProfileApiResponse;
        if (profilePayload.profile) {
          setProfile(profilePayload.profile);
        }
      }

      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Network error";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(true);
    const timer = window.setInterval(() => {
      void loadData(false);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadData]);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <ScrollManager />
      <Header
        locale={locale}
        onChangeLocale={setLocale}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "light" ? "dark" : "light"))
        }
        profile={profile}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              profile={profile}
              projects={projects}
              loading={loading}
              error={error}
              onRetry={() => void loadData(true)}
              locale={locale}
            />
          }
        />
        <Route
          path="/projects/:slug"
          element={
            <ProjectDetailPage
              profile={profile}
              projects={projects}
              loading={loading}
              error={error}
              onRetry={() => void loadData(true)}
              locale={locale}
            />
          }
        />
        <Route path="*" element={<NotFoundPage locale={locale} />} />
      </Routes>

      <Footer profile={profile} locale={locale} />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <PortalShell />
    </BrowserRouter>
  );
}

export default App;
