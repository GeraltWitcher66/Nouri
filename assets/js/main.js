/* =============================================================
   main.js — home page behaviour
   Loads content from /data/*.json, renders hero, expertise, clients,
   footer socials, Jalali year, mobile drawer, nav highlight,
   hero hands scroll animation and the ?edit=1 preview drawer.
   All paths are relative so GitHub Pages project sites work.
   ============================================================= */

import { initTheme } from "./theme.js";

const BASE = document.body.dataset.base || "";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- small helpers ---------- */
const faDigits = (value) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

async function getJSON(path) {
  const res = await fetch(path, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

const ICONS = {
  chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v2M14 3v2M10 19v2M14 19v2M3 10h2M3 14h2M19 10h2M19 14h2"/>',
  governance: '<path d="M3 10l9-6 9 6"/><path d="M5 10v9M9.5 10v9M14.5 10v9M19 10v9"/><path d="M3 21h18"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 16l4-6 3 3 5-7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 10v7M7.5 7v.01M12 17v-4a2 2 0 014 0v4"/>',
  telegram: '<path d="M21 4L3 11l5 2 2 6 3-4 5 3z"/><path d="M8 13l9-6-5 8"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
};
const icon = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.chip}</svg>`;

/* ---------- theme ---------- */
initTheme();

/* ---------- mobile drawer ---------- */
function initDrawer() {
  const drawer = document.getElementById("nav-drawer");
  const overlay = document.getElementById("drawer-overlay");
  const openBtn = document.getElementById("nav-open");
  const closeBtn = document.getElementById("nav-close");
  if (!drawer || !overlay || !openBtn) return;

  const setOpen = (open) => {
    drawer.classList.toggle("is-open", open);
    overlay.classList.toggle("is-open", open);
    openBtn.setAttribute("aria-expanded", String(open));
    drawer.setAttribute("aria-hidden", String(!open));
    drawer.inert = !open;
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      closeBtn.focus();
    } else {
      openBtn.focus();
    }
  };

  drawer.inert = true;
  openBtn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false));
  overlay.addEventListener("click", () => setOpen(false));
  drawer.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => setOpen(false))
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) setOpen(false);
  });
  // keep tab focus inside the open drawer
  drawer.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !drawer.classList.contains("is-open")) return;
    const items = drawer.querySelectorAll('a[href], button:not([disabled])');
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });
}

/* ---------- language pill (English version not built yet) ---------- */
function initLangPill() {
  const pill = document.getElementById("lang-pill");
  if (!pill) return;
  pill.addEventListener("click", () => {
    const tip = pill.querySelector(".lang-pill__tip");
    const note = document.getElementById("lang-note");
    if (note) note.textContent = "نسخه انگلیسی به‌زودی در دسترس خواهد بود.";
    if (tip) {
      tip.classList.add("is-visible");
      window.setTimeout(() => tip.classList.remove("is-visible"), 2600);
    }
  });
}

/* ---------- scroll highlight for nav ---------- */
function initScrollNav() {
  const links = [...document.querySelectorAll(".main-nav a[data-section]")];
  if (!links.length) return;
  const sections = links
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  const hero = document.getElementById("hero");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        // at the top of the page no section is active
        const id = entry.target.id === "hero" ? "" : entry.target.id;
        links.forEach((a) =>
          a.classList.toggle("is-active", id !== "" && a.getAttribute("href") === `#${id}`)
        );
      });
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
  );
  sections.forEach((s) => observer.observe(s));
  if (hero) {
    const heroObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          links.forEach((a) => a.classList.remove("is-active"));
        }
      },
      { threshold: 0.4 }
    );
    heroObserver.observe(hero);
  }
}

/* ---------- footer year (Jalali, Persian digits) ---------- */
function initYear() {
  document.querySelectorAll("[data-jalali-year]").forEach((el) => {
    try {
      el.textContent = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        year: "numeric",
      }).format(new Date());
    } catch (_) {
      el.textContent = faDigits(new Date().getFullYear() - 621);
    }
  });
}

