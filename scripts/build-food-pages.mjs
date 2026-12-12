// Builds the food storage guide: food/<slug>/index.html for each food in the current batch, food/index.html and
// llms.txt, then runs scripts/sitemap.mjs. Usage: node scripts/build-food-pages.mjs
//
// Inputs (all in this repo):
//   food-data/catalog.json, recipes.json  app data, refreshed by scripts/sync-food-data.mjs (never edit by hand)
//   food-data/notes/*.json                 plain-word notes per food (spoil signs, storage, freezing). No numbers.
//   food-data/page-names.json              the page name per food (H1, title, URL). Missing keys use the app's shortName.
//   food-data/mistakes.json                one storage mistake to avoid per food. No numbers.
//   food-data/pilot.json                   the foods in batch 1, and recipe stand-ins for foods with no recipe
//   food-data/videos.json                  optional short video per food (empty until videos exist)
//   food-data/config.json                  site URL, App Store id/link, batch ("pilot" or "all"), first publish date
// Every number on a page comes from the catalog. Where the catalog has none, the page says "Varies".
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_ID, SITE, STORE_URL, config, esc, footer, headShared, header, phone, ring, root, withCss } from './site.mjs';

const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const { foods, commit, commitDate } = readJson('food-data/catalog.json');
const { recipes } = readJson('food-data/recipes.json');
const pageNames = readJson('food-data/page-names.json');
const mistakes = readJson('food-data/mistakes.json');
const pilot = readJson('food-data/pilot.json');
const videos = readJson('food-data/videos.json');
const coldLists = readJson('food-data/keep-cold.json');
const KEEP_COLD = new Set(coldLists.foods);
/** Shelf-stable while sealed, but must go in the fridge once opened (salsa, canned tuna, mayo...). */
const OPEN_COLD = new Set(coldLists.afterOpening ?? []);
const notes = Object.assign({}, ...readdirSync(join(root, 'food-data/notes')).filter((f) => f.endsWith('.json'))
  .map((f) => readJson(`food-data/notes/${f}`)));

// Batches go live one at a time: pilot.json `foods` is batch 1, `batch2` the next. config.batch "all" builds everything.
const BATCH = config.batch === 'all' ? null : new Set([...pilot.foods, ...(pilot.batch2 ?? [])]);
const MODIFIED = commitDate || config.published;
const CSS = readFileSync(join(root, 'scripts/food.css'), 'utf8').replace(/\s*\n\s*/g, '\n').trim();

// ── Words ───────────────────────────────────────────────────────────────────
const CATEGORIES = [
  ['produce', 'Fruits and vegetables'], ['herbs', 'Fresh herbs'], ['dairy', 'Dairy'], ['eggs', 'Eggs'],
  ['meat', 'Meat and poultry'], ['seafood', 'Fish and seafood'], ['other', 'Deli, tofu and ready meals'],
  ['bakery', 'Bread and bakery'], ['grains', 'Grains, pasta, beans and nuts'], ['canned', 'Canned and jarred'],
  ['oils', 'Oils, sauces and dressings'], ['spices', 'Spices and baking'], ['sweets', 'Sweets and snacks'],
  ['frozen', 'Frozen foods'], ['beverages', 'Drinks'],
];
const CAT = Object.fromEntries(CATEGORIES);
const PLACE = { fridge: 'fridge', freezer: 'freezer', pantry: 'pantry' };
const KEEP_CAPS = new Set(['BBQ', 'Parmesan', 'English', 'Brie']);
const SINGULAR_S = /(ss|us|asses|Mac and Cheese)$/;

const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lower = (name) => name.split(' ').map((w) => (KEEP_CAPS.has(w) ? w : w.toLowerCase())).join(' ');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (name) => /s$/.test(name) && !SINGULAR_S.test(name);

/** Days as people say them. Exact where the number is clean, "about" where it is rounded. */
function span(d) {
  if (d === 1) return '1 day';
  if (d < 14) return `${d} days`;
  if (d % 7 === 0 && d <= 56) return `${d / 7} weeks`;
  if (d < 60) return `${d} days`;
  if (d % 365 === 0) return d === 365 ? '1 year' : `${d / 365} years`;
  if (d % 30 === 0) return `${d / 30} months`;
  return `about ${Math.round(d / 30)} months`;
}

// ── Model ───────────────────────────────────────────────────────────────────
const PERISHABLE = new Set(['dairy', 'eggs', 'meat', 'seafood', 'other']);
/** Must stay refrigerated: perishable groups, plus cut or bagged produce and fresh-made foods (food-data/keep-cold.json). */
const COLD = (f) => PERISHABLE.has(f.category) || KEEP_COLD.has(f.key);
/** Fresh produce: "opened" means cut, and cut produce goes sooner than the catalog's whole-food time. */
const FRESH = (f) => ['produce', 'herbs'].includes(f.category);
/** Pages that get the food-thermometer line and USDA's temperature chart. */
const COOK = (f) => ['meat', 'seafood', 'eggs'].includes(f.category) || ['cooked_chicken', 'rotisserie_chicken', 'prepared_meals', 'cooked_meat'].includes(f.key);
const REHEAT = (f) => /cooked|rotisserie|prepared/.test(f.key);
const SEALED = (f) => f.storage === 'pantry' && !['produce', 'herbs', 'bakery'].includes(f.category);

