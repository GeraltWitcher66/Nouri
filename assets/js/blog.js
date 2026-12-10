/* =============================================================
   blog.js — article list (search, chips, pagination) and single post
   Both pages load data/posts.json and data/categories.json.
   In Laravel the same markup is rendered by Blade (see README).
   ============================================================= */

const BASE = document.body.dataset.base || "";
const PER_PAGE = 6;
const SITE_URL = "https://example.com"; // placeholder domain, see README

/* ---------- helpers ---------- */
const faNum = (n) => Number(n).toLocaleString("fa-IR");
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const normalize = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[يئ]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u0652\u200c]/g, "")
    .replace(/\s+/g, " ")
    .trim();

let dateFmt;
function jalali(iso) {
  try {
    if (!dateFmt) {
      dateFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        year: "numeric", month: "long", day: "numeric",
      });
    }
    return dateFmt.format(new Date(`${iso}T12:00:00`));
  } catch (_) {
    return iso;
  }
}

async function getJSON(path) {
  const res = await fetch(path, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

const categoryMap = (cats) => Object.fromEntries(cats.map((c) => [c.id, c]));

/* =============================================================
   BLOG INDEX
   ============================================================= */
async function initList() {
  const grid = document.getElementById("post-grid");
  const chipsBox = document.getElementById("category-chips");
  const search = document.getElementById("post-search");
  const count = document.getElementById("result-count");
  const pager = document.getElementById("pagination");
  if (!grid) return;

  let posts = [];
  let cats = {};
  let state = { q: "", cat: "all", page: 1 };

  try {
    const [p, c] = await Promise.all([
      getJSON(`${BASE}data/posts.json`),
      getJSON(`${BASE}data/categories.json`),
    ]);
    // newest first (ISO dates compare correctly as strings)
    posts = p.sort((a, b) => b.published_at.localeCompare(a.published_at));
    cats = categoryMap(c);
    if (chipsBox) {
      chipsBox.innerHTML = [{ id: "all", title_fa: "همه" }, ...c].map(
        (cat) => `<button class="chip" type="button" data-cat="${cat.id}"
          aria-pressed="${cat.id === "all"}">${esc(cat.title_fa)}</button>`
      ).join("");
    }
  } catch (err) {
    grid.innerHTML = '<p class="empty">بارگذاری مقالات ممکن نشد. لطفاً بعداً تلاش کنید.</p>';
    console.warn("[blog] posts could not be loaded", err);
    return;
  }

  const filtered = () => {
    const q = normalize(state.q);
    return posts.filter((post) => {
      if (state.cat !== "all" && post.category !== state.cat) return false;
      if (!q) return true;
      const hay = normalize([post.title, post.excerpt, ...(post.tags || [])].join(" "));
      return hay.includes(q);
    });
  };

  function render() {
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PER_PAGE;
    const slice = list.slice(start, start + PER_PAGE);

    grid.innerHTML = slice.length
      ? slice.map((post, i) => `
        <article class="card">
          <a class="card__media" href="post.html?slug=${encodeURIComponent(post.slug)}" tabindex="-1" aria-hidden="true">
            <img src="${BASE}${post.cover}" alt="" width="1200" height="675"
                 loading="${i < 3 ? "eager" : "lazy"}" decoding="async">
          </a>
          <span class="card__badge">${esc(cats[post.category]?.title_fa || "")}</span>
          <div class="card__body">
            <div class="card__meta">
              <span>${jalali(post.published_at)}</span>
              <span aria-hidden="true">·</span>
              <span>${faNum(post.reading_time)} دقیقه مطالعه</span>
            </div>
            <h2 class="card__title">
              <a href="post.html?slug=${encodeURIComponent(post.slug)}">${esc(post.title)}</a>
            </h2>
            <p class="card__excerpt">${esc(post.excerpt)}</p>
            <span class="card__more" aria-hidden="true">ادامه مطلب ←</span>
          </div>
        </article>`).join("")
      : `<p class="empty">مقاله‌ای با این مشخصات پیدا نشد. عبارت دیگری را جستجو کنید.</p>`;

    if (count) {
      count.textContent = list.length
        ? `${faNum(list.length)} مقاله`
        : "بدون نتیجه";
    }
    renderPager(pages);
  }

  function renderPager(pages) {
    if (!pager) return;
    if (pages <= 1) { pager.innerHTML = ""; return; }
    const btn = (page, label, opts = {}) =>
      `<button type="button" data-page="${page}" ${opts.current ? 'aria-current="page"' : ""}
        ${opts.disabled ? "disabled" : ""} aria-label="${opts.aria || ""}">${label}</button>`;
    let html = btn(state.page - 1, "قبلی", { disabled: state.page === 1, aria: "صفحه قبل" });
    for (let i = 1; i <= pages; i += 1) {
      html += btn(i, faNum(i), { current: i === state.page, aria: `صفحه ${faNum(i)}` });
    }
    html += btn(state.page + 1, "بعدی", { disabled: state.page === pages, aria: "صفحه بعد" });
    pager.innerHTML = html;
  }

  if (chipsBox) {
    chipsBox.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-cat]");
      if (!chip) return;
      state.cat = chip.dataset.cat;
      state.page = 1;
      chipsBox.querySelectorAll("[data-cat]").forEach((c) =>
        c.setAttribute("aria-pressed", String(c === chip))
      );
      render();
    });
  }

  if (pager) {
    pager.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-page]");
      if (!b || b.disabled) return;
      state.page = Number(b.dataset.page);
      render();
      document.getElementById("posts")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  if (search) {
    let t = 0;
    search.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.q = search.value;
        state.page = 1;
        render();
      }, 140);
    });
  }

  render();
}

