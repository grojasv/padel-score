# Phone check: what only a real phone can confirm

`scripts/test-phone.mjs` runs the app in emulated phones (Chrome with an iPhone's and an Android's size, touch and user agent). These need your hands:

- [ ] **Voice on court** (Android Chrome): «rojo» and «verde» score from the far end; the mic pauses while Bolo talks and comes back.
- [ ] **Bolo's voice**: the spoken score is clear and loud enough outdoors, in ES, CA and EN (and the CA fallback note if there is no Catalan voice).
- [ ] **Bluetooth remote or band**: ⏮ red, ⏭ green, ⏯ undo, also with the screen off; the score shows on the band.
- [ ] **Screen stays on** through a whole match, and the match survives a call, the lock button and a swipe away.
- [ ] **Install**: Android's own prompt, and on iPhone Share → «Añadir a pantalla de inicio»; the icon, name and splash look right.
- [ ] **Update**: after a release, the installed app reloads once when opened again, never in the middle of a match.
- [ ] **Notch and home bar** in the installed app, upright and in landscape: nothing under them, the scoreboard reaches the edges.
- [ ] **Larger text** (Android «Tamaño de fuente», iPhone Texto más grande): the hub, Ajustes and the scoreboard still read well.
- [ ] **Backup**: «Exportar mis datos» opens the share sheet; the file imports on another phone and the history is all there.
- [ ] **Secrets and the Santa hat**: 5 quick taps on Bolo, a long press on the version; the hat looks right on your screen.
