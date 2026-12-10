/* =============================================================
   theme.js — dark (default) / light theme
   The initial theme is applied by the inline script in <head>
   so there is no flash. This file only handles user changes.
   ============================================================= */

const STORAGE_KEY = "noori-theme";
const root = document.documentElement;

export function getTheme() {
  return root.dataset.theme === "light" ? "light" : "dark";
}

export function setTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", next === "dark" ? "#050507" : "#ffffff");

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(next === "light"));
    btn.setAttribute(
      "aria-label",
      next === "light" ? "تغییر به تم تیره" : "تغییر به تم روشن"
    );
  });

  document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
}

export function toggleTheme() {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function initTheme() {
  // delegation: also works for buttons added later (mobile drawer, edit panel)
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-theme-toggle]");
    if (!btn) return;
    event.preventDefault();
    toggleTheme();
  });
  setTheme(getTheme());
}
