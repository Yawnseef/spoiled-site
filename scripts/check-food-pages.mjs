// Checks the built pages: SEO tags, JSON-LD, links and content rules. Usage: node scripts/check.mjs
// Exits 1 on any problem. Run `npx html-validate "food/**/*.html"` as well for HTML validity.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = JSON.parse(readFileSync(join(root, 'food-data/config.json'), 'utf8')).siteUrl.replace(/\/$/, '');
const problems = [];
const bad = (file, msg) => problems.push(`${file}: ${msg}`);

// Notes must carry no numbers: every number on a page comes from the catalog.
for (const f of readdirSync(join(root, 'food-data/notes'))) {
  const notes = JSON.parse(readFileSync(join(root, 'food-data/notes', f), 'utf8'));
  for (const [key, n] of Object.entries(notes)) {
    const text = JSON.stringify(n);
    if (/[0-9]/.test(text)) bad(`food-data/notes/${f}`, `${key} has a digit`);
    if (/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|a|an)\s+(day|week|month|year|hour)s?\b/i.test(text)) bad(`food-data/notes/${f}`, `${key} has a spelled-out time`);
    if (!['yes', 'texture', 'no', 'frozen', 'not-needed'].includes(n.freeze?.verdict)) bad(`food-data/notes/${f}`, `${key} freeze verdict`);
    if (!(n.signs?.length >= 2) || !(n.store?.length >= 2) || !n.about) bad(`food-data/notes/${f}`, `${key} is missing a field`);
  }
}

const mistakes = JSON.parse(readFileSync(join(root, 'food-data/mistakes.json'), 'utf8'));
for (const [key, m] of Object.entries(mistakes)) {
  if (/[0-9]/.test(JSON.stringify(m))) bad('food-data/mistakes.json', `${key} has a digit`);
  if (!m.mistake || !m.why) bad('food-data/mistakes.json', `${key} is missing mistake or why`);
}

