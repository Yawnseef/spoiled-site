# Spoiled website (tryspoiled.com)

Plain static site on GitHub Pages. No framework, no cookies, no analytics. The only script is the food pages' small
"Is it still good?" calculator (`assets/js/food-calc.js`, vanilla JS, sends nothing anywhere). The food pages are
generated locally by a Node script and the output is committed (the host runs no build).
Live at https://tryspoiled.com (custom domain, file `CNAME`). Every push to `main` goes live in about a minute.

| Page | Address | File |
|---|---|---|
| Home | `/` | `index.html` |
| Support | `/support` | `support.html` |
| Privacy Policy | `/privacy` | `privacy.html` |
| Terms of Use | `/terms` | `terms.html` |
| Food guides | `/food/` and `/food/<slug>/` | `food/index.html`, `food/<slug>/index.html` (generated) |
| For AI search | `/llms.txt` | `llms.txt` (generated) |

GitHub Pages serves `privacy.html` at `/privacy` (no extension). Always link with the clean address, root-relative
(`/privacy`, `/food/eggs/`), never `privacy.html`, and never a full domain in internal links.

## Rules for the legal pages

`privacy.html`, `terms.html` and `support.html` must match what the app does and the App Store privacy label. Do not edit
them without the owner. The app's `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL` point at them, so do not rename them.

## Food storage guide (`/food/`): generated, do not edit by hand

One page per food, built by a small Node script (Node 22.18+, no npm install) from the app's catalog. Pages ship in
batches: `food-data/config.json` `"batch": "pilot"` builds the foods in `food-data/pilot.json` (batch 1: 70 high-waste
foods); `"all"` builds every catalog food (292 today).

Every page has: an H1 that is the search question, a direct answer in the first 50 words, the "Is it still good?"
calculator (pick when you got it, where it is, opened or not: get a date), a fridge / freezer / pantry table, spoil
signs, storage tips, one storage mistake to avoid, freezing advice, 2-3 rescue recipes from the app, related foods, FAQ,
sources (USDA FoodKeeper, USDA FSIS, FDA) and a safety note. JSON-LD: Article + FAQPage + BreadcrumbList (+ VideoObject
when a video exists), plus canonical, Open Graph and Twitter tags. No third-party requests: the Outfit font
(`assets/fonts`, SIL OFL) and the 3D food icons (`assets/food`, see its `LICENSE.md`) are served from here.

URLs are `/food/<slug>/` with the search phrase in the H1 and title ("How long does milk last in the fridge?"): short,
stable, one folder that later page types can nest under (`/food/milk/freeze/`), and Google weighs URL words very little.

| What | Where |
|---|---|
| App data snapshot (never edit by hand) | `food-data/catalog.json`, `food-data/recipes.json` |
| Plain-word notes per food: spoil signs, storage, freezing. **No numbers** | `food-data/notes/*.json` |
| One storage mistake per food. **No numbers** | `food-data/mistakes.json` |
| Page name per food (H1, title, URL slug) | `food-data/page-names.json` |
| Batch 1 food list, recipe stand-ins | `food-data/pilot.json` |
| Optional short video per food (self-hosted mp4; empty for now) | `food-data/videos.json` |
| Site URL, batch, App Store id, first publish date | `food-data/config.json` |
| Generator, page styles, calculator, checks | `scripts/build-food-pages.mjs`, `scripts/food.css`, `assets/js/food-calc.js`, `scripts/check-food-pages.mjs` |

Rules: every number on a page (and in the calculator) comes from the app catalog (`primeDays`, `shelfLifeDays`,
`storage`). Where the catalog has no number for a place, the page says "Varies" and the calculator gives words, not a
date. Notes and mistakes never contain digits or spelled-out times; the check fails if they do. In pilot mode the build
stops if a page lacks a storage mistake or 2 recipes.

Update after the app's catalog changes:

```
node scripts/sync-food-data.mjs "<path to the app repo>"   # reads origin/main of the app, read only
node scripts/build-food-pages.mjs                          # writes food/, llms.txt, then runs scripts/sitemap.mjs
node scripts/check-food-pages.mjs                          # SEO tags, JSON-LD, links, calculator, content rules
npx html-validate "food/**/*.html"                         # HTML validity
```

Add the next batch: add keys to `food-data/pilot.json` (or set `"batch": "all"`), and give each food a storage mistake
in `food-data/mistakes.json`. A new catalog food also needs notes in `food-data/notes/` and, if the app's short name is
not what people search for, a page name in `food-data/page-names.json`.

When the app is live: put its App Store id in `food-data/config.json` (`appStoreId`, digits only) and rebuild. That turns
on Safari's Smart App Banner (`apple-itunes-app`) on every page and makes every "Track it in Spoiled" button a store link.

Planned page types (not built yet; the generator's section functions `calcSection`, `rows`, `recipesFor`, `related`
are meant to be reused for them): "Can you freeze X?" and "fridge vs pantry" pages under `/food/<slug>/`, "What to make
with X" rescue-recipe pages, a web "Fridge Rescue" tool (pick 2-3 foods, get recipes), and Spanish pages under `/es/`.

## Colours

`style.css` uses the app's two palettes (Pistachio for light, Night Fridge for dark): `src/theme/palettes.ts` in the app repo.

## Domain and DNS (owner's Cloudflare account)

Apex `A` records to GitHub Pages (185.199.108.153, .109.153, .110.153, .111.153) and `AAAA` records, `www` `CNAME` to
`yawnseef.github.io`, all DNS only (grey cloud). Email to `support@tryspoiled.com` is forwarded by Cloudflare Email Routing.