/* =============================================================
   SINGLE POST
   ============================================================= */
async function initPost() {
  const holder = document.getElementById("post");
  if (!holder) return;

  const slug = new URLSearchParams(location.search).get("slug");
  let posts = [];
  let cats = {};
  try {
    const [p, c] = await Promise.all([
      getJSON(`${BASE}data/posts.json`),
      getJSON(`${BASE}data/categories.json`),
    ]);
    posts = p;
    cats = categoryMap(c);
  } catch (err) {
    holder.innerHTML = '<div class="empty">بارگذاری مقاله ممکن نشد.</div>';
    return;
  }

  const post = posts.find((p) => p.slug === slug);
  if (!post) {
    holder.innerHTML = `<div class="empty">
      <h1>مقاله پیدا نشد</h1>
      <p>نشانی مقاله درست نیست یا مقاله حذف شده است.</p>
      <p><a class="btn btn--primary" href="index.html">بازگشت به فهرست مقالات</a></p>
    </div>`;
    document.title = "مقاله پیدا نشد | دکتر یوسف نوری";
    return;
  }

  const cat = cats[post.category];
  const url = `${SITE_URL}/blog/post.html?slug=${post.slug}`;
  const title = `${post.title} | دکتر یوسف نوری`;

  document.title = title;
  document.dispatchEvent(
    new CustomEvent("noori:track", { detail: { name: "post_open", props: { slug } } })
  );
  const setMeta = (selector, attr, value) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  };
  setMeta('meta[name="description"]', "content", post.excerpt);
  setMeta('link[rel="canonical"]', "href", url);
  setMeta('meta[property="og:title"]', "content", post.title);
  setMeta('meta[property="og:description"]', "content", post.excerpt);
  setMeta('meta[property="og:url"]', "content", url);
  setMeta('meta[property="og:image"]', "content", `${SITE_URL}/${post.cover}`);
  setMeta('meta[name="twitter:title"]', "content", post.title);
  setMeta('meta[name="twitter:description"]', "content", post.excerpt);

  holder.innerHTML = `
    <div class="post__wrap">
      <nav aria-label="مسیر صفحه">
        <ol class="breadcrumb">
          <li><a href="${BASE}index.html">خانه</a></li>
          <li><a href="index.html">مقالات</a></li>
          <li><a href="index.html">${esc(cat?.title_fa || "مقاله")}</a></li>
          <li aria-current="page">${esc(post.title)}</li>
        </ol>
      </nav>

      <header class="post__head">
        <h1>${esc(post.title)}</h1>
        <div class="post__meta">
          <span>${esc(cat?.title_fa || "")}</span>
          <span class="dot" aria-hidden="true"></span>
          <time datetime="${post.published_at}">${jalali(post.published_at)}</time>
          <span class="dot" aria-hidden="true"></span>
          <span>${faNum(post.reading_time)} دقیقه مطالعه</span>
        </div>
      </header>

      <figure class="post__cover">
        <img src="${BASE}${post.cover}" alt="تصویر شاخص مقاله ${esc(post.title)}"
             width="1200" height="675" fetchpriority="high" decoding="async">
      </figure>

      <nav class="toc" aria-labelledby="toc-title">
        <h2 id="toc-title">فهرست مطالب</h2>
        <ol id="toc-list"></ol>
      </nav>

      <div class="prose" id="post-body">${post.body}</div>

      <div class="post__tags" aria-label="برچسب‌ها">
        ${(post.tags || []).map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}
      </div>

      <div class="share">
        <h2>اشتراک‌گذاری</h2>
        <a href="https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}"
           target="_blank" rel="noopener">تلگرام</a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}"
           target="_blank" rel="noopener">لینکدین</a>
        <a href="https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}"
           target="_blank" rel="noopener">واتس‌اپ</a>
        <a href="mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(url)}">ایمیل</a>
        <button class="link-btn" type="button" id="copy-link">کپی نشانی</button>
      </div>

      <section class="related" aria-labelledby="related-title">
        <h2 id="related-title">مقالات مرتبط</h2>
        <div class="cards" id="related-grid"></div>
      </section>
    </div>`;

  /* table of contents from h2 elements */
  const body = document.getElementById("post-body");
  const tocList = document.getElementById("toc-list");
  const headings = [...body.querySelectorAll("h2")];
  headings.forEach((h, i) => {
    h.id = `section-${i + 1}`;
    const li = document.createElement("li");
    li.dataset.num = faNum(i + 1); // Persian digits in the list marker
    li.innerHTML = `<a href="#${h.id}">${esc(h.textContent)}</a>`;
    tocList.appendChild(li);
  });
  if (!headings.length) document.querySelector(".toc")?.remove();

  /* copy link */
  document.getElementById("copy-link")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = "نشانی کپی شد";
    } catch (_) {
      btn.textContent = "کپی نشد";
    }
    setTimeout(() => { btn.textContent = "کپی نشانی"; }, 2200);
  });

  /* related: same category first, then newest others */
  const same = posts.filter((p) => p.slug !== post.slug && p.category === post.category);
  const others = posts.filter((p) => p.slug !== post.slug && p.category !== post.category);
  const related = [...same, ...others].slice(0, 3);
  document.getElementById("related-grid").innerHTML = related.map((p) => `
    <article class="card">
      <a class="card__media" href="post.html?slug=${encodeURIComponent(p.slug)}" tabindex="-1" aria-hidden="true">
        <img src="${BASE}${p.cover}" alt="" width="1200" height="675" loading="lazy" decoding="async">
      </a>
      <div class="card__body">
        <div class="card__meta"><span>${jalali(p.published_at)}</span></div>
        <h3 class="card__title" style="font-size:1rem">
          <a href="post.html?slug=${encodeURIComponent(p.slug)}">${esc(p.title)}</a>
        </h3>
      </div>
    </article>`).join("");

  /* JSON-LD */
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        datePublished: post.published_at,
        dateModified: post.published_at,
        inLanguage: "fa-IR",
        image: `${SITE_URL}/${post.cover}`,
        keywords: (post.tags || []).join(", "),
        author: { "@type": "Person", name: "دکتر یوسف نوری", url: `${SITE_URL}/` },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        publisher: { "@type": "Organization", name: "دکتر یوسف نوری" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "خانه", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "مقالات", item: `${SITE_URL}/blog/` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  });
  document.head.appendChild(ld);
}

/* ---------- boot ---------- */
initList();
initPost();
