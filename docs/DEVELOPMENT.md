# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the hub, setup and shell.
- `scoring.js`: the padel and tennis scoring rules (pure, tested). `pingpong.js`: the ping pong rules.
- `match.js`: the scoreboard. `voice.js`: voice commands.
- `mascot.js`: Bolo (SVG). `data/lines.json`: his lines. `data/news.json`: What's new (`#/news`), short and for players; below it the app shows `CHANGELOG.md` (`#/changelog`).
- `scripts/`: tests, the validator (lines, version, service worker files, index.html tags) and the icon generator (`node scripts/make-icons.mjs`).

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

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md). The shell is borrowed from [gym-coach](https://github.com/grojasv/gym-coach).
