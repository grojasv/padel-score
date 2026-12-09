// Plays real matches in a real browser (Google Chrome through playwright-core): node scripts/test-browser.mjs
// Needs `npm install` once (dev tooling only) and Google Chrome. Real mouse taps (pointerdown and click, as a finger sends them), a fake speech
// recognizer for the voice path, and a check that nothing is cut off from the smallest supported screen up (360×640 and 640×360,
// the skeleton's CONVENTIONS.md § 10), with the browser's text size raised too.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// The update test raises `bump` to serve a newer sw.js (its cache name gets -next1, -next2…), as a new release would.
let bump = 0;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    let body = await readFile(join(root, path.endsWith('/') ? `${path}index.html` : path));
    if (bump && path === '/sw.js') body = body.toString().replace(/const CACHE = '([^']+)'/, `const CACHE = '$1-next${bump}'`);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || (path.endsWith('/') ? 'text/html' : 'application/octet-stream') }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/`;

// A recognizer the test can talk to: window.__say('rojo') is one final phrase.
const fakeSpeech = () => {
  class Fake {
    // Like Chrome, it ends by itself after a while (the app must start the next one).
    start() { this.results = []; window.__rec = this; setTimeout(() => this.onstart?.(), 10); this.e = setTimeout(() => this.onend?.(), 1200); }
    abort() { clearTimeout(this.e); setTimeout(() => this.onend?.(), 5); }
    stop() { this.abort(); }
  }
  window.SpeechRecognition = Fake; window.webkitSpeechRecognition = Fake;
  window.__say = (text) => {
    const r = window.__rec;
    r.results.push(Object.assign([{ transcript: text }], { isFinal: true }));
    r.onresult?.({ resultIndex: r.results.length - 1, results: r.results });
  };
};
const SETUP = { mode: 'singles', deuce: 'advantage', muted: true, voiceInput: true, timeLimit: 90, names: { red: ['', ''], blue: ['Maximiliano Fernández', ''] } }; // a long name: it must be cut, not push the layout

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
let passed = 0, failed = 0;
// text: the player's text size in per cent, set as the browser's default font size (what a phone's text-size setting does).
async function test(name, { width, height, dark = false, setup = {}, sw = false, text = 100 }, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return; // ONLY=backup node scripts/test-browser.mjs: just those
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', locale: 'es-ES', hasTouch: true, permissions: ['microphone'], serviceWorkers: sw ? 'allow' : 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(fakeSpeech);
  // Google Chrome on a desktop has a share sheet (bundled Chromium had none). Take it away, as on GitHub's Linux runner, so the
  // share card's sheet offers only Save (a test that wants the share sheet puts its own stub back).
  await page.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
  if (setup) await page.addInitScript((s) => { if (!localStorage.getItem('padel-score.setup')) localStorage.setItem('padel-score.setup', JSON.stringify(s)); }, { ...SETUP, ...setup }); // setup: null is a new player
  if (text !== 100) await (await ctx.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * text / 100), fixed: Math.round(13 * text / 100) } });
  try {
    await fn(page, ctx);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} (${width}×${height}${dark ? ' dark' : ''})\n  ${e.message.split('\n').slice(0, 6).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
const TAP_MS = 650; // the scoreboard ignores a second tap within 600 ms
const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('padel-score.current')));
// Waits until every animation that ends has ended (the skeleton's settle, kit 1.6.1): what is measured is measured at rest,
// not mid-jump. Endless ones (an idle sway) are left alone. A fixed wait is not enough on a slow runner.
async function settle(page) {
  await page.evaluate(async () => {
    const running = () => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity);
    for (let i = 0; i < 20; i++) {
      const r = running();
      if (!r.length) return;
      await Promise.all(r.map((a) => a.finished.catch(() => {})));
      await new Promise((ok) => requestAnimationFrame(ok));
    }
  });
}
async function tap(page, team) { // a real tap in the middle of that half
  const box = await page.locator(`.half.h-${team}`).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.6);
  await page.waitForTimeout(TAP_MS);
}
async function start(page) {
  await page.goto(`${URL_}#/setup`);
  await page.locator('#setupForm button[type=submit]').click();
  await page.locator('.board').waitFor();
  await page.waitForTimeout(TAP_MS);
}
// Nothing wider than the screen, and no scoreboard text cut by its own box or by the screen edge.
async function fits(page, selectors, where, { scrolls = false } = {}) {
  const bad = await page.evaluate(([sels, scrolls]) => {
    const out = [];
    const W = innerWidth, H = innerHeight, root = document.documentElement;
    if (root.scrollWidth > W + 1) out.push(`page is ${root.scrollWidth}px wide, screen ${W}px`);
    for (const sel of sels) for (const e of document.querySelectorAll(sel)) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(e).clipPath === 'inset(50%)') continue; // hidden at this size (or only to the eye)
      const text = `${sel} «${e.textContent.trim().slice(0, 20)}»`;
      if (r.left < -1 || r.right > W + 1 || (!scrolls && (r.top < -1 || r.bottom > H + 1))) out.push(`${text} leaves the screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`);
      if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && getComputedStyle(e).textOverflow !== 'ellipsis') out.push( // an ellipsis is a cut on purpose (a long name)
        `${text} is cut (${e.scrollWidth}px in ${e.clientWidth}px)`);
    }
    return out;
  }, [selectors, scrolls]);
  assert.deepEqual(bad, [], where);
}
// One screen: the element is inside the viewport with the page not scrolled.
async function onScreen(page, sel, where) {
  const r = await page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, scrolled: scrollY }; }, sel);
  const { width, height } = page.viewportSize();
  assert.ok(r.scrolled === 0 && r.top >= -1 && r.bottom <= height + 1 && r.left >= -1 && r.right <= width + 1, `${where}: ${sel} is on screen without scrolling (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} on ${width}×${height})`);
}
// Every piece of a half (name, server, number, games) stays inside its half, and none covers another.
async function halvesHold(page, where) {
  const bad = await page.evaluate(() => {
    const out = [];
    for (const half of document.querySelectorAll('.half')) {
      const hb = half.getBoundingClientRect(), parts = [...half.querySelectorAll('.h-name, .h-serve:not(.off), .h-points, .h-games')];
      for (const e of parts) { const r = e.getBoundingClientRect(); if (r.top < hb.top - 1 || r.bottom > hb.bottom + 1 || r.left < hb.left - 1 || r.right > hb.right + 1) out.push(`${e.className} leaves its half`); }
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i].getBoundingClientRect(), b = parts[j].getBoundingClientRect();
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`${parts[i].className} covers ${parts[j].className}`);
      }
    }
    return out;
  });
  assert.deepEqual(bad, [], where);
}
// A busy board: two sets in the table, 5-4 in the third, 40-15 and match point on the badge (the strip at its tallest).
async function busyBoard(page) {
  await page.evaluate(() => {
    const m = JSON.parse(localStorage.getItem('padel-score.current'));
    m.setup = { ...m.setup, sport: 'padel', superTiebreak: false }; // a full third set
    let s = Match.engine(m.setup).init(m.setup);
    const P = (t) => { s = Scoring.point(s, t).state; }, G = (t) => { for (let i = 0; i < 4; i++) P(t); };
    for (const t of 'RBRBRBRBRR') G(t === 'R' ? 'red' : 'blue'); // 6-4
    for (let i = 0; i < 6; i++) { G('red'); G('blue'); } // 6-6, a tie-break
    for (let i = 0; i < 5; i++) { P('red'); P('blue'); } P('blue'); P('blue'); // 6-7⁵
    for (let i = 0; i < 4; i++) { G('red'); G('blue'); } G('red'); // 5-4
    P('red'); P('red'); P('red'); P('blue'); // 40-15, match point
    m.state = s; localStorage.setItem('padel-score.current', JSON.stringify(m));
  });
  await page.reload();
  await page.locator('.m-overlay[data-act=unlock]').click();
  await page.locator('.m-overlay').waitFor({ state: 'detached' });
  await page.locator('.sets').waitFor();
  await page.waitForTimeout(TAP_MS);
}
const BOARD = ['.m-bubble', '.h-streak', '.h-points', '.h-games', '.h-name', '.m-clock', '.undo-big', '.more', '.mic'];
const SUMMARY = ['.s-title', '.s-team b', '.s-team small', '.s-label'];

// ---------- the scoreboard, landscape, both phone sizes, light and dark ----------
for (const [width, height] of [[640, 360], [844, 390]]) for (const dark of [false, true]) {
  await test('padel: a game, the summary, deuce, undo, reload', { width, height, dark }, async (page) => {
    await start(page);
    assert.equal(await page.locator('.fx-court path').count(), 5, 'the court is drawn at the start');
    await fits(page, BOARD, 'board at 0-0, clock 1:29:59');
    assert.match(await page.locator('.m-clock').textContent(), /^1:\d\d:\d\d$/, 'the 90 min clock shows hours');

    for (let i = 0; i < 3; i++) await tap(page, 'red');
    assert.equal(await page.locator('.half.h-red .r-old').getAttribute('data-v'), '30', 'the old number rolls out');
    assert.equal(await page.locator('.half.h-red .h-points').textContent(), '40', 'the text is only the new number');
    assert.equal((await page.locator('.half.h-red .h-streak').textContent()).trim(), '🔥3', '3 in a row: the flame');
    assert.equal(await page.locator('.half.h-blue .h-streak').count(), 0);
    await fits(page, BOARD, 'board at 40-0 with the flame');
    await tap(page, 'red'); // game to red
    assert.deepEqual((await state(page)).state.games, { red: 1, blue: 0 });
    assert.equal(await page.locator('.fx-confetti i').count(), 28, 'confetti for a game');
    await page.locator('.m-sum').waitFor({ timeout: 500 }); // the same tap must not close it
    await fits(page, SUMMARY, 'game summary');
    await page.waitForTimeout(1500);
    assert.ok(await page.locator('.m-sum').isVisible(), 'the summary stays until a tap');
    await page.locator('.m-sum').click();
    await page.locator('.m-sum').waitFor({ state: 'detached', timeout: 500 });

    for (const t of ['red', 'red', 'red', 'blue', 'blue', 'blue', 'red']) await tap(page, t); // 40-40, then AD red
    assert.equal(await page.locator('.half.h-red .h-points').textContent(), 'AD');
    await fits(page, BOARD, 'board at AD-40');

    await page.locator('[data-act=undo]').click();
    assert.equal(await page.locator('.half.h-red .h-points').textContent(), '40', 'undo takes AD back');
    assert.equal(await page.locator('.half.h-red .h-points.down .r-old').getAttribute('data-v'), 'AD', 'an undo rolls the other way');
    assert.equal(await page.locator('.half.h-red .h-streak').count(), 0, 'the undone point is out of the streak');
    assert.equal((await page.locator('.half.h-blue .h-streak').textContent()).trim(), '🔥3', 'green\'s 3 in a row are the last points again');

    const before = await state(page);
    await page.reload();
    await page.locator('.m-overlay[data-act=unlock]').click(); // back on the board: one tap to continue (sound and mic need a tap)
    await page.locator('.m-overlay').waitFor({ state: 'detached' });
    const after = await state(page);
    assert.deepEqual(after.state, before.state, 'a reload keeps the match');
    assert.equal(await page.locator('.half.h-blue .h-points').textContent(), '40');
  });
}

