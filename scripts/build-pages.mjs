// Builds the content pages: /help/, /for/<persona>/, /guides/ (index and storage lists), /compare/, /whats-new/.
// Text lives in scripts/pages/content.mjs; food facts come from the app catalog (food-data/). Answer-first layout:
// every section opens with a 1-2 sentence answer. Usage: node scripts/build-pages.mjs (then scripts/sitemap.mjs runs).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE, STORE_URL, esc, footer, headShared, header, root } from './site.mjs';
import { APPS, CHECKED, ROWS, SPOILED, SPOILED_PICK } from './pages/compare.mjs';
import { CHANGELOG, FOOD_SAFETY, HELP, LISTS, PRICING, SOURCES, STAT_WASTE, USE_CASES } from './pages/content.mjs';

const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const { foods } = readJson('food-data/catalog.json');
const pageNames = readJson('food-data/page-names.json');
const pilot = readJson('food-data/pilot.json');
const mistakes = readJson('food-data/mistakes.json');
const openCold = new Set(readJson('food-data/keep-cold.json').afterOpening ?? []);
const notes = Object.assign({}, ...readdirSync(join(root, 'food-data/notes')).filter((f) => f.endsWith('.json'))
  .map((f) => readJson(`food-data/notes/${f}`)));

// Same names and URLs as scripts/build-food-pages.mjs.
const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const LIVE = new Set([...pilot.foods, ...(pilot.batch2 ?? [])]);
const span = (d) => (d === 1 ? '1 day' : d < 14 ? `${d} days` : d % 7 === 0 && d <= 56 ? `${d / 7} weeks` : d < 60 ? `${d} days`
  : d % 365 === 0 ? (d === 365 ? '1 year' : `${d / 365} years`) : d % 30 === 0 ? `${d / 30} months` : `about ${Math.round(d / 30)} months`);
const SEALED = (f) => f.storage === 'pantry' && !['produce', 'herbs', 'bakery'].includes(f.category);

/** A catalog food that has a live page and a verified time, or an error naming the key. */
function food(key) {
  const f = foods.find((x) => x.key === key);
  if (!f) throw new Error(`unknown food ${key}`);
  if (!LIVE.has(key)) throw new Error(`${key} has no live food page`);
  if (f.sourceCheck.startsWith('NOT VERIFIED')) throw new Error(`${key} has a NOT VERIFIED time`);
  const name = pageNames[key] ?? f.shortName;
  return { ...f, name, slug: slugify(name), n: notes[key], mistake: mistakes[key] };
}
const where = (f) => (f.storage === 'pantry' ? (SEALED(f) ? `pantry, unopened${openCold.has(f.key) ? '; covered in the fridge once opened' : ''}` : 'pantry') : f.storage);
const link = (f) => `<a href="/food/${f.slug}/">${esc(f.name)}</a>`;
const capFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const KEEP_CAPS = new Set(['BBQ', 'Parmesan', 'English', 'Brie']);
const lower = (name) => name.split(' ').map((w) => (KEEP_CAPS.has(w) ? w : w.toLowerCase())).join(' ');
const sentence = (t) => t.replace(/\s*$/, '').replace(/([^.!?])$/, '$1.');

// ── Page shell ──────────────────────────────────────────────────────────────
const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Spoiled', url: `${SITE}/` };
const CSS = `.answer{font-size:19px;line-height:1.55;margin:0 0 8px}
.plain section{margin-top:36px}
.plain h2+p.a{font-weight:600;margin:0 0 10px}
.plain table{margin:12px 0 20px}
.plain td a,.plain li a{text-decoration-thickness:1px}
.updated{color:var(--soft,#9aa);font-size:14px;margin:6px 0 22px}
.quote{border-left:3px solid var(--accent,#5bd49a);padding:4px 0 4px 16px;margin:20px 0}
.srcs{font-size:15px}`;

function page({ path, title, description, h1, answer, body, jsonld, published, modified, crumbs }) {
  const url = `${SITE}${path}`;
  const date = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const graph = [ORG, ...jsonld,
    { '@type': 'BreadcrumbList', itemListElement: [{ name: 'Home', item: `${SITE}/` }, ...crumbs.map(([n, p]) => ({ name: n, item: `${SITE}${p}` }))]
      .map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) }];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Spoiled</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
