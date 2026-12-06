// The app in emulated phones (Google Chrome through playwright-core): node scripts/test-phone.mjs
// An iPhone (Safari iOS user agent, 390×844 and 375×667) and Android phones (Chrome Android user agent, 412×915 and the smallest
// supported screen, 360×640), touch only
// (no hover, no mouse, no keyboard): every main screen, the scoreboard turned to landscape and back, the install help each
// platform gets, safe-area insets (viewport-fit=cover, simulated notch and home bar), the app installed (standalone), the
// update flow and offline, and text not cut off with the phone's text size raised.
// It is an emulation: Chrome's engine with a phone's size, touch and user agent. docs/PHONE-CHECK.md lists what only a real phone can confirm.
//   node scripts/test-phone.mjs --live https://grojasv.github.io/padel-score/   the smoke check of a release, on the live site:
//       loads with no errors, the service worker controls the page with this version's cache, the kit is there.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = (await readFile(join(root, 'app.js'), 'utf8')).match(/const VERSION = '([^']+)'/)[1];
const KIT = (await readFile(join(root, 'kit/VERSION'), 'utf8')).trim();
const live = process.argv.includes('--live') ? process.argv[process.argv.indexOf('--live') + 1] : null;

// ---------- the phones ----------
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
// insets: the notch and the home bar in portrait; land: the same phone turned to landscape.
const PHONES = [
  { name: 'iPhone 390×844', ios: true, ua: IOS_UA, width: 390, height: 844, dpr: 3, insets: { top: 47, bottom: 34, left: 0, right: 0 }, land: { top: 0, bottom: 21, left: 47, right: 47 } },
  { name: 'iPhone 375×667', ios: true, ua: IOS_UA, width: 375, height: 667, dpr: 3, insets: { top: 20, bottom: 0, left: 0, right: 0 }, land: { top: 0, bottom: 0, left: 0, right: 0 } },
  { name: 'Android 412×915', ios: false, ua: ANDROID_UA, width: 412, height: 915, dpr: 2.625, insets: { top: 24, bottom: 16, left: 0, right: 0 }, land: { top: 0, bottom: 0, left: 24, right: 16 } },
  // The smallest supported screen (the skeleton's CONVENTIONS.md § 10): 360×640 upright, { width: 640, height: 360 } turned.
  { name: 'Android 360×640', ios: false, ua: ANDROID_UA, width: 360, height: 640, dpr: 3, insets: { top: 24, bottom: 0, left: 0, right: 0 }, land: { top: 0, bottom: 0, left: 24, right: 0 } },
];