// ---------- the smallest supported screen and up (360×640, 640×360): every screen, light and dark ----------
const SIZES = [[360, 640], [390, 844], [412, 915], [640, 360], [844, 390]];
const SCREENS = ['.btn', '.sec', '.brand', '.langs', '.hero', '.bubble', '.foot .ver', 'fieldset', 'label', '.back', '.news li', '#clog h3'];
async function everyScreen(page) { // hub, setup, settings, What's new, changelog: nothing cut off, nothing sideways; the scoreboard: all on one screen
  for (const [hash, wait] of [['#/', '.hero'], ['#/setup', '#setupForm'], ['#/settings', '#settingsForm'], ['#/news', '.news li'], ['#/changelog', '#clog h3']]) {
    await page.goto(`${URL_}?p=${hash.slice(2) || 'hub'}${hash}`);
    await page.locator(wait).first().waitFor();
    await page.waitForFunction(() => !/intro/.test(document.documentElement.className), null, { timeout: 4000 });
    await fits(page, SCREENS, hash, { scrolls: true });
  }
  await start(page);
  await fits(page, BOARD, 'scoreboard at 0-0');
  await halvesHold(page, 'scoreboard at 0-0');
  await busyBoard(page);
  await fits(page, [...BOARD, '.sets', '.m-badge'], 'scoreboard with two sets and match point');
  await halvesHold(page, 'scoreboard with two sets and match point');
}
for (const [width, height] of SIZES) for (const dark of [false, true]) {
  await test('screens fit: hub, setup, settings, What\'s new, changelog, the scoreboard', { width, height, dark }, everyScreen);
}
await test('text at 130 % on the floor: screens fit', { width: 360, height: 640, text: 130 }, everyScreen);
await test('text at 160 % on 390×844: screens fit', { width: 390, height: 844, text: 160 }, everyScreen);
// One screen: upright at the floor the score and its buttons show without scrolling, from the first point to a match point;
// and propped sideways (640×360) it stays usable.
for (const [width, height] of [[360, 640], [640, 360]]) {
  await test('one screen: the scoreboard shows the score, undo and the menu without scrolling', { width, height }, async (page) => {
    await start(page);
    for (const sel of ['.h-red .h-points', '.h-blue .h-points', '.h-red .h-games', '.h-blue .h-games', '.undo-big', '.more', '.mic']) await onScreen(page, sel, 'at 0-0');
    await busyBoard(page);
    for (const sel of ['.h-red .h-points', '.h-blue .h-points', '.h-red .h-games', '.h-blue .h-games', '.undo-big', '.more', '.mic', '.sets', '.m-badge']) await onScreen(page, sel, 'at match point');
    const mic = await page.locator('.mic').boundingBox();
    assert.ok(mic.width >= 33 && mic.height >= 33, `the mic keeps its round 34 px button (${Math.round(mic.width)}×${Math.round(mic.height)})`);
    await tap(page, 'blue'); // a tap on a half still scores
    assert.deepEqual((await state(page)).state.points, { red: 3, blue: 2 });
    await page.locator('[data-act=undo]').click();
    assert.deepEqual((await state(page)).state.points, { red: 3, blue: 1 }, 'undo works');
    await page.locator('[data-act=menu]').click();
    await fits(page, ['.c-menu button'], 'the menu');
  });
}
// Outdoors, propped sideways and tapped from arm's length: every control on the scoreboard, its menu and the edit panel
// takes at least a 44 px tap; the badge keeps its words inside its box in Catalan (the longest); a seasonal hat is never
// hidden under the badge; upright, the edit panel fits the screen.
const SMALL_TAPS = () => [...document.querySelectorAll('.match button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.classList.contains('half') && (r.width < 44 || r.height < 44); })
  .map((e) => `${e.dataset.act || e.dataset.adj || e.textContent.trim().slice(0, 12)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
for (const [width, height] of [[640, 360], [844, 390], [360, 640]]) {
  await test('scoreboard: 44 px taps, the badge holds its words, the edit panel fits', { width, height }, async (page) => {
    await page.addInitScript(() => localStorage.setItem('padel-score.lang', '"ca"'));
    await start(page);
    // The mic off for this match: a listening mic saves its counts now and then, and could write over busyBoard's match.
    await page.locator('.mic').click();
    await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'off', null, { timeout: 3000 });
    await busyBoard(page);
    assert.deepEqual(await page.evaluate(SMALL_TAPS), [], 'board');
    const badge = await page.locator('.m-badge').evaluate((e) => ({ text: e.textContent, h: e.scrollHeight, box: e.clientHeight }));
    assert.equal(badge.text, 'Pilota de partit');
    assert.ok(badge.h <= badge.box + 1, `the badge's words stay in its box (${badge.h} px in ${badge.box} px)`);
    await page.locator('[data-act=menu]').click();
    await page.waitForTimeout(300); // the menu pops in (scaled a little at first)
    assert.deepEqual(await page.evaluate(SMALL_TAPS), [], 'menu');
    await fits(page, ['.c-menu', '.c-menu button'], 'the menu');
    await page.locator('.c-menu [data-act=edit]').click();
    assert.deepEqual(await page.evaluate(SMALL_TAPS), [], 'edit panel');
    await fits(page, ['.e-box', '.e-team', '.e-row button', '.e-servers .chip'], 'the edit panel');
    await page.locator('[data-act=close-edit]').click();
    for (const sel of ['.undo-big', '.more', '.mic']) await onScreen(page, sel, 'after the edit panel');
  });
}
for (const season of ['christmas', 'halloween', 'birthday']) {
  await test(`scoreboard sideways: the ${season} hat clears the badge`, { width: 640, height: 360, setup: { voiceInput: false } }, async (page) => { // no mic: see above
    await page.goto(`${URL_}?season=${season}#/setup`);
    await page.locator('#setupForm button[type=submit]').click();
    await page.locator('.board').waitFor();
    await busyBoard(page);
    await page.waitForFunction(() => document.querySelector('.centre .bolo-wrap svg[data-kit-costume]'), null, { timeout: 3000 });
    await settle(page); // the hat's jump (the costume's entrance): measured at rest
    const r = await page.evaluate(() => {
      const hat = [...document.querySelectorAll('.centre .bolo-wrap .kit-costume')].map((g) => g.getBoundingClientRect()).reduce((a, b) => (b.top < a.top ? b : a));
      return { hat: hat.top, badge: document.querySelector('.m-badge').getBoundingClientRect().bottom };
    });
    assert.ok(r.hat >= r.badge - 1, `the hat's top (${Math.round(r.hat)}) is below the badge (${Math.round(r.badge)})`);
    for (const sel of ['.undo-big', '.more', '.mic', '.m-badge']) await onScreen(page, sel, `with the ${season} hat`);
  });
}
await test('screen readers: one h1, headings in order, the language switch named in the language in use', { width: 390, height: 844 }, async (page) => {
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  for (const [lang, label] of [['es', 'Idioma'], ['ca', 'Idioma'], ['en', 'Language']]) {
    await page.locator(`.langs [data-lang=${lang}]`).click();
    for (const hash of ['#/', '#/setup', '#/settings', '#/news']) {
      await page.evaluate((h) => { location.hash = h; }, hash);
      await page.waitForTimeout(150);
      const h = await page.evaluate(() => [...document.querySelectorAll('h1, h2, h3')].filter((e) => e.getClientRects().length).map((e) => +e.tagName[1]));
      assert.equal(h[0], 1, `${hash}: the page starts with its h1`);
      assert.equal(h.filter((x) => x === 1).length, 1, `${hash}: one h1`);
      for (let i = 1; i < h.length; i++) assert.ok(h[i] <= h[i - 1] + 1, `${hash}: no heading level skipped (${h.join(' ')})`);
      assert.equal(await page.locator('.langs').getAttribute('aria-label'), label, `${lang}: the switch is called «${label}»`);
    }
  }
  assert.equal(await page.locator('.langs [data-lang=ca]').getAttribute('aria-label'), 'Català');
});
await test('voice picker: fits Ajustes at 160 % text on the smallest phone', { width: 360, height: 640, text: 160 }, async (page) => {
  // The phone lists one voice with the longest name a phone may have (Chrome on Linux has no voices at all).
  await page.addInitScript(() => {
    const v = { name: 'Microsoft Helena Online (Natural) - Spanish (Spain), a very long voice name', lang: 'es-ES', voiceURI: 'helena', localService: false, default: true };
    Object.defineProperty(speechSynthesis, 'getVoices', { value: () => [v], configurable: true });
  });
  await page.goto(`${URL_}#/settings`);
  await page.locator('#voicePick .kit-sp-pick').waitFor();
  await fits(page, ['#voicePick', '#voicePick .kit-sp-pick', '#voicePick .kit-sp-try', 'fieldset'], 'Ajustes → Voz', { scrolls: true });
});

