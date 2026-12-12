// Usage: node scripts/sync-food-data.mjs "<path to the app repo>" [git ref, default origin/main]
// Reads the app's food catalog, recipes and 3D food icons from a git ref (read only: it never changes the app repo)
// and writes food-data/catalog.json, food-data/recipes.json and assets/food/<icon>.webp into this site repo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [appRepo, ref = 'origin/main'] = process.argv.slice(2);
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

// Pick each food's 3D icon the way the app does (src/components/food/foodArt.ts): its own catalog override, then an
// icon named after its key, then its sprite's icon, then the sprite's stand-in.
const artFiles = new Set(execFileSync('git', ['-C', appRepo, 'ls-tree', '--name-only', `${ref}:assets/food3d`], { encoding: 'utf8' })
  .split(/\r?\n/).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, '')));
const artSrc = show('src/components/food/foodArt.ts');
const table = (name) => Object.fromEntries([...artSrc.slice(artSrc.indexOf(name)).split('};')[0]
  .matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
const CATALOG_ART = table('const CATALOG_ART'); const SPRITE_ART = table('const SPRITE_ART');
const artKey = (e) => CATALOG_ART[e.key] ?? (artFiles.has(e.key) ? e.key : artFiles.has(e.sprite) ? e.sprite : SPRITE_ART[e.sprite] ?? null);
for (const e of catalog) e.art = artKey(e);
mkdirSync(join(root, 'assets/food'), { recursive: true });
let copied = 0;
for (const a of new Set(catalog.map((e) => e.art).filter(Boolean))) {
  writeFileSync(join(root, `assets/food/${a}.webp`), show(`assets/food3d/${a}.webp`, 'buffer')); copied++;
}
const noArt = catalog.filter((e) => !e.art).map((e) => e.key);
if (noArt.length) console.warn('no icon for', noArt.join(', '));
writeFileSync(join(root, 'food-data/catalog.json'), JSON.stringify({ commit, commitDate, ref, foods: catalog }, null, 1));
writeFileSync(join(root, 'assets/food/LICENSE.md'), show('assets/food3d/LICENSE.md'));
rmSync(tmp, { recursive: true, force: true });
console.log(`synced ${catalog.length} foods, ${recipes.length} recipes, ${copied} icons from ${ref} @ ${commit.slice(0, 7)}`);
