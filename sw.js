// Padel Score service worker (from gym-coach): makes the site installable and usable offline.
// Network-first for everything; the cache is only the offline fallback.
// GitHub Pages sends max-age=600, so fetches use cache: 'no-cache' and a new release shows on the next open.
// CACHE is named after the version (checked by scripts/validate.mjs). Each release changes this file, so the
// browser installs the new worker, which takes over at once and deletes every older cache.
// Bolo's recorded voice clips are not in SHELL: kit/speech.js keeps them in its own cache, `padel-score-speech`, across
// releases (their file names never change meaning), so this worker leaves that cache and those requests alone.
const CACHE = 'padel-score-0.20.1';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'match.js', 'scoring.js', 'pingpong.js', 'voice.js', 'mascot.js', 'fx.js', 'kit/speech.js', 'manifest.webmanifest',
  'keyword-signal.js', 'keyword-voice.js', 'keyword-mic.js',
  'CHANGELOG.md', 'app.json',
  'kit/core.js', 'kit/intro.js', 'kit/update.js', 'kit/install.js', 'kit/i18n.js', 'kit/news.js', 'kit/footer.js', 'kit/backup.js', 'kit/season.js', 'kit/secrets.js', 'kit/sound.js', 'kit/share.js', 'kit/kit.css',
  'icons/icon.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'data/lines.json', 'data/news.json', 'speech/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.endsWith('-speech')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (request.method !== 'GET' || (url.origin !== location.origin && !fonts)) return;
  if (/\/speech\/\w+\/[^/]+$/.test(url.pathname)) return; // a voice clip: kit/speech.js caches it itself
  e.respondWith(fetch(request, fonts ? {} : { cache: 'no-cache' })
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
      return res;
    })
    .catch(() => caches.match(request, { ignoreSearch: true })
      .then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
