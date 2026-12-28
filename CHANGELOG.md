# Changelog

All notable changes to Padel Score. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

## [0.21.0] - 2026-12-28
### Added
- Share the app: a button in the footer sends its name and address to somebody (kit 1.9.0).
- Service worker cache `padel-score-0.21.0`.

## [0.20.6] - 2026-12-28
### Changed
- **Played sideways on purpose:** `data-sideways` on `<html>`. In kit 1.8 phones are upright and a phone on its side is asked to turn; this scoreboard is read from across the court, so it keeps its sideways layout and never shows that screen (`kit/turn.js` is not loaded).
- **Kit 1.8.0** (from 1.7.1). What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `padel-score-0.20.6`.

## [0.20.5] - 2026-12-23
### Changed
- **Kit 1.7.1** (from 1.6.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `padel-score-0.20.5`.

## [0.20.4] - 2026-12-23
### Fixed
- Catalan: «Xit», not «Xxt», in the mascot's secret line.
- Service worker cache `padel-score-0.20.4`.

## [0.20.3] - 2026-12-09
### Changed
- Microphone button fills completely by state (bright green when listening, slate when paused, red on error/blocked) inside a single-line clock pill that scales up on tablets.
- Green serving half adds an outer white rim outside its dark navy ring so it never blends into a black tablet bezel from across the court.
- Tablet landscape layout (540 px high and up) lifts phone-era pixel ceilings for the centre strip, sets table (now in Oswald with red and green team bars), state badge, Bolo and bottom controls.
- Advantage (AD) dims and shrinks the trailing side's 40 and adds a crisp white rim to AD on the green half.
- Both halves use the high-contrast dark navy games chip with tighter label sizing so the game number dominates.
- Between-games summary stays on screen for 11 s on change of ends and set breaks (6 s otherwise), and the finish screen shows the final set scores in large Oswald digits.
- Service worker cache `padel-score-0.20.3`.

## [0.20.2] - 2026-12-08
### Fixed
- Detector 2 opens the match microphone directly on tap, measures real microphone input, and keeps announcements out of its noise estimate. It adjusts the matching threshold using existing training samples and logs rejected sounds.

## [0.20.1] - 2026-12-08
### Changed
- Detector 2 guides four players through training and saves two examples per player for each color. Existing training still works.

## [0.20.0] - 2026-12-08
### Added
- Settings offer two voice detectors. Detector 1 uses the browser recognizer. Detector 2 learns both scoring calls from examples recorded on court and runs locally on the tablet.
- Service worker cache `padel-score-0.20.0`.

## [0.19.5] - 2026-12-07
### Fixed
- The app's name in the top bar takes a tap of 44 × 44 (the kit's `kit-tap`, kit 1.6.1); nothing drawn or moved.
- `validate.mjs`: the og:url check reads app.json `url` instead of the address written out.
- Tests: the hat test waits for Bolo's jump to end (`settle`, from the skeleton) instead of a fixed 300 ms.
- Service worker cache `padel-score-0.19.5`.

## [0.19.4] - 2026-12-07
### Changed
- **Kit 1.6.1** (from 1.5.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `padel-score-0.19.4`.

## [0.19.3] - 2026-12-07
### Changed
- New address: https://padel.rvlabs.app/ (the old one redirects). Kit 1.5.1.
- Service worker cache `padel-score-0.19.3`.

## [0.19.2] - 2026-12-07
### Changed
- **Kit 1.5.0** (from 1.4.0): one language rule, one language switch and one speech bubble for every RV Labs app ([the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md)).
- **The first open follows the phone**: the saved choice, else the first of Catalan, Spanish or English in the phone's language list, else English (a French phone now opens in English).
- **The language switch is the kit's** (`L.switcher`): always CA · ES · EN, each a 44 × 44 tap. It was a pill holding three round buttons; it is now three separate round buttons (the nearest shape the kit has), in the same colours, set only through the `--kit-langs-*` tokens. The group is named in the language in use by the kit (app.js no longer does it).
- **Bolo's bubble is the kit's** (`kit-bubble`, `data-tail="left"`) on the first page and in What's new: the tail is joined to the outline and points at his mouth, with one line or three, bare or in a seasonal hat (it pointed at his hat and hair before, and drifted as the line grew). The bubble's top now sits a fixed distance above his mouth instead of being centred on him; a longer line grows it down. At 360 px Bolo is 170 px wide on the first page (190 before) so his lines are not broken in the middle of a word. A new line pops out of the tail. The scoreboard's bubble (`.m-bubble`, no tail, two lines at most) stays the app's own.
- Tests: the switch (order, names, pressed state, 44 × 44 taps, separate round buttons, the top bar fits at 360 px and with 130 % and 160 % text, light and dark), the first open for four phone language lists, the tail on Bolo's mouth for one line and three (first page and What's new, bare and in the Christmas hat, 100/130/160 % text), the pop. `validate.mjs` runs the kit's `langProblems` and `bubbleProblems`. The costume test waits for Bolo's jump to end before measuring his hat.
- Service worker cache `padel-score-0.19.2`.