// allPages: every catalog food (for comparisons and recipe families). pages: the ones built in this batch.
const allPages = foods.map((f) => {
  const name = pageNames[f.key] ?? f.shortName;
  const n = notes[f.key];
  if (!n) throw new Error(`no notes for ${f.key}: add them to food-data/notes/`);
  return { ...f, name, low: lower(name), slug: slugify(name), many: plural(name), n, mistake: mistakes[f.key] ?? null,
    video: videos[f.key] ?? null, url: `${SITE}/food/${slugify(name)}/` };
});
const pages = allPages.filter((p) => !BATCH || BATCH.has(p.key));

// Real per-page dates (food-data/page-dates.json). A page's dateModified moves only when its own data changes: catalog
// row, notes, storage mistake, name or recipes. Template or design rebuilds do not fake freshness.
const DATES_FILE = 'food-data/page-dates.json';
const pageDates = readJson(DATES_FILE);
const TODAY = new Date().toISOString().slice(0, 10);
const fingerprint = (p) => createHash('sha256').update(JSON.stringify([p.key, p.name, p.storage, p.primeDays, p.shelfLifeDays,
  p.rescueTip, p.n, p.mistake, recipesFor(p).list.map(({ r }) => r.slug)])).digest('hex').slice(0, 16);
const bySlug = new Map();
for (const p of allPages) {
  if (bySlug.has(p.slug)) throw new Error(`two foods share the URL /food/${p.slug}/: ${bySlug.get(p.slug).key}, ${p.key}`);
  bySlug.set(p.slug, p);
}

const verb = (p, one, many) => (p.many ? many : one);
function answer(p) {
  const where = PLACE[p.storage];
  const sealed = SEALED(p) ? ', unopened' : '';
  const best = !SEALED(p) && p.primeDays < p.shelfLifeDays ? `, and ${verb(p, 'is', 'are')} best within ${span(p.primeDays)}` : '';
  return `${cap(p.low)} ${verb(p, 'lasts', 'last')} about ${span(p.shelfLifeDays)} in the ${where}${sealed}${best}.`;
}

function rows(p) {
  const v = p.n.freeze.verdict;
  const main = { time: span(p.shelfLifeDays), note: SEALED(p) ? 'Unopened. Check the date on the package' : `Best within ${span(p.primeDays)}${FRESH(p) ? '. Once cut, use it sooner' : ''}` };
  const out = {};
  out[p.storage] = main;
  if (p.storage !== 'freezer') {
    out.freezer = SEALED(p) && (v === 'yes' || v === 'texture') ? { time: 'Not needed sealed', note: 'Opened leftovers can be frozen in a freezer-safe container, not the can or glass jar' }
      : v === 'yes' ? { time: 'Varies', note: 'Freezes well' }
      : v === 'texture' ? { time: 'Varies', note: 'Safe to freeze, but the texture changes' }
      : v === 'no' ? { time: 'Not recommended', note: 'Does not freeze well' }
      : { time: 'Not needed', note: 'Keeps without freezing' };
  }
  if (p.storage !== 'fridge') {
    out.fridge = p.storage === 'freezer' ? { time: 'Varies', note: 'Thaw in the fridge, then use it soon' }
      : !SEALED(p) ? { time: 'Varies', note: 'See the storage tips below' }
      : OPEN_COLD.has(p.key) ? { time: 'Once opened', note: 'Must go in the fridge after opening; follow the label for how long' }
      : { time: 'Not needed', note: 'Keeps in the pantry, even after opening' };
  }
  if (p.storage !== 'pantry') {
    out.pantry = COLD(p) || p.storage === 'freezer'
      ? { time: 'Keep it cold', note: 'Do not store at room temperature' }
      : { time: 'Varies', note: 'Not the best place for it' };
  }
  return ['fridge', 'freezer', 'pantry'].map((k) => ({ place: k, ...out[k], main: k === p.storage }));
}

const FREEZE_ANSWER = { yes: 'Yes.', texture: 'Yes, but the texture changes.', no: 'It is not recommended.',
  frozen: 'Yes, it is sold frozen.', 'not-needed': 'There is no need.' };