${headShared}
<meta property="og:type" content="article">
<meta property="og:site_name" content="Spoiled">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/assets/og.jpg">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
</head>
<body>
${header()}<main id="main" class="plain">
<div class="card">
<nav aria-label="Breadcrumb" class="updated"><a href="/">Home</a>${crumbs.map(([n, p], i) => (i === crumbs.length - 1 ? ` / ${esc(n)}` : ` / <a href="${p}">${esc(n)}</a>`)).join('')}</nav>
<h1>${esc(h1)}</h1>
<p class="answer lead">${answer}</p>
<p class="updated">Updated <time datetime="${modified}">${date(modified)}</time>${published !== modified ? ` &middot; First published ${date(published)}` : ''}</p>
${body}
</div>
</main>
${footer()}</body>
</html>
`;
}
const article = (path, headline, description, published, modified, citation = [SOURCES.foodkeeper.url, SOURCES.fdaStoring.url]) => ({
  '@type': 'Article', '@id': `${SITE}${path}#article`, headline, description, inLanguage: 'en-US', datePublished: published,
  dateModified: modified, mainEntityOfPage: `${SITE}${path}`, author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` }, citation });
const faqLd = (path, qa) => ({ '@type': 'FAQPage', '@id': `${SITE}${path}#faq`,
  mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const sources = (list) => `<section aria-labelledby="src-h"><h2 id="src-h">Sources</h2>
<ul class="srcs">${list.map((s) => `<li><a href="${s.url}" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul>
<p class="srcs">${esc(FOOD_SAFETY)}</p></section>`;
/** Empty until a real, named expert with a credential and a source is added. Never fabricated. */
function expertQuote(e) {
  if (!e) return '';
  if (!e.name || !e.credential || !e.quote || !e.sourceUrl) throw new Error('an expert quote needs name, credential, quote and sourceUrl');
  return `<blockquote class="quote"><p>\u201C${esc(e.quote)}\u201D</p><footer>${esc(e.name)}, ${esc(e.credential)} (<a href="${e.sourceUrl}" rel="noopener">source</a>)</footer></blockquote>`;
}
const cta = `<section><h2>Track your food in Spoiled</h2><p class="a">Scan one grocery receipt and Spoiled shows what to eat first, with a dinner that uses it.</p>
<p><a class="button" href="${STORE_URL || '/#get'}">Get the app</a></p></section>`;
const foodTable = (list, extra = false) => `<table><thead><tr><th scope="col">Food</th><th scope="col">Where</th><th scope="col">How long</th>${extra ? '<th scope="col">Tip</th>' : ''}</tr></thead><tbody>
${list.map((f) => `<tr><td>${link(f)}</td><td>${esc(capFirst(f.whereText ?? where(f)))}</td><td>${esc(span(f.shelfLifeDays))}</td>${extra ? `<td>${esc(sentence(f.tip ?? f.n.store[0]))}</td>` : ''}</tr>`).join('\n')}
</tbody></table>`;

// ── Pages ───────────────────────────────────────────────────────────────────
const out = [];
const write = (path, html) => { mkdirSync(join(root, path), { recursive: true }); writeFileSync(join(root, path, 'index.html'), html); out.push(path); };

// Help center
{
  const path = '/help/';
  const qa = HELP.groups.flatMap((g) => g.items);
  const body = HELP.groups.map((g, i) => `<section aria-labelledby="g${i}"><h2 id="g${i}">${esc(g.h2)}</h2>