## [0.19.1] - 2026-12-06
### Fixed
- Bolo wears the family rim on every dark surface now: on the finish panel (a dark scrim in both themes, so in both; no hair edge or floor shadow under it, the winner's golden glow stays) and on the Bolos that rain at the party in the dark theme. On the scoreboard he stands on the red and green halves, so he wears none.
- Service worker cache `padel-score-0.19.1`.

## [0.19.0] - 2026-12-06
### Changed
- **Kit 1.4.0** (from 1.3.2): the RV Labs family rules for mascots, icons and the name under the icon ([the skeleton's conventions, § 8](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/CONVENTIONS.md#8-the-mascot)).
- The icon is drawn by the kit's shared recipe (`kit/tools/icons.mjs`): Bolo's real head, bigger, on one flat blue, with a thicker outline; no court lines and no red ring. A maskable set of its own in 192 and 512, fitted inside the safe circle, and a 32 px PNG favicon (`icons/favicon-32.png`).
- `docs/mascot.svg` is in the frame all the RV Labs apps share (238 × 220, the same height, the feet on one line).
- On the dark theme Bolo wears the kit's thin warm rim (`--kit-rim`) on the first page and in What's new, round the whole of him; the light edge on his hair and his floor shadow are off there, so nothing stacks. On the scoreboard, on the red and green halves, he is as he was (his drop-shadow and the hair's edge). Light theme: no change.
- The name under the icon is now `Padel` (it was `Padel Score`, too long for a phone's line); an iPhone is told it too (`apple-mobile-web-app-title`).
- Service worker cache `padel-score-0.19.0`.

## [0.18.5] - 2026-12-06
### Fixed
- **Bolo's bubble sideways** (640×360 and similar) floated over his lower half for about six seconds after each point. Sideways it is now hidden from view (he says the line aloud; a screen reader still reads it, aria-live). Upright it stays under the buttons.
- **Bolo's dark hair in dark mode** almost disappeared into the page: it now has a thin light edge (a CSS drop-shadow on `.bolo-hair`, dark mode only). The drawing is unchanged in every pose; the golden hair keeps its own glow; light mode is untouched.
- **Catalan buttons in the imperative**, like the rest: «Prova el micròfon» (was «Provar micròfon») and «Copia el resultat» (was «Copiar resultat»).
- `app.json` `shelf.blurb` now matches the website's: «… Score by voice or by tap; ping pong too.»
- Tests: the bubble is hidden sideways and shown upright (640×360, 844×390, 360×640); the hair's edge only in dark mode and not on the golden hair; every Catalan button label (hub, setup, settings, scoreboard menu, and every short Catalan string in app.js and match.js) starts without an infinitive. Both screen-fit checks skip an element hidden only to the eye (`clip-path: inset(50%)`).
- Service worker cache `padel-score-0.18.5`.

## [0.18.4] - 2026-12-06
### Changed
- **Kit 1.3.2** (from 1.3.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `padel-score-0.18.4`.

## [0.18.3] - 2026-12-06
### Fixed
- **The scoreboard's other buttons** (Lo que oyó Bolo, Terminar el partido ahora, Listo, the end screen's buttons) are at least 44 px high too: on GitHub's Linux runner, with its wider fonts, «Lo que oyó Bolo» came out 39 px.
- Test: the new scoreboard tests turn the mic off (or start without it) before they set up a busy board, since a listening mic saves its counts now and then and could write over it.
- Service worker cache `padel-score-0.18.3`.

## [0.18.2] - 2026-12-06
### Fixed
- **The scoreboard outdoors, propped sideways:** undo and ••• are at least 44 px high at 640×360 (they were 40), the mic takes a 44 px tap while it still looks 34 px (a clear border taken back by its margin), the menu's items are 44 px high in larger type, and the edit panel's − / + and server chips are 44 px.
- **A seasonal hat on the scoreboard sideways** was cut off under the «Bola de partido» badge: Bolo now keeps the room the kit measures above his head (`--kit-hat-room`) and is drawn smaller by the same share, so the column keeps its height.
- **«Pilota de partit» (Catalan) at 640×360** took 3 lines and the third spilled out of the badge onto Bolo's hair. The badge is never squeezed and may be 24 px wider than the middle column, so it takes 2 lines; Bolo's bubble floats just above undo and ••• (over his feet) instead of taking room of its own, so the buttons stay on screen.
- **The edit panel upright (360×640):** the green team's box ran off the right edge; the two teams now stack when there is no room side by side.
- **«⏸ En pausa»** touched both edges of a 360 px screen; it is sized by the width too.
- **Screen readers:** the app's name is the page's h1 (the headings started at h2); the language switch is called «Idioma» / «Language» in the language in use, and each button says its language (Català, Español, English). Larger taps for the language buttons (38 px), ‹ Volver (44 px) and the settings' check rows (44 px).
- **What Bolo heard:** «no command» is marked ❔, not a lone dot that read like a stray separator (`· · sin orden`).
- **Words:** EN What's new for 0.18.0 («I’ve got…, and on a golden point…»), EN «Top class!» for «What a level!», CA «Ja fa olor de set!».
- **Kit 1.3.1 clean-up:** the short-screen rule for the share preview (`max-height: calc(100dvh - 240px)` under 480 px high) is gone: the kit's sheet keeps the buttons beside a bigger preview at 640×360. The card's own colours stay (checked light and dark: without them the score is near-black on a light card and a paler blue on a dark one); the comment says why.
- README: voice and jingle, the share card, backup, updates and the 360×640 floor. Tests: 44 px taps on the scoreboard, its menu and edit panel at 640×360, 844×390 and 360×640 in Catalan; the badge holds its words; the hat clears the badge in three seasons; one h1, headings in order, the language switch's names.
- Service worker cache `padel-score-0.18.2`.

## [0.18.1] - 2026-12-05
### Changed
- **Kit 1.3.1** (from 1.3.0), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `padel-score-0.18.1`.

## [0.18.0] - 2026-12-05
### Changed
- Redrew Bolo as the Rally Fighter with a blue headband, court shoes and a racket for each sport. At Golden Point his hair turns bright yellow and spikes up.
- Service worker cache `padel-score-0.18.0`.

## [0.17.1] - 2026-12-05
### Fixed
- **The share card's score:** the sets are written "6-4, 3-6, 10-7". With three sets the big score can take two lines, and the separating dot was left alone at the end of the first one.
- Service worker cache `padel-score-0.17.1`.

## [0.17.0] - 2026-12-05
### Added
- **Kit 1.3.0** (from 1.2.1), with the kit-update workflow (`.github/workflows/kit-update.yml`): the app now takes new kit versions by itself when its tests pass.
- **Bolo's jingle** (`app.json` `sound`, kit/sound.js, pluck timbre): a ball bouncing faster and faster, then up to a high G (C6 G5 C6 G5 C6 E6 G6, 200 bpm). It plays when Bolo is tapped (hub and scoreboard: then the score), `success` on a set (a game in ping pong), `win` on the match, `notice` on a draw, in place of that point's beep. The 5-tap secret plays `success`, the party `win`. One AudioContext for the kit and the scoreboard's beeps (`Match.audio`). Bolo habla off silences them and their vibration; the call waits for the sound and the mic is held from its start.
- **The match result as a share card** (kit/share.js) from the finish screen and from every match in the history: Bolo cheering in today's costume, the winner, the sets from the winner's side, who played whom, the sport, the duration and the date; a preview with Share and Save (smaller on a phone held sideways, so Save stays on the 640×360 screen). It replaces the app's own 1080×1080 card in `fx.js`.
- Service worker cache `padel-score-0.17.0`.

## [0.16.3] - 2026-12-05
### Fixed
- **The scoreboard on a small phone (360×640):** upright, once the sets table and a badge («Bola de partido») filled the middle
  strip, the bottom team's games were pushed off the screen and the top team's name ran into the server pill. Each half now sizes
  its number and games to the height it really has (a size container, `cqh`), the sets table sits to the right of the clock, and
  the badge is smaller upright. Sideways at 640×360 the mic button was squeezed to a thin oval beside the clock; the clock pill
  now wraps the mic under the time instead.
### Changed
- The RV Labs kit goes from 1.2.0 to 1.2.1. The voice picker's own `<select>` can no longer grow past its box, so the app's
  `.voice-pick` grid workaround (`grid-template-columns: minmax(0, 1fr)` and its row and select rules) is gone; only the hint's
  colour and size stay.
- Tests follow the smallest supported screen: every screen at 360×640, 390×844, 412×915, 640×360 and 844×390 in light and dark,
  text at 130 % and 160 % (the browser's own text size), the scoreboard on one screen with two sets and match point, and an
  Android 360×640 phone in the phone test. The 320×568 and 568×320 runs are gone.

## [0.16.2] - 2026-12-05
### Changed
- **Bolo's voice is a bit quicker:** the Spanish clips are recorded again at 1.1× speed (`speech/config.json`, same Piper voice `es_ES-davefx-medium`), so he sounds livelier calling the score. Each RV Labs mascot now has its own voice.

## [0.16.1] - 2026-12-05
### Fixed
- **Large text:** with the phone's text at 160 % the header (the name and the language switch) was about 23 px wider than the
  screen, so the browser zoomed the whole page out. The switch now drops to its own line on the right when they do not fit side by
  side. The voice picker in Ajustes also stays inside the screen at that size.
### Changed
- The RV Labs kit goes from 1.1.0 to 1.2.0. With it, the app's own workarounds are gone:
  - the room for a seasonal hat above Bolo is measured by the kit (`--kit-hat-room-px` on his holder), on the hub and What's new,
    instead of a fixed margin;
  - Bolo's cheer after a tap is drawn at once (the kit counts the 5 secret taps even when he is redrawn);
  - the footer redraws itself on a language change; the app only redraws it for the news dot;
  - the intro waits under the kit's own `kit-intro` class (kit.css hides the app), not an app class and rule.
  The intro animation and the What's new page stay the app's: the intro animates the real hub (the name letter by letter, Bolo,
  his bubble, the buttons), and What's new keeps Bolo and his bubble, which the kit's layer and page title cannot draw.
- The phone test checks text at 160 % (was 130 %), and the costume test that the hat stays under the sport switch and ‹ Volver.
- Service worker cache `padel-score-0.16.1`.

## [0.16.0] - 2026-12-05
### Added
- **Bolo's Spanish voice is recorded.** Every Spanish line he says during a match (each score, game, set, tie-break, set point,
  undo, the score on request, the start, pause, resume and time warnings, and his comments) is a clip recorded with Piper, an
  open-source voice, and plays the same on every phone. A line is said sentence by sentence, so a score built from parts is
  covered. The clips (423, about 3.6 MB) are downloaded in the background and kept for offline use, across releases.
- **Ajustes → Voz: choose the phone's voice** for what has no recording (Catalan, English, players' names, the score summary at
  the end of a match). The phone's voices are ranked, so the robotic ones no phone wants are never picked by themselves.
### Changed
- Voice out runs on the RV Labs kit's `kit/speech.js` (the kit goes from 1.0.0 to 1.1.0).
  The phone's voice speaks at its natural rate (it was 1.05). The mic is still held while Bolo talks and for 700 ms after.
- Every spoken line ends with punctuation, so a sentence has one recording wherever it falls.
- `npm run speech` records what is missing (`speech/phrases.mjs` plays thousands of matches through the real engines to list every
  sentence); `npm test` fails when a Spanish sentence has no clip.
- Service worker cache `padel-score-0.16.0`; the clip cache `padel-score-speech` survives releases.
### Tested
- 4,000 random matches through the engines: 100% of spoken Spanish lines are recordings, except the end-of-match summary.
- A browser test plays the clips with the mic held; a real Chrome run played real clips to the end.

## [0.15.0] - 2026-12-05
### Added
- **Bolo dresses up for the day.** A Santa hat from 1 December to 6 January, a witch hat at Halloween, a party hat on his birthday (6 November) and a gold one on New Year's Day, a rose on Sant Jordi and sunglasses in July and August. On every Bolo: the hub, What's new, the scoreboard and the finish screen. The hats sit on his hair, and the hub leaves room above him so a hat never covers the sport switch.
- **Your data** (Ajustes → Tus datos): «Exportar mis datos» saves your settings and names, the history, a match in progress and the language to a file (the share sheet on a phone); «Importar» brings it back on this or another phone, after saying what the file holds and asking. A file from another app is refused.
- **Secrets.** Bolo has a few, never during a match (how to find them is in `SPEC.md`, not here: this page is in the app). New line pool `secret` in `data/lines.json`.
### Changed
- **The shared parts run on the RV Labs kit** (`kit/`, a checked copy from rvlabs-skeleton): languages, the footer and the install button, What's new and the changelog, updates and the intro's decision. Everything looks and works as before, except:
  - The footer reads «Padel Score v0.15.0 · Novedades · RV Labs»: only «Novedades» is a link now, and the version is plain text.
  - On an iPhone the install help now gives the iPhone steps (Share, then «Añadir a pantalla de inicio») instead of the browser-menu steps.
  - The first language is also picked from the phone's other preferred languages, not only the first one.
- **`app.json`** says what the app is; the head tags, the README header and the manifest are written from it (`node kit/tools/app-json.mjs`). The README pitch now matches the link preview: "Bolo keeps your padel score and calls every point out loud."
- Service worker cache `padel-score-0.15.0`; the kit files and `app.json` are cached for offline use.
### Tested
- `npm test` also runs the kit check, the app.json check and the new `scripts/test-phone.mjs`: an emulated iPhone (390×844, 375×667) and Android phone (412×915), touch only: the hub, Ajustes, What's new, a match set up upright, played in landscape and turned back; the install help each phone gets; the notch and home bar (simulated insets); the installed app; an update and offline; the text at 130 %. CI runs it on every push (`.github/workflows/test.yml`).
- `test-browser.mjs`: a backup round trip with a real player's data (export, wipe, import, every key back byte for byte; another app's file refused); the costumes on the hub and the scoreboard; the secrets, and nothing during a match.
- Every season on every mood of Bolo (and gold and ping pong), light and dark, with the kit's contact sheet. Screenshots at 320×568, 390×844, 568×320 and 844×390, light and dark.

## [0.14.0] - 2026-12-05
### Changed
- **The scoreboard has no dark band in the middle.** The two halves fill the screen and meet at a white line. The clock, the mic, the sets, Bolo, Deshacer and ••• float over that line, and a tap between them counts for the half below. Bolo drifts slowly over the line (not with reduced motion).
- **New colours for the two halves, to tell them apart from far away.** Red is deeper, with white numbers. Green is bright, with dark numbers, a dark serve ring and a dark server pill. The sides now differ in lightness and not only in hue. The names stay «rojo» and «verde», on screen and by voice. The summary between games and the confetti use the same pair.
- Upright, the strip between the halves takes their colours.
- **Bolo is about twice as big on the scoreboard.** Deshacer is no longer a big gold button: it and ••• are two small outlined buttons side by side, and the room goes to Bolo. Powered up he grows less (1.12), since he starts bigger.
- Service worker cache `padel-score-0.14.0`.
### Tested
- Screenshots at 844×390, 568×320, 390×844 and 320×568, padel and ping pong, with the sets showing and a golden point.

## [0.13.0] - 2026-12-05
### Added
- **What's new** (`#/news`): a short page for players, in Bolo's words, in ES, CA and EN, from `data/news.json`. The footer now reads «Padel Score v0.13.0 · Novedades» and leads to it, with a red dot while there is news you have not seen (a new player has nothing new; a player from before this page sees the dot once). Below the news, a link opens this technical changelog inside the app (`#/changelog`). Both work offline.
### Fixed
- **A new version was ignored until the app was reopened** when the app had just been installed in the same visit. Now only the very first install is skipped: any later version reloads the app once, as soon as it is free.
- **The app no longer reloads for an update while you are busy:** in the middle of a match (as before) or with names typed on the new-match screen. It waits until you leave that screen. The match in progress is kept as always.
- **The top bar could flash before the intro**, because the intro only started once Bolo's lines had loaded. A small script in `index.html` now decides the intro before the first paint and keeps the app hidden until it starts (at most 3.5 s, whatever happens). The intro itself is unchanged.
- Service worker cache `padel-score-0.13.0`; `CHANGELOG.md` and `data/news.json` are cached for offline use.
### Tested
- `test-browser.mjs`: the update flow with a real service worker (no reload on the first install; a release during a match waits until you leave the scoreboard, then reloads once and the match is still there; another release waits for typed names on the setup screen; offline the app, What's new and the changelog still open); no frame shows the top bar before the intro; the app shows after 3.5 s if Bolo's lines never arrive; no intro on What's new; the footer, the dot, What's new and the changelog in ES and EN; both pages fit at 320×568, 375×667 and 390×844 in ES, CA and EN, light and dark.
- `validate.mjs` checks `data/news.json`: ids newest first, every version and date in this file, text in ES, CA and EN.

## [0.12.4] - 2026-12-05
### Changed
- Tooling only, nothing changes in the app. The scripts now need only Node and Google Chrome: the browser test and the icon script drive Chrome through `playwright-core` (no more bundled Chromium, uv, Python or resvg).
- `scripts/make-icons.mjs` also writes `docs/mascot.svg`. The icons were redrawn with Chrome and look the same.
- `scripts/validate.mjs` also checks that every file in the service worker's list exists, that `index.html` has its tags (favicon, theme colours, link preview) and that the manifest is complete.
- Service worker cache `padel-score-0.12.4`.
### Tested
- `test-browser.mjs` runs on Google Chrome. Chrome on a desktop has a share sheet, so the test takes it away to keep checking that the result card downloads. New test: the language switch (ES, CA, EN, kept after a reload) and the setup and settings screens at 320×568 and 390×844.

## [0.12.3] - 2026-12-05
### Changed
- The **RV Labs** link in the footer and the README now goes straight to https://rvlabs.app/, the site's new address.
- Service worker cache `padel-score-0.12.3`.

## [0.12.2] - 2026-12-04
### Changed
- **Link preview in English:** the card (`icons/og.png`) and its `og:description` now say "Bolo keeps your padel score and calls every point out loud." The image URL carries `?v=2` so chat apps fetch the new card.
- `docs/mascot.svg` and `docs/phones.png` show the redrawn Bolo.
- Service worker cache `padel-score-0.12.2`.

## [0.12.1] - 2026-12-04
### Changed
- Redrew Bolo's base and powered-up forms with distinct hair silhouettes, a new expression, and a golden aura.
- Synchronized the power-up's rising charge and impact sound with a gold pulse and an expanding ring across the scoreboard.

## [0.12.0] - 2026-12-04
### Added
- **Link preview.** A shared link shows a card with Bolo, the name and one line (`icons/og.png`, Open Graph and Twitter tags).
- **RV Labs link** in the footer, next to the version.
- **`?intro` in the URL plays the intro again**, for testing and screenshots. Reduced motion still turns it off.
### Changed
- The page title is «Padel Score · Bolo». The PNG icon is also linked as a favicon fallback.
- New README, with the long parts moved to `docs/DEVELOPMENT.md`.
### Tested
- `test-browser.mjs`: a tap skips the intro, a reload does not replay it, `?intro` forces it, reduced motion stops it, the hub works after it, and the footer has the RV Labs link.

## [0.11.2] - 2026-11-13
### Fixed
(Found by playing ping pong matches at 844×390, 568×320 and 390×844.)
- **«¡Gana Verde!» and green's row in the set scores were still blue.** They are green.
- **An undo left the old badge** («Cambio de campo») on the board for a few seconds.
- **Powered-up Bolo covered the badge** («Bola de partido»). He grows less (1.25 instead of 1.4) and the streak flame hides while his hair is gold. Upright he no longer leaves the screen.
- **The streak count touched the games box** at 10 in a row on a small phone. The flame now sits above the number.
- **The first bubble cut the server's name** («¡Que empiece el partido! Saca…»). Bolo says who serves first.
- **A change of ends in the middle of a game said «Cambio de campo» twice** on the summary.
- **Upright, Bolo's dark hollow spilled** onto the half above the band.

## [0.11.1] - 2026-11-13
### Changed
- **The middle band of the scoreboard is the net.** It has a mesh pattern and each side fades into the colour of the half next to it, so it no longer looks like a separate box. The clock and the mic sit on the net's white tape, Bolo rests in a soft hollow of the mesh, and the undo and ••• buttons have the same white edge.

## [0.11.0] - 2026-11-13
### Added
- **Intro.** When the app opens, Bolo drops in like a ball, squashes on the bounce and the title pops in letter by letter (about 1 s, once per app open, a tap skips it).
- **Match start.** After the Start tap the court lines draw themselves and a ball flies to the server's half. It never blocks a tap.
- **Rolling numbers.** A point slides the old number out and the new one in (the other way for an undo), the half that scored flashes, and the games number pops.
- **Vibration** (Android): a short buzz for a point, a double buzz for a game, longer for a set and the match.
- **Streaks.** 3 or more points in a row show a flame with the count on that half, a flame on Bolo and «¡En racha!». At 5 in a row Bolo says it once.
- **Confetti** in the winner's colour for a game, more for a set, most for the match.
- **Share card.** «Compartir» on the finish screen and on each match in the history builds an image (score, names, date, Bolo with a trophy) and opens the phone's share sheet. A desktop browser saves the image.
- **History as scorecards.** One card per match: a row per team with a box per set, the winner in bold with its colour on the edge.
- **Bolo is alive on the hub.** He blinks, breathes, follows your finger, and a tap makes him jump, cheer and say another line.
- **Court lines** behind the hub.
- All motion is off when the phone asks for reduced motion. New file `fx.js`.
### Fixed
- **A long player name pushed the summary between games off the screen.** It is now cut with «…», as on the scoreboard.
- **History, ping pong match ended early:** the games won showed as one more game («11-9 9-11 1-1»).
### Tested
- `test-browser.mjs` also checks the intro (plays once), the court at the start, the rolling number, the flame at 3 in a row and after an undo, confetti for a game and the match, the saved share card, the scorecard, and a long player name at every size.

## [0.10.0] - 2026-11-12
### Added
- **Voice numbers in the heard log.** At the top: how each team's points were scored (🎙 voice, 👆 tap, ⌚ band, with the share by voice) and how much of the match the mic was really listening. An undone point leaves the count. The history shows the voice share per team on each match («🎙 68% · 49%»), so one match tells whether a word works.
- **Mic gaps in the heard log.** When the mic takes 2 s or more to restart (outside Bolo's own talking), the log says «mic gap N s»: a word said then left no other trace. The listening time counts only while a recognizer is really running: Chrome ends one every few seconds and starts the next, and those waits are not listening.
- **A browser test** (`scripts/test-browser.mjs`, `npm install` once): plays padel and ping pong in a real Chromium with real taps and a fake recognizer, at 568×320, 844×390, 320×568 and 390×844, light and dark, and checks that nothing is cut off.
### Fixed
(Found by the new browser test and the screenshots of two full matches.)
- **844×390: the team name was squeezed** against the serve pill and clipped at the top (the v0.9.0 sizes were about 13 px too tall). The points are a little smaller (64vh instead of 68vh).
- **Portrait: the summary title ran off the screen** («Cambio de campo» was sized by height, 100 px on a tall phone, and wrapped to 3 lines). In portrait it is sized by width.
- **320 px wide, ping pong: the language switcher stuck out** past the right edge («Ping pong Score» was too wide). The title is smaller on narrow screens.
- **Bolo's bubble showed the top of a cut-off third line** under its 2 lines.

## [0.9.0] - 2026-11-12
### Changed
- **Blue is now green.** The second team is «Verde» (Verd, Green) on every screen, in Bolo's calls and in the help. «Verde» is easier for the phone to recognise than «azul». The green (#0f8a3c, white text 4.45:1) is a little darker than the red, so the white numbers stand out on both. Saved matches and history keep working: inside the app the team is still `blue`.
- **Voice:** «verde», «verd», «green» and near misses («berde», «verdi», «verte»…) score for green. «Azul» and «turquesa» still work.
- **Bigger scoreboard.** The numbers use Oswald, a tall, narrow scoreboard font, so they can be taller in the same width: the points are about 20% taller (265 px instead of 218 at 844×390), and games, names and the summary numbers are bigger too.
### Tested
- `test-voice.mjs`: 59 tests (verde, verd, green, berde, strict «punto verde», azul still works). In the browser: no overflow with «AD» and «40» at 568×320, 844×390, 1280×800 and 390×844; Bolo says «Ventaja verde»; the summary shows «Juego verde».

## [0.8.2] - 2026-11-12
### Changed
- **Say «turquesa» for a blue point.** In the last match «azul» scored only 49% of blue points by voice (31 of 63; the rest by tap or band) against 68% for «rojo». The missed «azul»s left nothing in the heard log, so more near-miss spellings would not help: «turquesa» has hard T and K sounds that should carry from the far end. «Azul» keeps working. Strict mode: «punto turquesa». The Ajustes help says it.

## [0.8.1] - 2026-11-11
### Fixed
- **The summary between games closed itself at once.** The tap that wins a game draws the summary under the finger, and the same tap's click landed on it and closed it. Clicks in its first 0.8 s are now ignored, so it stays its 6 s (or until a later tap).
- **The clock did not fit with a long time limit** (1:30:00). It now shrinks to fit the centre column when it shows hours, and the mic button wraps under it when needed.
### Tested
- In the browser at 844×390: the game-winning tap followed by its click on the summary; the summary stays up after 3 s and a later tap closes it. The 90-minute clock fits at 568×320, 844×390 and 1280×800.

## [0.8.0] - 2026-11-11
### Added
- **Bolo powers up.** When his hair turns gold (set point, match point, golden point), he now grows bigger with a short shake, gets red eyes and crackling bolts, the screen flashes twice and a rising power-up sound plays. It fires once, when the gold appears.
- **Short ping pong match:** "1 juego a 6" in Ajustes › Partido. One game to 6, win by 2, serve every point from 5-5, ends change at 3. The one-game option at 11 is now labelled "1 juego a 11".
### Tested
- `test-pingpong.mjs`: 10 tests, including the short game. In the browser at 844×390: a short match to 5-0 (ends changed at 3, match point badge, the power-up with flash, sparks and bigger Bolo).

## [0.7.0] - 2026-11-10
### Added
- **Ping pong.** A big Pádel | Ping pong switch at the top of the home screen. The choice is remembered and changes the whole app: orange accent, an orange Bolo with no seam, the title, Ajustes, the new-match screen and the 🏓 icons.
- Ping pong rules (`pingpong.js`, 9 tests): games to 11, win by 2; best of 1, 3 or 5 (default 3); serve changes every 2 points and every point from 10-10; the first receiver serves the next game; ends change after each game and at 5 in the deciding game; singles and doubles with the official rotation (A1→B1→A2→B2, receivers swap at 5 in the deciding game).
- Ping pong calls ("cinco tres", "diez iguales", "Bola de juego", "Juego rojo. Uno cero") and Bolo's own lines for the table. The summary screen lists every game played ("11-9 · 11-13"). History entries show 🎾 or 🏓.
### Tested
- In the browser at 844×390: a ping pong singles match (11-9, 11-13, 11-4, 74 taps), every point checked against an independent rules model (points, games, server, sides); a ping pong doubles game (serve order and the receiver swap at 5); and a full padel match (6-4, 6-7, 10-8, 121 taps) checked against scoring.js. No mismatches.

## [0.6.2] - 2026-11-10
### Changed
- Match buttons use clean line icons (drawn as inline SVG) instead of emoji: undo, ••• menu, fix, sound on/off, pause, exit and the mic.

## [0.6.1] - 2026-11-10
### Changed
- Match screen: one big gold **Deshacer** button. Fix, Bolo's voice, pause and exit moved into a ••• menu (tapping a half while it is open only closes it, so no point is scored by mistake).
- A narrower centre and a smaller Bolo leave more room for the points (up to 56% of the height) and the games.

## [0.6.0] - 2026-11-10
From Guille's first real match, with a tablet on the net.
### Added
- A big black summary after every game, set and tie-break change of ends, for 6 s (tap to close, the next point closes it too): who won the game, the games (or sets) huge in team colours, the set scores, who serves next, and "⇄ Cambio de campo" when it is time to change.
- ⚙️ Ajustes → Lados: red and blue swap sides on the screen at every change of ends (after games 1, 3, 5…, every 6 tie-break points, after an odd set). Off by default. Undo swaps them back. The remote stays ⏮ red, ⏭ blue.
- When the time limit ends the match, the end screen offers "⏳ +30 min" and "∞ Sin límite": the match opens again with the same score. The time spent on the end screen does not count.
- A point heard by voice plays a louder three-note sound, so you know from the far end of the court that it was heard.
- Looser voice words for colours shouted from far away ("rollo", "royo", "a sur", "hazul"…), in normal mode only. Strict mode is unchanged.
### Changed
- The scoreboard is built to be read from 5 m: points up to half the screen height, games in a big box, team names bigger, the sets and clock bigger. The serving side has a thick yellow ring and a yellow pill with the server's name. Bolo is smaller.

## [0.5.1] - 2026-11-09
### Changed
- The band shows the winner and every set at the end ("¡Gana Guille · Ana!", "6-4 · 6-7 · 10-8"), "Súper tie-break" during it, and "Tie-break" next to 6-6.
### Fixed
- Bolo's bubble no longer slips under the buttons on a short screen (two lines at most, Bolo shrinks instead), and Bolo is sized by the height Chrome's bars leave free.
- Bubble sentences start with a capital ("Juego rojo. Seis iguales.").
### Tested
- A full match (6-4, 6-7, 10-8) on an Android 17 emulator with Chrome 149, scored only with Android media buttons (the band's path): 127 presses, every score equal to scoring.js, including a game with the phone locked, a paused match, golden point, undo and undo from the finish.

## [0.5.0] - 2026-11-09
### Added
- ⚙️ Ajustes → Mando → «Pulsera o mando Bluetooth». During a match the app plays a silent track, so the music buttons of a band (Mi Band via Mi Fitness), watch or headphones control the score: ⏮ point red, ⏭ point blue, ⏯ undo. The band shows the score as the "song" (points as title, games as artist).
- Bluetooth remotes and keyboards: ← / PageUp point red, → / PageDown point blue, ↑ / ↓ / Backspace undo. The same action twice within 400 ms counts once. Every remote press is in the heard log (⌚), and so is each unknown key the first time, so a new clicker can be mapped.
### Fixed
- The empty mic-test box no longer shows in Ajustes before the test runs.

## [0.4.2] - 2026-11-07
### Fixed
- Voice control never started in a match on Android (broken since 0.3.2). The mic started, Bolo's first line paused it at once, and a recognizer aborted before it starts may never report that it ended, so the loop waited forever. Now the mic waits for Bolo's line before starting, a stopped recognizer is dropped at once, and one that does not start within 5 s is replaced ("mic stuck: restart" in the heard log).
### Added
- The 🎙 next to the clock turns voice control on and off during the match (slashed when off). Each tap is in the heard log.

## [0.4.1] - 2026-11-07
### Added
- ⚙️ Ajustes → «Probar micrófono»: asks for the mic permission inside the tap, shows the permission state before and after, then listens for 6 seconds and shows what Bolo heard. When something fails it says how to fix it (site blocked in Chrome, or the Google app without mic permission) and the result can be copied.

## [0.4.0] — 2026-11-06
### Changed
- **The new-match screen has only the essentials:**
  - player names
  - who serves first ("1.º en Rojo" shows only when both names of a team are filled in)
  - "¡A jugar!"
  - one line with the rules in use, which links to Ajustes
- **New ⚙️ Ajustes page** on the main screen, for the format, the 40-40 rule, the third set, court time and voice. Every change is saved at once and is the default for every new match. Names and the serve are remembered too.

## [0.3.2] — 2026-11-06
### Fixed
- **Voice control did not listen on Android.** The microphone is now requested inside the "¡A jugar!" / "Continuar" tap, which is where Chrome on Android shows the permission prompt. Before, the first request came from a timer, Chrome could refuse it, and the app then stopped listening for the whole match.
- **A blocked mic is now visible.** A red banner explains how to allow it in Chrome or in the Android settings. Tapping it asks again.
- The app no longer waits forever on a phone that reports Bolo is "still talking". The mic comes back at the latest after three times the expected length.
- Mic errors ("audio-capture", "network") retry with a growing pause.
- "Lo que oyó Bolo" now records "mic on" and every mic problem.

## [0.3.1] — 2026-11-06
### Fixed
Found by playing a full match point by point (7-6, 3-6, 10-8 in the super tie-break):
- **Bolo celebrates on the finish screen.** Before, the result covered him.
- **"Bola de set" / "Bola de partido" stays on screen** for as long as it is true. Before, it went away after 4 seconds.
- **Tie-break sets read 7-6⁵,** with only the loser's tie-break points. This applies to the scoreboard and the finish screen.
- **At the end of the match the screen may sleep and the mic stops,** so a phone left on the finish screen doesn't drain the battery. Undoing the last point turns both back on.

## [0.3.0] — 2026-11-06
### Added
- **"Lo que oyó Bolo":** a log of every phrase the mic heard, with what it did:
  - ✅ done
  - 🔇 ignored because Bolo was talking
  - ↺ repeat
  - · no command
  - ⚠️ error
  - 👆 taps, since a tap often means the voice missed
- Open it from the ✏️ panel during a match, from the finish screen or from the history. **Copiar para enviar** copies it as text, ready for WhatsApp.
- The 10 newest matches keep their log.

## [0.2.1] — 2026-11-06
### Fixed
- **A new version now shows without closing the app.** It checks for updates every time it comes back to the screen. When a new version arrives it reloads by itself, or after you leave the scoreboard if you are mid-match. The old cache is deleted.
- The offline cache is now named after the version, so every release replaces it.

## [0.2.0] — 2026-11-06
### Added
- **Bolo goes gold on every golden point** (and on the star point's third deuce), with his fierce face, because the next point decides the game. His hair turns back to black after the point.

### Fixed
- Bolo's ball no longer turns black on the scoreboard when you open a match from the main screen (two drawings shared one colour id).

## [0.1.0] — 2026-11-06
### Added
- **Bolo**, the mascot: a padel ball with big eyes that follow your taps and spiky black hair. The hair turns gold on set point, match point and the win.
- **Match setup**, saved as defaults:
  - Doubles or singles, teams Rojo and Azul with optional player names.
  - At 40-40: golden point, advantage or star point.
  - Third set as a super tie-break to 10 or a normal set.
  - Court time limit and first serve (or a random draw).
- **Landscape scoreboard:**
  - Tap a half to give that team a point.
  - Unlimited undo, plus an edit panel for points, games and the server.
  - Serve rotation, change of ends, tie-breaks, set point and match point.
  - A portrait fallback.
- **Voice out:** Bolo calls the score umpire style, server's score first, with a short comment on games and sets.
- **Voice in:** "rojo" / "azul" (or "punto rojo"), "deshacer", "marcador" and "pausa" in ES, CA and EN. A strict mode accepts only "punto + colour". The mic pauses while Bolo talks.
- **Time limit:** warnings at 5 and 1 minute, then a last game. The leader wins, and a draw is possible.
- **Match history** and a match in progress that survives a reload.
- **Installable PWA** (offline shell) and ES / CA / EN.
