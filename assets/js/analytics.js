/* =============================================================
   analytics.js — measurement hook for the site (preview: OFF)
   -------------------------------------------------------------
   Nothing is collected until a provider is set below. The page
   preview stays clean: with empty values the script only logs to
   the console when the URL has ?analytics=1.

   How to turn it on after the client deploys:
   1. Create an account with a privacy-friendly analytics service.
      Plausible  -> provider: "plausible", siteId: "your-domain.com"
      Umami      -> provider: "umami",     siteId: "<website-id>"
                     scriptHost: "https://analytics.your-host.com"
      Cloudflare -> provider: "cloudflare", siteId: "<beacon-token>"
   2. Fill CONFIG below. That is all. No other file changes.

   Events sent:
   - pageview            (automatic, by the provider script)
   - cta_<name>          from any element with data-track="..."
   - contact_step1       form filled, verification code requested
   - contact_sent        e-mail address confirmed, message delivered
   - contact_resend      verification code sent again
   - contact_error       client-side validation stopped the form
   - post_open           an article page finished loading

   Other scripts never import this file. They send plain events:
     document.dispatchEvent(new CustomEvent("noori:track",
       { detail: { name: "my_event", props: { key: "value" } } }));
   ============================================================= */

const CONFIG = {
  provider: "", // "plausible" | "umami" | "cloudflare" | ""
  siteId: "",
  scriptHost: "",
};

const DEBUG = new URLSearchParams(location.search).has("analytics");
const enabled = Boolean(CONFIG.provider && CONFIG.siteId);

function log(name, props) {
  if (!DEBUG) return;
  console.info(`[analytics] ${name}`, props || {});
}

function track(name, props) {
  log(name, props);
  if (!enabled) return;
  try {
    if (CONFIG.provider === "plausible" && typeof window.plausible === "function") {
      window.plausible(name === "pageview" ? "pageview" : name, props ? { props } : undefined);
    } else if (CONFIG.provider === "umami" && window.umami) {
      window.umami.track(name, props);
    }
    // cloudflare: the beacon counts pageviews only; events are logged for
    // the CustomEvent listener below and can be sent to a separate endpoint.
  } catch (_) {
    /* analytics must never break the page */
  }
}

function loadProvider() {
  if (!enabled) return;
  const add = (attrs) => {
    const s = document.createElement("script");
    s.defer = true;
    Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
    document.head.appendChild(s);
  };

  if (CONFIG.provider === "plausible") {
    add({ src: "https://plausible.io/js/script.js", "data-domain": CONFIG.siteId });
  } else if (CONFIG.provider === "umami") {
    add({ src: `${CONFIG.scriptHost}/script.js`, "data-website-id": CONFIG.siteId });
  } else if (CONFIG.provider === "cloudflare") {
    add({ src: "https://static.cloudflareinsights.com/beacon.min.js", "data-cf-beacon": `{"token":"${CONFIG.siteId}"}` });
  }
}

/* every script can ask for an event without importing anything */
document.addEventListener("noori:track", (e) => {
  const { name, props } = e.detail || {};
  if (name) track(name, props);
});

/* declarative events: <a href="…" data-track="cta_contact"> */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-track]");
  if (!el) return;
  track(el.dataset.track, el.dataset.trackLabel ? { label: el.dataset.trackLabel } : undefined);
});

loadProvider();
window.nooriTrack = track;

if (DEBUG) {
  console.info(
    `[analytics] preview mode — provider: ${CONFIG.provider || "none"}, events are logged only.`
  );
}