// ---------- voice, the heard log and its numbers ----------
await test('voice: «rojo» and «verde» score, a tap is counted apart, the log shows the share', { width: 844, height: 390 }, async (page) => {
  await start(page);
  await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'listening', null, { timeout: 3000 });
  for (const w of ['rojo', 'punto verde', 'rojo']) { await page.evaluate((x) => window.__say(x), w); await page.waitForTimeout(100); }
  await page.evaluate(() => window.__say('qué calor hace')); // heard, not a command
  await tap(page, 'blue');
  let m = await state(page);
  assert.deepEqual(m.state.points, { red: 2, blue: 2 });
  assert.deepEqual(m.src, ['vr', 'vb', 'vr', 'tb']);
  await page.locator('[data-act=undo]').click(); // the undone tap leaves the count
  m = await state(page);
  assert.deepEqual(m.src, ['vr', 'vb', 'vr']);
  assert.ok(m.mic.starts >= 2, `mic restarts are counted (${m.mic.starts})`);
  assert.ok(m.mic.ms < Date.now() - m.startedAt, 'restart waits are not listening time');

  await page.locator('[data-act=menu]').click();
  await page.locator('[data-act=edit]').click();
  await page.locator('[data-act=heard]').click();
  const stats = await page.locator('.h-stats').innerText();
  assert.match(stats, /Rojo: 🎙 2 · 👆 0 · ⌚ 0 \(100% por voz\)/);
  assert.match(stats, /Verde: 🎙 1 · 👆 0 · ⌚ 0 \(100% por voz\)/);
  assert.match(stats, /Micro escuchando el \d+% del tiempo, \d+ arranques/);
  const log = await page.locator('.h-list').innerText();
  assert.match(log, /✅ «rojo» → Rojo/); assert.match(log, /✅ «punto verde» → Verde/); assert.match(log, /❔ «qué calor hace»/);
  await fits(page, ['.h-box'], 'heard log');
});

await test('keyword mic: opens once, ignores announcement audio, and scores after it', { width: 844, height: 390, setup: { voiceDetector: '2', muted: false } }, async (page) => {
  await page.goto(`${URL_}#/setup`);
  await page.locator('#setupForm').waitFor();
  await page.evaluate(() => {
    const clip = (hz) => Float32Array.from({ length: 6400 }, (_, i) => 0.02 * Math.sin(2 * Math.PI * hz * i / 16000));
    const template = (hz) => {
      let sample;
      const { push } = KeywordSignal.segmenter((value) => { sample = value; });
      const silence = new Float32Array(320);
      for (let i = 0; i < 12; i++) push(silence);
      const input = clip(hz);
      for (let i = 0; i < input.length; i += 320) push(input.slice(i, i + 320));
      for (let i = 0; i < 12; i++) push(silence);
      return Array(4).fill(sample); // existing training from the first release
    };
    localStorage.setItem('padel-score.keywords', JSON.stringify({ red: template(350), blue: template(1750) }));
    window.__keyword = { requests: 0, announcementFrames: 0 };
    const makeSegmenter = KeywordSignal.segmenter;
    KeywordSignal.segmenter = (onSample) => {
      const detector = makeSegmenter(onSample);
      return { ...detector, push(data) {
        if (window.__keyword.endAnnouncement) window.__keyword.announcementFrames++;
        detector.push(data);
      } };
    };
    Kit.speech.say = (_, { onEnd }) => {
      window.__keyword.endAnnouncement = onEnd;
      return Promise.resolve('recorded');
    };
    navigator.mediaDevices.getUserMedia = async () => {
      window.__keyword.requests++;
      const context = Match.audio();
      const microphone = context.createMediaStreamDestination();
      window.__keyword.play = (hz) => {
        const samples = clip(hz);
        const buffer = context.createBuffer(1, samples.length, 16000);
        buffer.copyToChannel(samples, 0);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(microphone);
        source.start();
      };
      return microphone.stream;
    };
  });
  await page.locator('#setupForm button[type=submit]').click();
  await page.waitForFunction(() => window.__keyword.endAnnouncement && window.__keyword.play);
  await page.evaluate(() => window.__keyword.play(350));
  await page.waitForTimeout(650);
  assert.equal(await page.evaluate(() => window.__keyword.announcementFrames), 0);
  assert.equal((await state(page)).stack.length, 0);
  await page.evaluate(() => {
    const end = window.__keyword.endAnnouncement;
    delete window.__keyword.endAnnouncement;
    end();
  });
  await page.locator('.mic[data-state=listening]').waitFor();
  await page.evaluate(() => window.__keyword.play(1750));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('padel-score.current')).src?.join() === 'vb');
  assert.equal(await page.evaluate(() => window.__keyword.requests), 1);
});

await test('voice out: Bolo\'s lines play as recorded clips, sentence by sentence; a command while he talks is dropped', { width: 844, height: 390, setup: { muted: false } }, async (page) => {
  // The phone's voice is faked (it must stay quiet: every line Bolo says here is recorded) and each clip is half a second of
  // silence, so the test makes no noise and Bolo talks long enough to drop a command.
  const wav = (sec) => { const n = Math.round(8000 * sec), b = Buffer.alloc(44 + n, 128); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b; };
  await page.route('**/speech/es/*', (r) => r.fulfill({ body: wav(0.5), contentType: 'audio/wav' }));
  await page.addInitScript(() => {
    window.__said = []; window.__played = 0;
    const fake = { speaking: false, getVoices: () => [], cancel() {}, addEventListener() {}, speak(u) { if (u.text.trim()) window.__said.push(u.text); setTimeout(() => u.onend?.(), 50); } };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { if (this.src.startsWith('blob:')) window.__played++; return play.call(this); };
  });
  await start(page);
  await page.waitForFunction(() => window.__played >= 2, null, { timeout: 4000 }); // «Saca Rojo.» and a start line: two clips in a row
  assert.ok(await page.evaluate(() => document.querySelector('.bolo-wrap').classList.contains('talking')), 'Bolo talks');
  assert.notEqual(await page.locator('.mic').getAttribute('data-state'), 'listening', 'the mic is held while he talks (anti-echo)');
  // A word heard by a recognizer still running just as he starts is dropped, never scored.
  await page.evaluate(() => { if (window.__rec && window.__rec.onresult) window.__say('rojo'); });
  assert.deepEqual((await state(page)).state.points, { red: 0, blue: 0 });
  await page.waitForFunction(() => !document.querySelector('.bolo-wrap').classList.contains('talking'), null, { timeout: 5000 });
  await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'listening', null, { timeout: 4000 }); // the mic comes back after him
  const before = await page.evaluate(() => window.__played);
  await page.evaluate(() => window.__say('rojo'));
  await page.waitForFunction((n) => window.__played > n, before, { timeout: 3000 });
  assert.deepEqual((await state(page)).state.points, { red: 1, blue: 0 });
  assert.deepEqual(await page.evaluate(() => window.__said), [], 'every line was a recording: the phone\'s voice never spoke');
});

// ---------- a whole match (ping pong to 6), then the hub and its history, portrait, light and dark ----------
for (const [width, height] of [[360, 640], [390, 844]]) for (const dark of [false, true]) {
  await test('ping pong to 6: finish, history row with the voice share, hub fits', { width, height, dark, setup: { sport: 'pingpong', ppMode: 'singles', ppBestOf: 6 } }, async (page) => {
    await page.goto(URL_);
    await page.locator('.hero').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains('intro')), 'the intro plays when the app opens');
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
    await fits(page, ['.btn', '.sec', '.brand', '.langs', '.hero', '.bubble'], 'hub, no history', { scrolls: true });
    await start(page);
    await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'listening', null, { timeout: 3000 });
    for (let i = 0; i < 2; i++) { await page.evaluate(() => window.__say('rojo')); await page.waitForTimeout(1600); } // the same word twice within 1.5 s counts once
    await tap(page, 'red'); // 3-0: change of ends
    await page.locator('.m-sum').waitFor();
    await fits(page, SUMMARY, 'change of ends');
    await page.waitForTimeout(900); // a tap in the first 800 ms does not close it
    await page.locator('.m-sum').click();
    await page.waitForTimeout(TAP_MS);
    for (let i = 0; i < 3; i++) await tap(page, 'red');
    await page.locator('.m-finish').waitFor();
    await fits(page, ['.m-finish h2', '.m-finish .btn'], 'finish panel');
    assert.equal(await page.locator('.fx-confetti i').count(), 140, 'confetti for the match');
    await page.locator('.m-finish [data-act=share]').click(); // the kit's preview sheet: no share sheet in this browser, so Save
    await page.locator('.kit-sh-img').waitFor();
    assert.equal(await page.locator('.kit-sh-share').count(), 0, 'no Share button where the browser cannot share');
    await page.locator('.kit-sh-img').evaluate((img) => img.decode());
    await page.waitForTimeout(400); // the sheet slides in
    await fits(page, ['.kit-sheet', '.kit-sh-hint', '.kit-sh-img', '.kit-sh-save'], 'share sheet on the finish screen');
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
    assert.equal(file.suggestedFilename(), 'padel-score-share.png');
    const png = await readFile(await file.path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350], 'the card is a real 1080×1350 image');
    assert.ok(png.length > 20000, 'not blank');
    await page.keyboard.press('Escape');
    await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
    await page.goto(`${URL_}#/`);
    const row = page.locator('.history li').first();
    await row.waitFor();
    assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('intro'))), 'the intro plays once per app open');
    assert.equal(await row.getAttribute('class'), 'w-red', 'the winner\'s colour is on the card');
    assert.equal((await row.locator('.h-row.won .h-sets').innerText()).trim(), '6');
    assert.equal((await row.locator('.h-row:not(.won) .h-sets').innerText()).trim(), '0');
    assert.match(await row.locator('.h-voice').innerText(), /🎙 33% · –/, '2 of red\'s 6 points by voice');
    await fits(page, ['.history li', '.h-row', '.h-voice', '.h-heard', '.h-share', '.btn', '.brand', '.langs'], 'hub with history', { scrolls: true });
    await row.locator('.h-share').click(); // the same card from the history
    await page.locator('.kit-sh-img').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
    await row.locator('.h-heard').click();
    assert.match(await page.locator('.heard-modal .h-stats').innerText(), /Rojo: 🎙 2 · 👆 4 · ⌚ 0 \(33% por voz\)/);
    await fits(page, ['.heard-modal .h-box'], 'heard log from the history');
  });
}

