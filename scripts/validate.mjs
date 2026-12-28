// Checks the lines, the version and the shell: node scripts/validate.mjs
// - data/lines.json: every key has ES, CA and EN pools of the same size, none empty, each line at most 12 words, with no emoji
// - one version in app.js, the newest CHANGELOG.md entry and the service worker's cache name (padel-score-<VERSION>)
// - every file in the service worker's SHELL exists, and every local file index.html loads is in SHELL
// - data/news.json (What's new): ids newest first, each version and date in CHANGELOG.md, ES, CA and EN text
// - index.html has the tags in the RV Labs conventions, icons/og.png is 1200 × 630, and the manifest is complete
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkIcons } from '../kit/tools/icons.mjs';
import { langProblems } from '../kit/tools/langs.mjs';
import { bubbleProblems } from '../kit/tools/bubble.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const ID = 'padel-score';
const errors = [];
const err = (m) => errors.push(m);

// ---------- spoken lines ----------
const lines = JSON.parse(read('data/lines.json'));
const KEYS = ['hello', 'start', 'game', 'set', 'setPoint', 'matchPoint', 'finish', 'draw', 'timeWarn', 'lastGame', 'paused', 'resumed', 'ppHello', 'ppGame', 'ppFinish', 'streak', 'secret'];
const LANGS = ['es', 'ca', 'en'];
for (const k of KEYS) if (!lines[k]) err(`missing key ${k}`);
for (const [k, pools] of Object.entries(lines)) {
  if (!KEYS.includes(k)) err(`unknown key ${k}`);
  for (const l of LANGS) {
    const pool = pools[l];
    if (!Array.isArray(pool) || !pool.length) { err(`${k}.${l} is empty`); continue; }
    if (pool.length !== pools.es.length) err(`${k}.${l} has ${pool.length} lines, es has ${pools.es.length}`);
    for (const line of pool) {
      if (line.split(/\s+/).length > 12) err(`${k}.${l} too long: ${line}`);
      if (/\p{Extended_Pictographic}/u.test(line)) err(`${k}.${l} has an emoji: ${line}`);
    }
  }
}

// ---------- one version: app.js VERSION, the newest CHANGELOG entry and the service worker cache name ----------
const app = read('app.js'), sw = read('sw.js'), html = read('index.html');
const version = app.match(/const VERSION = '([^']+)'/)?.[1];
const logTop = read('CHANGELOG.md').match(/^## \[([^\]]+)\]/m)?.[1];
const cache = sw.match(/const CACHE = '([^']+)'/)?.[1];
if (version !== logTop) err(`app.js VERSION ${version} != CHANGELOG ${logTop}`);
if (cache !== `${ID}-${version}`) err(`sw.js CACHE ${cache} != ${ID}-${version}`);

// ---------- the service worker's file list ----------
const shell = JSON.parse(`[${sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1].replace(/'/g, '"') || ''}]`);
if (!shell.length) err('sw.js: no SHELL list');
for (const f of shell) if (f !== './' && !existsSync(join(root, f))) err(`sw.js SHELL: ${f} does not exist`);
const loaded = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
for (const f of loaded) if (!shell.includes(f)) err(`index.html loads ${f}, which is not in sw.js SHELL`);
if (!shell.includes('data/lines.json')) err('data/lines.json is not in sw.js SHELL');