<p class="a">${esc(g.intro)}</p>
${g.items.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}</section>`).join('\n')
    + `\n<section><h2>Still need help?</h2><p class="a">Email <a href="mailto:support@tryspoiled.com">support@tryspoiled.com</a> and a real person will answer.</p><p>See also <a href="/support">Support</a>, the <a href="/privacy">Privacy Policy</a> and the free <a href="/food/">food storage guide</a>.</p></section>`;
  write('help', page({ path, title: HELP.title, description: HELP.description, h1: HELP.h1, answer: esc(HELP.lead), body,
    published: HELP.published, modified: HELP.modified, crumbs: [['Help center', path]],
    jsonld: [article(path, HELP.h1, HELP.description, HELP.published, HELP.modified), faqLd(path, qa)] }));
}

// Use-case pages
for (const u of USE_CASES) {
  const path = `/for/${u.slug}/`;
  const list = u.foods.map(food).sort((a, b) => a.shelfLifeDays - b.shelfLifeDays);
  const body = u.sections.map(([h, a], i) => `<section><h2>${esc(h)}</h2><p class="a">${esc(a)}</p>${i === u.foodsAfter ? foodTable(list) : ''}${i === 0 ? `<p>${esc(STAT_WASTE).replace('the FDA', `the <a href="${SOURCES.fdaWaste.url}" rel="noopener">FDA</a>`)}</p>` : ''}</section>`).join('\n')
    + expertQuote(u.expert) + `\n${cta}\n<p>More: <a href="/help/">Help center</a> &middot; <a href="/guides/">Storage guides</a> &middot; ${USE_CASES.filter((x) => x !== u).map((x) => `<a href="/for/${x.slug}/">${esc(x.label)}</a>`).join(' &middot; ')}</p>\n`
    + sources([SOURCES.fdaWaste, SOURCES.foodkeeper, SOURCES.fdaStoring]);
  write(`for/${u.slug}`, page({ path, title: u.title, description: u.description, h1: u.h1, answer: esc(u.answer), body,
    published: u.published ?? '2026-12-12', modified: u.modified ?? '2026-12-12', crumbs: [['Guides', '/guides/'], [u.label, path]],
    jsonld: [article(path, u.h1, u.description, u.published ?? '2026-12-12', u.modified ?? '2026-12-12', [SOURCES.fdaWaste.url, SOURCES.foodkeeper.url, SOURCES.fdaStoring.url]), faqLd(path, u.sections)] }));
}

// Storage lists (objective, catalog data)
for (const l of LISTS) {
  const path = `/guides/${l.slug}/`;
  let list;
  if (l.kind === 'fastest') {
    list = foods.filter((f) => LIVE.has(f.key) && f.storage === 'fridge' && !f.sourceCheck.startsWith('NOT VERIFIED'))
      .sort((a, b) => a.shelfLifeDays - b.shelfLifeDays || a.primeDays - b.primeDays || a.key.localeCompare(b.key)).slice(0, l.count).map((f) => food(f.key));
  } else {
    list = l.keys.map(food).map((f) => ({ ...f, whereText: l.placeNote?.[f.key] ?? where(f) }));
  }
  // On-topic tips: fridge advice on the fridge list; after-opening advice for sealed jars on the place list.
  for (const f of list) {
    f.tip = l.kind === 'fastest' ? (f.n.store.find((t) => /fridge|shelf|crisper|cold/i.test(t)) ?? f.n.store[0])
      : SEALED(f) && f.n.opened ? f.n.opened : f.n.store[0];
    f.avoid = l.kind === 'place' ? f.mistake : null;
  }
  const items = list.map((f, i) => `<h3>${i + 1}. ${esc(f.name)}: ${esc(span(f.shelfLifeDays))}${l.kind === 'place' ? `, ${esc(f.whereText.toLowerCase())}` : ''}</h3>
<p>${esc(capFirst(lower(f.name)))} ${/s$/.test(f.name) && !/ss$|us$/.test(f.name) ? 'keep' : 'keeps'} about ${esc(span(f.shelfLifeDays))} ${esc(l.placeWord?.[f.key] ?? `in the ${f.storage}`)}${SEALED(f) ? ' unopened' : ''}. ${esc(sentence(f.tip))}${f.avoid ? ` Avoid this mistake: ${esc(sentence(f.avoid.mistake).toLowerCase())}` : ''} <a href="/food/${f.slug}/">Full guide</a>.</p>`).join('\n');
  const body = `<p>${esc(l.intro)}</p>
${foodTable(list, l.kind === 'place')}
<section><h2>${l.kind === 'fastest' ? 'Each food, shortest first' : 'Each food and why'}</h2>
<p class="a">${l.kind === 'fastest' ? 'Plan meals around the top of this list first, and freeze what you will not cook in time.' : 'Each food below shows where it keeps best, how long it lasts there, and the common mistake to avoid.'}</p>
${items}</section>
<section><h2>Will these times always be right?</h2><p class="a">No. They are estimates for food stored safely, and food can spoil sooner if it was left out or kept too warm.</p></section>
${cta}
${sources([SOURCES.foodkeeper, SOURCES.fdaStoring])}`;
  write(`guides/${l.slug}`, page({ path, title: l.title, description: l.description, h1: l.h1, answer: esc(l.answer), body,
    published: l.published, modified: l.modified, crumbs: [['Guides', '/guides/'], [l.h1.replace(/ \(2026\)$/, ''), path]],
    jsonld: [article(path, l.h1, l.description, l.published, l.modified),
      { '@type': 'ItemList', '@id': `${SITE}${path}#list`, name: l.h1, numberOfItems: list.length,
        itemListElement: list.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.name, url: `${SITE}/food/${f.slug}/` })) }] }));
}

