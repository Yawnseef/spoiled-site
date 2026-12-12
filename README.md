# Spoiled website (tryspoiled.com)

Plain static site on GitHub Pages. No build step, no framework, no scripts, no cookies, no analytics.
Live at https://tryspoiled.com (custom domain, file `CNAME`). Every push to `main` goes live in about a minute.

| Page | Address | File |
|---|---|---|
| Home | `/` | `index.html` |
| Support | `/support` | `support.html` |
| Privacy Policy | `/privacy` | `privacy.html` |
| Terms of Use | `/terms` | `terms.html` |
| Food guides | `/food/` and `/food/<slug>` | `food/index.html`, `food/<slug>.html` |

GitHub Pages serves `privacy.html` at `/privacy` (no extension). Always link with the clean address, root-relative
(`/privacy`, `/food/eggs`), never `privacy.html`, and never a full domain in internal links.

## Rules for the legal pages

`privacy.html`, `terms.html` and `support.html` must match what the app does and the App Store privacy label. Do not edit
them without the owner. The app's `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL` point at them, so do not rename them.

## Adding food pages (`/food/`)

1. Copy `food/_template.html` for each page. Fill `{{TITLE}}`, `{{DESCRIPTION}}`, `{{SLUG}}`, `{{LEAD}}` and `{{BODY}}`.
   Save it as `food/<slug>.html` (lowercase, dashes, for example `food/cooked-chicken.html`). Files that start with
   `_` are templates: they are never listed in the sitemap.
2. Body markup: use `<h2>`, `<p>`, `<ul>`, and `<table>` (styles are in `style.css`). Do not add scripts, web fonts or
   images from other sites (the privacy policy says there is no tracking on this website).
3. Put the list of pages in `food/index.html` between the `FOOD-LIST-START` and `FOOD-LIST-END` comments, and delete
   the `<meta name="robots" content="noindex">` line there when the guides are ready to be found.
4. Run `node scripts/sitemap.mjs` (Node 18+). It rewrites `sitemap.xml` from every page that is not `noindex`.
   `robots.txt` already points to it.
5. Commit and push to `main`. About 300 pages is far below GitHub Pages' limits (1 GB, 100 GB a month).

A generator script is fine, as long as its output is the plain `food/*.html` files committed here (the host does not run
builds). Keep the header, footer and `/style.css` link identical to `food/_template.html`.

## Colours

`style.css` uses the app's two palettes (Pistachio for light, Night Fridge for dark): `src/theme/palettes.ts` in the app repo.

## Domain and DNS (owner's Cloudflare account)

Apex `A` records to GitHub Pages (185.199.108.153, .109.153, .110.153, .111.153) and `AAAA` records, `www` `CNAME` to
`yawnseef.github.io`, all DNS only (grey cloud). Email to `support@tryspoiled.com` is forwarded by Cloudflare Email Routing.
