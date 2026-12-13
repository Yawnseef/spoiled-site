// Writes sitemap.xml from every .html page in the repo. Run: node scripts/sitemap.mjs
// Skips files starting with "_" (templates), 404.html, and pages with <meta name="robots" content="noindex">.
// lastmod is real: a food page's own content date (food-data/page-dates.json), the newest of those for /food/, and
// the last commit that touched the file for every other page (today if it has uncommitted changes).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://tryspoiled.com';
const urls = [];
const datesFile = join(root, 'food-data/page-dates.json');
const foodDates = existsSync(datesFile) ? JSON.parse(readFileSync(datesFile, 'utf8')) : {};
const newestFood = Object.values(foodDates).reduce((m, d) => (d.modified > m ? d.modified : m), '');
const today = new Date().toISOString().slice(0, 10);
const git = (...args) => { try { return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim(); } catch { return ''; } };
function lastmod(file, path) {
  const food = path.match(/^\/food\/([a-z0-9-]+)\/$/);
  if (food && foodDates[food[1]]) return foodDates[food[1]].modified;
  if (path === '/food/' && newestFood) return newestFood;
  const rel = relative(root, file).split('\\').join('/');
  if (git('status', '--porcelain', '--', rel)) return today;
  return git('log', '-1', '--format=%cs', '--', rel) || today;
}
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules' || name === 'scripts') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) { walk(full); continue; }
    if (!name.endsWith('.html') || name.startsWith('_') || name === '404.html') continue;
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(full, 'utf8'))) continue;
    let path = '/' + relative(root, full).split('\\').join('/');
    path = path.replace(/index\.html$/, '').replace(/\.html$/, '');
    urls.push([SITE + path, lastmod(full, path)]);
  }
}
walk(root);
urls.sort((a, b) => a[0].localeCompare(b[0]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`;
writeFileSync(join(root, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${urls.length} urls`);