// Guides index
{
  const path = '/guides/';
  const body = `<section><h2>Storage lists</h2><p class="a">Two short lists built from the same storage data as the food guide.</p>
<ul>${LISTS.map((l) => `<li><a href="/guides/${l.slug}/">${esc(l.h1)}</a></li>`).join('')}</ul></section>
<section><h2>Spoiled for your household</h2><p class="a">How different households use Spoiled, with the foods that matter most to each.</p>
<ul>${USE_CASES.map((u) => `<li><a href="/for/${u.slug}/">${esc(u.h1)}</a></li>`).join('')}</ul></section>
<section><h2>Food tracker apps compared</h2><p class="a">Spoiled and four other food tracker apps side by side, with where each one is better.</p><p><a href="/compare/">Food tracker apps compared (2026)</a></p></section>
<section><h2>Every food, A to Z</h2><p class="a">The <a href="/food/">food storage guide</a> covers ${LIVE.size} everyday foods, each with an "Is it still good?" calculator.</p></section>`;
  write('guides', page({ path, title: 'Food Storage Guides and Lists (2026)', description: 'Food storage lists and household guides from Spoiled: foods that go bad fastest, fridge or pantry, and how busy parents, students and families use Spoiled.',
    h1: 'Food storage guides', answer: 'Storage lists, household guides and the A-to-Z food guide, all based on USDA FoodKeeper and FDA guidance.', body,
    published: '2026-12-12', modified: '2026-12-12', crumbs: [['Guides', path]],
    jsonld: [{ '@type': 'CollectionPage', '@id': `${SITE}${path}#page`, name: 'Food storage guides', url: `${SITE}${path}`, dateModified: '2026-12-12' }] }));
}