/* ---------- site.json: hero, backgrounds, footer socials ---------- */
async function initSite() {
  let site;
  try {
    site = await getJSON(`${BASE}data/site.json`);
  } catch (err) {
    console.warn("[main] site.json could not be loaded", err);
    return;
  }

  const setText = (sel, value) => {
    const el = document.querySelector(sel);
    if (el && value) el.textContent = value;
  };

  setText("[data-site='title']", site.title);
  document.querySelectorAll("[data-site='name']").forEach((el) => {
    if (site.name) el.textContent = site.name;
  });

  if (site.hero) {
    setText("[data-hero='eyebrow']", site.hero.eyebrow);
    setText("[data-hero='title']", site.hero.title);
    setText("[data-hero='role']", site.hero.role);
    setText("[data-hero='tag-top']", site.hero.tags?.top);
    setText("[data-hero='tag-bottom']", site.hero.tags?.bottom);
    const list = document.querySelector("[data-hero='bullets']");
    if (list && Array.isArray(site.hero.bullets)) {
      list.innerHTML = site.hero.bullets.map((b) => `<li>${b}</li>`).join("");
    }
  }

  // Theme-aware background images (editable in site.json).
  // They go into a <style> element in the head, not into an inline style
  // attribute, so relative URLs resolve against the page and not against
  // assets/css/main.css.
  if (site.heroBg || site.bottomBg) {
    // resolve to a full URL: custom-property urls are resolved against the
    // stylesheet that uses them, not against the page
    const url = (p) =>
      p ? `url("${/^https?:/.test(p) ? p : new URL(BASE + p, document.baseURI).href}")` : "none";
    let tag = document.getElementById("site-backgrounds");
    if (!tag) {
      tag = document.createElement("style");
      tag.id = "site-backgrounds";
      document.head.appendChild(tag);
    }
    const rules = [];
    if (site.heroBg) {
      rules.push(`--hero-dark:${url(site.heroBg.dark)};`);
      rules.push(`--hero-light:${url(site.heroBg.light)};`);
    }
    if (site.bottomBg) {
      rules.push(`--bottom-dark:${url(site.bottomBg.dark)};`);
      rules.push(`--bottom-light:${url(site.bottomBg.light)};`);
    }
    tag.textContent = `:root{${rules.join("")}}`;
  }

  // footer socials
  const social = document.querySelector("[data-social]");
  if (social && Array.isArray(site.social)) {
    social.innerHTML = site.social
      .map(
        (s) =>
          `<a href="${s.url}" aria-label="${s.name}" rel="noopener"${s.url.startsWith("http") ? ' target="_blank"' : ""}>${icon(s.icon)}</a>`
      )
      .join("");
  }

  // contact email (footer + form note)
  document.querySelectorAll("[data-contact-email]").forEach((el) => {
    if (!site.contact?.email) return;
    el.textContent = site.contact.email;
    if (el.tagName === "A") el.href = `mailto:${site.contact.email}`;
  });
}

/* ---------- expertise from data/expertise.json ---------- */
async function initExpertise() {
  const list = document.getElementById("expertise-list");
  if (!list) return;
  try {
    const items = await getJSON(`${BASE}data/expertise.json`);
    list.innerHTML = items
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .slice(0, 4) // client asked for exactly four rows
      .map(
        (item) => `
        <li class="dom-row">
          <h3 class="dom-row__en">${item.title_en}</h3>
          <span class="dom-row__icon" aria-hidden="true">${icon(item.icon)}</span>
          <h3 class="dom-row__fa">${item.title_fa}</h3>
        </li>`
      )
      .join("");
  } catch (err) {
    console.warn("[main] expertise.json could not be loaded", err);
  }
}

/* ---------- clients marquee from data/clients.json ---------- */
async function initClients() {
  const track = document.getElementById("clients-track");
  if (!track) return;
  try {
    const clients = await getJSON(`${BASE}data/clients.json`);
    const one = clients
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map(
        (c) => `
        <li class="marquee__item">
          <a href="${c.url || '#'}" aria-label="${c.name}">
            <img class="client-logo" src="${BASE}${c.logo}" alt="لوگوی ${c.name}"
                 width="150" height="44" loading="lazy" decoding="async">
          </a>
        </li>`
      )
      .join("");
    // duplicated track = seamless loop; the copy is hidden from screen readers
    track.innerHTML = `<div class="marquee__group">${one}</div>
      <div class="marquee__group" aria-hidden="true">${one}</div>`;
  } catch (err) {
    console.warn("[main] clients.json could not be loaded", err);
  }

  const toggle = document.getElementById("marquee-toggle");
  const marquee = document.getElementById("clients-marquee");
  if (toggle && marquee) {
    toggle.addEventListener("click", () => {
      const paused = marquee.classList.toggle("is-paused");
      toggle.setAttribute("aria-pressed", String(paused));
      toggle.textContent = paused ? "پخش حرکت لوگوها" : "توقف حرکت لوگوها";
    });
  }
}