function compare(p) {
  const same = allPages.filter((q) => q.category === p.category && q.key !== p.key);
  if (same.length < 3) return null;
  const shorter = same.filter((q) => q.shelfLifeDays < p.shelfLifeDays).length;
  const share = shorter / same.length;
  const how = share <= 0.25 ? 'goes bad sooner than most' : share >= 0.75 ? 'keeps longer than most'
    : 'keeps about as long as most';
  const said = p.many ? how.replace(/^goes/, 'go').replace(/^keeps/, 'keep') : how;
  return `Spoiled tracks ${same.length + 1} foods in ${CAT[p.category].toLowerCase()}. Compared with them, ${p.low} ${said}.`;
}

// Recipes that use the food, then ones that use its family (red onions -> onions). No recipes is better than unrelated
// ones, so a food with neither gets no recipe list.
const NO_RECIPES = new Set(['water']); // a recipe "using" tap water says nothing about the food
const recipeUses = recipes.map((r) => ({ r, ings: r.ingredients }));
const pop = (a, b) => (b.r.popularity ?? 0) - (a.r.popularity ?? 0) || a.r.title.localeCompare(b.r.title);
/** True when a recipe line really is this food: the app files ground turkey under deli turkey, for example. */
const fits = (p, ing) => !(/\bground\b/i.test(`${ing.display ?? ''} ${ing.name ?? ''}`) && !/\bground\b/i.test(`${p.name} ${p.key}`));
function recipesFor(p) {
  if (NO_RECIPES.has(p.key)) return { kind: 'direct', list: [] };
  const uses = (x, key) => x.ings.some((i) => i.key === key && fits(p, i));
  const direct = recipeUses.filter((x) => uses(x, p.key)).sort(pop);
  if (direct.length >= 3) return { kind: 'direct', list: direct.slice(0, 5) };
  const fam = new Set(allPages.filter((q) => q.key !== p.key && ((p.family && (q.family === p.family || q.key === p.family))
    || q.family === p.key)).map((q) => q.key));
  if (p.family) fam.add(p.family);
  for (const k of pilot.recipeAliases?.[p.key] ?? []) fam.add(k);
  const near = recipeUses.filter((x) => !direct.includes(x) && [...fam].some((k) => uses(x, k))).sort(pop);
  const list = [...direct, ...near].slice(0, 5);
  return { kind: near.length && list.length > direct.length ? (direct.length ? 'mixed' : 'family') : 'direct', list };
}

function related(p) {
  const fam = pages.filter((q) => q.key !== p.key && p.family && (q.family === p.family || q.key === p.family));
  const kin = pages.filter((q) => q.key !== p.key && q.family === p.key);
  const near = pages.filter((q) => q.key !== p.key && q.category === p.category)
    .sort((a, b) => Math.abs(Math.log(a.shelfLifeDays / p.shelfLifeDays)) - Math.abs(Math.log(b.shelfLifeDays / p.shelfLifeDays))
      || a.name.localeCompare(b.name));
  const seen = new Set();
  return [...fam, ...kin, ...near].filter((q) => !seen.has(q.key) && seen.add(q.key)).slice(0, 6);
}

// ── HTML ────────────────────────────────────────────────────────────────────
// The header, footer and shared tags come from scripts/site.mjs, so every page of the site carries the same ones.
// `place` sets the colour flow at the top of the page: a fridge food is mint, a pantry food warm, a freezer food blue.
function head({ title, description, url, image, type = 'article', jsonld, scripts = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${headShared}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Spoiled">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="256">
<meta property="og:image:height" content="256">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${image}">
${APP_ID ? `<meta name="apple-itunes-app" content="app-id=${esc(APP_ID)}, app-argument=${url}">\n` : ''}${scripts}<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${header('/food/')}`;
}

const NOTE = `<p class="meta fine">Storage times are estimates based on USDA FoodKeeper and FDA guidance, not a guarantee that a food is safe. Always check the date on the package. When in doubt, throw it out. <a href="/terms">Terms</a> &middot; Food icons: <a href="/assets/food/LICENSE.md">credits</a></p>
`;
const GROUPS = CATEGORIES.filter(([k]) => pages.some((p) => p.category === k));
const FOOT = `${footer(GROUPS)}</body>
</html>
`;
// On a food page the footer's calculator link points at that page's own calculator.
const FOOT_HERE = `${footer(GROUPS, '#still-good')}</body>
</html>
`;
// Every page's JSON-LD names the same publisher and site.
const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Spoiled', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/favicon.svg` } };
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Spoiled', publisher: { '@id': `${SITE}/#org` } };

function cta(p) {
  const what = p ? `Scan your grocery receipt and Spoiled adds ${p.low} to your fridge, freezer or pantry by itself, then reminds you before ${verb(p, 'it goes', 'they go')} bad.`
    : 'Scan your grocery receipt and Spoiled fills your fridge, freezer and pantry by itself, then reminds you before food goes bad.';
  return `<section class="cta card" aria-labelledby="cta-h">
<div>
<h2 id="cta-h">Track ${p ? esc(p.low) : 'your food'} in Spoiled</h2>
<p>${esc(what)} It also suggests recipes that use up what is about to spoil.</p>
<p><a class="btn" href="${STORE_URL || '/#get'}">Get Spoiled</a></p>
</div>
<div class="shot" aria-hidden="true">${phone('fridge', '', { css: 200 })}</div>
</section>
`;
}

