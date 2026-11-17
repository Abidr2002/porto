"use strict";

const state = {
  projects: [],
  search: "",
  category: "all",
};

const els = {
  ownerName: document.getElementById("owner-name"),
  ownerTagline: document.getElementById("owner-tagline"),
  traefikStatus: document.getElementById("traefik-status"),
  traefikStatusText: document.getElementById("traefik-status-text"),
  onlineCount: document.getElementById("online-count"),
  domainBadge: document.getElementById("domain-badge"),
  searchInput: document.getElementById("search-input"),
  categoryFilters: document.getElementById("category-filters"),
  grid: document.getElementById("projects-grid"),
  emptyState: document.getElementById("empty-state"),
  refreshBtn: document.getElementById("refresh-btn"),
  lastUpdated: document.getElementById("last-updated"),
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderCategories() {
  const categories = ["all", ...new Set(state.projects.map((p) => p.category).filter(Boolean))];
  if (!categories.includes(state.category)) {
    state.category = "all";
  }

  els.categoryFilters.innerHTML = categories
    .map((cat) => {
      const label = cat === "all" ? "Semua" : escapeHtml(cat);
      const active = state.category === cat ? "active" : "";
      return `<button class="pill ${active}" data-category="${escapeHtml(cat)}" type="button">${label}</button>`;
    })
    .join("");
}

function renderProjects() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.projects.filter((project) => {
    if (state.category !== "all" && project.category !== state.category) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      project.title,
      project.slug,
      project.host,
      project.description,
      project.category,
      ...(project.tags || []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  if (filtered.length === 0) {
    els.grid.innerHTML = "";
    els.emptyState.classList.remove("hidden");
    return;
  }

  els.emptyState.classList.add("hidden");
  els.grid.innerHTML = filtered
    .map((p) => {
      const isOnline = p.status === "online";
      const statusLabel = isOnline ? "Online" : "Offline";
      const tagsHtml = (p.tags || [])
        .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
        .join("");

      const repoBtn = p.repo
        ? `<a class="btn btn-repo" href="${escapeHtml(p.repo)}" target="_blank" rel="noopener noreferrer">Repo</a>`
        : "";

      const visitBtn = isOnline
        ? `<a class="btn btn-visit" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Buka Project ↗</a>`
        : `<span class="btn btn-visit disabled">Sedang Offline</span>`;

      return `
        <article class="card">
          <div class="card-head">
            <span class="badge-status ${isOnline ? "online" : "offline"}">${statusLabel}</span>
            <span class="category-tag">${escapeHtml(p.category || "Project")}</span>
          </div>
          <h2>${escapeHtml(p.title)}</h2>
          <div class="card-host">${escapeHtml(p.host)}</div>
          <p class="card-desc">${escapeHtml(p.description)}</p>
          ${tagsHtml ? `<div class="tags">${tagsHtml}</div>` : ""}
          <div class="card-actions">
            ${visitBtn}
            ${repoBtn}
          </div>
        </article>
      `;
    })
    .join("");
}

async function fetchProjects() {
  try {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();

    document.title = `${data.owner} • Portfolio Hub`;
    els.ownerName.textContent = data.owner;
    els.ownerTagline.textContent = data.tagline;
    els.domainBadge.textContent = data.baseDomain;

    const onlineCount = (data.projects || []).filter((p) => p.status === "online").length;
    els.onlineCount.textContent = String(onlineCount);

    if (data.traefikConnected) {
      els.traefikStatus.classList.add("connected");
      els.traefikStatusText.textContent = "Terhubung ke Traefik (Live Auto-Discovery)";
    } else {
      els.traefikStatus.classList.remove("connected");
      els.traefikStatusText.textContent = "Traefik API belum merespons";
    }

    const updated = data.updatedAt ? new Date(data.updatedAt) : new Date();
    els.lastUpdated.textContent = `Diperbarui: ${updated.toLocaleTimeString("id-ID")}`;

    state.projects = Array.isArray(data.projects) ? data.projects : [];
    renderCategories();
    renderProjects();
  } catch (err) {
    els.traefikStatus.classList.remove("connected");
    els.traefikStatusText.textContent = "Gagal memuat status router";
    console.error("Failed to fetch projects:", err);
  }
}

els.searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderProjects();
});

els.categoryFilters.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-category]");
  if (!btn) return;
  state.category = btn.dataset.category;
  renderCategories();
  renderProjects();
});

els.refreshBtn.addEventListener("click", () => {
  fetchProjects();
});

fetchProjects();
setInterval(fetchProjects, 15000);