// ---------- intro: a tap skips it, a reload does not replay it, ?intro forces it, reduce motion turns it off ----------
await test('intro: skip, no replay, ?intro, reduced motion; RV Labs link in the footer', { width: 390, height: 844 }, async (page) => {
  const playing = () => page.evaluate(() => document.documentElement.classList.contains('intro'));
  // Every frame until the intro starts: the header and the hub must stay hidden (no flash before the intro).
  await page.addInitScript(() => {
    const frames = window.__frames = [];
    const look = () => {
      const root = document.documentElement, top = document.querySelector('.top');
      frames.push({ intro: root.classList.contains('intro'), wait: root.classList.contains('kit-intro'), parsed: !!top, shown: !!top && getComputedStyle(top).visibility !== 'hidden' });
      if (!root.classList.contains('intro') && frames.length < 300) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  assert.ok(await playing(), 'the intro plays when the app opens');
  const frames = await page.evaluate(() => window.__frames);
  const early = frames.filter((f) => !f.intro);
  assert.ok(early.some((f) => f.parsed && f.wait), `the app was drawn and hidden while it waited for the intro (${JSON.stringify(frames.slice(0, 3))})`);
  assert.deepEqual(early.filter((f) => f.shown), [], 'no frame shows the header before the intro starts');
  assert.ok(frames.at(-1).intro, 'the intro started');
  await page.mouse.click(8, 830); // an empty corner
  assert.ok(!(await playing()), 'a tap skips the intro');
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.ok(!(await playing()), 'a reload in the same session does not replay it');
  await page.goto(`${URL_}?intro`);
  await page.locator('.hero').waitFor();
  assert.ok(await playing(), '?intro forces the intro');
  await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
  await page.locator('a[href="#/setup"]').click();
  await page.locator('#setupForm').waitFor(); // the hub works after the intro
  const link = page.locator('.foot .ver a.lab, .foot .ver a[href="https://rvlabs.app/"]');
  assert.equal(await link.getAttribute('href'), 'https://rvlabs.app/');
  assert.equal((await link.innerText()).trim(), 'RV Labs');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${URL_}?intro#/`);
  await page.locator('.hero').waitFor();
  assert.ok(!(await playing()), 'no intro with reduced motion, even with ?intro');
});

await test('intro: the app shows after 3.5 s even if Bolo\'s lines never come; never on a deep link', { width: 390, height: 844 }, async (page) => {
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route('**/data/lines.json', async (route) => { await held; await route.continue(); });
  await page.goto(URL_);
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.top').evaluate((e) => getComputedStyle(e).visibility), 'hidden', 'hidden while it waits for the intro');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.top')).visibility === 'visible', null, { timeout: 3500 });
  release();
  await page.locator('.hero').waitFor();
  assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('intro'))), 'too late for the intro: the hub just shows');
  await page.evaluate(() => sessionStorage.clear()); // a new app open
  await page.goto(`${URL_}?open=2#/news`); // a real page load, straight into What's new
  await page.locator('.news li').first().waitFor();
  assert.ok(!(await page.evaluate(() => /intro/.test(document.documentElement.className))), 'no intro on What\'s new');
});

// ---------- What's new and the changelog, from the footer ----------
await test('What\'s new: the footer leads to it, a dot for news not seen, the changelog below it', { width: 390, height: 844 }, async (page) => {
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
  const news = JSON.parse(await readFile(join(root, 'data/news.json'), 'utf8'));
  const VERSION = (await readFile(join(root, 'app.js'), 'utf8')).match(/const VERSION = '([^']+)'/)[1];
  const ver = page.locator('.foot .ver a[href="#/news"]');
  assert.equal((await ver.innerText()).trim(), 'Novedades');
  assert.equal((await page.locator('.foot .ver').innerText()).trim(), `Padel Score v${VERSION} · Novedades · RV Labs`, 'the footer line');
  assert.equal(await page.locator('.foot .kit-dot').count(), 1, 'a player from before this page (saved settings) sees the dot');
  await ver.click();
  await page.locator('.news li').first().waitFor();
  assert.equal(await page.locator('.news li').count(), news.length, 'every entry is listed');
  assert.match(await page.locator('.news li').first().innerText(), new RegExp(`v${news[0].version.replace(/\./g, '\\.')}`));
  assert.ok((await page.locator('.news li').first().innerText()).includes(news[0].text.es), 'Spanish text');
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'seen: the dot goes');
  assert.equal(await page.evaluate(() => localStorage.getItem('padel-score.newsSeen')), String(news[0].id));
  await page.locator('.langs button[data-lang=en]').click();
  assert.ok((await page.locator('.news li').first().innerText()).includes(news[0].text.en), 'English text after the switch');
  assert.match(await page.locator('.foot .ver').innerText(), /What’s new/);
  await page.locator('a[href="#/changelog"]').click();
  await page.locator('#clog h3').first().waitFor();
  assert.match(await page.locator('#clog h3').first().innerText(), new RegExp(VERSION.replace(/\./g, '\\.')), 'the changelog starts with this version');
  await page.locator('.back').click();
  await page.locator('.news li').first().waitFor();
  await page.locator('.back').click();
  await page.locator('.hero').waitFor();
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'still seen after a reload');
});
await test('What\'s new: a new player has nothing new', { width: 390, height: 844, setup: null }, async (page) => {
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'no dot on a first visit');
});
for (const [width, height] of [[360, 640], [375, 667], [390, 844]]) for (const dark of [false, true]) {
  await test('What\'s new and the changelog fit, ES, CA and EN', { width, height, dark }, async (page) => {
    for (const lang of ['es', 'ca', 'en']) {
      await page.goto(`${URL_}#/news`);
      await page.locator('.news li').first().waitFor();
      await page.locator(`.langs button[data-lang=${lang}]`).click();
      await fits(page, ['.back', '.news-hero', '.bubble', '.sec', '.news li', '.news p', '.news small', '.news-more a', '.foot .ver', '.brand', '.langs'], `What's new in ${lang}`, { scrolls: true });
      await page.locator('a[href="#/changelog"]').click();
      await page.locator('#clog h3').first().waitFor();
      await fits(page, ['#clog', '#clog h3', '#clog li', '.back'], `changelog in ${lang}`, { scrolls: true });
    }
  });
}

// ---------- the language switch, and the setup and settings screens, portrait ----------
for (const [width, height] of [[360, 640], [390, 844]]) {
  await test('languages: ES, CA, EN switch and stay; setup and settings open and fit', { width, height }, async (page) => {
    await page.goto(`${URL_}#/`);
    await page.locator('.hero').waitFor();
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
    const newMatch = page.locator('a[href="#/setup"]').first();
    assert.match(await newMatch.innerText(), /Nuevo partido/, 'Spanish by default (es-ES browser)');
    for (const [code, text] of [['ca', /Partit nou/], ['en', /New match/]]) {
      await page.locator(`.langs button[data-lang=${code}]`).click();
      assert.match(await newMatch.innerText(), text, `the hub is in ${code}`);
      assert.equal(await page.evaluate(() => document.documentElement.lang), code);
      assert.ok(await page.locator(`.langs button[data-lang=${code}].active`).count(), `${code} is marked active`);
    }
    await page.reload();
    await page.locator('.hero').waitFor();
    assert.match(await page.locator('a[href="#/setup"]').first().innerText(), /New match/, 'the language stays after a reload');
    await fits(page, ['.btn', '.sec', '.brand', '.langs', '.hero', '.bubble'], 'hub in English', { scrolls: true });
    await page.locator('a[href="#/setup"]').first().click();
    await page.locator('#setupForm').waitFor();
    await fits(page, ['#setupForm', '#setupForm .btn', '.back'], 'setup in English', { scrolls: true });
    await page.goto(`${URL_}#/settings`);
    await page.locator('.back').waitFor();
    await fits(page, ['.back', '.btn', 'fieldset', 'label'], 'settings in English', { scrolls: true });
  });
}

// ---------- the kit's extras: backup, costumes, secrets ----------
// A player with real data: settings with names, three matches in the history, a match in progress, Catalan, news seen.
const PLAYER = {
  'padel-score.setup': JSON.stringify({ ...SETUP, names: { red: ['Ana', 'Luis'], blue: ['Marta', 'Pau'] }, swapSides: true }),
  'padel-score.log': JSON.stringify([1, 2, 3].map((d) => ({ at: Date.UTC(2026, 10, d, 18), setup: { ...SETUP, mode: 'doubles' }, sets: [{ red: 6, blue: 4 }, { red: 6, blue: 3 }], games: { red: 0, blue: 0 }, winner: 'red', endedBy: 'score', minutes: 60 + d, heard: [] }))),
  'padel-score.current': JSON.stringify({ setup: { ...SETUP, mode: 'doubles' }, state: null, stack: [], startedAt: Date.UTC(2026, 11, 5, 18), pausedMs: 0, pausedAt: null, warned: [] }),
  'padel-score.lang': '"ca"',
  'padel-score.newsSeen': '6',
  'padel-score.lastVersion': 'old-plain-string', // a value saved as a plain string must come back byte for byte
};
await test('backup: export, wipe, import: everything is back; another app\'s file is refused', { width: 390, height: 844, setup: null }, async (page) => {
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  // A real match in progress, from the engine, so the import shows «a match in progress».
  const data = { ...PLAYER };
  data['padel-score.current'] = await page.evaluate((c) => { const m = JSON.parse(c); m.state = Match.engine(m.setup).init(m.setup); return JSON.stringify(m); }, PLAYER['padel-score.current']);
  await page.evaluate((d) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, data);
  await page.goto(`${URL_}#/settings`);
  await page.reload();
  await page.locator('#backupBox .kit-bk-export').waitFor();
  assert.match(await page.locator('.data-card h2').innerText(), /Les teves dades/i, 'the data card follows the language (Catalan)');
  const saving = page.waitForEvent('download');
  await page.locator('#backupBox .kit-bk-export').click();
  const file = await saving;
  assert.match(file.suggestedFilename(), /^padel-score-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(await readFile(await file.path(), 'utf8'));
  assert.equal(backup.app, 'padel-score');
  assert.equal(backup.prefix, 'padel-score');
  assert.deepEqual(Object.keys({ ...backup.data, ...backup.raw }).sort(), ['current', 'lang', 'lastVersion', 'log', 'newsSeen', 'setup']);
  assert.equal(backup.data.log.length, 3);
  assert.match(await page.locator('#backupBox .kit-bk-last').innerText(), /Última còpia/, 'the last copy date shows');

  // Wipe the phone, as a new phone would be, then import the file.
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${URL_}#/settings`);
  await page.reload();
  await page.locator('#backupBox input[type=file]').setInputFiles(await file.path());
  const facts = await page.locator('.kit-bk-facts').innerText();
  assert.match(facts, /3 partidos en el historial/);
  assert.match(facts, /Un partido a medias/);
  assert.match(facts, /Tus ajustes y nombres/);
  const reloaded = page.waitForEvent('load');
  await page.locator('.kit-bk-yes').click();
  await reloaded;
  const now = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('padel-score.') && k !== 'padel-score.backupAt').map((k) => [k, localStorage.getItem(k)])));
  assert.deepEqual(now, data, 'every key is back, byte for byte');
  await page.goto(URL_);
  await page.locator('#continueBtn').waitFor();
  assert.match(await page.locator('#continueBtn').innerText(), /Continua el partit/, 'the match in progress can be continued');
  assert.equal(await page.locator('.history li').count(), 3, 'the history is back');
  assert.match(await page.locator('a[href="#/setup"]').first().innerText(), /Partit nou/, 'the language is back');

  // Another app's copy is refused and changes nothing.
  const other = join(dirname(await file.path()), 'other.json');
  await (await import('node:fs/promises')).writeFile(other, JSON.stringify({ ...backup, app: 'gym-coach', data: { log: [] } }));
  await page.goto(`${URL_}#/settings`);
  await page.locator('#backupBox input[type=file]').setInputFiles(other);
  // The file is read asynchronously: wait for the message (a slow runner read it while still empty).
  await page.waitForFunction(() => /gym-coach/.test(document.querySelector('#backupBox .kit-bk-msg')?.innerText || ''), null, { timeout: 5000 }).catch(() => {});
  assert.match(await page.locator('#backupBox .kit-bk-msg').innerText(), /gym-coach/);
  assert.equal(await page.locator('.kit-bk-yes').count(), 0, 'no confirmation for another app\'s file');
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('padel-score.log'))).length, 3);
});

