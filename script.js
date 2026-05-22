// ===== DATA & STATE =====
let bookmarks = JSON.parse(localStorage.getItem("prismBookmarks_v2")) || [
  {
    id: 1716391200001,
    url: "https://github.com",
    title: "GitHub",
    tag: "dev",
    date: Date.now() - 100000,
  },
  {
    id: 1716391200002,
    url: "https://news.ycombinator.com",
    title: "Hacker News",
    tag: "news",
    date: Date.now() - 200000,
  },
  {
    id: 1716391200003,
    url: "https://developer.mozilla.org",
    title: "MDN Web Docs",
    tag: "ref",
    date: Date.now() - 300000,
  },
  {
    id: 1716391200004,
    url: "https://are.na",
    title: "Are.na",
    tag: "inspo",
    date: Date.now() - 400000,
  },
  {
    id: 1716391200005,
    url: "https://lobste.rs",
    title: "Lobsters",
    tag: "news",
    date: Date.now() - 500000,
  },
  {
    id: 1716391200006,
    url: "https://wiki.xxiivv.com",
    title: "XXIIVV",
    tag: "inspo",
    date: Date.now() - 600000,
  },
  {
    id: 1716391200007,
    url: "https://ciechanow.ski",
    title: "Bartosz Ciechanowski",
    tag: "read",
    date: Date.now() - 700000,
  },
  {
    id: 1716391200008,
    url: "https://www.nature.com",
    title: "Nature",
    tag: "science",
    date: Date.now() - 800000,
  },
];

let currentStyle = localStorage.getItem("prismStyle") || "brutalist";
let currentSort = localStorage.getItem("prismSort") || "newest";
let currentTag = localStorage.getItem("prismTag") || "all";
let searchQuery = "";
let darkMode = localStorage.getItem("prismTheme") !== "light";

// ===== DOM =====
const grid = document.getElementById("bookmarkGrid");
const modal = document.getElementById("modal");
const searchInput = document.getElementById("searchInput");
const searchClear = document.getElementById("searchClear");
const urlInput = document.getElementById("urlInput");
const titleInput = document.getElementById("titleInput");
const tagInput = document.getElementById("tagInput");
const sortSelect = document.getElementById("sortSelect");
const statsBar = document.getElementById("statsBar");
const tagFilter = document.getElementById("tagFilter");
const themeToggle = document.getElementById("themeToggle");
const toastContainer = document.getElementById("toastContainer");
const kbSize = document.getElementById("kbSize");