const TEMP_CHART = 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart';
const SOURCES = `<section aria-labelledby="src-h">
<h2 id="src-h">Sources</h2>
<ul class="sources">
<li><a href="https://www.foodsafety.gov/keep-food-safe/foodkeeper-app" rel="noopener">USDA FoodKeeper (FoodSafety.gov)</a></li>
<li><a href="https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/food-product-dating" rel="noopener">USDA FSIS: Food Product Dating</a></li>
<li><a href="https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely" rel="noopener">FDA: Are You Storing Food Safely?</a></li>
</ul>
</section>
`;

// "Is it still good?" calculator. The page works without JavaScript (the answer box says the same thing in words);
// /assets/js/food-calc.js turns the choices into dates. It only ever uses the catalog's two numbers for the food's own
// storage place; every other place gets words, not a made-up number.
const CHIPS = [[0, 'Today'], [1, 'Yesterday'], [2, '2 days ago'], [3, '3 days ago'], [5, '5 days ago'], [7, 'A week ago'],
  [14, '2 weeks ago'], [30, 'A month ago'], [90, '3 months ago'], [180, '6 months ago']];
function chipsFor(days) {
  const want = days <= 14 ? [0, 1, 2, 3, 5, 7] : days <= 60 ? [0, 3, 7, 14, 30] : [0, 7, 30, 90, 180];
  return CHIPS.filter(([d]) => want.includes(d));
}
function calcSection(p) {
  const id = (s) => `calc-${s}`;
  const radio = (name, value, label, checked) => `<label class="chip"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  const verbNoun = ['meat', 'seafood', 'other'].includes(p.category) ? 'buy or cook' : 'buy';
  return `<section class="calc" id="still-good" aria-labelledby="${id('h')}" data-shelf="${p.shelfLifeDays}" data-prime="${SEALED(p) ? p.shelfLifeDays : p.primeDays}" data-place="${p.storage}" data-freeze="${p.n.freeze.verdict}" data-sealed="${SEALED(p) ? 1 : 0}" data-cold="${COLD(p) ? 1 : 0}" data-fresh="${FRESH(p) ? 1 : 0}" data-open-cold="${OPEN_COLD.has(p.key) ? 1 : 0}" data-opened="${esc(p.n.opened ?? '')}" data-name="${esc(p.low)}" data-many="${p.many ? 1 : 0}" data-art="/assets/food/${p.art}.webp">
<div class="calc-art"><span class="fr">${ring(p.shelfLifeDays, p.shelfLifeDays)}<img src="/assets/food/${p.art}.webp" width="256" height="256" alt="3D illustration of ${esc(p.low)}" fetchpriority="high" decoding="async" style="view-transition-name:food-icon-${p.slug}"></span><i class="shelf"></i></div>
<h2 id="${id('h')}">Is it still good?</h2>
<fieldset><legend>When did you ${verbNoun} ${verb(p, 'it', 'them')}?</legend>
<div class="chips">${chipsFor(p.shelfLifeDays).map(([d, l], i) => radio('bought', d, l, i === 0)).join('')}<label class="chip date"><input type="radio" name="bought" value="date"><span>Pick a date</span></label><input type="date" class="pick" aria-label="Date you got it" hidden></div>
</fieldset>
<fieldset><legend>Where ${verb(p, 'is it', 'are they')}?</legend>
<div class="chips">${['fridge', 'freezer', 'pantry'].map((k) => radio('place', k, cap(k), k === p.storage)).join('')}</div>
</fieldset>
<fieldset><legend>${FRESH(p) ? 'Whole or cut?' : 'Opened?'}</legend>
<div class="chips">${radio('opened', 0, FRESH(p) ? 'Whole' : 'Unopened', true)}${radio('opened', 1, FRESH(p) ? 'Cut' : 'Opened', false)}</div>
</fieldset>
<output class="calc-out" aria-live="polite"><span><strong>${esc(answer(p))}</strong> Choose when you got ${verb(p, 'it', 'them')} to see a date.</span></output>
<p class="calc-cta"><a href="${STORE_URL || '/#get'}">Get a reminder in Spoiled</a></p>
</section>
`;
}

// Optional short video (food-data/videos.json). Self-hosted mp4 only, so the page makes no third-party request.
function videoSection(p) {
  const v = p.video;
  if (!v?.src) return '';
  return `<section class="video" aria-labelledby="vid-h">
<h2 id="vid-h">${esc(v.title || `${p.name} in under a minute`)}</h2>
<video controls preload="none" playsinline width="${v.width || 360}" height="${v.height || 640}"${v.poster ? ` poster="${esc(v.poster)}"` : ''}><source src="${esc(v.src)}" type="video/mp4"></video>
${v.description ? `<p class="soft">${esc(v.description)}</p>` : ''}
</section>
`;
}
const videoLd = (p) => (p.video?.src ? [{ '@type': 'VideoObject', name: p.video.title || `${p.name} in under a minute`,
  description: p.video.description || answer(p), thumbnailUrl: `${SITE}${p.video.poster || `/assets/food/${p.art}.webp`}`,
  uploadDate: p.video.uploadDate || MODIFIED, contentUrl: `${SITE}${p.video.src}`, ...(p.video.duration ? { duration: p.video.duration } : {}) }] : []);

// Build-time lifespan bar for the place the food is kept: the best-quality stretch, then the rest of its safe time.
// Both numbers are the catalog's own (primeDays, shelfLifeDays).
function lifeBar(p) {
  // Sealed pantry goods show one span: the catalog's primeDays for them is the app's own "use first" window, not a FoodKeeper figure.
  const best = SEALED(p) ? p.shelfLifeDays : Math.min(p.primeDays, p.shelfLifeDays); const pct = Math.round(best / p.shelfLifeDays * 1000) / 10;
  const two = best < p.shelfLifeDays;
  return `<div class="lifebar" role="img" aria-label="${two ? `Best within ${span(best)}, lasts about ${span(p.shelfLifeDays)}` : `Lasts about ${span(p.shelfLifeDays)}`} in the ${PLACE[p.storage]}"><i style="width:${two ? pct : 100}%"></i></div>
<p class="lifekey">${two ? `<span>Best within ${span(best)}</span>` : ''}<span>Lasts about ${span(p.shelfLifeDays)} in the ${PLACE[p.storage]}</span></p>
`;
}

function foodPage(p) {
  const ans = answer(p);
  const n = p.n;
  const where = PLACE[p.storage];
  const h1 = `How long ${verb(p, 'does', 'do')} ${p.low} last${p.storage === 'pantry' ? '' : ` in the ${where}`}?`;
  const title = `${h1.replace(/^./, (c) => c.toUpperCase()).replace(/\?$/, '?')} | Spoiled`;
  const description = `${ans} How to tell if ${verb(p, 'it has', 'they have')} gone bad, how to store ${verb(p, 'it', 'them')}, and whether you can freeze ${verb(p, 'it', 'them')}.`;
  const img = `${SITE}/assets/food/${p.art}.webp`;
  const table = rows(p);
  const rec = recipesFor(p);
  const rel = related(p);
  const cmp = compare(p);
  const it = verb(p, 'it', 'them');
  const freezeQ = `Can you freeze ${p.low}?`;
  const freezeA = `${FREEZE_ANSWER[n.freeze.verdict]} ${n.freeze.text}`;
  const faq = [
    [`How long ${verb(p, 'does', 'do')} ${p.low} last?`, `${ans} These are estimates based on USDA FoodKeeper and FDA guidance. When in doubt, throw it out.`],
    [`How can you tell if ${p.low} ${verb(p, 'has', 'have')} gone bad?`, `Throw ${it} out if you notice any of these: ${n.signs.map((s) => s.replace(/\.$/, '').toLowerCase()).join('; ')}.`],
    [`How should you store ${p.low}?`, n.store.map((s) => s.replace(/\.?$/, '.')).join(' ')],
    [freezeQ, freezeA],
    ...(p.mistake ? [[`What is the most common mistake when storing ${p.low}?`, `${p.mistake.mistake.replace(/\.?$/, '.')} ${p.mistake.why}`]] : []),
    ...(n.opened ? [[`What changes once ${p.low} ${verb(p, 'is', 'are')} opened?`, n.opened]] : []),
  ];
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      ORG, WEBSITE,
      { '@type': 'Article', '@id': `${p.url}#article`, headline: cap(h1), description, image: img, inLanguage: 'en-US',
        datePublished: p.published, dateModified: p.modified, mainEntityOfPage: p.url,
        about: { '@type': 'Thing', name: p.name },
        author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` }, isPartOf: { '@id': `${SITE}/#site` },
        citation: ['https://www.foodsafety.gov/keep-food-safe/foodkeeper-app', 'https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely'] },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Food storage guide', item: `${SITE}/food/` },
        ...(CAT[p.category] === p.name ? [] : [{ '@type': 'ListItem', position: 3, name: CAT[p.category], item: `${SITE}/food/#${p.category}` }]),
        { '@type': 'ListItem', position: CAT[p.category] === p.name ? 3 : 4, name: p.name, item: p.url }] },
      ...videoLd(p),
    ],
  };
  const recHead = rec.kind === 'direct' ? `Rescue recipes that use ${esc(p.low)}`
    : rec.kind === 'family' ? `Rescue recipes with foods like ${esc(p.low)}` : `Rescue recipes with ${esc(p.low)} and similar foods`;

  const html = `${head({ title, description, url: p.url, image: img, jsonld, place: p.storage, scripts: '<script src="/assets/js/food-calc.js" defer></script>\n' })}<main id="main" class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><ol>
<li><a href="/">Home</a></li>
<li><a href="/food/">Food storage guide</a></li>
${CAT[p.category] === p.name ? '' : `<li><a href="/food/#${p.category}">${esc(CAT[p.category])}</a></li>\n`}<li aria-current="page">${esc(p.name)}</li>
</ol></nav>
<div class="fgrid">
<div class="fhead">
<h1>${esc(cap(h1))}</h1>
<p class="answer"><strong>${esc(ans)}</strong> ${esc(n.about)}</p>
${lifeBar(p)}<p class="meta">Updated <time datetime="${p.modified}">${new Date(`${p.modified}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</time>. Source: USDA FoodKeeper and FDA guidance. Fridge at or below 40°F (4°C), freezer at 0°F (-18°C).</p>
</div>
${calcSection(p)}<article>
<h2 id="how-long" class="first">${esc(p.name)} storage times</h2>
<div class="table"><table>
<caption>How long ${esc(p.low)} ${verb(p, 'keeps', 'keep')} in each place</caption>
<thead><tr><th scope="col">Where</th><th scope="col">How long</th><th scope="col">Notes</th></tr></thead>
<tbody>
${table.map((r) => `<tr${r.main ? ' class="main"' : ''}><th scope="row">${cap(r.place)}</th><td>${esc(r.time)}</td><td>${esc(r.note)}</td></tr>`).join('\n')}
</tbody>
</table></div>
${cmp ? `<p>${esc(cmp)}</p>\n` : ''}
<h2 id="gone-bad">How to tell if ${esc(p.low)} ${verb(p, 'has', 'have')} gone bad</h2>
<ul>
${n.signs.map((s) => `<li>${esc(s)}</li>`).join('\n')}
</ul>
${COLD(p) ? `<div class="twohour"><p><strong>Out of the fridge: 2 hours at most.</strong> 1 hour if it is hotter than 90°F.</p><div class="bar" role="img" aria-label="A bar showing 2 hours as the limit, and 1 hour on a hot day"><i></i></div><p class="key"><span>Now</span><span>1 hour</span><span>2 hours</span></p></div>
` : ''}<p class="safety"><strong>When in doubt, throw it out.</strong> Storage times are estimates, and a food can spoil sooner if it was left out, kept too warm or handled with dirty hands.${COLD(p) ? ' USDA advises not leaving perishable food at room temperature for more than 2 hours (1 hour above 90°F).' : ''} Never taste food to check if it is safe. Follow the package label if it says something different.</p>