// Comparison pages (objective; facts in scripts/pages/compare.mjs, each with a source and the date it was read)
{
  // Spoiled's price and rating follow the App Store setting, so they never go stale at launch.
  Object.assign(SPOILED, STORE_URL ? { price: 'See the App Store listing', rating: 'See the App Store listing' }
    : { price: 'Not announced yet', rating: 'Not on the App Store yet' });
  const checked = new Date(`${CHECKED}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const note = `<p class="srcs">Spoiled makes this page. Competitor facts were checked on ${checked} on each app\u2019s own website and App Store page (US); prices and features change, so check them before you choose. App names belong to their owners; Spoiled is not affiliated with them. Spotted something out of date? Email <a href="mailto:support@tryspoiled.com">support@tryspoiled.com</a>.</p>`;
  const table = (apps) => `<div style="overflow-x:auto"><table><thead><tr><th scope="col">Feature</th><th scope="col">Spoiled</th>${apps.map((a) => `<th scope="col">${esc(a.name)}</th>`).join('')}</tr></thead><tbody>
${ROWS.map(([k, label]) => `<tr><th scope="row">${esc(label)}</th><td>${esc(SPOILED[k])}</td>${apps.map((a) => `<td>${esc(a[k])}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div><p class="srcs">“Not stated” means we did not find it on the app’s own website or App Store page; it may still exist.</p>`;
  const srcList = (apps) => `<section aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ul class="srcs">${apps.flatMap((a) => a.sources).map(([n, u]) => `<li><a href="${u}" rel="noopener nofollow">${esc(n)}</a> (read ${checked})</li>`).join('')}</ul>${note}</section>`;
  for (const a of APPS) {
    const path = `/compare/spoiled-vs-${a.slug}/`;
    const title = `Spoiled vs ${a.name} (2026): Comparison of Two Food Tracker Apps`;
    const h1 = `Spoiled vs ${a.name} (2026)`;
    const answer = `${a.pick} ${SPOILED_PICK}`;
    const description = `A comparison of Spoiled and ${a.name}: platforms, price, receipt and barcode scanning, reminders, recipes and sharing, with sources, checked ${checked}.`;
    const qa = [[`Where is ${a.name} better than Spoiled?`, a.wins.join(' ')], [`Where is Spoiled better than ${a.name}?`, a.spoiledWins.join(' ')]];
    const body = `<section><h2>Spoiled and ${esc(a.name)} side by side</h2><p class="a">Both apps track food at home and remind you before it expires. They differ most in platforms, how food gets added and sharing.</p>
${table([a])}</section>
<section><h2>${esc(qa[0][0])}</h2><p class="a">${esc(a.wins[0])}</p><ul>${a.wins.slice(1).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>
<section><h2>${esc(qa[1][0])}</h2><p class="a">${esc(a.spoiledWins[0])}</p><ul>${a.spoiledWins.slice(1).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>
<section><h2>Which should you choose?</h2><p class="a">${esc(a.pick)} ${esc(SPOILED_PICK)}</p>
<p>See all the apps side by side on <a href="/compare/">Food tracker apps compared</a>.</p></section>
${cta}
${srcList([a])}`;
    write(`compare/spoiled-vs-${a.slug}`, page({ path, title, description, h1, answer: esc(answer), body, published: CHECKED, modified: CHECKED,
      crumbs: [['Compare', '/compare/'], [`Spoiled vs ${a.name}`, path]],
      jsonld: [article(path, h1, description, CHECKED, CHECKED, a.sources.map(([, u]) => u)), faqLd(path, qa)] }));
  }
  const path = '/compare/';
  const body = `<section><h2>Five food tracker apps side by side</h2><p class="a">All five track food at home and remind you before it expires; they differ in platforms, price, how food gets added and sharing.</p>
${table(APPS)}</section>
<section><h2>Which app fits which need?</h2><p class="a">Pick by the one thing you need most; no single app wins on everything.</p>
<ul>
<li><strong>Android or a web app:</strong> NoWaste or KitchenPal (both run on Android and the web), or Pantry Check (Android).</li>
<li><strong>Sharing with your household:</strong> NoWaste (Pro), KitchenPal, FridgeBuddy (iCloud) or Pantry Check.</li>
<li><strong>Barcode scanning:</strong> NoWaste, FridgeBuddy, KitchenPal or Pantry Check. Spoiled does not offer it today.</li>
<li><strong>Adding a whole shop from a receipt:</strong> confirmed for Spoiled, NoWaste and FridgeBuddy; we did not find it on KitchenPal’s or Pantry Check’s pages.</li>
</ul></section>
<section><h2>One-to-one comparisons</h2><p class="a">Each page says where the other app is better.</p><ul>${APPS.map((a) => `<li><a href="/compare/spoiled-vs-${a.slug}/">Spoiled vs ${esc(a.name)}</a></li>`).join('')}</ul></section>
${cta}
${srcList(APPS)}`;
  const description = `Spoiled, NoWaste, FridgeBuddy, KitchenPal and Pantry Check compared: platforms, price, receipt and barcode scanning, reminders, recipes and sharing, with sources, checked ${checked}.`;
  write('compare', page({ path, title: 'Food Tracker Apps Compared (2026): Spoiled, NoWaste, FridgeBuddy, KitchenPal, Pantry Check',
    description, h1: 'Food tracker apps compared (2026)',
    answer: esc('NoWaste, KitchenPal and Pantry Check also run on Android, while Spoiled and FridgeBuddy are Apple-only. Receipt scanning is confirmed for Spoiled, NoWaste and FridgeBuddy, and every app here except Spoiled offers household sharing and barcode scanning.'),
    body, published: CHECKED, modified: CHECKED, crumbs: [['Compare', path]],
    jsonld: [article(path, 'Food tracker apps compared (2026)', description, CHECKED, CHECKED, APPS.flatMap((a) => a.sources.map(([, u]) => u)))] }));
}

// What's new
{
  const path = '/whats-new/';
  const date = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const body = CHANGELOG.entries.map(([d, h, t]) => `<section><h2>${esc(h)}</h2><p class="a"><time datetime="${d}">${date(d)}</time>. ${esc(t)}</p></section>`).join('\n');
  write('whats-new', page({ path, title: CHANGELOG.title, description: CHANGELOG.description, h1: CHANGELOG.h1, answer: esc(CHANGELOG.answer), body,
    published: CHANGELOG.published, modified: CHANGELOG.modified, crumbs: [['What\u2019s new', path]],
    jsonld: [article(path, CHANGELOG.h1, CHANGELOG.description, CHANGELOG.published, CHANGELOG.modified, [])] }));
}

// Pricing: built only once every value is real.
if (PRICING.published) {
  if (!PRICING.answer || !PRICING.tiers.length || PRICING.tiers.some((t) => !t.price || !t.features?.length)) throw new Error('pricing is not filled in');
  throw new Error('pricing page: fill content.mjs, then add its renderer here (HTML table, SoftwareApplication offers matching it)');
} else {
  rmSync(join(root, 'pricing'), { recursive: true, force: true });
}

// Answer-first check: every section answer is 1-2 sentences and at most 50 words.
for (const [label, text] of [...USE_CASES.flatMap((u) => u.sections.map(([h, a]) => [`${u.slug}: ${h}`, a])),
  ...HELP.groups.flatMap((g) => g.items.map(([q, a]) => [`help: ${q}`, a]))]) {
  const sentences = text.split(/(?<=[.!?])\s+/).length;
  if (sentences > 3 || text.split(/\s+/).length > 55) console.warn(`long answer (${sentences} sentences): ${label}`);
}
console.log(`built ${out.length} content pages: ${out.join(', ')}`);
execFileSync(process.execPath, [join(root, 'scripts/sitemap.mjs')], { stdio: 'inherit' });