// ---------- a server for the app; the update test raises `bump` to serve a newer sw.js, as a new release would ----------
let bump = 0, server = null, URL_ = live;
if (!live) {
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    try {
      let body = await readFile(join(root, path.endsWith('/') ? `${path}index.html` : path));
      if (bump && path === '/sw.js') body = body.toString().replace(/const CACHE = '([^']+)'/, `const CACHE = '$1-next${bump}'`);
      res.writeHead(200, { 'content-type': TYPES[extname(path)] || (path.endsWith('/') ? 'text/html' : 'application/octet-stream') }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  URL_ = `http://127.0.0.1:${server.address().port}/`;
}

const browser = await chromium.launch({ channel: 'chrome' });
let passed = 0, failed = 0;
const SETUP = { mode: 'doubles', deuce: 'golden', muted: true, voiceInput: false, timeLimit: 0, names: { red: ['Ana', 'Luis'], blue: ['Marta', 'Pau'] } };
const LOG = [{ at: Date.UTC(2026, 11, 1, 18), setup: SETUP, sets: [{ red: 6, blue: 4 }, { red: 3, blue: 6 }, { kind: 'stb', red: 1, blue: 0, tb: { red: 10, blue: 8 } }], games: { red: 0, blue: 0 }, winner: 'red', endedBy: 'score', minutes: 84, heard: [] }];

async function test(name, phone, { sw = false, standalone = false, player = true } = {}, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  const ctx = await browser.newContext({
    viewport: { width: phone.width, height: phone.height }, deviceScaleFactor: phone.dpr, isMobile: true, hasTouch: true, userAgent: phone.ua,
    locale: 'es-ES', serviceWorkers: sw ? 'allow' : 'block',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (player) await page.addInitScript(([s, l]) => { if (!localStorage.getItem('padel-score.setup')) { localStorage.setItem('padel-score.setup', JSON.stringify(s)); localStorage.setItem('padel-score.log', JSON.stringify(l)); } }, [SETUP, LOG]);
  if (standalone) {
    // Installed: iOS says navigator.standalone; Chrome matches (display-mode: standalone), which Chrome cannot emulate, so the
    // query answers as an installed app's would.
    await page.addInitScript((ios) => {
      if (ios) Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window);
      const on = { matches: true, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false };
      window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { ...on, media: q } : mm(q));
    }, phone.ios);
  }
  const cdp = await ctx.newCDPSession(page);
  const insets = (i) => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: i });
  await insets(phone.insets);
  const turn = async (landscape) => { // the phone turns: the viewport swaps and the insets move to the sides
    await page.setViewportSize(landscape ? { width: phone.height, height: phone.width } : { width: phone.width, height: phone.height });
    await insets(landscape ? phone.land : phone.insets);
    await page.waitForTimeout(250);
  };
  try {
    await fn(page, { ctx, turn });
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} · ${phone.name}\n  ${e.message.split('\n').slice(0, 6).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
const introGone = (page) => page.waitForFunction(() => !/intro/.test(document.documentElement.className), null, { timeout: 4000 });
const tapAt = async (page, sel, fy = 0.5) => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height * fy); };
// Nothing wider than the screen, no text cut by its own box, nothing under the notch or the home bar (when `safe`).
async function fits(page, selectors, where, { scrolls = true, safe = null } = {}) {
  // The phone's own width, not innerWidth: a mobile browser widens its layout viewport to fit a page that is too wide.
  const { width: W, height: H } = page.viewportSize();
  const bad = await page.evaluate(([sels, scrolls, safe, W, H]) => {
    const out = [];
    const root = document.documentElement;
    if (innerWidth > W + 1) out.push(`the layout is ${innerWidth}px wide, the phone ${W}px: the browser had to zoom out`);
    if (root.scrollWidth > W + 1) out.push(`page is ${root.scrollWidth}px wide, screen ${W}px`);
    for (const sel of sels) for (const e of document.querySelectorAll(sel)) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).clipPath === 'inset(50%)') continue; // hidden, or only to the eye
      const text = `${sel} «${e.textContent.trim().slice(0, 24)}»`;
      if (r.left < -1 || r.right > W + 1 || (!scrolls && (r.top < -1 || r.bottom > H + 1))) out.push(`${text} leaves the screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`);
      if (safe && (r.left < safe.left - 1 || r.right > W - safe.right + 1 || (!scrolls && (r.top < safe.top - 1 || r.bottom > H - safe.bottom + 1)))) out.push(`${text} is under the notch or the home bar`);
      const cs = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push(`${text} is cut (${e.scrollWidth}px in ${e.clientWidth}px)`);
    }
    return out;
  }, [selectors, scrolls, safe, W, H]);
  assert.deepEqual(bad, [], where);
}
// The phone's text size raised (Android "Font size", iOS larger text in Safari): every text grows by `k`, px sizes included.
const bigText = (page, k) => page.evaluate((k) => {
  const all = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg'));
  const base = all.map((e) => parseFloat(getComputedStyle(e).fontSize));
  all.forEach((e, i) => { e.style.fontSize = `${(base[i] * k).toFixed(1)}px`; });
}, k);
const ZOOM = Number(process.env.TEXT_ZOOM) || 1.6; // TEXT_ZOOM=2 node scripts/test-phone.mjs: try larger
const HUB = ['.btn', '.sec', '.brand', '.langs', '.bubble', '.sport button', '.history li', '.h-row', '.foot .ver', '.kit-install'];
const SETTINGS = ['.back', 'legend', 'label', '.help', '.seg span', '.btn', '.data-card h2', '.kit-bk-hint'];
const SETUPS = ['.back', 'legend', '#setupForm h2', '#setupForm h3', '.seg span', '.rules', '#setupForm .btn'];
const NEWS = ['.back', '.sec', '.news p', '.news small', '.news-more a', '.bubble'];
const BOARD = ['.h-points', '.h-games', '.h-name', '.m-clock', '.more', '.m-bubble'];