<h2 id="store">How to store ${esc(p.low)} so ${verb(p, 'it lasts', 'they last')} longer</h2>
<ul>
${n.store.map((s) => `<li>${esc(s)}</li>`).join('\n')}
</ul>
${n.opened ? `<p>${esc(n.opened)}</p>\n` : ''}${p.mistake ? `<div class="mistake">
<h3>One storage mistake to avoid</h3>
<p><strong>${esc(p.mistake.mistake.replace(/\.?$/, '.'))}</strong> ${esc(p.mistake.why)}</p>
</div>
` : ''}<p><strong>Use it up:</strong> ${esc(p.rescueTip)}</p>
${COOK(p) ? `<p><strong>Cook it safely:</strong> ${REHEAT(p) ? 'Reheat leftovers' : `Cook ${verb(p, 'it', 'them')}`} to a safe internal temperature and check with a food thermometer; color is not a reliable test. See <a href="${TEMP_CHART}" rel="noopener">USDA's safe minimum temperature chart</a>.</p>\n` : ''}${videoSection(p)}
<h2 id="freeze">${esc(freezeQ.replace(/^./, (c) => c.toUpperCase()))}</h2>
<p><strong>${esc(FREEZE_ANSWER[n.freeze.verdict])}</strong> ${esc(n.freeze.text)}</p>
${['yes', 'texture', 'frozen'].includes(n.freeze.verdict) ? '<p class="soft">Freezer times are about quality. Food kept frozen at 0°F (-18°C) stays safe, but its texture and flavor slowly drop.</p>\n' : ''}
${rec.list.length ? `<h2 id="recipes">${recHead}</h2>
<ul class="recipes">
${rec.list.slice(0, 3).map(({ r }) => `<li><strong>${esc(r.title)}</strong> <span class="soft">${r.minutes} min${r.difficulty ? ` · ${esc(r.difficulty)}` : ''}</span><br><span class="soft">${esc(r.description)}</span></li>`).join('\n')}
</ul>
<p class="soft">These recipes are in the Spoiled app.</p>
` : ''}
${cta(p)}
<h2 id="faq">Questions people ask</h2>
${faq.map(([q, a]) => `<h3>${esc(cap(q))}</h3>\n<p>${esc(a)}</p>`).join('\n')}