/* ---------- hero hands: separate on scroll (transform only) ---------- */
function initHands() {
  const stage = document.querySelector(".hero__stage");
  const hero = document.querySelector(".hero");
  if (!stage || !hero) return;
  if (reduceMotion.matches || window.innerWidth < 768) return;

  let target = 0;
  let current = 0;
  let raf = 0;
  const max = () => Math.min(120, stage.clientWidth * 0.16);

  const tick = () => {
    current += (target - current) * 0.12;
    if (Math.abs(target - current) < 0.2) current = target;
    stage.style.setProperty("--sep", `${current.toFixed(2)}px`);
    raf = Math.abs(target - current) > 0.2 ? requestAnimationFrame(tick) : 0;
  };

  const update = () => {
    const h = hero.offsetHeight || 1;
    const progress = Math.min(1, Math.max(0, window.scrollY / h));
    target = progress * max();
    if (!raf) raf = requestAnimationFrame(tick);
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();
}

/* ---------- ?edit=1 preview drawer ---------- */
const previewState = {
  hero: localStorage.getItem("noori-preview-hero") || "auto",
  bottom: localStorage.getItem("noori-preview-bottom") || "auto",
};

function applyPreview() {
  if (previewState.hero === "auto") delete document.documentElement.dataset.heroBg;
  else document.documentElement.dataset.heroBg = previewState.hero;

  if (previewState.bottom === "auto") delete document.documentElement.dataset.bottomBg;
  else document.documentElement.dataset.bottomBg = previewState.bottom;
}

function initEditPanel() {
  if (!new URLSearchParams(location.search).has("edit")) return;
  document.body.dataset.edit = "1";

  const panel = document.createElement("aside");
  panel.className = "settings";
  panel.setAttribute("aria-label", "تنظیمات پیش‌نمایش");
  panel.innerHTML = `
    <h2>پیش‌نمایش قابل ویرایش</h2>
    <p>این پنل فقط با <code>?edit=1</code> دیده می‌شود و در سایت نهایی وجود ندارد.</p>
    <div class="settings__row">
      <span>پس‌زمینه هیرو</span>
      <div class="settings__opts" data-group="hero">
        <button type="button" data-value="auto" aria-pressed="true">تصویر</button>
        <button type="button" data-value="map" aria-pressed="false">نقشه</button>
        <button type="button" data-value="plain" aria-pressed="false">ساده</button>
      </div>
    </div>
    <div class="settings__row">
      <span>پس‌زمینه بخش تماس</span>
      <div class="settings__opts" data-group="bottom">
        <button type="button" data-value="auto" aria-pressed="true">دست‌ها</button>
        <button type="button" data-value="plain" aria-pressed="false">ساده</button>
        <button type="button" data-value="dots" aria-pressed="false">نقطه‌چین</button>
      </div>
    </div>
    <div class="settings__row">
      <span>تم</span>
      <div class="settings__opts">
        <button type="button" data-theme-toggle>تغییر تم</button>
      </div>
    </div>`;
  document.body.appendChild(panel);

  panel.querySelectorAll(".settings__opts[data-group]").forEach((group) => {
    const key = group.dataset.group;
    const sync = () =>
      group.querySelectorAll("button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.value === previewState[key]))
      );
    sync();
    group.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-value]");
      if (!btn) return;
      previewState[key] = btn.dataset.value;
      localStorage.setItem(`noori-preview-${key}`, btn.dataset.value);
      applyPreview();
      sync();
    });
  });
  applyPreview();
}

/* ---------- boot ---------- */
initDrawer();
initLangPill();
initScrollNav();
initYear();
initSite();
initExpertise();
initClients();
initHands();
initEditPanel();
