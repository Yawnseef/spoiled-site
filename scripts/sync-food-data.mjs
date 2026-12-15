// Usage: node scripts/sync-food-data.mjs "<path to the app repo>" [git ref, default origin/main] [--pictures]
// Reads the app's food catalog, recipes and food pictures from a git ref (read only: it never changes the app repo)
// and writes food-data/catalog.json, food-data/recipes.json and assets/food/<name>.webp into this site repo.
// A picture is only written for a food the site has none for; --pictures writes every one again (see below).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [appRepo, ref = 'origin/main'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const allPictures = process.argv.includes('--pictures');
if (!appRepo) { console.error('usage: node scripts/sync-food-data.mjs <appRepo> [ref]'); process.exit(1); }

const show = (path, encoding = 'utf8') =>
  execFileSync('git', ['-C', appRepo, 'show', `${ref}:${path}`], { encoding, maxBuffer: 64 * 1024 * 1024 });
const commit = execFileSync('git', ['-C', appRepo, 'rev-parse', ref], { encoding: 'utf8' }).trim();
const commitDate = execFileSync('git', ['-C', appRepo, 'log', '-1', '--format=%cs', ref], { encoding: 'utf8' }).trim();

// Node 22.18+ strips TypeScript types, so the app's .ts sources load as they are.
const tmp = mkdtempSync(join(tmpdir(), 'spoiled-sync-'));
const files = ['src/domain/foodCatalog.ts', 'src/data/recipeLibrary.ts', 'src/data/seedRecipes.ts'];
for (const f of files) writeFileSync(join(tmp, f.split('/').pop()), show(f));
const load = (name) => import(pathToFileURL(join(tmp, name)).href);
const { FOOD_CATALOG } = await load('foodCatalog.ts');
const { RECIPE_LIBRARY } = await load('recipeLibrary.ts');
const { SEED_RECIPES } = await load('seedRecipes.ts');

// The catalog marks how far each 1.0 row was checked in a comment just above its `key:` line.
const src = show('src/domain/foodCatalog.ts');
const check = {};
const re = /\/\/\s*(checked:[^\n]*|NOT VERIFIED[^\n]*)\n\s*key: '([a-z0-9_]+)'/g;
for (const m of src.matchAll(re)) check[m[2]] = m[1].trim();

const catalog = FOOD_CATALOG.map((e) => ({
  key: e.key, family: e.family ?? null, name: e.name, shortName: e.shortName, sprite: e.sprite,
  category: e.category, storage: e.storage, primeDays: e.primeDays, shelfLifeDays: e.shelfLifeDays,
  variants: e.variants ?? [], keywords: e.keywords, rescueTip: e.rescueTip,
  sourceCheck: check[e.key] ?? 'core catalog (pre-1.0)',
}));
const recipes = [...SEED_RECIPES, ...RECIPE_LIBRARY];

mkdirSync(join(root, 'food-data'), { recursive: true });
writeFileSync(join(root, 'food-data/catalog.json'), JSON.stringify({ commit, commitDate, ref, foods: catalog }, null, 1));
writeFileSync(join(root, 'food-data/recipes.json'), JSON.stringify({ commit, ref, recipes }, null, 1));

// Each food's picture file keeps the name it has always had on the site (`art`), so no page or image address changes.
// The name is picked the way the app named its first icon set (src/components/food/foodArt.ts `foodArtKey`): the
// food's own override, then a file named after its key, then its sprite's, then the sprite's stand-in.
const listing = (dir) => { try { return new Set(execFileSync('git', ['-C', appRepo, 'ls-tree', '--name-only', `${ref}:${dir}`], { encoding: 'utf8' })
  .split(/\r?\n/).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, ''))); } catch { return new Set(); } };
const artFiles = listing('assets/food3d');
const artSrc = show('src/components/food/foodArt.ts');
const table = (name) => Object.fromEntries([...artSrc.slice(artSrc.indexOf(name)).split('};')[0]
  .matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
const CATALOG_ART = table('const CATALOG_ART'); const SPRITE_ART = table('const SPRITE_ART');
const artKey = (e) => CATALOG_ART[e.key] ?? (artFiles.has(e.key) ? e.key : artFiles.has(e.sprite) ? e.sprite : SPRITE_ART[e.sprite] ?? null);
for (const e of catalog) e.art = artKey(e);

// The picture itself is the app's realistic one (assets/foodreal), found the way the app finds it (`realArtKey`): the
// picture named after the food's sprite, then its key, then its art name. So `ground_beef.webp` here holds the app's
// `meat.webp`. The site's copies are saved smaller than the app's (assets/food/LICENSE.md says how) and each one's
// clear space under the food is in food-data/picture-feet.json, so a sync leaves the pictures it finds alone. A new
// food, or --pictures, gets the app's file as it is: save it smaller and add its foot before publishing.
const realFiles = listing('assets/foodreal');
if (!realFiles.size) console.warn(`no assets/foodreal at ${ref}: no pictures written`);
const realKey = (e) => [e.sprite, e.key, e.art].find((k) => k && realFiles.has(k)) ?? null;
mkdirSync(join(root, 'assets/food'), { recursive: true });
const written = []; const noPicture = []; const seen = new Set();
for (const e of catalog) {
  if (!e.art) { noPicture.push(e.key); continue; }
  if (seen.has(e.art)) continue;
  seen.add(e.art);
  const to = join(root, `assets/food/${e.art}.webp`); const from = realKey(e);
  if (!from) { if (!existsSync(to)) noPicture.push(e.key); continue; }
  if (allPictures || !existsSync(to)) { writeFileSync(to, show(`assets/foodreal/${from}.webp`, 'buffer')); written.push(e.art); }
}
if (noPicture.length) console.warn('no picture for', noPicture.join(', '));
if (written.length) console.warn(`wrote ${written.length} picture(s) at the app's size (save smaller, add to food-data/picture-feet.json): ${written.join(', ')}`);
writeFileSync(join(root, 'food-data/catalog.json'), JSON.stringify({ commit, commitDate, ref, foods: catalog }, null, 1));
rmSync(tmp, { recursive: true, force: true });
console.log(`synced ${catalog.length} foods, ${recipes.length} recipes, ${written.length} new pictures from ${ref} @ ${commit.slice(0, 7)}`);