// ===== HELPERS =====
function getFavicon(url) {
  try {
    return new URL(url).hostname.charAt(0).toUpperCase();
  } catch {
    return "?";
  }
}
function getDomain(url) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}
function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
function formatRelative(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(ts);
}
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
function saveData() {
  localStorage.setItem("prismBookmarks_v2", JSON.stringify(bookmarks));
  localStorage.setItem("prismStyle", currentStyle);
  localStorage.setItem("prismSort", currentSort);
  localStorage.setItem("prismTag", currentTag);
  localStorage.setItem("prismTheme", darkMode ? "dark" : "light");
  updateStats();
}
function showToast(msg, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = type === "success" ? "✓ " + msg : "✕ " + msg;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
function updateStats() {
  const data = JSON.stringify(bookmarks);
  kbSize.textContent = (data.length / 1024).toFixed(1);

  const tags = {};
  bookmarks.forEach((b) => {
    if (b.tag) tags[b.tag] = (tags[b.tag] || 0) + 1;
  });
  const tagCount = Object.keys(tags).length;

  statsBar.innerHTML = `
    <div class="stat-item"><span class="stat-value">${bookmarks.length}</span><span class="stat-label">Bookmarks</span></div>
    <div class="stat-item"><span class="stat-value">${tagCount}</span><span class="stat-label">Tags</span></div>
    <div class="stat-item"><span class="stat-value">${currentStyle}</span><span class="stat-label">Style</span></div>
  `;
}
function updateTagFilter() {
  const tags = {};
  bookmarks.forEach((b) => {
    if (b.tag) tags[b.tag] = (tags[b.tag] || 0) + 1;
  });
  const sortedTags = Object.entries(tags).sort((a, b) => b[1] - a[1]);

  let html = `<span class="toolbar-label" style="margin:0;">Filter</span>
    <span class="tag-chip ${currentTag === "all" ? "active" : ""}" data-tag="all">All (${bookmarks.length})</span>`;
  sortedTags.forEach(([tag, count]) => {
    html += `<span class="tag-chip ${currentTag === tag ? "active" : ""}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)} (${count})</span>`;
  });
  tagFilter.innerHTML = html;
}

// ===== SORT =====
function sortBookmarks(list) {
  const sorted = [...list];
  switch (currentSort) {
    case "newest":
      return sorted.sort((a, b) => b.date - a.date);
    case "oldest":
      return sorted.sort((a, b) => a.date - b.date);
    case "az":
      return sorted.sort((a, b) =>
        (a.title || getDomain(a.url)).localeCompare(
          b.title || getDomain(b.url),
        ),
      );
    case "za":
      return sorted.sort((a, b) =>
        (b.title || getDomain(b.url)).localeCompare(
          a.title || getDomain(a.url),
        ),
      );
    default:
      return sorted;
  }
}

// ===== RENDER =====
function render() {
  let filtered = bookmarks.filter((b) => {
    const q = searchQuery.toLowerCase();
    return (
      (b.title || "").toLowerCase().includes(q) ||
      b.url.toLowerCase().includes(q) ||
      (b.tag || "").toLowerCase().includes(q)
    );
  });

  if (currentTag !== "all") {
    filtered = filtered.filter((b) => b.tag === currentTag);
  }

  filtered = sortBookmarks(filtered);

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">◈</div>
        <h3>${searchQuery || currentTag !== "all" ? "No matches found" : "No bookmarks yet"}</h3>
        <p>${searchQuery ? "Try a different search term." : currentTag !== "all" ? "No bookmarks with this tag." : 'Click "Add" to create your first bookmark.'}</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((b, i) => {
      const fav = escapeHtml(getFavicon(b.url));
      const title = escapeHtml(b.title || getDomain(b.url));
      const domain = escapeHtml(getDomain(b.url));
      const tag = b.tag ? escapeHtml(b.tag) : "";
      const tagHtml = tag ? `<span class="card-tag">${tag}</span>` : "";
      const dateStr = formatRelative(b.date);
      const fullDate = formatDate(b.date);

      const favHtml =
        currentStyle !== "terminal"
          ? `<div class="card-favicon">${fav}</div>`
          : "";

      const actionsHtml = `
      <div class="card-actions">
        <button class="card-action-btn copy" data-copy="${escapeHtml(b.url)}" title="Copy URL">⎘</button>
        <button class="card-action-btn" data-delete="${b.id}" title="Delete">×</button>
      </div>
    `;

      const metaHtml = `<div class="card-meta"><span class="card-date" title="${fullDate}">${dateStr}</span></div>`;

      if (currentStyle === "minimal") {
        return `
        <div class="bookmark-card" data-id="${b.id}" style="animation-delay: ${i * 0.04}s">
          <div class="card-favicon">${fav}</div>
          <div class="card-content">
            <div class="card-title">${title}</div>
            <div class="card-url">${domain}</div>
          </div>
          ${tagHtml ? `<span class="card-tag">${tag}</span>` : ""}
          <span class="card-meta">${dateStr}</span>
          ${actionsHtml}
        </div>
      `;
      }

      if (currentStyle === "terminal") {
        return `
        <div class="bookmark-card" data-id="${b.id}" style="animation-delay: ${i * 0.04}s">
          <div class="card-title">${title}</div>
          <div class="card-url">${domain}</div>
          ${tagHtml}
          ${metaHtml}
          ${actionsHtml}
        </div>
      `;
      }

      return `
      <div class="bookmark-card" data-id="${b.id}" style="animation-delay: ${i * 0.04}s">
        ${favHtml}
        <div class="card-title">${title}</div>
        <div class="card-url">${domain}</div>
        ${tagHtml}
        ${metaHtml}
        ${actionsHtml}
      </div>
    `;
    })
    .join("");
}

// ===== THEME =====
function applyTheme() {
  document.documentElement.setAttribute(
    "data-theme",
    darkMode ? "dark" : "light",
  );
  themeToggle.textContent = darkMode ? "◐" : "◑";
  themeToggle.title = darkMode ? "Switch to light" : "Switch to dark";
}

themeToggle.addEventListener("click", () => {
  darkMode = !darkMode;
  applyTheme();
  saveData();
});

// ===== EVENTS: Style =====
document.querySelectorAll(".style-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".style-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentStyle = btn.dataset.style;
    grid.className = `bookmark-grid style-${currentStyle}`;
    saveData();
    render();
  });
});