${COOK(p) ? SOURCES.replace('</ul>', `<li><a href="${TEMP_CHART}" rel="noopener">USDA FSIS: Safe Minimum Internal Temperature Chart</a></li>\n</ul>`) : SOURCES}${NOTE}</article>
</div>

${rel.length ? `<section class="related" aria-labelledby="rel-h">
<h2 id="rel-h">Related foods</h2>
<ul class="tiles">
${rel.map((q) => tile(q)).join('\n')}
</ul>
</section>
` : ''}</main>
${FOOT_HERE}`;
  // Each part of the guide gets its own block, so the browser can skip laying out the parts that are far off screen
  // (content-visibility in food.css). One tall block would be laid out whole as soon as its top came near the viewport.
  return html.replace('<article>\n', '<article>\n<div class="sec">\n')
    .replace(/\n(?=<h2 id="(?:gone-bad|store|freeze|recipes|faq)")/g, '\n</div>\n<div class="sec">\n')
    .replace('</article>', '</div>\n</article>');
}

function tile(q, morph) {
  return `<li><a href="/food/${q.slug}/"><img src="/assets/food/${q.art}.webp" width="48" height="48" alt="" loading="lazy" decoding="async"${morph === true ? ` style="view-transition-name:food-icon-${q.slug}"` : ''}><span><strong>${esc(q.name)}</strong><span>${esc(span(q.shelfLifeDays))}, ${PLACE[q.storage]}</span></span></a></li>`;
}

function indexPage() {
  const url = `${SITE}/food/`;
  const title = 'How Long Does Food Last? Fridge, Freezer and Pantry Guide | Spoiled';
  const description = `How long ${pages.length} everyday foods last in the fridge, freezer and pantry, how to tell when they have gone bad, and how to store them. Based on USDA FoodKeeper and FDA guidance.`;
  const groups = CATEGORIES.map(([k, label]) => [k, label, pages.filter((p) => p.category === k).sort((a, b) => a.name.localeCompare(b.name))])
    .filter(([, , list]) => list.length);
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    ORG, WEBSITE,
    { '@type': 'CollectionPage', '@id': `${url}#page`, name: 'Food storage guide', description, url, inLanguage: 'en-US',
      dateModified: pages.reduce((m, p) => (p.modified > m ? p.modified : m), ''), publisher: { '@id': `${SITE}/#org` }, isPartOf: { '@id': `${SITE}/#site` },
      mainEntity: { '@type': 'ItemList', numberOfItems: pages.length,
        itemListElement: pages.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: p.url })) } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Food storage guide', item: url }] },
  ] };
  return `${head({ title, description, url, image: `${SITE}/assets/food/milk.webp`, type: 'website', jsonld })}<main id="main" class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><ol>
<li><a href="/">Home</a></li>
<li aria-current="page">Food storage guide</li>
</ol></nav>
<div class="ihero">
<h1>How long does food last?</h1>
<p class="answer">Look up how long ${pages.length} everyday foods keep in the fridge, freezer and pantry, how to tell when they have gone bad, and how to store them so they last longer. Times are estimates based on USDA FoodKeeper and FDA guidance. When in doubt, throw it out.</p>
<nav class="jump" aria-label="Food groups"><ul>
${groups.map(([k, label]) => `<li><a href="#${k}">${esc(label)}</a></li>`).join('\n')}
</ul></nav>
</div>
${groups.map(([k, label, list]) => `<section class="group" aria-labelledby="${k}">
<h2 id="${k}">${esc(label)}</h2>
<ul class="tiles">
${list.map((q) => tile(q, true)).join('\n')}
</ul>
</section>`).join('\n')}
${cta(null)}
<div class="group">
${SOURCES}${NOTE}</div>
</main>
${FOOT}`;
}

