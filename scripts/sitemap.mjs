// Writes sitemap.xml from every .html page in the repo. Run: node scripts/sitemap.mjs
// Skips files starting with "_" (templates), 404.html, and pages with <meta name="robots" content="noindex">.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://tryspoiled.com';
const urls = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules' || name === 'scripts') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { walk(full); continue; }
    if (!name.endsWith('.html') || name.startsWith('_') || name === '404.html') continue;
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(full, 'utf8'))) continue;
    let path = '/' + relative(root, full).split('\\').join('/');
    path = path.replace(/index\.html$/, '').replace(/\.html$/, '');
    urls.push(SITE + path);
  }
}
walk(root);
urls.sort();
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
writeFileSync(join(root, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${urls.length} urls`);