await test('Golden Point changes only Bolo’s hair and undo restores it', { width: 844, height: 390, setup: { deuce: 'golden', voiceInput: false } }, async (page) => {
  await start(page);
  const hair = page.locator('.centre .bolo-hair');
  for (const team of ['red', 'blue', 'red', 'blue', 'red']) await tap(page, team);
  assert.equal(await hair.getAttribute('class'), 'bolo-hair');
  await tap(page, 'blue');
  assert.equal(await hair.getAttribute('class'), 'bolo-hair gold');
  const art = await page.evaluate(() => {
    const render = (sport, gold) => {
      const box = document.createElement('div');
      box.innerHTML = Bolo.svg('happy', { gold, sport });
      const hair = box.querySelector('.bolo-hair');
      const shape = hair.innerHTML;
      hair.remove();
      return { shape, rest: box.innerHTML.replace(/bolo\d+-eyes/g, 'bolo-eyes') };
    };
    return ['padel', 'pingpong'].map((sport) => [render(sport, false), render(sport, true)]);
  });
  for (const [normal, golden] of art) {
    assert.notEqual(normal.shape, golden.shape, 'the hair changes shape and colour');
    assert.equal(normal.rest, golden.rest, 'the rest of Bolo keeps the same artwork');
  }
  await page.locator('[data-act=undo]').click();
  assert.equal(await hair.getAttribute('class'), 'bolo-hair');
});

// Sideways Bolo's bubble hid his lower half for six seconds: there it is hidden from view (he says the line aloud), but a
// screen reader still reads it. Upright it shows under the buttons.
for (const [width, height] of [[640, 360], [844, 390], [360, 640]]) {
  await test('scoreboard: Bolo\'s bubble only upright; sideways a screen reader still gets the line', { width, height, setup: { voiceInput: false } }, async (page) => {
    await start(page);
    await tap(page, 'red');
    const b = await page.locator('.m-bubble').evaluate((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, w: r.width, h: r.height, live: e.getAttribute('aria-live') }; });
    assert.ok(b.text.length > 3, `the bubble holds Bolo's line («${b.text}»)`);
    assert.equal(b.live, 'polite');
    if (width > height) assert.ok(b.w <= 1 && b.h <= 1, `sideways the bubble is not seen (${b.w}×${b.h})`);
    else assert.ok(b.w > 100 && b.h > 15, `upright the bubble shows (${b.w}×${b.h})`);
  });
}
// Dark mode only. On the page (the hub, What's new) Bolo wears the RV Labs family rim, a thin warm line round the whole of him
// (kit.css --kit-rim), and his hair has no edge of its own, so the two do not stack. On the scoreboard, where he stands on the red
// and green halves, he keeps the thin light edge round his dark hair and no rim. Light: no rim and no edge anywhere, except the
// finish panel: a dark scrim in both themes, so its Bolo wears the rim in both (on one element, no hair edge, no floor shadow).
// The party's raining Bolos fall over the page: the rim on dark (and no floor shadow in the drawing), nothing on light.
for (const dark of [false, true]) {
  await test(`Bolo's hair: a light edge in dark mode only; the family rim on the page (${dark ? 'dark' : 'light'})`, { width: 360, height: 640, dark, setup: { deuce: 'golden', voiceInput: false } }, async (page) => {
    await page.goto(URL_);
    await page.locator('#heroBolo .bolo-hair').waitFor();
    const filter = (sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).filter);
    const RIM = 'rgba(245, 231, 204, 0.78)';
    assert.equal(await filter('#heroBolo .bolo-hair'), 'none', 'the hub: the hair has no edge of its own');
    const rim = await filter('#heroBolo');
    if (dark) { assert.ok(rim.includes(RIM), `dark: the hub's Bolo wears the rim (${rim})`); assert.equal(rim.split('drop-shadow').length - 1, 4, 'the rim is four hard 1 px shadows'); }
    else assert.equal(rim, 'none', 'light: no rim');
    assert.equal(await page.locator('#heroBolo .bolo-shadow').evaluate((e) => getComputedStyle(e).opacity), dark ? '0' : '0.16', 'his floor shadow: as drawn on light, off under the rim (it would show as a pale slab)');
    await page.goto(`${URL_}#/news`);
    await page.locator('.news-hero .bolo-hair').waitFor();
    assert.equal(await filter('.news-hero .bolo-wrap'), rim, "What's new: the same as the hub");
    assert.equal(await filter('.news-hero .bolo-hair'), 'none', "What's new: the hair has no edge of its own");
    await page.goto(URL_);
    await page.locator('#heroBolo .bolo-hair').waitFor();
    for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
    await page.locator('.kit-party img').first().waitFor();
    assert.equal(await filter('.kit-party img:first-child'), rim, 'the party: the same as the hub');
    assert.equal(await filter('.kit-party'), 'none', 'the party: the rim is on each Bolo, not on the layer too');
    assert.equal(decodeURIComponent(await page.locator('.kit-party img').first().getAttribute('src')).includes('bolo-shadow'), !dark, 'the party: no floor shadow under the rim');
    await start(page);
    const board = await filter('.centre .bolo-hair');
    if (dark) assert.match(board, /drop-shadow\(rgba\(238, 243, 255/, 'dark: on the scoreboard the hair has its light edge');
    else assert.equal(board, 'none', 'light: the hair is untouched');
    assert.ok(!(await filter('.centre .bolo-wrap')).includes(RIM), 'the scoreboard: no rim, only his drop-shadow');
    for (const team of ['red', 'blue', 'red', 'blue', 'red', 'blue']) await tap(page, team);
    assert.equal(await page.locator('.centre .bolo-hair').getAttribute('class'), 'bolo-hair gold');
    assert.match(await filter('.centre .bolo-hair'), /255, 207, 36/, 'the golden hair keeps only its own glow');
    assert.ok(!(await filter('.centre .bolo-wrap')).includes(RIM), 'the scoreboard at Golden Point: still no rim');
    // The finish panel, in both themes. Stopped at 40-40 it is a draw: Bolo's hair is dark, the case the rim is for.
    page.once('dialog', (d) => d.accept());
    await page.locator('[data-act=menu]').click();
    await page.locator('[data-act=edit]').click();
    await page.locator('[data-act=stop]').click();
    await page.locator('.m-finish .bolo-hair').waitFor();
    const fin = await filter('.f-bolo');
    assert.ok(fin.includes(RIM), `the finish panel: Bolo wears the rim (${fin})`);
    assert.equal(fin.split('drop-shadow').length - 1, 4, 'the finish panel: the rim alone, four hard 1 px shadows');
    assert.equal(await page.locator('.m-finish .bolo-hair').getAttribute('class'), 'bolo-hair', 'a draw: dark hair');
    assert.equal(await filter('.m-finish .bolo-hair'), 'none', 'the finish panel: the hair has no edge of its own');
    assert.equal(await filter('.f-bolo svg'), 'none', 'the finish panel: the rim is on one element only');
    assert.equal(await filter('.m-finish'), 'none', 'the finish panel: nothing else is rimmed');
    assert.equal(await page.locator('.m-finish .bolo-shadow').evaluate((e) => getComputedStyle(e).opacity), '0', 'the finish panel: no floor shadow under the rim');
  });
}
// Catalan buttons say what they do in the imperative («Prova», «Canvia», «Desa»), never the infinitive («Provar»).
await test('Catalan: every button in the imperative', { width: 390, height: 844 }, async (page) => {
  const INF = /^[^\p{L}]*(\p{Lu}\p{L}*(ar|er|ir))\b/u, NOT_VERBS = ['Tercer', 'Súper', 'Star'];
  for (const file of ['app.js', 'match.js']) {
    for (const [, ca] of (await readFile(join(root, file), 'utf8')).matchAll(/ca: '([^']{1,40})'/g)) {
      const w = ca.match(INF)?.[1];
      assert.ok(!w || NOT_VERBS.includes(w), `${file}: «${ca}» starts with an infinitive`);
    }
  }
  await page.addInitScript(() => localStorage.setItem('padel-score.lang', '"ca"'));
  const seen = [];
  const check = async (where) => {
    const labels = await page.evaluate(() => [...document.querySelectorAll('button, .btn, a.rules b')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()).filter(Boolean));
    for (const l of labels) { const w = l.match(INF)?.[1]; seen.push(l); assert.ok(!w || NOT_VERBS.includes(w), `${where}: the button «${l}» starts with an infinitive`); }
  };
  for (const hash of ['#/', '#/setup', '#/settings']) { await page.goto(`${URL_}${hash}`); await page.waitForTimeout(300); await check(hash); }
  assert.ok(seen.some((l) => l.includes('Prova el micròfon')) && seen.some((l) => l.includes('Canvia')), `the labels were read (${seen.length})`);
  await start(page);
  await page.locator('[data-act=menu]').click();
  await check('the scoreboard menu');
});

