// Shared parts of every page: header, footer, the App Store badge, the days tag and the phone frame.
// Used by scripts/build-home.mjs (home page, plain pages) and scripts/build-food-pages.mjs (food guide).
// The look follows the owner's research playbook: a dark canvas lit from overhead, glass cards, one accent.
// Colours live only in style.css (:root). This file writes no colour.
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

// ── Styles ──────────────────────────────────────────────────────────────────────
// style.css is written into each page, so the first paint waits for one request (the page) and not two. Rules whose
// classes the page never uses are left out. Classes that only scripts add are listed here.
const SCRIPT_CLASSES = ['js', 'soon', 'late', 'none'];
const STYLE = readFileSync(join(root, 'style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};]) ?/g, '$1');
/** Tags every page shares. */
export const headShared = `<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#07080A">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin>
<style id="base">${STYLE}</style>`;

function prune(css, has) {
  let out = ''; let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); const semi = css.indexOf(';', i);
    if (semi !== -1 && (open === -1 || semi < open)) { out += css.slice(i, semi + 1); i = semi + 1; continue; }
    if (open === -1) break;
    let depth = 1; let j = open + 1;
    while (depth && j < css.length) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    const sel = css.slice(i, open).trim(); const body = css.slice(open + 1, j - 1); i = j;
    if (/^@(media|supports)/.test(sel)) { const inner = prune(body, has); if (inner) out += `${sel}{${inner}}`; continue; }
    if (sel.startsWith('@')) { out += `${sel}{${body}}`; continue; }
    const kept = sel.split(/,(?![^()]*\))/).filter((one) => (one.replace(/\[[^\]]*\]|:not\([^)]*\)/g, '').match(/\.[A-Za-z][\w-]*/g) || []).every((c) => has.has(c.slice(1))));
    if (kept.length) out += `${kept.join(',').trim()}{${body}}`;
  }
  return out;
}
/** Trims the page's <style id="base"> (all of style.css by default) to the rules it needs. Safe to run again on a page that already has them. */
export function withCss(page) {
  const has = new Set([...SCRIPT_CLASSES, ...[...page.matchAll(/\sclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/))]);
  const css = prune(STYLE, has);
  return page.replace(/<style id="base">[\s\S]*?<\/style>/, () => `<style id="base">${css}</style>`);
}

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
${col('Spoiled', [[STORE_URL || '/#get', 'Get the app'], ['/#how', 'How it works'], ['/help/', 'Help center'], ['/whats-new/', 'What’s new'], ['/support', 'Support'], ['mailto:support@tryspoiled.com', 'support@tryspoiled.com']])}
${col('Storage guides', groups.length ? groups.slice(0, 5).map(([k, label]) => [`/food/#${k}`, label]) : [['/food/', 'All food groups']])}
${col('Tools', [[calc, 'Is it still good? calculator'], ['/food/', 'All foods A to Z'], ['/guides/', 'Storage guides and lists']])}
${col('Legal', [['/privacy', 'Privacy Policy'], ['/terms', 'Terms of Use'], ['/terms', 'Food safety notice']])}
  <p class="fine">Storage times on this site are estimates, not a safety guarantee, and no government agency has reviewed or backs them. Always check the food and its label. When in doubt, throw it out.</p>
</div></footer>
`;
}

/** Apple's official "Download on the App Store" badge (assets/app-store-badge.svg, artwork unchanged). One per screen. */
export function badge() {
  return `<a class="badge" href="${STORE_URL || '/#get'}"><img src="/assets/app-store-badge.svg" width="120" height="40" alt="Download on the App Store"></a>`;
}

// ── Days tag: the app's timer (src/components/food/DayTag.tsx). A small pill with the days a food has left. ──
/** The tag's words, as the app writes them. d = days left (negative = expired). */
export function dayShort(d) {
  if (d < 0) return 'Expired';
  if (d === 0) return 'Today';
  if (d === 1) return '1d left';
  if (d < 60) return `${d}d`;
  return d < 365 ? `${Math.round(d / 30)}mo` : '1yr+';
}
/** Red on the last day and after, amber at 2 or 3 days, green beyond (the class-less tag). */
export const dayTone = (d) => (d <= 1 ? 'late' : d <= 3 ? 'soon' : '');
/** The pill. It repeats words that sit next to it, so screen readers skip it. */
export function tag(d) {
  const tone = dayTone(d);
  return `<span class="tag${tone ? ` ${tone}` : ''}" aria-hidden="true">${dayShort(d)}</span>`;
}
// Clear space under the food in each picture, in px of its 256 (food-data/picture-feet.json, measured when the
// pictures are exported). A picture standing on a shelf sinks by that much, so every food touches the line.
const FEET = JSON.parse(readFileSync(join(root, 'food-data/picture-feet.json'), 'utf8'));
/** The share of a picture's height that is clear under the food, less one pixel; a picture not measured yet gets the smallest. */
export const foot = (art) => (Math.max(0, (FEET[art] ?? 19) - 1) / 256).toFixed(3).replace(/^0/, '');
/** A food picture standing on its shelf, with its days tag under the shelf's edge. `img` adds attributes to the picture. */
export function food(art, d, { alt = '', lazy = true, img = '' } = {}) {
  return `<span class="fr" style="--foot:${foot(art)}"><img src="/assets/food/${art}.webp" width="256" height="256" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"${img ? ` ${img}` : ''}></span><i class="shelf"></i>${tag(d)}`;
}

/** An iPhone, straight on, showing one real app screen (assets/app/<name>.webp, drawn from the app's own design). */
export function phone(name, alt, { css = 300, lazy = true, cls = '' } = {}) {
  return `<span class="phone${cls ? ` ${cls}` : ''}"><img src="/assets/app/${name}.webp" srcset="/assets/app/${name}-s.webp 468w, /assets/app/${name}.webp 780w" sizes="${typeof css === 'number' ? `${css}px` : css}" width="780" height="1688" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></span>`;
}
