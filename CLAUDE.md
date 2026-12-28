# Padel Score: project rules

Phone scoreboard for padel and tennis, run by Bolo (a padel ball mascot) with voice in and out. Plain HTML/CSS/JS, no build step, served from the root of its own subdomain, https://padel.rvlabs.app/ (GitHub Pages, `CNAME`; relative paths only). The plan, decisions and data formats are in `SPEC.md`. The shell is borrowed from `grojasv/gym-coach`.

## Files
- `index.html`, `style.css`: the shell. Tokens on `:root`, light and dark.
- `app.json`: what the app is (id, names, pitch, description, colours, prefix, birthday, the costume anchors). **It is the source:** edit it, then `node kit/tools/app-json.mjs --write` rewrites the marked regions in `index.html` and `README.md` and the manifest's names and colours. `npm test` checks they agree.
- `kit/`: the RV Labs kit, a **vendored copy** from `grojasv/rvlabs-skeleton` (`kit/MANIFEST.json` holds a SHA-256 per file; `node kit/tools/check.mjs` checks it). **Never edit `kit/` here.** A change to the kit is made in the skeleton and synced: `node scripts/sync.mjs ../padel-score` from the skeleton. The guide is the skeleton's `docs/KIT.md`. The kit runs languages, the footer and the install button, What's new and the changelog, updates, the intro's decision, backup, costumes and secrets.
- `app.js`: hub, setup, settings, history, and the kit wiring (`Kit.config`, busy rule, backup in Ajustes, secrets). **`VERSION` here must match `CHANGELOG.md`.**
- `scoring.js`: pure padel scoring engine (UMD, no DOM). Every rule change gets a test in `scripts/test-scoring.mjs`.
- `pingpong.js`: ping pong engine with the same API (`Match.engine(setup)` picks one by `setup.sport`). Tests in `scripts/test-pingpong.mjs`.
- `match.js`: the scoreboard, undo/edit, clock, voice out. `voice.js`: speech recognition and command matching.
- Voice out is the RV Labs kit's `kit/speech.js` ([docs](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/SPEECH.md)): Spanish sentences
  are recorded clips in `speech/` (Piper, open source), the phone's best voice reads the rest. `speech/phrases.mjs` lists every sentence Bolo
  can say. **After changing anything Bolo says** (`data/lines.json`, the calls in `scoring.js`/`pingpong.js`, words in `match.js`), run
  `npm run speech`. `kit/` is a vendored copy: never edit it here; change rvlabs-skeleton and run its `scripts/sync.mjs`.
- `fx.js`: effects that never block a tap: vibration, confetti, the court drawn at match start, and what goes on the match's share card (`Fx.shareSpec`, drawn by the kit's `kit/share.js`). All motion is off under `prefers-reduced-motion`.
- Sound: the kit's `kit/sound.js` plays Bolo's jingle (`app.json` `sound`) when he is tapped, `success` on a set (a game in ping pong) and `win` on the match; the scoreboard's own beeps confirm every other point. One mute (Bolo habla) silences the kit's sounds and their vibration; the spoken call waits for them (`Kit.sound.left()` in `speak`), and the mic is held from the sound's start, so it never hears it as a command.
- `mascot.js`: Bolo as SVG (UMD, reused by `scripts/make-icons.mjs`). Original design: no third-party character names or references anywhere.
- `data/lines.json`: Bolo's lines (the pool `secret` is for 5 quick taps on Bolo). `data/news.json`: What's new for players (`#/news`, from the footer), in Bolo's voice; add an entry only when a player would notice. `validate.mjs` checks it.

## Rules
- **ES is the source language.** CA and EN are translations. Every user-facing string has all 3.
- Spoken lines are short (under about 12 words), with no emoji or symbols.
- `npm test` must pass before every commit: the kit check, the app.json check, the 3 engine and voice tests, `validate.mjs`, `scripts/test-browser.mjs` and `scripts/test-phone.mjs` (emulated iPhone and Android: touch only, landscape, install help, safe areas, standalone, updates, offline, larger text). Google Chrome through `playwright-core`; `npm install` once, dev tooling only, the app still has no build step. The scripts need only Node and Google Chrome. CI (`.github/workflows/test.yml`, the skeleton's) runs the same on every push. What only a real phone can confirm: `docs/PHONE-CHECK.md`.
- **The kit's rules:** never edit `kit/`; sync it from the skeleton; every kit file the page loads goes in `SHELL` in `sw.js`; the storage prefix stays `padel-score` (the kit writes only `lang`, `newsSeen` and `backupAt` under it). A match on the scoreboard and names typed on the setup screen are **busy** (`Kit.update.start({ isBusy })`): no update reload, no secret, no party then.
- Costumes: after a change to Bolo or to `app.json` `costume`, run `node kit/tools/costumes.mjs --out /tmp/costumes.png` and look at every season on every mood, light and dark.
- Everything that needs a user gesture (speech, AudioContext, mic, wake lock) happens inside the Start tap.
- The mic is paused while Bolo speaks (anti-echo), until `Kit.speech.say`'s `onEnd` and 700 ms more. The recognition loop restarts itself.
- Build spoken text from whole sentences joined by '. ': a sentence is the unit that gets recorded.
- The match in progress is saved after every point. A reload never loses it.
- PWA: `CACHE` in `sw.js` is `padel-score-<VERSION>`, so **every release changes it** (validate.mjs checks it). That makes phones install the new worker, drop the old cache and reload. Icons and `docs/mascot.svg`: `npm run icons` (`scripts/make-icons.mjs`, a few lines round the kit's `kit/tools/icons.mjs`): Bolo's real head on one flat colour (`app.json` `colors.icon`), a maskable set, and the whole Bolo in the 238 × 220 frame all the RV Labs apps share. Google Chrome draws the PNGs.
- **Played sideways on purpose** (`data-sideways` on `<html>`): the kit's "turn your phone" screen never shows here; never load `kit/turn.js` nor drop the sideways layouts.
- The smallest supported screen is 360×640 upright and 640×360 sideways (the skeleton's CONVENTIONS.md § 10; below it is not supported). The browser test checks every screen at 360×640, 390×844, 412×915, 640×360 and 844×390, light and dark, with text at 130 % on 360×640 and 160 % on 390×844; the scoreboard (one screen) must show both scores, the games, undo and the menu without scrolling at 360×640, also with two sets and a badge in the strip. Look at a UI change at 360×640 and 390×844 too. Run with `python3 -m http.server 8767`.
- `CHANGELOG.md` (Keep a Changelog + SemVer) is updated in the same commit.
- Commits use the GitHub noreply email (repo-local git config), never a work address.
