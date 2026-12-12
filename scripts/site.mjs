// Shared parts of every page: header, footer, the App Store badge, the tick ring and the phone frame.
// Used by scripts/build-home.mjs (home page, legal pages) and scripts/build-food-pages.mjs (food guide).
// The look is the app's light palette (Pistachio) with the three place colours as soft colour flows:
// fridge = mint, pantry = warm butter, freezer = ice blue. One accent (leaf green) for buttons and links.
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

/** Tags every page shares. `place` picks the colour flow behind the top of the page: fridge, pantry or freezer. */
export const headShared = `<meta name="color-scheme" content="light">
<meta name="theme-color" content="#CFEBD2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">`;

export function header(current = '') {
  const a = (href, label, cls = '') => `<a href="${href}"${cls ? ` class="${cls}"` : ''}${current === href ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<a class="skip" href="#main">Skip to content</a>
<header class="site">
  <a class="brand" href="/" aria-label="Spoiled home">Spoiled<span>.</span></a>
  <nav class="site" aria-label="Pages">
    ${a('/food/', 'Food guide')}
    ${a('/support', 'Support')}
    <a class="get" href="${STORE_URL || '/#get'}">Get the app</a>
  </nav>
</header>
`;
}

export const footer = `<footer class="site">
  <span>Spoiled &middot; <a href="mailto:support@tryspoiled.com">support@tryspoiled.com</a></span>
  <nav aria-label="Footer">
    <a href="/food/">Food guide</a>
    <a href="/support">Support</a>
    <a href="/privacy">Privacy Policy</a>
    <a href="/terms">Terms of Use</a>
  </nav>
</footer>
`;

// Stand-in for Apple's badge. At launch, swap the inner markup for Apple's official artwork (unchanged, 40px or taller).
const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
export function badge() {
  return `<a class="badge" href="${STORE_URL || '/#get'}"${STORE_URL ? '' : ' data-soon'} aria-label="${STORE_URL ? 'Download on the App Store' : 'Spoiled is coming to the App Store'}"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="${APPLE}"/></svg><span><small>${STORE_URL ? 'Download on the' : 'Coming soon to the'}</small><b>App Store</b></span></a>`;
}

// ── Tick ring: the app's expiry ring (src/theme/ticks.ts), light palette. The lit share is the life left. ──
const STOPS = [[0, [198, 59, 40]], [0.24, [194, 122, 10]], [0.46, [111, 154, 30]], [0.74, [46, 154, 99]], [1, [46, 154, 99]]];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function colAt(t) {
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1]; const [b, cb] = STOPS[i]; const u = (t - a) / (b - a || 1);
      return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * u)).join(',')})`;
    }
  }
  return 'rgb(46,154,99)';
}
/** d = days left (negative = expired), s = shelf life in days. Returns an inline SVG, 100 units wide. */
export function ring(d, s) {
  const k = 0.62 + 0.38 * Math.log(Math.max(1, s)) / Math.log(60);
  const n = Math.round(24 * clamp(k, 0.62, 1));
  const expired = d < 0;
  const pos = expired ? 0 : d <= 3 ? 0.03 + 0.21 * clamp(d, 0, 3) / 3 : 0.34 + 0.66 * clamp(d / s);
  const lit = expired ? 0 : Math.max(1, Math.round(pos * n));
  const col = colAt(pos);
  const track = expired ? 'rgba(198,59,40,.42)' : 'rgba(30,42,22,.13)';
  let q = '';
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 - Math.PI / 2; const c = Math.cos(a); const si = Math.sin(a);
    q += `<path d="M${(50 + c * 47.2).toFixed(1)} ${(50 + si * 47.2).toFixed(1)}L${(50 + c * 37.2).toFixed(1)} ${(50 + si * 37.2).toFixed(1)}" stroke="${i < lit ? col : track}"/>`;
  }
  return `<svg viewBox="0 0 100 100" fill="none" stroke-width="4.6" stroke-linecap="round" aria-hidden="true">${q}</svg>`;
}
/** A food icon standing in its tick ring. */
export function food(art, d, s, { alt = '', lazy = true, cls = '' } = {}) {
  return `<span class="fr${cls ? ` ${cls}` : ''}">${ring(d, s)}<img src="/assets/food/${art}.webp" width="256" height="256" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"></span>`;
}
export function daysWord(d) {
  if (d < 0) return 'Expired';
  if (d === 0) return 'Today';
  return d === 1 ? '1 day' : `${d} days`;
}
export const daysClass = (d) => (d < 0 ? 'late' : d <= 3 ? 'soon' : 'ok');

/** An iPhone showing one real app screen (assets/app/<name>.webp, drawn from the app's own design). */
export function phone(name, alt, { css = 300, lazy = true, cls = '' } = {}) {
  return `<span class="phone${cls ? ` ${cls}` : ''}"><img src="/assets/app/${name}.webp" srcset="/assets/app/${name}-s.webp 468w, /assets/app/${name}.webp 780w" sizes="${css}px" width="780" height="1688" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></span>`;
}