const pages = readdirSync(join(root, 'food'), { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => `food/${d.name}/index.html`).concat('food/index.html');
const titles = new Map(); const descs = new Map();
const pick = (html, re) => (html.match(re) || [])[1];

for (const file of pages) {
  const html = readFileSync(join(root, file), 'utf8');
  const url = `${SITE}/${file.replace(/index\.html$/, '')}`;
  const title = pick(html, /<title>([^<]*)<\/title>/);
  const desc = pick(html, /<meta name="description" content="([^"]*)"/);
  if (!title) bad(file, 'no title'); else if (titles.has(title)) bad(file, `title also on ${titles.get(title)}`); else titles.set(title, file);
  if (!desc) bad(file, 'no description'); else if (descs.has(desc)) bad(file, `description also on ${descs.get(desc)}`); else descs.set(desc, file);
  if (title && title.length > 75) bad(file, `title is ${title.length} characters`);
  if (desc && (desc.length < 70 || desc.length > 320)) bad(file, `description is ${desc.length} characters`);
  if (pick(html, /<link rel="canonical" href="([^"]*)"/) !== url) bad(file, 'canonical does not match the URL');
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) if (!html.includes(`property="${p}"`)) bad(file, `no ${p}`);
  for (const p of ['twitter:card', 'twitter:title', 'twitter:image']) if (!html.includes(`name="${p}"`)) bad(file, `no ${p}`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) bad(file, 'needs exactly one h1');
  if (/undefined|NaN|\{\{|\[object/.test(html)) bad(file, 'template leftovers (undefined, NaN, {{ or [object)');
  if (/<img(?![^>]*\balt=)/.test(html)) bad(file, 'image without alt');

  // Every local link and image must exist.
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) {
    if (/^\/(support|privacy|terms)?$/.test(href)) continue; // the legal site's pages
    const path = join(root, href.endsWith('/') ? `${href}index.html` : href);
    if (!existsSync(path)) bad(file, `broken local link ${href}`);
  }

  // JSON-LD: parses, and has what Google asks for.
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) { bad(file, 'no JSON-LD'); continue; }
  for (const [, raw] of blocks) {
    let data;
    try { data = JSON.parse(raw); } catch (e) { bad(file, `JSON-LD does not parse: ${e.message}`); continue; }
    if (data['@context'] !== 'https://schema.org') bad(file, 'JSON-LD @context');
    const graph = data['@graph'] ?? [data];
    const types = graph.map((g) => g['@type']);
    if (!types.includes('BreadcrumbList')) bad(file, 'no BreadcrumbList');
    for (const g of graph) {
      if (g['@type'] === 'Article') {
        for (const k of ['headline', 'image', 'datePublished', 'dateModified', 'author', 'publisher']) if (!g[k]) bad(file, `Article.${k} missing`);
        if (g.headline?.length > 110) bad(file, 'Article.headline over 110 characters');
        if (!/^\d{4}-\d\d-\d\d$/.test(g.dateModified ?? '')) bad(file, 'Article.dateModified not a date');
      }
      if (g['@type'] === 'FAQPage') {
        if (!(g.mainEntity?.length >= 3)) bad(file, 'FAQPage has under 3 questions');
        for (const q of g.mainEntity ?? []) {
          if (q['@type'] !== 'Question' || !q.name || q.acceptedAnswer?.['@type'] !== 'Answer' || !q.acceptedAnswer.text) bad(file, 'FAQ item malformed');
          if (!html.includes(q.name.replace(/&/g, '&amp;').slice(1))) bad(file, `FAQ question not visible on the page: ${q.name}`);
        }
      }
      if (g['@type'] === 'BreadcrumbList') {
        g.itemListElement.forEach((it, i) => {
          if (it.position !== i + 1 || !it.name || !it.item?.startsWith(SITE)) bad(file, 'breadcrumb item malformed');
        });
        if (g.itemListElement.at(-1).item !== url) bad(file, 'last breadcrumb is not this page');
      }
    }
    if (file !== 'food/index.html' && !types.includes('Article')) bad(file, 'food page needs Article');
    for (const t of ['FAQPage', 'HowTo', 'SoftwareApplication']) if (types.includes(t)) bad(file, `${t} JSON-LD does not belong on a food page`);
    if (!graph.some((g) => g['@id'] === `${SITE}/#org`)) bad(file, 'JSON-LD has no Organization with the site id');
  }

  // The direct answer must come in the first 50 words of the main content.
  if (file !== 'food/index.html') {
    const main = html.slice(html.indexOf('<main'));
    const words = main.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean);
    const start = words.findIndex((w, i) => i > 0 && /^lasts?$/.test(w) && words.slice(i, i + 3).includes('about'));
    if (start < 0 || start > 50) bad(file, 'direct answer is not in the first 50 words');
    for (const s of ['USDA FoodKeeper', 'FDA', 'When in doubt, throw it out']) if (!html.includes(s)) bad(file, `missing "${s}"`);
    if (!html.includes('class="calc"') || !html.includes('/assets/js/food-calc.js')) bad(file, 'no "Is it still good?" calculator');
    if (!html.includes('One storage mistake to avoid')) bad(file, 'no storage mistake');
    const recipes = (html.match(/<ul class="recipes">([\s\S]*?)<\/ul>/)?.[1].match(/<li>/g) || []).length;
    if (recipes < 2) bad(file, `only ${recipes} rescue recipes`);
  }
}

const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
for (const file of pages) if (!sitemap.includes(`<loc>${SITE}/${file.replace(/index\.html$/, '')}</loc>`)) bad('sitemap.xml', `missing ${file}`);
for (const f of ['robots.txt', 'llms.txt']) if (!existsSync(join(root, f))) bad(f, 'missing');

if (problems.length) { console.error(problems.slice(0, 80).join('\n')); console.error(`${problems.length} problems`); process.exit(1); }
console.log(`ok: ${pages.length} pages, unique titles and descriptions, JSON-LD valid, links resolve, notes carry no numbers`);