await test('costumes: the season\'s hat on every Bolo (hub, scoreboard), sunglasses in summer, none with ?season=none', { width: 844, height: 390 }, async (page) => {
  await page.goto(`${URL_}?season=christmas#/`);
  await page.locator('#heroBolo .kit-costume-christmas').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.season), 'christmas');
  await page.locator('#heroBolo').click(); // Bolo is drawn again (cheer): he is dressed again
  await page.waitForTimeout(650); // his jump (0.55 s) is over: mid-squash the hat stretches up for a moment
  assert.equal(await page.locator('#heroBolo .kit-costume').count(), 1, 'dressed again after a redraw, once');
  // The hat has its room (--kit-hat-room-px on Bolo's holder): it never covers the sport switch, nor ‹ Volver on What's new.
  const under = async (above, hat) => {
    const [a, h] = [await page.locator(above).boundingBox(), await page.locator(hat).boundingBox()];
    assert.ok(h.y >= a.y + a.height - 1, `the hat (top ${Math.round(h.y)}) stays under ${above} (bottom ${Math.round(a.y + a.height)})`);
  };
  await under('.sport', '#heroBolo .kit-costume');
  await page.goto(`${URL_}?season=christmas#/news`);
  await page.locator('.news-hero .kit-costume-christmas').waitFor();
  await under('.back', '.news-hero .kit-costume');
  await page.goto(`${URL_}?season=christmas#/setup`);
  await page.locator('#setupForm button[type=submit]').click();
  await page.locator('.board').waitFor();
  await page.waitForTimeout(TAP_MS);
  await tap(page, 'red');
  assert.equal(await page.locator('.centre .bolo-wrap .kit-costume-christmas').count(), 1, 'Bolo on the scoreboard wears it, after every point');
  await fits(page, BOARD, 'board with the Santa hat');
  await page.goto(`${URL_}?season=summer#/`);
  await page.locator('#heroBolo .kit-costume-summer').waitFor();
  await page.goto(`${URL_}?season=none#/`);
  await page.locator('#heroBolo svg').waitFor();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.kit-costume').count(), 0, 'no costume with ?season=none');
});

await test('secrets: 5 taps on Bolo, the party (Konami, long press), never during a match', { width: 390, height: 844 }, async (page) => {
  const pool = JSON.parse(await readFile(join(root, 'data/lines.json'), 'utf8')).secret;
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
  const bolo = await page.locator('#heroBolo').boundingBox();
  const poke = () => page.mouse.click(bolo.x + bolo.width / 2, bolo.y + bolo.height * 0.6); // quick taps, as a finger does
  for (let i = 0; i < 4; i++) await poke();
  assert.ok(!pool.es.includes(await page.locator('.hero .bubble').innerText()), '4 taps: only Bolo\'s usual lines');
  assert.ok(await page.locator('#heroBolo.bounce').count(), 'each tap still makes him jump');
  await poke();
  await page.waitForFunction((p) => p.includes(document.querySelector('.hero .bubble').textContent), pool.es, { timeout: 1000 });
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
  await page.locator('.kit-party img').first().waitFor({ timeout: 1000 });
  assert.equal(await page.locator('.kit-party').evaluate((e) => getComputedStyle(e).pointerEvents), 'none', 'the party never takes a tap');
  await page.locator('.kit-party').waitFor({ state: 'detached', timeout: 8000 });
  const ver = await page.locator('.kit-ver-name').boundingBox(); // a long press on the version, as a finger does
  await page.mouse.move(ver.x + 10, ver.y + 5); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
  await page.locator('.kit-party').waitFor({ timeout: 1000 });
  await page.locator('.kit-party').waitFor({ state: 'detached', timeout: 8000 });

  // During a match nothing fires: the scoreboard is busy.
  await start(page);
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.kit-party').count(), 0, 'no party during a match');
  assert.equal(await page.evaluate(() => Kit.secrets.party()), false, 'not even by code');
});

// ---------- kit 1.3: Bolo's jingle and the moments (kit/sound.js) ----------
// Counts what Web Audio is asked to make and what the phone is asked to vibrate (Linux Chrome has no vibration: a stub records it),
// and records every kit sound asked for and every line said, with how much kit sound was still playing when the line started.
const audioProbe = () => {
  window.__osc = 0; window.__vib = []; window.__plays = []; window.__lines = [];
  const A = window.AudioContext;
  if (A) { const make = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__osc++; return make.call(this); }; }
  Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value(p) { window.__vib.push(p); return true; } });
  addEventListener('DOMContentLoaded', () => {
    const S = window.Kit.sound, play = S.play, sp = window.Kit.speech, say = sp.say;
    S.play = (n, o) => { const ms = play(n, o); window.__plays.push([n, ms]); return ms; };
    sp.say = (text, o) => { window.__lines.push([text, S.left()]); return say(text, o); };
  });
};
const probe = (page) => page.evaluate(() => ({ osc: window.__osc, vib: window.__vib.length, last: window.__vib[window.__vib.length - 1] || null }));
// The match in progress, `games` games and `points` points up for red (padel singles, advantage), then the Start tap.
async function setUp(page, sets, games, points) {
  await page.evaluate(([sets, games, points]) => {
    const m = JSON.parse(localStorage.getItem('padel-score.current'));
    let s = Match.engine(m.setup).init(m.setup);
    const P = () => { s = Scoring.point(s, 'red').state; };
    for (let i = 0; i < (sets * 6 + games) * 4 + points; i++) P();
    m.state = s; m.stack = [s]; m.src = ['tr']; localStorage.setItem('padel-score.current', JSON.stringify(m));
  }, [sets, games, points]);
  await page.reload();
  await page.locator('.m-overlay[data-act=unlock]').click();
  await page.locator('.m-overlay').waitFor({ state: 'detached' });
  await page.waitForTimeout(TAP_MS);
}
await test('sound: nothing before the first tap; a tap on Bolo plays his jingle and vibrates; ordinary taps stay silent; muted is silent', { width: 390, height: 844, setup: { muted: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
  assert.equal(await page.evaluate(() => Kit.sound.play('success')), 0, 'no sound before a gesture');
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null });
  await page.locator('.langs [data-lang=en]').click(); // an ordinary tap: the first gesture, and silent
  await page.locator('[data-sport=pingpong]').click();
  assert.equal((await probe(page)).osc, 0, 'language and sport taps make no sound');
  await page.locator('#heroBolo').click();
  await page.waitForFunction(() => window.__osc > 0, null, { timeout: 2000 });
  const after = await probe(page);
  assert.ok(after.osc >= 7, `the jingle scheduled its notes (${after.osc} oscillators)`);
  assert.ok(Array.isArray(after.last) && after.last.length >= 3, `vibrated with a pattern (${JSON.stringify(after.last)})`);
  assert.ok(await page.evaluate(() => Kit.sound.context === Match.audio() && Kit.sound.context.state === 'running'), 'one AudioContext, shared with the scoreboard');
  // «Bolo habla» off in Ajustes: Bolo's tap is silent and still
  await page.evaluate(() => localStorage.setItem('padel-score.setup', JSON.stringify({ ...JSON.parse(localStorage.getItem('padel-score.setup')), muted: true })));
  await page.waitForTimeout(1500); // the jingle is over
  const m = await probe(page);
  await page.locator('#heroBolo').click();
  await page.waitForTimeout(300);
  assert.deepEqual(await probe(page), m, 'muted: no sound, no vibration');
});
await test('sound: a set and the match sound in Bolo\'s timbre, the call waits for them, the mic never takes them for a command', { width: 844, height: 390, setup: { muted: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await start(page);
  await setUp(page, 0, 5, 3); // 5-0, 40-0
  await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'listening', null, { timeout: 4000 });
  await page.evaluate(() => { window.__plays = []; window.__lines = []; });
  const box = await page.locator('.half.h-red').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.6); // the set
  await page.evaluate(() => window.__say('verde')); // the mic hears the fanfare as «verde»: it must not score
  await page.waitForFunction(() => window.__lines.length > 0, null, { timeout: 4000 });
  const [[name, ms]] = await page.evaluate(() => window.__plays);
  assert.equal(name, 'success'); assert.ok(ms > 0, 'it sounded');
  const [[line, left]] = await page.evaluate(() => window.__lines);
  assert.match(line, /set/i); assert.ok(left < 120, `the call started after the sound, not over it (${left} ms left)`);
  const st = (await state(page)).state;
  assert.deepEqual([st.sets.length, st.points.blue], [1, 0], 'the set is won and nothing was heard as a point');
  await setUp(page, 1, 5, 3); // the match point
  await page.evaluate(() => { window.__plays = []; window.__lines = []; });
  await tap(page, 'red');
  await page.locator('.m-finish').waitFor();
  await page.waitForFunction(() => window.__lines.length > 0, null, { timeout: 5000 });
  assert.equal((await page.evaluate(() => window.__plays))[0][0], 'win');
  assert.ok((await page.evaluate(() => window.__lines))[0][1] < 120, 'the last call waits for the win (to the audio clock\'s grain)');
});
await test('sound: a tap on Bolo on the scoreboard: the jingle, then the score; muted, neither', { width: 844, height: 390, setup: { muted: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await start(page);
  await page.waitForTimeout(3000); // the first line is over
  await page.evaluate(() => { window.__plays = []; window.__lines = []; });
  await page.locator('.centre .bolo-wrap').click({ force: true }); // he bounces all the time
  await page.waitForFunction(() => window.__lines.length > 0, null, { timeout: 4000 });
  assert.deepEqual((await page.evaluate(() => window.__plays)).map((p) => p[0]), ['jingle']);
  assert.ok((await page.evaluate(() => window.__plays))[0][1] > 900, 'the whole jingle');
  assert.ok((await page.evaluate(() => window.__lines))[0][1] < 120, 'the score comes after the jingle');
  await page.waitForTimeout(2500);
  await page.locator('.more').click();
  await page.locator('[data-act=mute]').click(); // Bolo muted
  const before = await probe(page);
  await page.evaluate(() => { window.__lines = []; });
  await page.locator('.centre .bolo-wrap').click({ force: true }); // he bounces all the time
  await page.waitForTimeout(400);
  assert.deepEqual(await probe(page), before, 'muted: no jingle, no vibration');
  assert.deepEqual(await page.evaluate(() => window.__lines), [], 'and no voice');
});

// ---------- kit 1.3: the match result as a share card (kit/share.js) ----------
const LONG = { sport: 'padel', winner: 'blue', red: 'Maximiliano Fernández · Bartolomé Rodríguez', blue: 'Guillermina Echeverría · Fernanda Villalobos',
  cols: [{ red: 7, blue: 6 }, { red: 6, blue: 7 }, { red: 8, blue: 10 }], date: '28 sept 2026', minutes: 167 };
const readCard = (page, d, theme) => page.evaluate(async ([d, theme]) => {
  d.title = Match.TEXT.winner[Kit.lang()].replace('{t}', d[d.winner]);
  const c = await Kit.share.card(Fx.shareSpec(d, await Kit.app(), theme));
  const bmp = await createImageBitmap(c.blob);
  const cv = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0);
  const px = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)).join();
  const colours = new Set();
  for (let y = 5; y < bmp.height; y += 37) for (let x = 5; x < bmp.width; x += 37) colours.add(px(x, y));
  let inked = 0, total = 0;
  const m = c.layout.mascot;
  if (m) { const bg = px(3, Math.round(m.y + m.h / 2)); for (let y = m.y; y < m.y + m.h; y += 9) for (let x = m.x; x < m.x + m.w; x += 9) { total++; if (px(x, y) !== bg) inked++; } }
  const gm = c.canvas.getContext('2d'), out = [];
  for (const b of c.layout.blocks) for (const l of b.lines) {
    gm.font = `${b.weight} ${b.size.toFixed(1)}px ${getComputedStyle(document.body).fontFamily}`;
    const w = gm.measureText(l.text).width;
    if (w > c.layout.inner + 1 || l.y + b.size / 2 > c.layout.band.y) out.push(`${b.kind} «${l.text}» ${Math.round(w)} > ${c.layout.inner}`);
  }
  return { type: c.blob.type, w: bmp.width, h: bmp.height, colours: colours.size, mascot: m ? inked / total : 0, cut: out, fits: c.layout.fits,
    words: c.layout.blocks.flatMap((b) => b.lines.map((l) => l.text)).join(' '), text: c.text, name: c.name };
}, [d, theme]);
for (const theme of ['light', 'dark']) await test(`share: the match card at its longest (names, three sets, hours) fits, ${theme}`, { width: 390, height: 844, dark: theme === 'dark' }, async (page) => {
  await page.goto(`${URL_}?season=christmas`);
  await page.locator('.hero').waitFor();
  for (const lang of ['es', 'ca', 'en']) {
    await page.locator(`.langs [data-lang=${lang}]`).click();
    const r = await readCard(page, LONG, theme);
    assert.equal(r.type, 'image/png'); assert.deepEqual([r.w, r.h], [1080, 1350]);
    assert.ok(r.colours >= 6, `not blank (${r.colours} colours)`);
    assert.ok(r.mascot > 0.1, `Bolo is drawn (${Math.round(r.mascot * 100)} % of his box)`);
    assert.ok(r.fits, `${lang}: it fits`); assert.deepEqual(r.cut, [], `${lang}: nothing cut`);
    assert.match(r.words.replace(/\s+/g, ' '), /10-8/, 'the sets, from the winner\'s side');
    assert.match(r.words.replace(/\s+/g, ' '), /2 h 47 min/, 'the duration');
    assert.equal(r.name, 'padel-score-share.png');
  }
});
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [390, 844, 160], [640, 360, 100]]) for (const dark of [false, true]) {
  await test('share sheet fits, from the history', { width, height, dark, text }, async (page) => {
    await page.addInitScript((d) => {
      const at = Date.now() - 3 * 3600e3;
      localStorage.setItem('padel-score.log', JSON.stringify([{ at, setup: { sport: 'padel', mode: 'doubles', names: { red: d.red.split(' · '), blue: d.blue.split(' · ') } },
        sets: d.cols.map((c, i) => (i === 2 ? { kind: 'stb', tb: c } : { ...c, kind: 'set' })), games: { red: 0, blue: 0 }, winner: 'blue', endedBy: 'score', minutes: 167, heard: [] }]));
    }, LONG);
    await page.goto(URL_);
    await page.locator('.history li').first().waitFor();
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro'), null, { timeout: 3000 });
    await page.locator('.h-share').first().click();
    await page.locator('.kit-sh-img').waitFor();
    await page.locator('.kit-sh-img').evaluate((img) => img.decode());
    await page.waitForTimeout(400); // the sheet slides in
    await fits(page, ['.kit-sheet', '.kit-sh-hint', '.kit-sh-img', '.kit-sh-save'], 'share sheet');
  });
}
await test('share: where the phone can share files, Share sends the match card as one PNG', { width: 390, height: 844 }, async (page) => {
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async (d) => { window.__shared.push({ files: (d.files || []).map((f) => [f.name, f.type, f.size]), text: d.text }); } });
  });
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  await page.evaluate((d) => Fx.shareMatch({ ...d, title: '¡Gana Guillermina!' }), LONG);
  await page.locator('.kit-sh-share:not([disabled])').click();
  await page.waitForFunction(() => window.__shared.length === 1, null, { timeout: 3000 });
  const [s] = await page.evaluate(() => window.__shared);
  assert.deepEqual(s.files.map((f) => f.slice(0, 2)), [['padel-score-share.png', 'image/png']]);
  assert.match(s.text, /Gana Guillermina/);
  assert.match(s.text, /padel\.rvlabs\.app/);
});

