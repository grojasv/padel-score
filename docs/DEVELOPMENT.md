# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the hub, setup and shell.
- `scoring.js`: the padel and tennis scoring rules (pure, tested). `pingpong.js`: the ping pong rules.
- `match.js`: the scoreboard. `voice.js`: voice commands.
- `mascot.js`: Bolo (SVG). `data/lines.json`: his lines. `data/news.json`: What's new (`#/news`), short and for players; below it the app shows `CHANGELOG.md` (`#/changelog`).
- `app.json`: what the app is; `node kit/tools/app-json.mjs --write` writes it into `index.html`, `README.md` and the manifest.
- `kit/`: the RV Labs kit, copied from [rvlabs-skeleton](https://github.com/grojasv/rvlabs-skeleton) (its `docs/KIT.md`). Never edited here: change it in the skeleton, then `node scripts/sync.mjs ../padel-score` there. `node kit/tools/check.mjs` proves the copy is untouched.
- `scripts/`: tests, the validator (lines, version, service worker files, index.html tags) and the icon generator (`npm run icons`: the kit's shared recipe, Bolo's real head on one flat colour; it also writes `docs/mascot.svg` and the manifest's icon list).

## Run locally
```bash
python3 -m http.server 8767
```
Then open http://localhost:8767/.

## Tests
```bash
npm install   # once: playwright-core, which drives your Google Chrome for the browser test and the icons
npm test
```

`npm test` runs the kit check, the app.json check, the engine and voice tests, the validator, `scripts/test-browser.mjs` (real matches in Chrome) and `scripts/test-phone.mjs` (an emulated iPhone and Android phone, touch only). `ONLY=backup node scripts/test-browser.mjs` runs only the tests whose name has that word. GitHub Actions runs the same on every push.

After a release is live: `node scripts/test-phone.mjs --live https://grojasv.github.io/padel-score/` (loads, no errors, the new worker in control, the kit there). What only a real phone can confirm is in [PHONE-CHECK.md](PHONE-CHECK.md).

Costumes: `node kit/tools/costumes.mjs --out /tmp/costumes.png` draws Bolo in every season and mood, light and dark. Force one in the app with `?season=christmas` (or `none`).

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md). The shell is borrowed from [gym-coach](https://github.com/grojasv/gym-coach).