// ---------- index.html: browser-facing conventions ----------
const tag = (re, what) => { const m = html.match(re); if (!m) err(`index.html: no ${what}`); return m?.[1]; };
if (/(?:src|href)="\//.test(html)) err('index.html: an absolute path (/…): use relative paths, the app keeps working from any base');
tag(/<html lang="(es|ca|en)"/, '<html lang> set to the default language');
tag(/<html [^>]*data-sideways/, 'data-sideways on <html>: the scoreboard is played sideways on purpose');
tag(/name="viewport" content="[^"]*viewport-fit=cover/, 'viewport with viewport-fit=cover (safe areas)');
const title = tag(/<title>([^<]+)<\/title>/, '<title>');
tag(/<meta name="description" content="([^"]{20,})">/, 'meta description (one sentence)');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: light\)">/, 'light theme-color');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: dark\)">/, 'dark theme-color');
tag(/<link rel="icon" href="(icons\/icon\.svg)" type="image\/svg\+xml">/, 'SVG favicon icons/icon.svg');
tag(/<link rel="icon" href="(icons\/[\w-]+\.png)" type="image\/png"/, 'PNG favicon fallback');
tag(/<link rel="apple-touch-icon" href="([^"]+)">/, 'apple-touch-icon');
tag(/<link rel="manifest" href="(manifest\.webmanifest)">/, 'manifest link');
const ogUrl = tag(/<meta property="og:url" content="(https:\/\/[^"]+\/)">/, 'og:url');
const appJsonUrl = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).url; // the app's address (app.json url)
if (ogUrl && ogUrl !== appJsonUrl) err(`index.html: og:url ${ogUrl} != app.json url ${appJsonUrl}`);
tag(/<meta property="og:type" content="(website)">/, 'og:type website');
if (tag(/<meta property="og:title" content="([^"]+)">/, 'og:title') !== title) err('index.html: og:title must match <title>');
tag(/<meta property="og:description" content="([^"]+)">/, 'og:description');
const ogImage = tag(/<meta property="og:image" content="([^"]+)">/, 'og:image');
if (ogImage && !ogImage.startsWith(`${ogUrl}icons/og.png`)) err(`index.html: og:image must be ${ogUrl}icons/og.png (absolute)`);
tag(/<meta property="og:image:width" content="(1200)">/, 'og:image:width 1200');
tag(/<meta property="og:image:height" content="(630)">/, 'og:image:height 630');
tag(/<meta name="twitter:card" content="(summary_large_image)">/, 'twitter:card summary_large_image');
const png = (f) => { const b = readFileSync(join(root, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
if (!existsSync(join(root, 'icons/og.png'))) err('icons/og.png is missing');
else if (png('icons/og.png').join('x') !== '1200x630') err(`icons/og.png is ${png('icons/og.png').join('x')}, not 1200x630`);

// ---------- What's new (data/news.json, for players) ----------
const releases = [...read('CHANGELOG.md').matchAll(/^## \[([^\]]+)\] [-—] (\d{4}-\d{2}-\d{2})/gm)].map((m) => ({ v: m[1], date: m[2] }));
const news = JSON.parse(read('data/news.json'));
if (!Array.isArray(news) || !news.length) err('data/news.json: no entries');
news.forEach((n, i) => {
  const w = `news ${n.id}`;
  if (!Number.isInteger(n.id) || (i && n.id >= news[i - 1].id)) err(`${w}: ids must be whole numbers, newest (highest) first`);
  const rel = releases.find((r) => r.v === n.version);
  if (!rel) err(`${w}: version ${n.version} is not in CHANGELOG.md`);
  else if (rel.date !== n.date) err(`${w}: date ${n.date} != CHANGELOG.md ${rel.date}`);
  if (!n.emoji) err(`${w}: no emoji`);
  for (const l of LANGS) if (typeof n.text?.[l] !== 'string' || !n.text[l].trim()) err(`${w}: no ${l} text`);
});
for (const f of ['data/news.json', 'CHANGELOG.md']) if (!shell.includes(f)) err(`${f} is not in sw.js SHELL (What's new works offline)`);

// ---------- the language switch and the speech bubble (kit 1.5): the kit's, the app sets only their tokens ----------
// (The scoreboard's .m-bubble stays the app's own: no tail, and it clips at two lines.)
const ownOf = (ext) => readdirSync(root).filter((x) => x.endsWith(ext) && x !== 'sw.js').map(read).join('\n');
for (const m of langProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err(`language switch: ${m}`);
for (const m of bubbleProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err(`speech bubble: ${m}`);
if ((app.match(/<p class="bubble kit-bubble" data-tail="left">/g) || []).length !== 2) err('app.js: the hub\'s and What\'s new\'s bubbles must be the kit\'s: <p class="bubble kit-bubble" data-tail="left">');

// ---------- manifest ----------
const manifest = JSON.parse(read('manifest.webmanifest'));
for (const k of ['name', 'short_name', 'description', 'start_url', 'scope', 'display', 'background_color', 'theme_color']) if (!manifest[k]) err(`manifest: no ${k}`);
if (manifest.start_url !== './' || manifest.scope !== './') err('manifest: start_url and scope must be "./"');
for (const i of manifest.icons || []) if (!existsSync(join(root, i.src))) err(`manifest: ${i.src} does not exist`);
if (!(manifest.icons || []).some((i) => i.purpose === 'maskable')) err('manifest: no maskable icon');
for (const m of checkIcons(root)) err(m);

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s)`); process.exit(1); }
console.log(`validate: ok (version ${version} in app.js, CHANGELOG and sw.js; ${Object.keys(lines).length} line pools; ${news.length} news; ${shell.length} shell files)`);