// ── Write ───────────────────────────────────────────────────────────────────
// A page must carry real, food-specific data: table, spoil signs, one storage mistake and at least 2 rescue recipes.
const thin = pages.filter((p) => !p.mistake || recipesFor(p).list.length < 2).map((p) => p.key);
if (thin.length) {
  const msg = `missing a storage mistake or 2 recipes: ${thin.join(', ')}`;
  if (BATCH) throw new Error(msg);
  console.warn(`warning: ${thin.length} pages ${msg}`);
}
for (const p of pages) {
  const fp = fingerprint(p);
  const was = pageDates[p.slug];
  if (!was) pageDates[p.slug] = { published: TODAY, modified: TODAY, fingerprint: fp };
  else if (was.fingerprint !== fp) pageDates[p.slug] = { ...was, modified: TODAY, fingerprint: fp };
  Object.assign(p, { published: pageDates[p.slug].published, modified: pageDates[p.slug].modified });
}
writeFileSync(join(root, DATES_FILE), `${JSON.stringify(Object.fromEntries(Object.entries(pageDates).sort()), null, 1)}\n`);
rmSync(join(root, 'food'), { recursive: true, force: true });
for (const p of pages) {
  mkdirSync(join(root, 'food', p.slug), { recursive: true });
  writeFileSync(join(root, 'food', p.slug, 'index.html'), withCss(foodPage(p)));
}
writeFileSync(join(root, 'food/index.html'), withCss(indexPage()));

