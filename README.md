# Spoiled website (tryspoiled.com)

Plain static site on GitHub Pages. No framework, no client-side scripts, no cookies, no analytics. The food pages are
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

One page per food in the app's catalog (292 today), built by a small Node script (Node 22.18+, no npm install).
Every page gives a direct answer, a fridge / freezer / pantry table, spoil signs, storage tips, freezing advice, recipes
from the app, related foods, FAQ, sources (USDA FoodKeeper, USDA FSIS, FDA) and a safety note. Each page carries
Article + FAQPage + BreadcrumbList JSON-LD, canonical, Open Graph and Twitter tags. No tracking, no third-party requests:
the Outfit font (`assets/fonts`, SIL OFL) and the 3D food icons (`assets/food`, see its `LICENSE.md`) are served from here.

| What | Where |
|---|---|
| App data snapshot (never edit by hand) | `food-data/catalog.json`, `food-data/recipes.json` |
| Plain-word notes per food: spoil signs, storage, freezing. **No numbers** | `food-data/notes/*.json` |
| Page name per food (H1, title, URL slug) | `food-data/page-names.json` |
| Site URL, App Store link, first publish date | `food-data/config.json` |
| Generator, page styles, checks | `scripts/build-food-pages.mjs`, `scripts/food.css`, `scripts/check-food-pages.mjs` |

Rules: every number on a page comes from the app catalog (`primeDays`, `shelfLifeDays`, `storage`). Where the catalog
has no number for a place, the page says "Varies". Notes never contain digits or spelled-out times; the check fails if
they do.

Update after the app's catalog changes:

```
node scripts/sync-food-data.mjs "<path to the app repo>"   # reads origin/main of the app, read only
node scripts/build-food-pages.mjs                          # writes food/, llms.txt, then runs scripts/sitemap.mjs
node scripts/check-food-pages.mjs                          # SEO tags, JSON-LD, links, notes rules
npx html-validate "food/**/*.html"                         # HTML validity
```

Add a new food: add it to the app catalog first, sync, then add its notes to any `food-data/notes/*.json` (the build
stops and names the food if notes are missing) and, if the app's short name is not what people search for, a page name
in `food-data/page-names.json`. When the App Store link exists, put it in `food-data/config.json` (`appStoreUrl`) and
rebuild: every page's "Coming soon to the App Store" button becomes a real link.

## Colours

`style.css` uses the app's two palettes (Pistachio for light, Night Fridge for dark): `src/theme/palettes.ts` in the app repo.

## Domain and DNS (owner's Cloudflare account)

Apex `A` records to GitHub Pages (185.199.108.153, .109.153, .110.153, .111.153) and `AAAA` records, `www` `CNAME` to
`yawnseef.github.io`, all DNS only (grey cloud). Email to `support@tryspoiled.com` is forwarded by Cloudflare Email Routing.
