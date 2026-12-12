// Shared parts of every page: header, footer, the App Store badge, the tick ring and the phone frame.
// Used by scripts/build-home.mjs (home page, plain pages) and scripts/build-food-pages.mjs (food guide).
// The look follows the owner's research playbook: a dark canvas lit from overhead, glass cards, one accent.
// Colours live only in style.css (:root). This file writes no colour except the tick ring's lit ticks,
// which are the app's own freshness colours and belong inside the ring.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const config = JSON.parse(readFileSync(join(root, 'food-data/config.json'), 'utf8'));
export const SITE = config.siteUrl.replace(/\/$/, '');
// One value to fill once the app is live: the App Store id. It turns on Safari's Smart App Banner and the store links.
export const APP_ID = String(config.appStoreId || '').trim();
export const STORE_URL = config.appStoreUrl || (APP_ID ? `https://apps.apple.com/app/id${APP_ID}` : '');
export const FONT = '/assets/fonts/outfit-600semibold.woff2';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Tags every page shares. */
export const headShared = `<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#07080A">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">`;

export function header(current = '') {
  const a = (href, label) => `<a href="${href}"${current === href ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<a class="skip" href="#main">Skip to content</a>
<header class="site"><div>
  <a class="brand" href="/" aria-label="Spoiled home">Spoiled</a>
  <nav class="site" aria-label="Pages">
    ${a('/food/', 'Food guide')}
    ${a('/support', 'Support')}
    <a class="get" href="${STORE_URL || '/#get'}">Get the app</a>
  </nav>
</div></header>
`;
}

/** Four columns. Every link goes to a page that exists. `groups` are the food guide's own sections. */
export function footer(groups = [], calc = '/food/milk/#still-good') {
  const col = (title, links) => `  <div><h2>${title}</h2><ul>${links.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></div>`;
  return `<footer class="site"><div>
${col('Spoiled', [[STORE_URL || '/#get', 'Get the app'], ['/#how', 'How it works'], ['/support', 'Support'], ['mailto:support@tryspoiled.com', 'support@tryspoiled.com']])}
${col('Storage guides', groups.length ? groups.slice(0, 5).map(([k, label]) => [`/food/#${k}`, label]) : [['/food/', 'All food groups']])}
${col('Tools', [[calc, 'Is it still good? calculator'], ['/food/', 'All foods A to Z']])}
${col('Legal', [['/privacy', 'Privacy Policy'], ['/terms', 'Terms of Use'], ['/terms', 'Food safety notice']])}
  <p class="fine">Storage times on this site are estimates based on USDA FoodKeeper and FDA guidance. When in doubt, throw it out.</p>
</div></footer>
`;
}

/** Apple's official "Download on the App Store" badge (assets/app-store-badge.svg, artwork unchanged). One per screen. */
export function badge() {
  return `<a class="badge" href="${STORE_URL || '/#get'}"><img src="/assets/app-store-badge.svg" width="120" height="40" alt="Download on the App Store"></a>`;
}

// ── Tick ring: the app's expiry ring (src/theme/ticks.ts). The lit share is the life left. ──
const STOPS = [[0, [244, 126, 110]], [0.24, [243, 180, 67]], [0.46, [183, 217, 106]], [0.74, [91, 212, 154]], [1, [91, 212, 154]]];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function colAt(t) {
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1]; const [b, cb] = STOPS[i]; const u = (t - a) / (b - a || 1);
      return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * u)).join(',')})`;
    }
  }
  return 'rgb(91,212,154)';
}
/** How many ticks a food's ring has: short-lived foods get fewer (about two thirds at 2 days, all 24 at 60 days). */
export const ticks = (s) => Math.round(24 * clamp(0.62 + 0.38 * Math.log(Math.max(1, s)) / Math.log(60), 0.62, 1));
export const lifePos = (d, s) => (d < 0 ? 0 : d <= 3 ? 0.03 + 0.21 * clamp(d, 0, 3) / 3 : 0.34 + 0.66 * clamp(d / s));
/** d = days left (negative = expired), s = shelf life in days. Inline SVG, 100 units wide. Unlit ticks take the track token. */
export function ring(d, s) {
  const n = ticks(s); const gone = d < 0; const pos = lifePos(d, s);
  const lit = gone ? 0 : Math.max(1, Math.round(pos * n)); const col = colAt(pos);
  let q = '';
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 - Math.PI / 2; const c = Math.cos(a); const si = Math.sin(a);
    q += `<path d="M${(50 + c * 47.2).toFixed(1)} ${(50 + si * 47.2).toFixed(1)}L${(50 + c * 37.2).toFixed(1)} ${(50 + si * 37.2).toFixed(1)}"${i < lit ? ` style="stroke:${col}"` : ''}/>`;
  }
  return `<svg class="ring${gone ? ' gone' : ''}" viewBox="0 0 100 100" aria-hidden="true">${q}</svg>`;
}
/** A food icon standing in its tick ring. */
export function food(art, d, s, { alt = '', lazy = true, cls = '' } = {}) {
  return `<span class="fr${cls ? ` ${cls}` : ''}">${ring(d, s)}<img src="/assets/food/${art}.webp" width="256" height="256" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"></span>`;
}
export function daysWord(d) {
  if (d < 0) return 'Expired';
  if (d === 0) return 'Today';
  return d === 1 ? '1 day left' : `${d} days left`;
}
export const daysClass = (d) => (d < 0 ? 'late' : d <= 3 ? 'soon' : 'ok');

/** An iPhone, straight on, showing one real app screen (assets/app/<name>.webp, drawn from the app's own design). */
export function phone(name, alt, { css = 300, lazy = true, cls = '' } = {}) {
  return `<span class="phone${cls ? ` ${cls}` : ''}"><img src="/assets/app/${name}.webp" srcset="/assets/app/${name}-s.webp 468w, /assets/app/${name}.webp 780w" sizes="${css}px" width="780" height="1688" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></span>`;
}