writeFileSync(join(root, 'llms.txt'), `# Spoiled

> Spoiled is an iPhone app that scans grocery receipts, tracks what is in your fridge, freezer and pantry, and reminds you before food goes bad. This site has a free food storage guide: how long ${pages.length} everyday foods last, how to tell when they have gone bad, how to store them, and whether they freeze.

Storage times are estimates based on USDA FoodKeeper and FDA guidance. They are not a guarantee that a food is safe: when in doubt, throw it out. Each page gives the time for the place the food is usually kept; "Varies" means we do not give a number for that place.

## Food storage guide

- [All foods by group](${SITE}/food/): index of every food page
${CATEGORIES.map(([k, label]) => {
    const list = pages.filter((p) => p.category === k).sort((a, b) => a.name.localeCompare(b.name));
    return list.length ? `\n### ${label}\n\n${list.map((p) => `- [${p.name}](${p.url}): ${answer(p)}`).join('\n')}` : '';
  }).join('\n')}

## About

- [Support](${SITE}/support)
- [Privacy Policy](${SITE}/privacy)
- [Terms of Use](${SITE}/terms)
`);
console.log(`built ${pages.length} food pages + index from catalog ${String(commit).slice(0, 7)}`);
// Smart 404: GitHub Pages serves 404.html for every unknown address, including ones an AI assistant made up
// (/how-long-does-milk-last, /food/chicken). It lists the closest food pages; without JavaScript it still shows the
// popular guides and the index.
{
  const POPULAR = ['raw-chicken', 'milk', 'eggs', 'ground-beef', 'spinach', 'strawberries', 'avocados', 'cooked-chicken'];
  const popular = POPULAR.map((s) => bySlug.get(s)).filter((p) => p && pages.includes(p));
  const list = JSON.stringify(pages.map((p) => [p.slug, p.name])).replace(/</g, '\\u003c');
  const body = `<div class="card">
<h1>Page not found</h1>
<p class="lead">That address does not exist on Spoiled. The link may be mistyped, or an assistant may have guessed it.</p>
<div id="nf-match" hidden><h2>Did you mean</h2><ul></ul></div>
<h2>Popular storage guides</h2>
<ul>
${popular.map((p) => `<li><a href="/food/${p.slug}/">How long ${verb(p, 'does', 'do')} ${esc(p.low)} last?</a></li>`).join('\n')}
</ul>
<p><a href="/food/">All ${pages.length} foods, A to Z</a> &middot; <a href="/">Home</a> &middot; <a href="/support">Support</a></p>
</div>
<script type="application/json" id="nf-foods">${list}</script>
<script>
(function () {
  var foods = JSON.parse(document.getElementById('nf-foods').textContent);
  var stop = { how: 1, long: 1, does: 1, do: 1, last: 1, lasts: 1, in: 1, the: 1, a: 1, of: 1, fridge: 1, freezer: 1, pantry: 1,
    food: 1, foods: 1, is: 1, it: 1, still: 1, good: 1, can: 1, you: 1, freeze: 1, html: 1, index: 1, keep: 1, go: 1, bad: 1, www: 1 };
  var stem = function (w) { return w.replace(/(ies)$/, 'y').replace(/(es|s)$/, ''); };
  var words = decodeURIComponent(location.pathname).toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w && !stop[w]; }).map(stem);
  if (!words.length) return;
  var scored = foods.map(function (f) {
    var mine = (f[0] + ' ' + f[1].toLowerCase()).split(/[^a-z0-9]+/).map(stem);
    var hit = words.filter(function (w) { return mine.indexOf(w) >= 0 || (w.length >= 4 && mine.some(function (t) { return t.indexOf(w) === 0; })); }).length;
    return [hit, f];
  }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0] || a[1][1].length - b[1][1].length; }).slice(0, 5);
  if (!scored.length) return;
  var box = document.getElementById('nf-match'), ul = box.querySelector('ul');
  scored.forEach(function (x) {
    var li = document.createElement('li'), a = document.createElement('a');
    a.href = '/food/' + x[1][0] + '/'; a.textContent = x[1][1]; li.appendChild(a); ul.appendChild(li);
  });
  box.hidden = false;
})();
</script>`;
  const nf = readFileSync(join(root, '404.html'), 'utf8')
    .replace(/(<!-- NOT-FOUND-START[^>]*-->)[\s\S]*?(<!-- NOT-FOUND-END -->)/, `$1\n${body}\n$2`);
  writeFileSync(join(root, '404.html'), nf);
}
execFileSync(process.execPath, [join(root, 'scripts/build-home.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [join(root, 'scripts/sitemap.mjs')], { stdio: 'inherit' });