if (live) {
  // ---------- the live site: loads, no errors, the new worker in control, the kit there ----------
  for (const phone of [PHONES[0], PHONES[2]]) {
    await test('live smoke', phone, { sw: true, player: false }, async (page) => {
      const bad = [];
      page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(URL_)) bad.push(`${r.status()} ${r.url()}`); });
      await page.goto(`${URL_}?smoke=${Date.now()}`);
      await page.locator('.hero').waitFor({ timeout: 15000 });
      await page.waitForFunction((c) => navigator.serviceWorker.controller && caches.keys().then((k) => k.includes(c)), `padel-score-${VERSION}`, { timeout: 20000, polling: 300 });
      const info = await page.evaluate(() => ({ kit: window.Kit?.VERSION, modules: ['update', 'install', 'i18n', 'news', 'footer', 'backup', 'season', 'secrets', 'intro'].filter((m) => !window.Kit?.[m]), ver: document.querySelector('.kit-ver-name')?.textContent, season: document.documentElement.dataset.season || null }));
      assert.equal(info.kit, KIT, 'kit version');
      assert.deepEqual(info.modules, [], 'every kit module is there');
      assert.equal(info.ver, `Padel Score v${VERSION}`);
      await page.reload();
      await page.locator('.hero').waitFor();
      assert.deepEqual(bad, [], 'no console errors or failed requests');
      console.log(`  ${phone.name}: v${VERSION}, kit ${info.kit}, cache padel-score-${VERSION} in control, season ${info.season}`);
    });
  }
} else {
  for (const phone of PHONES) {
    // ---------- touch only: every main screen, the scoreboard turned to landscape and back, safe areas ----------
    await test('touch: hub, Ajustes, What\'s new, a match turned to landscape and back', phone, {}, async (page, { turn }) => {
      await page.goto(URL_);
      await page.locator('.hero').waitFor();
      await introGone(page);
      assert.deepEqual(await page.evaluate(() => [matchMedia('(hover: none)').matches, matchMedia('(pointer: coarse)').matches]), [true, true], 'a touch phone: no hover, coarse pointer');
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.top')).paddingTop), `${Math.max(12, phone.insets.top)}px`, 'the top bar clears the notch');
      assert.ok(parseFloat(await page.evaluate(() => getComputedStyle(document.querySelector('.foot')).paddingBottom)) >= phone.insets.bottom, 'the footer clears the home bar');
      await fits(page, HUB, 'hub');
      await tapAt(page, '[data-sport=pingpong]');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.sport), 'pingpong', 'a tap switches the sport');
      await tapAt(page, '[data-sport=padel]');
      await tapAt(page, '.langs [data-lang=ca]');
      assert.match(await page.locator('a[href="#/setup"]').first().innerText(), /Partit nou/);
      await tapAt(page, '.langs [data-lang=es]');

      await tapAt(page, 'a[href="#/settings"]');
      await page.locator('#settingsForm').waitFor();
      await page.locator('label:has(input[value=advantage])').tap();
      assert.match(await page.locator('#savedNote').innerText(), /Guardado/, 'a tap on a setting saves it');
      await fits(page, SETTINGS, 'Ajustes');
      await page.locator('.back').tap();
      await page.locator('.hero').waitFor();

      await page.locator('.kit-news-link').tap();
      await page.locator('.news li').first().waitFor();
      await fits(page, NEWS, 'What\'s new');
      await page.locator('a[href="#/changelog"]').tap();
      await page.locator('#clog h3').first().waitFor();
      await page.locator('.back').tap();
      await page.locator('.news li').first().waitFor();
      await page.locator('.back').tap();
      await page.locator('.hero').waitFor();

      // A match: set up upright, played in landscape, turned back.
      await page.locator('a[href="#/setup"]').first().tap();
      await page.locator('#setupForm').waitFor();
      await fits(page, SETUPS, 'new match');
      await page.locator('#setupForm button[type=submit]').tap();
      await page.locator('.board').waitFor();
      await page.waitForTimeout(700);
      await fits(page, BOARD, 'scoreboard upright', { scrolls: false });
      await turn(true);
      await fits(page, BOARD, 'scoreboard in landscape', { scrolls: false, safe: phone.land });
      for (const team of ['red', 'red', 'blue']) { await tapAt(page, `.half.h-${team}`, 0.6); await page.waitForTimeout(650); }
      const st = await page.evaluate(() => JSON.parse(localStorage.getItem('padel-score.current')).state.points);
      assert.deepEqual(st, { red: 2, blue: 1 }, 'taps on the halves score');
      await tapAt(page, '[data-act=undo]');
      await page.waitForTimeout(650);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('padel-score.current')).state.points), { red: 2, blue: 0 }, 'a tap on undo');
      await turn(false);
      await fits(page, BOARD, 'scoreboard turned back upright', { scrolls: false });
      await turn(true);
      page.once('dialog', (d) => d.accept()); // «¿Salir del partido?»
      await tapAt(page, '[data-act=menu]');
      await page.locator('[data-act=exit]').tap();
      await page.locator('.hero').waitFor();
      await turn(false);
      await page.locator('#continueBtn').waitFor();
      await fits(page, HUB, 'hub after the match');
    });

    // ---------- the install help each platform gets ----------
    await test('install: the help this phone gets', phone, {}, async (page) => {
      await page.goto(`${URL_}#/settings`);
      await page.locator('.kit-install').waitFor();
      await page.locator('.kit-install').tap();
      const help = await page.locator('.kit-install-help').innerText();
      if (phone.ios) assert.match(help, /En iPhone: Compartir y luego «Añadir a pantalla de inicio»/, 'iPhone: the Share menu steps');
      else {
        assert.match(help, /menú del navegador \(⋮\)/, 'Android without the prompt: the browser menu steps');
        // Chrome offers its own prompt: the button opens it.
        await page.evaluate(() => {
          const e = new Event('beforeinstallprompt', { cancelable: true });
          e.prompt = () => { window.__prompted = true; };
          e.userChoice = Promise.resolve({ outcome: 'accepted' });
          window.dispatchEvent(e);
        });
        await page.locator('.kit-install').tap();
        assert.equal(await page.evaluate(() => window.__prompted), true, 'the button opens Chrome\'s install prompt');
      }
      await fits(page, ['.kit-install', '.kit-install-help', '.foot .ver'], 'install help');
    });

    // ---------- installed (standalone): no install button, the app works ----------
    await test('standalone: installed, no install button, the app works', phone, { standalone: true }, async (page) => {
      await page.goto(URL_);
      await page.locator('.hero').waitFor();
      await introGone(page);
      assert.equal(await page.locator('.kit-install').count(), 0, 'no install button in the installed app');
      assert.match(await page.locator('.kit-ver-name').innerText(), new RegExp(`v${VERSION.replace(/\./g, '\\.')}`));
      await page.locator('a[href="#/setup"]').first().tap();
      await page.locator('#setupForm').waitFor();
    });

    // ---------- the phone's text size raised: nothing cut off ----------
    await test(`large text: hub, Ajustes, new match, What's new at ${Math.round(ZOOM * 100)} %`, phone, {}, async (page) => {
      for (const [hash, wait, sels] of [['#/', '.hero', HUB], ['#/settings', '#settingsForm', SETTINGS], ['#/setup', '#setupForm', SETUPS], ['#/news', '.news li', NEWS]]) {
        await page.goto(`${URL_}?page=${hash.slice(2) || 'hub'}${hash}`); // a fresh page each time, so the text grows once
        await page.locator(wait).first().waitFor();
        await introGone(page);
        await bigText(page, ZOOM);
        await fits(page, sels, `${hash} with text at ${Math.round(ZOOM * 100)} %`);
      }
    });
  }

  // ---------- the update flow and offline, with a real service worker, on each platform ----------
  for (const phone of [PHONES[0], PHONES[2]]) {
    await test('updates and offline', phone, { sw: true }, async (page, { ctx }) => {
      const cacheIs = (name) => page.waitForFunction((v) => navigator.serviceWorker.controller && caches.keys().then((k) => k.length === 1 && k[0] === v), name, { timeout: 10000, polling: 200 });
      bump = 0;
      await page.goto(URL_);
      await page.locator('.hero').waitFor();
      await cacheIs(`padel-score-${VERSION}`);
      await page.evaluate(() => { window.__same = 1; });
      bump = 1;
      const reloaded = page.waitForEvent('load', { timeout: 10000 });
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // back to the screen: it checks
      await reloaded;
      await page.locator('.hero').waitFor();
      assert.equal(await page.evaluate(() => window.__same), undefined, 'a new version reloads the hub once');
      await cacheIs(`padel-score-${VERSION}-next1`);
      await ctx.setOffline(true);
      await page.reload();
      await page.locator('.hero').waitFor();
      await page.locator('.kit-news-link').tap();
      await page.locator('.news li').first().waitFor();
      await page.locator('a[href="#/settings"]').count();
      await ctx.setOffline(false);
      bump = 0;
    });
  }
}

await browser.close();
server?.close();
console.log(`test-phone: ${passed} passed${failed ? `, ${failed} FAILED` : ''}${live ? ` (live ${live})` : ''}`);
if (failed) process.exit(1);