// ---------- updates and offline, with a real service worker ----------
// The page opens with no worker (a first install), so the first takeover must not reload it, but every later release
// in the same session must, once the app is free: a match on the scoreboard and names typed on the setup screen wait.
await test('updates: no reload on first install, waits for the match and the setup, reloads once, keeps the match, offline', { width: 390, height: 844, sw: true }, async (page, ctx) => {
  const VERSION = (await readFile(join(root, 'app.js'), 'utf8')).match(/const VERSION = '([^']+)'/)[1];
  const cacheIs = (name) => page.waitForFunction((v) => navigator.serviceWorker.controller && caches.keys().then((k) => k.length === 1 && k[0] === v), name, { timeout: 8000, polling: 200 });
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // the app comes back to the screen
  bump = 0;
  await page.goto(URL_);
  await page.locator('.hero').waitFor();
  await page.evaluate(() => { window.__same = 1; });
  await cacheIs(`padel-score-${VERSION}`);
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.__same), 1, 'the first install does not reload the page');

  // A release comes out during a match: it waits until you leave the scoreboard.
  await start(page);
  await tap(page, 'red'); await tap(page, 'blue'); await tap(page, 'red');
  const before = await state(page);
  bump = 1;
  await comeBack();
  await cacheIs(`padel-score-${VERSION}-next1`);
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__same), 1, 'no reload in the middle of a match');
  assert.ok(await page.locator('.board').isVisible(), 'the scoreboard stays');
  await tap(page, 'red'); // still playing on the old code
  page.once('dialog', (d) => d.accept()); // «¿Salir del partido?»
  const reloaded = page.waitForEvent('load', { timeout: 5000 });
  await page.locator('[data-act=menu]').click();
  await page.locator('[data-act=exit]').click();
  await reloaded;
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded once the match was left');
  const after = await state(page);
  assert.deepEqual(after.state.points, { red: before.state.points.red + 1, blue: before.state.points.blue }, 'the reload keeps the match, with the last point');
  assert.ok(await page.locator('#continueBtn').isVisible(), 'the match can be continued');

  // Another release in the same session (the page now has a worker): names typed and not started wait too.
  await page.locator('a[href="#/setup"]').first().click();
  await page.locator('#setupForm input[name=red0]').fill('Ana');
  await page.evaluate(() => { window.__same = 2; });
  bump = 2;
  await comeBack();
  await cacheIs(`padel-score-${VERSION}-next2`);
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__same), 2, 'no reload while names are typed on the setup screen');
  assert.equal(await page.locator('#setupForm input[name=red0]').inputValue(), 'Ana', 'the typed name stays');
  const reloaded2 = page.waitForEvent('load', { timeout: 5000 });
  await page.locator('.back').click();
  await reloaded2;
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded on leaving the setup screen');

  // Offline: the app, its data, What's new and the changelog come from the cache.
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('.hero').waitFor();
  await page.locator('a[href="#/news"]').click();
  await page.locator('.news li').first().waitFor();
  await page.locator('a[href="#/changelog"]').click();
  await page.locator('#clog h2').first().waitFor();
  await ctx.setOffline(false);
  bump = 0;
});