// ===== EVENTS: Sort =====
sortSelect.value = currentSort;
sortSelect.addEventListener("change", () => {
  currentSort = sortSelect.value;
  saveData();
  render();
});

// ===== EVENTS: Tag Filter =====
tagFilter.addEventListener("click", (e) => {
  const chip = e.target.closest(".tag-chip");
  if (!chip) return;
  currentTag = chip.dataset.tag;
  updateTagFilter();
  render();
  saveData();
});

// ===== EVENTS: Search =====
searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  render();
});
searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchQuery = "";
  render();
  searchInput.focus();
});

// ===== EVENTS: Grid =====
grid.addEventListener("click", (e) => {
  const copyBtn = e.target.closest("[data-copy]");
  if (copyBtn) {
    e.stopPropagation();
    navigator.clipboard.writeText(copyBtn.dataset.copy).then(() => {
      showToast("URL copied to clipboard");
    });
    return;
  }

  const deleteBtn = e.target.closest("[data-delete]");
  if (deleteBtn) {
    e.stopPropagation();
    const id = parseInt(deleteBtn.dataset.delete);
    bookmarks = bookmarks.filter((b) => b.id !== id);
    saveData();
    updateTagFilter();
    render();
    showToast("Bookmark deleted", "error");
    return;
  }

  const card = e.target.closest(".bookmark-card");
  if (card) {
    const id = parseInt(card.dataset.id);
    const bookmark = bookmarks.find((b) => b.id === id);
    if (bookmark) window.open(bookmark.url, "_blank");
  }
});

// ===== MODAL =====
function openModal() {
  modal.classList.add("active");
  urlInput.focus();
}
function closeModal() {
  modal.classList.remove("active");
  urlInput.value = "";
  titleInput.value = "";
  tagInput.value = "";
}

document.getElementById("addBtn").addEventListener("click", openModal);
document.getElementById("cancelBtn").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

document.getElementById("saveBtn").addEventListener("click", () => {
  let url = urlInput.value.trim();
  const title = titleInput.value.trim();
  const tag = tagInput.value.trim().toLowerCase();

  if (!url) {
    showToast("Please enter a URL", "error");
    return;
  }
  if (!url.startsWith("http")) url = "https://" + url;

  try {
    new URL(url);
  } catch {
    showToast("Invalid URL format", "error");
    return;
  }

  bookmarks.unshift({
    id: Date.now(),
    url,
    title: title || getDomain(url),
    tag,
    date: Date.now(),
  });

  saveData();
  updateTagFilter();
  render();
  closeModal();
  showToast("Bookmark saved");
});

[urlInput, titleInput, tagInput].forEach((input) => {
  input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") document.getElementById("saveBtn").click();
  });
});

// ===== EXPORT / IMPORT =====
document.getElementById("exportBtn").addEventListener("click", () => {
  const data = JSON.stringify(bookmarks, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `prism-bookmarks-${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Bookmarks exported");
});

document.getElementById("importBtn").addEventListener("click", () => {
  document.getElementById("importFile").click();
});

document.getElementById("importFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (!Array.isArray(imported)) throw new Error("Invalid format");
      bookmarks = imported.map((b) => ({
        id: b.id || Date.now(),
        url: b.url,
        title: b.title || getDomain(b.url),
        tag: b.tag || "",
        date: b.date || Date.now(),
      }));
      saveData();
      updateTagFilter();
      render();
      showToast(`Imported ${bookmarks.length} bookmarks`);
    } catch (err) {
      showToast("Import failed: invalid file", "error");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// ===== KEYBOARD =====
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    searchInput.focus();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "d") {
    e.preventDefault();
    openModal();
  }
  if (e.key === "Escape" && modal.classList.contains("active")) {
    closeModal();
  }
});

// ===== INIT =====
applyTheme();
document.querySelectorAll(".style-btn").forEach((b) => {
  b.classList.toggle("active", b.dataset.style === currentStyle);
});
grid.className = `bookmark-grid style-${currentStyle}`;
updateStats();
updateTagFilter();
render();
