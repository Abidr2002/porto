export type Locale = "id" | "en";
export type Theme = "light" | "dark";
export type ProjectStatus = "online" | "offline" | "standalone";
export type ProjectKind = "hosted" | "mobile" | "external";

export interface LocalizedProjectCopy {
  title?: string;
  tagline?: string;
  role?: string;
  summary?: string;
  problem?: string;
  architecture?: string;
  highlights?: string[];
}

export interface ProjectScreenshot {
  src: string;
  alt?: Record<Locale, string> | string;
  caption?: Record<Locale, string> | string;
}

export interface PortfolioProject {
  slug: string;
  host: string | null;
  url: string | null;
  title: string;
  description: string;
  category: string;
  tags: string[];
  repo: string | null;
  featured: boolean;
  status: ProjectStatus;
  router: string | null;
  defined?: boolean;
  kind?: ProjectKind;
  year?: string;
  screenshots?: ProjectScreenshot[];
  locales?: Partial<Record<Locale, LocalizedProjectCopy>>;
}

export interface ProjectCatalogSnapshot {
  owner: string;
  tagline: string;
  baseDomain: string;
  publicScheme: string;
  traefikConnected: boolean;
  metadataOk: boolean;
  metadataError: string | null;
  updatedAt: string;
  projects: PortfolioProject[];
}

export interface SkillGroup {
  label: string;
  items: string[];
}

export interface ExperienceItem {
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  gpa: string;
  period: string;
  location: string;
  focus: string;
}

export interface CertificationItem {
  title: string;
  issuer: string;
  period: string;
  detail: string;
}

export interface LocalizedProfile {
  location: string;
  role: string;
  availability: string;
  heroThesis: string;
  summary: string;
  skillGroups: SkillGroup[];
  experiences: ExperienceItem[];
  education: EducationItem;
  certifications: CertificationItem[];
}

export interface OwnerProfile {
  name: string;
  shortName: string;
  domain: string;
  email: string | null;
  links?: {
    github?: string | null;
    linkedin?: string | null;
    cv?: string | null;
  };
  locales?: Partial<Record<Locale, LocalizedProfile>>;
}

export interface ProfileApiResponse {
  profileOk: boolean;
  profileError: string | null;
  profile: OwnerProfile | null;
}