// ---------- kit 1.5: the language switch (the kit builds it, CA · ES · EN), the first open, and Bolo's bubble ----------
async function hubReady(page, url = URL_) {
  await page.goto(url);
  await page.locator('.hero .bubble').waitFor();
  await page.waitForFunction(() => !/intro/.test(document.documentElement.className), null, { timeout: 4000 });
}
for (const [width, height, text, dark] of [[360, 640, 100, false], [360, 640, 130, true], [390, 844, 100, true], [390, 844, 160, false]]) {
  await test('language switch (kit 1.5): CA · ES · EN, three round buttons, 44 × 44 to tap with no overlap, the top bar fits', { width, height, text, dark }, async (page) => {
    await hubReady(page);
    for (const where of ['es', 'en']) {
      if (where === 'en') await page.locator('.langs [data-lang=en]').click();
      const s = await page.evaluate(() => {
        const g = document.querySelector('.langs'), bs = [...g.querySelectorAll('button')];
        const hits = bs.map((b) => { const r = b.getBoundingClientRect(), a = getComputedStyle(b, '::after'), cs = getComputedStyle(b);
          const top = r.top + parseFloat(cs.borderTopWidth) + (parseFloat(a.top) || 0), bottom = r.bottom - parseFloat(cs.borderBottomWidth) - (parseFloat(a.bottom) || 0);
          return { l: r.left, r: r.right, h: Math.max(bottom - top, r.height), w: r.width, radius: cs.borderTopLeftRadius, border: cs.borderTopWidth }; });
        const W = innerWidth, brand = document.querySelector('.brand').getBoundingClientRect(), langs = g.getBoundingClientRect();
        return { order: bs.map((b) => b.dataset.lang), pressed: bs.map((b) => b.getAttribute('aria-pressed')), names: bs.map((b) => b.getAttribute('aria-label')),
          group: [g.classList.contains('kit-langs'), g.getAttribute('role'), g.getAttribute('aria-label')], hits,
          fits: langs.right <= W + 0.5 && brand.right <= W + 0.5 && document.documentElement.scrollWidth <= W,
          apart: !(brand.right > langs.left + 0.5 && brand.bottom > langs.top + 0.5 && langs.bottom > brand.top + 0.5) };
      });
      assert.deepEqual(s.order, ['ca', 'es', 'en'], `${where}: CA · ES · EN`);
      assert.deepEqual(s.pressed, ['ca', 'es', 'en'].map((l) => String(l === where)), `${where}: the current one is pressed`);
      assert.deepEqual(s.names, ['Català', 'Español', 'English']);
      assert.deepEqual(s.group, [true, 'group', where === 'en' ? 'Language' : 'Idioma'], `${where}: the group is named in the language in use`);
      for (const h of s.hits) {
        assert.ok(h.w >= 43.99 && h.h >= 43.99, `${where}: a tap of ${h.w}×${h.h}`);
        assert.equal(h.border, '2px', 'separate buttons, each with its own outline');
        assert.ok(parseFloat(h.radius) >= 20, `round buttons (${h.radius})`);
      }
      for (let i = 1; i < s.hits.length; i++) assert.ok(s.hits[i].l >= s.hits[i - 1].r, 'the buttons stand apart');
      assert.ok(s.fits && s.apart, `${where}: the top bar fits ${width} px and nothing in it overlaps`);
    }
  });
}
// The first open: the phone's languages in order, the first that is CA, ES or EN; none of them: English (never the app's own).
for (const [phone, want, word] of [[['fr-FR'], 'en', /New match/], [['fr', 'es-MX'], 'es', /Nuevo partido/], [['de-DE', 'ca-ES', 'es-ES'], 'ca', /Partit nou/], [['en-GB', 'ca'], 'en', /New match/]]) {
  await test(`languages (kit 1.5): a first open on a phone set to ${phone.join(', ')} shows ${want.toUpperCase()}`, { width: 360, height: 640 }, async (page) => {
    await page.addInitScript((l) => { Object.defineProperty(Navigator.prototype, 'languages', { get: () => l }); Object.defineProperty(Navigator.prototype, 'language', { get: () => l[0] }); }, phone);
    await hubReady(page);
    assert.equal(await page.evaluate(() => document.documentElement.lang), want);
    assert.match(await page.locator('a[href="#/setup"]').first().innerText(), word);
    assert.equal(await page.locator(`.langs [data-lang=${want}]`).getAttribute('aria-pressed'), 'true');
  });
}
// Bolo's bubble is the kit's, its tail on his mouth with one line or three, bare or in a seasonal hat; the hub's and What's new's.
const ONE = '¡Vamos!', THREE = '¡Vamos! Hoy jugamos un partido largo de verdad, con tres sets y mucho ritmo.';
for (const [width, height, season, text, dark] of [[360, 640, 'none', 100, false], [390, 844, 'none', 100, true], [360, 640, 'christmas', 130, true], [390, 844, 'christmas', 160, false]]) {
  for (const hash of ['#/', '#/news']) await test(`bubble (kit 1.5): the tail points at Bolo's mouth (${hash}, ${width}×${height}, ${season}, ${text} %)`, { width, height, text, dark }, async (page) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // Bolo stands still
    await hubReady(page, `${URL_}?season=${season}${hash}`);
    assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('.hero .bubble'); return [b.tagName, b.classList.contains('kit-bubble'), b.dataset.tail, b.closest('[aria-live]')?.id]; }), ['P', true, 'left', 'view'], 'the kit\'s bubble, a <p> with its tail on the left, inside the live region');
    const seen = [];
    for (const line of [ONE, THREE]) {
      await page.evaluate((t) => { document.querySelector('.hero .bubble').textContent = t; }, line);
      const m = await page.evaluate(() => {
        const b = document.querySelector('.hero .bubble'), r = b.getBoundingClientRect(), cs = getComputedStyle(b), s = getComputedStyle(b, '::before');
        const mouth = document.querySelector('.hero .bolo-mouth').getBoundingClientRect(), bolo = document.querySelector('.hero .bolo-wrap svg').getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(b);
        return { tail: r.top + parseFloat(s.top) + parseFloat(cs.borderTopWidth), x: parseFloat(s.left) + parseFloat(cs.borderLeftWidth), drawn: s.content,
          mouth: mouth.top + mouth.height / 2, gap: r.left - bolo.right, lines: new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size, wide: document.documentElement.scrollWidth - innerWidth };
      });
      assert.equal(m.drawn, '""', 'the tail is drawn');
      assert.ok(Math.abs(m.x) < 0.75, `the tail sits on the bubble's left edge (${m.x})`);
      assert.ok(Math.abs(m.tail - m.mouth) <= 8, `«${line.slice(0, 12)}»: the tail is at ${m.tail.toFixed(1)}, Bolo's mouth at ${m.mouth.toFixed(1)}`);
      assert.ok(m.gap >= 12, `room for the tail beside Bolo (${m.gap.toFixed(1)} px)`);
      assert.ok(m.wide <= 0, 'nothing sideways');
      seen.push(m);
    }
    assert.ok(seen[1].lines >= 3 && seen[1].lines > seen[0].lines, `the long line takes more lines (${seen[0].lines} → ${seen[1].lines})`);
    assert.ok(Math.abs(seen[0].tail - seen[1].tail) < 0.5, `the tail stays put from one line to three (${seen[0].tail} → ${seen[1].tail})`);
  });
}
await test('bubble (kit 1.5): a tap on Bolo pops his new line', { width: 390, height: 844 }, async (page) => {
  await hubReady(page);
  await page.locator('#heroBolo').click();
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.hero .bubble')).animationName), 'kit-bubble-pop', 'a new line pops');
});

// ---------- court tablet distance readability (1024×768 and 1280×800) ----------
for (const [width, height] of [[1024, 768], [1280, 800]]) {
  await test('tablet on court: single-line mic beacon, double green serve ring, scaled sets/controls, AD trail, large final score', { width, height, setup: { mode: 'doubles', deuce: 'advantage', timeLimit: 90 } }, async (page) => {
    await page.addInitScript(() => localStorage.setItem('padel-score.lang', '"ca"'));
    await page.goto(`${URL_}?season=christmas#/setup`);
    await page.locator('#setupForm button[type=submit]').click();
    await page.locator('.board').waitFor();
    await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'listening', null, { timeout: 3000 });

    // 1. Single-line .c-top pill and full-fill green mic beacon when listening.
    const top = await page.evaluate(() => {
      const c = document.querySelector('.m-clock').getBoundingClientRect();
      const m = document.querySelector('.mic'), mr = m.getBoundingClientRect();
      return { sameRow: Math.abs((c.top + c.height / 2) - (mr.top + mr.height / 2)) < 6, micBg: getComputedStyle(m).backgroundColor };
    });
    assert.ok(top.sameRow, 'clock and mic stay on one line even with a 1:30:00 limit');
    assert.equal(top.micBg, 'rgb(30, 215, 96)', 'listening fills the whole mic button bright green');

    // Busy match at AD-40 match point, then check Green serving ring, AD trailing dim, dark games chip, scaled sets/undo, and hat clearance.
    await page.locator('.mic').click();
    await page.waitForFunction(() => document.querySelector('.mic')?.dataset.state === 'off', null, { timeout: 3000 });
    await busyBoard(page);
    await tap(page, 'blue'); // 40-30
    await tap(page, 'blue'); // 40-40
    await tap(page, 'blue'); // 40-AD (Green advantage)
    await page.waitForFunction(() => document.querySelector('.centre .bolo-wrap svg[data-kit-costume]'), null, { timeout: 3000 });
    await settle(page);

    await fits(page, [...BOARD, '.sets', '.m-badge'], 'tablet board at 40-AD');
    await halvesHold(page, 'tablet halves hold at 40-AD');

    const check = await page.evaluate(() => {
      const cs = (s) => getComputedStyle(document.querySelector(s));
      const rect = (s) => document.querySelector(s).getBoundingClientRect();
      const hat = [...document.querySelectorAll('.centre .bolo-wrap .kit-costume')].map((g) => g.getBoundingClientRect()).reduce((a, b) => (b.top < a.top ? b : a));
      // Switch server to blue in DOM check via class check after checking red chip, or check .h-blue.serving rule by toggling class briefly:
      const blueHalf = document.querySelector('.half.h-blue');
      const hadServing = blueHalf.classList.contains('serving');
      blueHalf.classList.add('serving');
      const blueRing = getComputedStyle(blueHalf).boxShadow;
      if (!hadServing) blueHalf.classList.remove('serving');
      return {
        blueRing,
        redChip: cs('.h-red .h-games').backgroundColor,
        blueChip: cs('.h-blue .h-games').backgroundColor,
        setsFont: cs('.sets').fontFamily,
        setsSize: parseFloat(cs('.sets').fontSize),
        undoH: rect('.undo-big').height,
        trailOp: parseFloat(cs('.h-red .h-points.trail').opacity),
        advShadow: cs('.h-blue .h-points.adv').textShadow,
        badgeLeft: rect('.m-badge').left,
        redPtsRight: rect('.h-red .h-points').right,
        hatTop: hat.top,
        badgeBottom: rect('.m-badge').bottom,
      };
    });
    assert.ok(check.blueRing.includes('rgb(255, 255, 255)') && check.blueRing.includes('rgb(11, 21, 48)'), 'green serving ring has outer white + inner navy double ring');
    assert.match(check.redChip, /rgba\(11, 21, 48/, 'red games chip uses high-contrast dark navy');
    assert.match(check.blueChip, /rgba\(11, 21, 48/, 'green games chip uses high-contrast dark navy');
    assert.match(check.setsFont, /Oswald/, 'sets table uses Oswald scoreboard digits');
    assert.ok(check.setsSize >= 56, `tablet sets scale up (${check.setsSize}px)`);
    assert.ok(check.undoH >= 56, `tablet undo scales up (${check.undoH}px)`);
    assert.ok(check.trailOp < 0.45, `trailing 40 dims behind AD (${check.trailOp})`);
    assert.ok(check.advShadow.includes('rgb(255, 255, 255)'), 'green AD gets a crisp white rim');
    assert.ok(check.hatTop >= check.badgeBottom - 1, `tablet hat (${Math.round(check.hatTop)}) clears badge (${Math.round(check.badgeBottom)})`);

    // Finish the match and check large Oswald final score on the finish screen.
    for (const t of ['red', 'red', 'red']) await tap(page, t); // deuce -> AD red -> match red
    await page.locator('.m-finish').waitFor();
    await fits(page, ['.m-finish h2', '.m-finish .final', '.m-finish .btn'], 'tablet finish panel');
    const fin = await page.evaluate(() => {
      const cs = getComputedStyle(document.querySelector('.m-finish .final'));
      return { font: cs.fontFamily, size: parseFloat(cs.fontSize) };
    });
    assert.match(fin.font, /Oswald/, 'final score uses Oswald digits');
    assert.ok(fin.size >= 48, `tablet final score scales up (${fin.size}px)`);
  });
}

await browser.close();
server.close();
console.log(`${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
