// Padel Score: the hub (Bolo, new match, setup, history) and the shell (languages, install, footer).
// No build step. The scoreboard lives in match.js, the rules in scoring.js, voice input in voice.js, Bolo in mascot.js.
// The shared parts run on the RV Labs kit (kit/, never edited here; docs/KIT.md in rvlabs-skeleton): languages, the footer
// with the install button, What's new and the changelog, updates, backup (in Ajustes), costumes and secrets.
(() => {
  const VERSION = '0.20.3'; // keep in sync with CHANGELOG.md and CACHE in sw.js (scripts/validate.mjs checks)
  // The names below come from app.json (node kit/tools/app-json.mjs checks that they agree).
  const ID = 'padel-score';
  const STORE = 'padel-score'; // the storage prefix: every key is padel-score.<key>
  const NAME = 'Padel Score';
  const LANGS = ['es', 'ca', 'en'];
  const KEY = { setup: `${STORE}.setup`, current: `${STORE}.current`, log: `${STORE}.log`, keywords: `${STORE}.keywords` };
  Kit.config({ id: ID, name: NAME, version: VERSION, prefix: STORE });

  const TEXT = {
    language: { es: 'Idioma', ca: 'Idioma', en: 'Language' },
    newMatch: { es: 'Nuevo partido', ca: 'Partit nou', en: 'New match' },
    continue: { es: 'Continuar partido', ca: 'Continua el partit', en: 'Continue match' },
    history: { es: 'Historial', ca: 'Historial', en: 'History' },
    noHistory: { es: 'Aún no hay partidos. ¡La pista te espera!', ca: 'Encara no hi ha partits. La pista t’espera!', en: 'No matches yet. The court is waiting!' },
    noHistoryPP: { es: 'Aún no hay partidos. ¡La mesa te espera!', ca: 'Encara no hi ha partits. La taula t’espera!', en: 'No matches yet. The table is waiting!' },
    setup: { es: 'Preparar partido', ca: 'Prepara el partit', en: 'Match setup' },
    mode: { es: 'Modalidad', ca: 'Modalitat', en: 'Format' },
    doubles: { es: 'Dobles', ca: 'Dobles', en: 'Doubles' },
    singles: { es: 'Individual', ca: 'Individual', en: 'Singles' },
    teams: { es: 'Equipos', ca: 'Equips', en: 'Teams' },
    red: { es: 'Rojo', ca: 'Vermell', en: 'Red' },
    blue: { es: 'Verde', ca: 'Verd', en: 'Green' },
    player: { es: 'Jugador', ca: 'Jugador', en: 'Player' },
    namesOpt: { es: 'nombres opcionales', ca: 'noms opcionals', en: 'names optional' },
    deuce: { es: 'En 40-40', ca: 'A 40-40', en: 'At 40-40' },
    golden: { es: 'Punto de oro', ca: 'Punt d’or', en: 'Golden point' },
    advantage: { es: 'Ventaja', ca: 'Avantatge', en: 'Advantage' },
    star: { es: 'Star point', ca: 'Star point', en: 'Star point' },
    starHelp: { es: 'Ventaja dos veces; al tercer iguales, punto de oro.', ca: 'Avantatge dues vegades; al tercer iguals, punt d’or.', en: 'Advantage twice; on the third deuce, golden point.' },
    third: { es: 'Tercer set', ca: 'Tercer set', en: 'Third set' },
    stb: { es: 'Súper tie-break a 10', ca: 'Súper tie-break a 10', en: 'Super tie-break to 10' },
    fullSet: { es: 'Set normal', ca: 'Set normal', en: 'Normal set' },
    format: { es: 'Al mejor de 3 sets a 6 juegos, tie-break a 7 en el 6-6.', ca: 'Al millor de 3 sets a 6 jocs, tie-break a 7 al 6-6.', en: 'Best of 3 sets to 6 games, tie-break to 7 at 6-6.' },
    time: { es: 'Tiempo de pista', ca: 'Temps de pista', en: 'Court time' },
    noLimit: { es: 'Sin límite', ca: 'Sense límit', en: 'No limit' },
    min: { es: 'min', ca: 'min', en: 'min' },
    timeHelp: { es: 'Bolo avisa a los 5 y a 1 minuto. Al acabar el tiempo se juega el último juego. Si os quedáis más, al final puedes sumar 30 minutos o quitar el límite.', ca: 'En Bolo avisa als 5 i a 1 minut. En acabar el temps es juga l’últim joc. Si us quedeu més, al final pots sumar 30 minuts o treure el límit.', en: 'Bolo warns at 5 and 1 minute. When time is up, the current game is the last. If you stay on, the end screen can add 30 minutes or remove the limit.' },
    sidesLegend: { es: 'Lados', ca: 'Costats', en: 'Sides' },
    sides: { es: 'Rojo y verde cambian de lado en cada cambio de campo', ca: 'Vermell i verd canvien de costat a cada canvi de camp', en: 'Red and green swap sides at every change of ends' },
    sidesHelpPP: { es: 'Como en la mesa: tras cada juego y a los 5 puntos del último juego. Apagado, rojo siempre a la izquierda. El mando no cambia: ⏮ rojo, ⏭ verde.', ca: 'Com a la taula: després de cada joc i als 5 punts de l’últim joc. Apagat, vermell sempre a l’esquerra. El comandament no canvia: ⏮ vermell, ⏭ verd.', en: 'As at the table: after each game and at 5 points in the last game. Off: red always on the left. The remote stays the same: ⏮ red, ⏭ green.' },
    sidesHelp: { es: 'Como en la pista: tras los juegos 1, 3, 5…, cada 6 puntos del tie-break y tras un set impar. Apagado, rojo siempre a la izquierda. El mando no cambia: ⏮ rojo, ⏭ verde.', ca: 'Com a la pista: després dels jocs 1, 3, 5…, cada 6 punts del tie-break i després d’un set senar. Apagat, vermell sempre a l’esquerra. El comandament no canvia: ⏮ vermell, ⏭ verd.', en: 'As on court: after games 1, 3, 5…, every 6 tie-break points and after an odd set. Off: red always on the left. The remote stays the same: ⏮ red, ⏭ green.' },
    serve: { es: 'Saque inicial', ca: 'Servei inicial', en: 'First serve' },
    draw: { es: 'Sortear', ca: 'Sorteja', en: 'Random' },
    firstOf: { es: '1.º en {t}', ca: '1r a {t}', en: '1st for {t}' },
    voice: { es: 'Voz', ca: 'Veu', en: 'Voice' },
    talk: { es: 'Bolo canta el marcador', ca: 'En Bolo canta el marcador', en: 'Bolo calls the score' },
    listen: { es: 'Control por voz: di «rojo» o «verde»', ca: 'Control per veu: digues «vermell» o «verd»', en: 'Voice control: say “red” or “green”' },
    voiceOn: { es: 'Control por voz', ca: 'Control per veu', en: 'Voice control' },
    detector: { es: 'Detector de voz', ca: 'Detector de veu', en: 'Voice detector' },
    detector1: { es: 'Detector 1 · Navegador', ca: 'Detector 1 · Navegador', en: 'Detector 1 · Browser' },
    detector2: { es: 'Detector 2 · Palabras clave', ca: 'Detector 2 · Paraules clau', en: 'Detector 2 · Keyword spotting' },
    keywordHeading: { es: 'Entrenad las cuatro voces', ca: 'Entreneu les quatre veus', en: 'Train all four voices' },
    keywordOrder: { es: 'Dejad la tablet en la red y elegid el orden de los jugadores.', ca: 'Deixeu la tauleta a la xarxa i trieu l’ordre dels jugadors.', en: 'Leave the tablet on the net and pick a player order.' },
    keywordHelp: { es: 'Elegid un color. Cada pitido indica el turno del siguiente jugador. Decid el comando dos veces, con una pausa.', ca: 'Trieu un color. Cada xiulet indica el torn del següent jugador. Digueu l’ordre dues vegades, amb una pausa.', en: 'Pick a color. Each beep cues the next player. Say the command twice, with a pause.' },
    keywordRepeat: { es: 'Repetid el entrenamiento con el otro color.', ca: 'Repetiu l’entrenament amb l’altre color.', en: 'Repeat for the other color.' },
    keywordTrain: { es: 'Entrenar {color}', ca: 'Entrena {color}', en: 'Train {color}' },
    keywordReady: { es: 'Listo', ca: 'A punt', en: 'Ready' },
    keywordFour: { es: '4 voces', ca: '4 veus', en: '4 voices' },
    keywordNeeded: { es: 'Entrena los dos colores en Ajustes para puntuar con el Detector 2.', ca: 'Entrena els dos colors a Ajustos per puntuar amb el Detector 2.', en: 'Train both colors in Settings to score with Detector 2.' },
    keywordUnavailable: { es: 'El Detector 2 no está disponible en este navegador.', ca: 'El Detector 2 no està disponible en aquest navegador.', en: 'Detector 2 is unavailable in this browser.' },
    keywordWait: { es: 'Prepárate', ca: 'Prepara’t', en: 'Get in position' },
    keywordPlayer: { es: 'Jugador {n} de {total}', ca: 'Jugador {n} de {total}', en: 'Player {n} of {total}' },
    keywordSpeak: { es: 'Di tu comando para {color}', ca: 'Digues la teva ordre per a {color}', en: 'Say your {color} command' },
    keywordExample: { es: 'Prueba «punto {color}».', ca: 'Prova «punt {color}».', en: 'Try “point {color}”.' },
    keywordProgress: { es: '{n} de {total} llamadas oídas', ca: '{n} de {total} crides oïdes', en: '{n} of {total} calls heard' },
    keywordRetry: { es: 'Faltan ejemplos. Vuelve a grabar este color y deja una pausa entre llamadas.', ca: 'Falten exemples. Torna a gravar aquest color i deixa una pausa entre crides.', en: 'Too few samples. Record this color again and pause between calls.' },
    keywordError: { es: 'No se pudo usar el micrófono. Comprueba el permiso e inténtalo otra vez.', ca: 'No s’ha pogut fer servir el micròfon. Comprova el permís i torna-ho a provar.', en: 'Could not use the microphone. Check its permission and try again.' },
    keywordSaveError: { es: 'No se pudieron guardar los ejemplos en esta tablet.', ca: 'No s’han pogut desar els exemples en aquesta tauleta.', en: 'Could not save your samples on this tablet.' },
    keywordOpening: { es: 'Abriendo el micrófono…', ca: 'Obrint el micròfon…', en: 'Opening the microphone…' },
    keywordCancel: { es: 'Cancelar grabación', ca: 'Cancel·la la gravació', en: 'Cancel recording' },
    strict: { es: 'Modo estricto: solo «punto rojo» / «punto verde»', ca: 'Mode estricte: només «punt vermell» / «punt verd»', en: 'Strict: only “point red” / “point green”' },
    voiceHelp: { es: 'También: «deshacer», «marcador», «pausa». Funciona en Chrome con conexión. El micro se pausa mientras Bolo habla.', ca: 'També: «desfés», «marcador», «pausa». Funciona a Chrome amb connexió. El micro es pausa mentre en Bolo parla.', en: 'Also: “undo”, “score”, “pause”. Works in Chrome with a connection. The mic pauses while Bolo talks.' },
    noVoice: { es: 'Este navegador no reconoce la voz. Usa Chrome para el control por voz.', ca: 'Aquest navegador no reconeix la veu. Fes servir Chrome per al control per veu.', en: 'This browser has no speech recognition. Use Chrome for voice control.' },
    start: { es: '¡A jugar!', ca: 'A jugar!', en: 'Play!' },
    settings: { es: 'Ajustes', ca: 'Ajustos', en: 'Settings' },
    settingsHelp: { es: 'Las reglas de tus partidos. Se guardan al momento y se usan en cada partido nuevo.', ca: 'Les regles dels teus partits. Es desen al moment i s’usen a cada partit nou.', en: 'The rules for your matches. Saved straight away and used for every new match.' },
    saved: { es: 'Guardado', ca: 'Desat', en: 'Saved' },
    remoteLegend: { es: 'Mando', ca: 'Comandament', en: 'Remote' },
    remote: { es: 'Pulsera o mando Bluetooth', ca: 'Polsera o comandament Bluetooth', en: 'Band or Bluetooth remote' },
    remoteHelp: { es: 'Con los botones de música de la pulsera (Mi Band, reloj o auriculares): ⏮ punto rojo, ⏭ punto verde, ⏯ deshacer. Un mando o teclado Bluetooth: ← rojo, → verde, ↑ o ↓ deshacer. Necesita Mi Fitness con acceso a notificaciones. El marcador sale en la pulsera como si fuera una canción.', ca: 'Amb els botons de música de la polsera (Mi Band, rellotge o auriculars): ⏮ punt vermell, ⏭ punt verd, ⏯ desfer. Un comandament o teclat Bluetooth: ← vermell, → verd, ↑ o ↓ desfer. Necessita Mi Fitness amb accés a les notificacions. El marcador surt a la polsera com si fos una cançó.', en: 'With the band’s music buttons (Mi Band, watch or headphones): ⏮ point red, ⏭ point green, ⏯ undo. A Bluetooth remote or keyboard: ← red, → green, ↑ or ↓ undo. Needs Mi Fitness with notification access. The score shows on the band like a song.' },
    micTest: { es: 'Probar micrófono', ca: 'Prova el micròfon', en: 'Test microphone' },
    micTestHelp: { es: 'Pide el permiso y escucha 6 segundos. Di «rojo».', ca: 'Demana el permís i escolta 6 segons. Digues «vermell».', en: 'Asks for permission and listens for 6 seconds. Say “red”.' },
    mtBefore: { es: 'Permiso antes', ca: 'Permís abans', en: 'Permission before' },
    mtAfter: { es: 'Permiso ahora', ca: 'Permís ara', en: 'Permission now' },
    mtAccess: { es: 'Acceso al micro', ca: 'Accés al micro', en: 'Mic access' },
    mtSpeak: { es: 'Habla ahora: di «rojo»…', ca: 'Parla ara: digues «vermell»…', en: 'Speak now: say “red”…' },
    mtHeard: { es: 'Bolo oyó', ca: 'En Bolo ha sentit', en: 'Bolo heard' },
    mtNothing: { es: 'nada', ca: 'res', en: 'nothing' },
    mtRecError: { es: 'Error del reconocimiento', ca: 'Error del reconeixement', en: 'Recognition error' },
    mtOk: { es: '✅ El micrófono funciona.', ca: '✅ El micròfon funciona.', en: '✅ The microphone works.' },
    mtBlocked: { es: '⛔ Chrome tiene el micrófono bloqueado para esta web y ya no pregunta. Arréglalo así: en Chrome, toca el candado (o ⓘ) junto a la dirección → Permisos → Micrófono → Permitir (o «Restablecer permisos»). Si usas la app instalada: mantén pulsado su icono → ⓘ Información → Permisos → Micrófono → Permitir. Después vuelve a probar.', ca: '⛔ Chrome té el micròfon bloquejat per a aquest web i ja no pregunta. Arregla-ho així: a Chrome, toca el cadenat (o ⓘ) al costat de l’adreça → Permisos → Micròfon → Permet (o «Restableix els permisos»). Si fas servir l’app instal·lada: mantén premuda la icona → ⓘ Informació → Permisos → Micròfon → Permet. Després torna a provar.', en: '⛔ Chrome has blocked the microphone for this site and no longer asks. Fix it: in Chrome, tap the lock (or ⓘ) next to the address → Permissions → Microphone → Allow (or “Reset permissions”). If you use the installed app: long-press its icon → ⓘ App info → Permissions → Microphone → Allow. Then test again.' },
    mtService: { es: '⛔ Chrome deja usar el micro, pero el reconocimiento de voz no. En Android: Ajustes → Apps → Google → Permisos → Micrófono → Permitir. Después vuelve a probar.', ca: '⛔ Chrome deixa fer servir el micro, però el reconeixement de veu no. A Android: Configuració → Aplicacions → Google → Permisos → Micròfon → Permet. Després torna a provar.', en: '⛔ Chrome can use the mic, but speech recognition cannot. On Android: Settings → Apps → Google → Permissions → Microphone → Allow. Then test again.' },
    mtSilent: { es: '⚠️ Hay permiso, pero no se oyó nada. Habla más cerca o comprueba la conexión a internet.', ca: '⚠️ Hi ha permís, però no s’ha sentit res. Parla més a prop o comprova la connexió a internet.', en: '⚠️ Permission is fine, but nothing was heard. Speak closer or check the internet connection.' },
    mtOther: { es: '⚠️ Algo falló. Copia este resultado y envíalo.', ca: '⚠️ Alguna cosa ha fallat. Copia aquest resultat i envia’l.', en: '⚠️ Something failed. Copy this result and send it.' },
    mtCopy: { es: 'Copiar resultado', ca: 'Copia el resultat', en: 'Copy result' },
    mtCopied: { es: 'Copiado', ca: 'Copiat', en: 'Copied' },
    change: { es: 'Cambiar', ca: 'Canvia', en: 'Change' },
    stbShort: { es: 'Súper tie-break', ca: 'Súper tie-break', en: 'Super tie-break' },
    back: { es: '‹ Volver', ca: '‹ Torna', en: '‹ Back' },
    replaceAsk: { es: 'Hay un partido a medias. ¿Empezar uno nuevo y descartarlo?', ca: 'Hi ha un partit a mitges. Vols començar-ne un de nou i descartar-lo?', en: 'There is a match in progress. Start a new one and discard it?' },
    won: { es: 'gana', ca: 'guanya', en: 'wins' },
    drawn: { es: 'Empate', ca: 'Empat', en: 'Draw' },
    padel: { es: 'Pádel', ca: 'Pàdel', en: 'Padel' },
    pingpong: { es: 'Ping pong', ca: 'Ping-pong', en: 'Ping pong' },
    sport: { es: 'Deporte', ca: 'Esport', en: 'Sport' },
    bestOf: { es: 'Partido', ca: 'Partit', en: 'Match' },
    bo6: { es: '1 juego a 6', ca: '1 joc a 6', en: '1 game to 6' },
    bo1: { es: '1 juego a 11', ca: '1 joc a 11', en: '1 game to 11' },
    bo3: { es: 'Al mejor de 3', ca: 'Al millor de 3', en: 'Best of 3' },
    bo5: { es: 'Al mejor de 5', ca: 'Al millor de 5', en: 'Best of 5' },
    ppFormat: { es: 'Juegos a 11, con 2 de diferencia. El saque cambia cada 2 puntos, y cada punto desde 10-10. Se cambia de lado tras cada juego y a los 5 puntos del último. El juego corto es a 6: saque cada punto desde 5-5 y cambio de lado a los 3.', ca: 'Jocs a 11, amb 2 de diferència. El servei canvia cada 2 punts, i cada punt des del 10-10. Es canvia de costat després de cada joc i als 5 punts de l’últim. El joc curt és a 6: servei cada punt des del 5-5 i canvi de costat als 3.', en: 'Games to 11, win by 2. Serve changes every 2 points, and every point from 10-10. Ends change after each game and at 5 points in the last one. The short game is to 6: serve every point from 5-5, change ends at 3.' },
    hello: { es: '¡Hola! Soy Bolo. ¿Echamos un partido?', ca: 'Hola! Soc en Bolo. Fem un partit?', en: 'Hi! I’m Bolo. Fancy a match?' },
    loadError: { es: 'No se han podido cargar los datos.', ca: 'No s’han pogut carregar les dades.', en: 'Couldn’t load the data.' },
    news: { es: 'Novedades', ca: 'Novetats', en: 'What’s new' },
    newsHello: { es: '¡Mira lo que he aprendido últimamente!', ca: 'Mira què he après últimament!', en: 'Look what I’ve learned lately!' },
    changelog: { es: 'Registro técnico de cambios', ca: 'Registre tècnic de canvis', en: 'Technical changelog' },
    data: { es: 'Tus datos', ca: 'Les teves dades', en: 'Your data' },
    bkMatches: { es: '{n} partidos en el historial', ca: '{n} partits a l’historial', en: '{n} matches in the history' },
    bkOne: { es: '1 partido en el historial', ca: '1 partit a l’historial', en: '1 match in the history' },
    bkCurrent: { es: 'Un partido a medias', ca: 'Un partit a mitges', en: 'A match in progress' },
    bkSettings: { es: 'Tus ajustes y nombres', ca: 'Els teus ajustos i noms', en: 'Your settings and names' },
  };

  const DEFAULT_SETUP = {
    mode: 'doubles', names: { red: ['', ''], blue: ['', ''] }, deuce: 'golden', superTiebreak: true,
    timeLimit: 0, firstServe: 'red', firstPlayer: { red: 0, blue: 0 }, muted: false, voiceInput: true, strict: false, voiceDetector: '1',
    sport: 'padel', ppMode: 'singles', ppBestOf: 3, // ping pong keeps its own format, so switching sport loses nothing
  };
  const SPORT_ICON = { padel: '🎾', pingpong: '🏓' };
  const isPP = (s) => s?.sport === 'pingpong';
  const modeOf = (s) => (isPP(s) ? s.ppMode : s.mode); // singles or doubles, for the sport in use
  // The sport colours the app (accent, Bolo's ball). A match uses its own sport while it is open.
  function applySport(sport) {
    document.documentElement.dataset.sport = sport === 'pingpong' ? 'pingpong' : 'padel';
    Bolo.sport = sport === 'pingpong' ? 'pingpong' : 'padel';
    const brand = document.querySelector('.brand span');
    // One <i> per letter: they pop in one by one in the intro.
    let k = 0;
    const letters = (word) => [...word].map((c) => (c === ' ' ? ' ' : `<i style="--i:${k++}">${c}</i>`)).join('');
    if (brand) brand.innerHTML = `${letters(sport === 'pingpong' ? 'Ping pong' : 'Padel')} <b>${letters('Score')}</b>`;
  }
  const TIMES = [0, 45, 60, 75, 90, 120];

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* private mode */ } },
  };
  const readJSON = (k, fb) => { try { return JSON.parse(store.get(k)) ?? fb; } catch { return fb; } };
  // The kit's keys (lang, newsSeen, backupAt) live under the same prefix, through Kit.store.
  const kitStore = Kit.store(STORE);
  // Languages (the kit): the saved choice, else the first of CA, ES or EN in the phone's list, else English.
  const L = Kit.i18n({ langs: LANGS, store: kitStore });
  let lang = L.lang;
  const t = (o) => (o ? L.t(o) : '');
  const esc = Kit.esc;
  const $ = (id) => document.getElementById(id);
  const view = $('view'), matchEl = $('match'), foot = $('foot');
  let lines = {};
  let news = Kit.news.create({ items: [], store: kitStore }); // What's new: filled once data/news.json is in
  let match = null, heroTimer = null, cancelTraining = null;
  const Fx = window.Fx;

  const loadSetup = () => {
    const s = { ...DEFAULT_SETUP, ...readJSON(KEY.setup, {}) };
    s.voiceDetector = s.voiceDetector === '2' ? '2' : '1';
    s.names = { red: [...(s.names?.red || ['', '']), '', ''].slice(0, 2), blue: [...(s.names?.blue || ['', '']), '', ''].slice(0, 2) };
    s.firstPlayer = { red: 0, blue: 0, ...(s.firstPlayer || {}) };
    return s;
  };
  const keywordModel = () => {
    const saved = readJSON(KEY.keywords, {});
    return { red: saved.red, blue: saved.blue };
  };
  const voiceSupported = (s) => s.voiceDetector === '2' ? KeywordVoice.supported() : Voice.supported();
  const current = () => { const c = readJSON(KEY.current, null); return c && c.state && !c.state.finished ? c : null; };
  const readLog = () => readJSON(KEY.log, []);
  const dateFmt = (ms) => new Intl.DateTimeFormat({ es: 'es-ES', ca: 'ca-ES', en: 'en-GB' }[lang], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  const teamName = (setup, team) => {
    const n = (setup.names?.[team] || []).slice(0, setup.mode === 'singles' ? 1 : 2).filter(Boolean);
    return n.length ? n.join(' · ') : t(TEXT[team]);
  };

  // ---------- Bolo on the hub: eyes follow taps ----------
  function lookAt(e) {
    const w = document.querySelector('.hero .bolo-wrap');
    if (!w) return;
    const r = w.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.6);
    const d = Math.hypot(dx, dy) || 1;
    w.style.setProperty('--look-x', `${(dx / d) * 5}px`);
    w.style.setProperty('--look-y', `${(dy / d) * 4}px`);
  }
  document.addEventListener('pointerdown', lookAt);
  document.addEventListener('pointermove', (e) => { if (!match) lookAt(e); }, { passive: true });

  // ---------- intro: once per app open, Bolo drops in and the hub pops into place (style.css, .intro) ----------
  // A tap skips it and still does what it was meant to do. Not shown with "reduce motion" or when a match is open.
  // ?intro in the URL plays it again (for testing and screenshots). The <head> script in index.html decides it before
  // the first paint and hides the app (kit-intro, kit.css); it starts here, in the same frame as the hub is drawn.
  // It stays the app's own: it animates the real hub (the name letter by letter, Bolo, his bubble, the buttons), which
  // the kit's Kit.intro.play() cannot do (it draws a layer over the page or over one box).
  function playIntro() {
    const root = document.documentElement;
    if (!Kit.intro.on) return; // not this time, or the safety timer already showed the app
    root.classList.remove('kit-intro');
    const end = () => { root.classList.remove('intro'); document.removeEventListener('pointerdown', end, true); };
    root.classList.add('intro');
    document.addEventListener('pointerdown', end, true);
    setTimeout(end, 1800);
  }
  // The data of the share card (Fx.shareMatch) for a match in the history.
  function cardOf(e) {
    const cols = e.sets.map((x) => (x.kind === 'stb' ? { red: x.tb.red, blue: x.tb.blue } : { red: x.red, blue: x.blue }));
    if (e.endedBy !== 'score' && !isPP(e.setup) && e.games && (e.games.red || e.games.blue)) cols.push({ red: e.games.red, blue: e.games.blue });
    return {
      sport: isPP(e.setup) ? 'pingpong' : 'padel', winner: e.winner, cols, red: teamName(e.setup, 'red'), blue: teamName(e.setup, 'blue'),
      title: e.winner === 'draw' ? t(Match.TEXT.draw) : t(Match.TEXT.winner).replace('{t}', teamName(e.setup, e.winner)),
      date: new Intl.DateTimeFormat({ es: 'es-ES', ca: 'ca-ES', en: 'en-GB' }[lang], { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(e.at)),
      minutes: Math.max(1, e.minutes || 0),
    };
  }

  // ---------- views ----------
  function renderHub() {
    const log = readLog().slice(0, 20);
    const setupNow = loadSetup();
    applySport(setupNow.sport);
    const pool = lines[isPP(setupNow) ? 'ppHello' : 'hello']?.[lang];
    const hello = pool?.length ? pool[Math.floor(Math.random() * pool.length)] : t(TEXT.hello);
    const cur = current();
    view.innerHTML = `
      <div class="sport" role="radiogroup" aria-label="${esc(t(TEXT.sport))}">
        ${['padel', 'pingpong'].map((sp) => `<button type="button" role="radio" data-sport="${sp}" aria-checked="${setupNow.sport === sp}" class="${setupNow.sport === sp ? 'on' : ''}"><span>${SPORT_ICON[sp]}</span>${esc(t(TEXT[sp]))}</button>`).join('')}
      </div>
      <section class="hero">
        <div class="bolo-wrap idle" id="heroBolo">${Bolo.svg('happy')}</div>
        <p class="bubble kit-bubble" data-tail="left">${esc(hello)}</p>
      </section>
      <div class="actions">
        ${cur ? `<button class="btn go big" id="continueBtn" type="button">▶ ${esc(t(TEXT.continue))}<small>${esc(teamName(cur.setup, 'red'))} – ${esc(teamName(cur.setup, 'blue'))}</small></button>` : ''}
        <a class="btn ${cur ? 'ghost' : 'go big'}" href="#/setup">${SPORT_ICON[setupNow.sport]} ${esc(t(TEXT.newMatch))}</a>
        <a class="btn ghost small" href="#/settings">⚙️ ${esc(t(TEXT.settings))}</a>
      </div>
      <h2 class="sec">${esc(t(TEXT.history))}</h2>
      ${log.length ? `<ul class="history">${log.map((e, i) => {
        // A scorecard: one row per team with a box per set, the winner's row in bold and its colour on the edge.
        const cols = e.sets.map((x) => (x.kind === 'stb' ? { red: x.tb.red, blue: x.tb.blue } : { red: x.red, blue: x.blue, tb: x.tb }))
          .concat(e.endedBy !== 'score' && !isPP(e.setup) && e.games && (e.games.red || e.games.blue) ? [{ red: e.games.red, blue: e.games.blue }] : []);
        const other = (team) => (team === 'red' ? 'blue' : 'red');
        const row = (team) => `<div class="h-row${e.winner === team ? ' won' : ''}"><b class="t-${team}">${e.winner === team ? '🏆 ' : ''}${esc(teamName(e.setup, team))}</b>
          <span class="h-sets">${cols.map((c) => `<i>${c[team]}${c.tb && c[team] < c[other(team)] ? `<sup>${c.tb[team]}</sup>` : ''}</i>`).join('') || '<i>–</i>'}</span></div>`;
        return `<li class="w-${e.winner}"><span class="h-date">${isPP(e.setup) ? '🏓' : '🎾'} ${esc(dateFmt(e.at))} · ${e.minutes} min${e.winner === 'draw' ? ` · ${esc(t(TEXT.drawn))}` : ''}</span>
          ${row('red')}${row('blue')}
          <div class="h-foot">${voicePct(e)}
          ${e.heard?.length ? `<button class="btn small ghost h-heard" data-heard="${i}" type="button">🎙 ${esc(t(Match.TEXT.heard))}</button>` : ''}
          <button class="btn small ghost h-share" data-share="${i}" type="button">📤 ${esc(t(Match.TEXT.share))}</button></div></li>`;
      }).join('')}</ul>` : `<p class="empty">${esc(t(isPP(setupNow) ? TEXT.noHistoryPP : TEXT.noHistory))}</p>`}`;
    view.querySelectorAll('[data-sport]').forEach((b) => b.addEventListener('click', () => {
      store.set(KEY.setup, JSON.stringify({ ...loadSetup(), sport: b.dataset.sport }));
      renderHub();
    }));
    // A tap on Bolo: his jingle, he jumps, cheers for a moment and says another line.
    $('heroBolo').addEventListener('click', (e) => {
      const m = e.currentTarget;
      Kit.sound.play('jingle'); // five quick taps still play one jingle (the kit never starts a sound on top of itself)
      m.classList.remove('bounce'); void m.offsetWidth; m.classList.add('bounce');
      m.innerHTML = Bolo.svg('cheer');
      clearTimeout(heroTimer);
      heroTimer = setTimeout(() => { if (m.isConnected) m.innerHTML = Bolo.svg('happy'); }, 900);
      if (pool?.length > 1) {
        const b = view.querySelector('.bubble');
        let next = b.textContent;
        while (next === b.textContent) next = pool[Math.floor(Math.random() * pool.length)];
        b.textContent = next;
        b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); // the kit's pop: it grows out of its tail
      }
    });
    view.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', () => Fx.shareMatch(cardOf(log[Number(b.dataset.share)]))));
    $('continueBtn')?.addEventListener('click', () => enterMatch(cur.setup, !cur.micOff && !!cur.setup.voiceInput));
    view.querySelectorAll('[data-heard]').forEach((b) => b.addEventListener('click', () => {
      const e = log[Number(b.dataset.heard)];
      const box = document.createElement('div');
      box.className = 'heard-modal';
      box.innerHTML = Match.heardHtml({ ...e, startedAt: e.at }, t, esc);
      box.addEventListener('click', (ev) => {
        const act = ev.target.closest('[data-act]')?.dataset.act;
        if (act === 'close-heard' || ev.target === box) box.remove();
        if (act === 'copy-heard') Match.copyHeard(ev.target.closest('button'), { ...e, startedAt: e.at });
      });
      document.body.appendChild(box);
    }));
  }

  function seg(name, value, options) {
    return `<div class="seg" role="radiogroup">${options.map(([v, label]) => `<label><input type="radio" name="${name}" value="${v}"${String(v) === String(value) ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div>`;
  }
  // The match screen: only what changes from match to match (names, who serves). The rules live in Ajustes.
  function renderSetup() {
    const s = loadSetup();
    applySport(s.sport);
    const voiceOk = voiceSupported(s);
    const nameInputs = (team) => [0, 1].map((i) => `<input class="name n-${team}${i ? ' p2' : ''}" name="${team}${i}" maxlength="18" autocomplete="off"
      placeholder="${esc(t(TEXT.player))} ${i + 1}" value="${esc(s.names[team][i] || '')}">`).join('');
    // "Who serves first in the team" only matters, and only shows, when both names of that team are filled in.
    const firstOf = (team) => `<div class="first-of p2" data-first="${team}"${s.names[team][0] && s.names[team][1] ? '' : ' hidden'}><span>${esc(t(TEXT.firstOf).replace('{t}', t(TEXT[team])))}</span>
      ${seg(`fp-${team}`, s.firstPlayer[team], [[0, `<span class="fp-name" data-fp="${team}0">${esc(s.names[team][0] || `${t(TEXT.player)} 1`)}</span>`], [1, `<span class="fp-name" data-fp="${team}1">${esc(s.names[team][1] || `${t(TEXT.player)} 2`)}</span>`]])}</div>`;
    view.innerHTML = `
      <a class="back" href="#/">${esc(t(TEXT.back))}</a>
      <form class="card setup" id="setupForm" data-mode="${modeOf(s)}">
        <h2>${SPORT_ICON[s.sport]} ${esc(t(TEXT[s.sport]))}</h2>
        <fieldset><legend>${esc(t(TEXT.teams))} <small class="muted">· ${esc(t(TEXT.namesOpt))}</small></legend>
          <div class="teams">
            <div class="team c-red"><h3>${esc(t(TEXT.red))}</h3>${nameInputs('red')}</div>
            <div class="team c-blue"><h3>${esc(t(TEXT.blue))}</h3>${nameInputs('blue')}</div>
          </div></fieldset>
        <fieldset><legend>${esc(t(TEXT.serve))}</legend>
          ${seg('serve', s.firstServe, [['red', `🔴 ${esc(t(TEXT.red))}`], ['blue', `🔵 ${esc(t(TEXT.blue))}`], ['random', `🎲 ${esc(t(TEXT.draw))}`]])}
          ${firstOf('red')}${firstOf('blue')}</fieldset>
        <a class="rules" href="#/settings"><span>${esc(rulesSummary(s, voiceOk))}</span><b>⚙️ ${esc(t(TEXT.change))}</b></a>
        ${s.voiceInput && s.voiceDetector === '2' && !KeywordVoice.ready(keywordModel()) ? `<p class="help">${esc(t(voiceOk ? TEXT.keywordNeeded : TEXT.keywordUnavailable))}</p>` : ''}
        <button class="btn go big" type="submit">${SPORT_ICON[s.sport]} ${esc(t(TEXT.start))}</button>
      </form>`;
    const form = $('setupForm');
    form.addEventListener('input', (e) => {
      setupDirty = true; // typed and not started yet: an update waits (see Updates)
      const m = e.target.name?.match(/^(red|blue)([01])$/);
      if (!m) return;
      const span = form.querySelector(`[data-fp="${m[1]}${m[2]}"]`);
      if (span) span.textContent = e.target.value || `${t(TEXT.player)} ${Number(m[2]) + 1}`;
      form.querySelector(`[data-first="${m[1]}"]`).hidden = !(form.elements[`${m[1]}0`].value.trim() && form.elements[`${m[1]}1`].value.trim());
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      if (current() && !confirm(t(TEXT.replaceAsk))) return;
      const serve = f.get('serve');
      const setup = {
        ...s,
        names: { red: [f.get('red0'), f.get('red1')].map((x) => String(x || '').trim()), blue: [f.get('blue0'), f.get('blue1')].map((x) => String(x || '').trim()) },
        firstServe: serve, firstPlayer: { red: Number(f.get('fp-red')) || 0, blue: Number(f.get('fp-blue')) || 0 },
      };
      store.set(KEY.setup, JSON.stringify(setup)); // names and serve are remembered for next time too
      const played = { ...setup, firstServe: serve === 'random' ? (Math.random() < 0.5 ? 'red' : 'blue') : serve };
      if (isPP(played)) Object.assign(played, { mode: played.ppMode, timeLimit: 0, // ppBestOf 6 = the short match: 1 game to 6
        bestOf: played.ppBestOf === 6 ? 1 : played.ppBestOf, points: played.ppBestOf === 6 ? 6 : 11 });
      if (!voiceOk) played.voiceInput = false;
      if (played.mode === 'singles') played.names = { red: [played.names.red[0], ''], blue: [played.names.blue[0], ''] };
      const m = { setup: played, state: Match.engine(played).init(played), stack: [], startedAt: Date.now(), pausedMs: 0, pausedAt: null, warned: [] };
      store.set(KEY.current, JSON.stringify(m));
      enterMatch(played, !!played.voiceInput);
    });
  }

  // One line under the match screen: the rules in use, with a link to Ajustes.
  function rulesSummary(s, voiceOk) {
    const icons = `${s.muted ? '🔇' : '🔊'}${voiceOk && s.voiceInput ? ' 🎙' : ''}${s.remote ? ' ⌚' : ''}${s.swapSides ? ' ↔' : ''}`;
    if (isPP(s)) return [t(s.ppMode === 'doubles' ? TEXT.doubles : TEXT.singles), t(TEXT[`bo${s.ppBestOf}`]), icons].join(' · ');
    const deuce = { golden: TEXT.golden, advantage: TEXT.advantage, star: TEXT.star }[s.deuce];
    return [t(s.mode === 'singles' ? TEXT.singles : TEXT.doubles), t(deuce), t(s.superTiebreak ? TEXT.stbShort : TEXT.fullSet),
      s.timeLimit ? `⏳ ${s.timeLimit} ${t(TEXT.min)}` : t(TEXT.noLimit),
      `${s.muted ? '🔇' : '🔊'}${voiceOk && s.voiceInput ? ' 🎙' : ''}${s.remote ? ' ⌚' : ''}${s.swapSides ? ' ↔' : ''}`].join(' · ');
  }

  // Ajustes: the default rules and voice options. Every change is saved at once and used by the next match.
  function renderSettings() {
    const s = loadSetup();
    applySport(s.sport);
    const pp = isPP(s);
    const browserVoice = Voice.supported();
    const keywordVoice = KeywordVoice.supported();
    view.innerHTML = `
      <a class="back" href="#/">${esc(t(TEXT.back))}</a>
      <form class="card setup" id="settingsForm">
        <h2>⚙️ ${esc(t(TEXT.settings))} · ${SPORT_ICON[s.sport]} ${esc(t(TEXT[s.sport]))}</h2>
        <p class="help">${esc(t(TEXT.settingsHelp))}</p>
        ${pp ? `<fieldset><legend>${esc(t(TEXT.mode))}</legend>${seg('mode', s.ppMode, [['singles', `👤 ${esc(t(TEXT.singles))}`], ['doubles', `👥 ${esc(t(TEXT.doubles))}`]])}</fieldset>
        <fieldset><legend>${esc(t(TEXT.bestOf))}</legend>
          ${seg('bestOf', s.ppBestOf, [[6, esc(t(TEXT.bo6))], [1, esc(t(TEXT.bo1))], [3, esc(t(TEXT.bo3))], [5, esc(t(TEXT.bo5))]])}
          <p class="help">${esc(t(TEXT.ppFormat))}</p></fieldset>` : `
        <fieldset><legend>${esc(t(TEXT.mode))}</legend>${seg('mode', s.mode, [['doubles', `👥 ${esc(t(TEXT.doubles))}`], ['singles', `👤 ${esc(t(TEXT.singles))}`]])}</fieldset>
        <fieldset><legend>${esc(t(TEXT.deuce))}</legend>
          ${seg('deuce', s.deuce, [['golden', esc(t(TEXT.golden))], ['advantage', esc(t(TEXT.advantage))], ['star', esc(t(TEXT.star))]])}
          <p class="help">${esc(t(TEXT.starHelp))}</p></fieldset>
        <fieldset><legend>${esc(t(TEXT.third))}</legend>
          ${seg('stb', s.superTiebreak ? 1 : 0, [[1, esc(t(TEXT.stb))], [0, esc(t(TEXT.fullSet))]])}
          <p class="help">${esc(t(TEXT.format))}</p></fieldset>
        <fieldset><legend>${esc(t(TEXT.time))}</legend>
          ${seg('time', s.timeLimit, TIMES.map((m) => [m, m ? `${m} ${esc(t(TEXT.min))}` : esc(t(TEXT.noLimit))]))}
          <p class="help">${esc(t(TEXT.timeHelp))}</p></fieldset>`}
        <fieldset><legend>${esc(t(TEXT.sidesLegend))}</legend>
          <label class="check"><input type="checkbox" name="swapSides"${s.swapSides ? ' checked' : ''}> ↔ ${esc(t(TEXT.sides))}</label>
          <p class="help">${esc(t(pp ? TEXT.sidesHelpPP : TEXT.sidesHelp))}</p></fieldset>
        <fieldset><legend>${esc(t(TEXT.voice))}</legend>
          <label class="check"><input type="checkbox" name="talk"${s.muted ? '' : ' checked'}> ${esc(t(TEXT.talk))}</label>
          ${window.Kit?.speech ? '<div class="voice-pick" id="voicePick"></div>' : ''}
          <label class="check"><input type="checkbox" name="listen"${s.voiceInput ? ' checked' : ''}> ${esc(t(TEXT.voiceOn))}</label>
          <fieldset><legend>${esc(t(TEXT.detector))}</legend>
            ${seg('voiceDetector', s.voiceDetector, [['1', esc(t(TEXT.detector1))], ['2', esc(t(TEXT.detector2))]])}
          </fieldset>
          <fieldset id="detectorOne"${s.voiceDetector === '1' ? '' : ' hidden'}>
            ${browserVoice ? `<p class="help">${esc(t(TEXT.listen))}</p>
            <label class="check sub"><input type="checkbox" name="strict"${s.strict ? ' checked' : ''}> ${esc(t(TEXT.strict))}</label>
            <p class="help">${esc(t(TEXT.voiceHelp))}</p>
            <button class="btn small" id="micTest" type="button">🎙 ${esc(t(TEXT.micTest))}</button>
            <p class="help">${esc(t(TEXT.micTestHelp))}</p>
            <div class="mictest" id="micResult" aria-live="polite" hidden></div>` : `<p class="help">${esc(t(TEXT.noVoice))}</p>`}
          </fieldset>
          <fieldset id="detectorTwo"${s.voiceDetector === '2' ? '' : ' hidden'}>
            ${keywordVoice ? `<section class="keyword-card">
              <h3>${esc(t(TEXT.keywordHeading))}</h3>
              <ol>
                <li>${esc(t(TEXT.keywordOrder))}</li>
                <li>${esc(t(TEXT.keywordHelp))}</li>
                <li>${esc(t(TEXT.keywordRepeat))}</li>
              </ol>
              <div class="keyword-actions">
                <button class="btn" type="button" data-train="red"></button>
                <button class="btn" type="button" data-train="blue"></button>
              </div>
              <p class="help" id="keywordStatus" role="status" hidden></p>
            </section>
            <dialog class="keyword-dialog" id="keywordDialog" aria-labelledby="keywordPrompt" aria-describedby="keywordDetail">
              <div class="keyword-stage">
                <ol class="keyword-players" id="keywordPlayers" aria-label="${esc(t(TEXT.keywordHeading))}"></ol>
                <div class="keyword-live" aria-live="polite" aria-atomic="true">
                  <p class="keyword-turn" id="keywordTurn"></p>
                  <h3 id="keywordPrompt"></h3>
                  <p id="keywordDetail"></p>
                  <p class="keyword-progress" id="keywordProgress" hidden></p>
                </div>
                <button class="btn small ghost" id="keywordCancel" type="button">${esc(t(TEXT.keywordCancel))}</button>
              </div>
            </dialog>`
            : `<p class="help">${esc(t(TEXT.keywordUnavailable))}</p>`}
          </fieldset>
        </fieldset>
        <fieldset><legend>${esc(t(TEXT.remoteLegend))}</legend>
          <label class="check"><input type="checkbox" name="remote"${s.remote ? ' checked' : ''}> ⌚ ${esc(t(TEXT.remote))}</label>
          <p class="help">${esc(t(TEXT.remoteHelp))}</p></fieldset>
        <p class="saved" id="savedNote" aria-live="polite"></p>
        <a class="btn go big" href="#/setup">🎾 ${esc(t(TEXT.newMatch))}</a>
      </form>
      <section class="card setup data-card"><h2>💾 ${esc(t(TEXT.data))}</h2><div id="backupBox"></div></section>`;
    Kit.backup.section($('backupBox')); // export and import (the kit), outside the form so a file never counts as a setting
    const form = $('settingsForm');
    form.addEventListener('change', () => {
      const f = new FormData(form);
      const shared = { muted: !f.get('talk'), remote: !!f.get('remote'), swapSides: !!f.get('swapSides'),
        voiceInput: !!f.get('listen'), voiceDetector: f.get('voiceDetector') };
      if (browserVoice) shared.strict = !!f.get('strict');
      const next = pp ? { ...loadSetup(), ...shared, ppMode: f.get('mode'), ppBestOf: Number(f.get('bestOf')) || 3 }
        : { ...loadSetup(), ...shared, mode: f.get('mode'), deuce: f.get('deuce'), superTiebreak: f.get('stb') === '1', timeLimit: Number(f.get('time')) || 0 };
      store.set(KEY.setup, JSON.stringify(next));
      $('detectorOne').hidden = next.voiceDetector !== '1';
      $('detectorTwo').hidden = next.voiceDetector !== '2';
      if (next.voiceDetector !== '2') cancelTraining?.();
      $('savedNote').textContent = `✓ ${t(TEXT.saved)}`;
    });
    $('micTest')?.addEventListener('click', (e) => micTest(e.currentTarget));
    if (keywordVoice) setupKeywordTraining();
    // Which of the phone's voices reads what has no recording (Catalan, English, players' names). kit/speech.js draws it.
    const pick = $('voicePick');
    if (pick) { window.Kit.speech.section(pick); pick.addEventListener('change', (e) => e.stopPropagation()); }
  }

  function setupKeywordTraining() {
    const status = $('keywordStatus'), cancel = $('keywordCancel');
    const dialog = $('keywordDialog'), players = $('keywordPlayers');
    const turnLabel = $('keywordTurn'), prompt = $('keywordPrompt'), detail = $('keywordDetail');
    const progressLabel = $('keywordProgress');
    const buttons = [...$('detectorTwo').querySelectorAll('[data-train]')];
    const model = keywordModel();
    const { sampleCount, playerCount, samplesPerPlayer } = KeywordVoice;
    const paint = () => {
      for (const button of buttons) {
        const team = button.dataset.train;
        const label = t(TEXT.keywordTrain).replace('{color}', t(TEXT[team]));
        const samples = model[team];
        const trained = KeywordVoice.trained(samples);
        const summary = trained ? t(samples.length === sampleCount ? TEXT.keywordFour : TEXT.keywordReady) : '';
        button.textContent = summary ? `${label} · ${summary}` : label;
      }
    };
    const show = (message) => { status.textContent = message; status.hidden = !message; };
    paint();
    cancel.addEventListener('click', () => cancelTraining?.());
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      cancelTraining?.();
    });
    for (const button of buttons) button.addEventListener('click', async () => {
      const team = button.dataset.train;
      const color = t(TEXT[team]);
      const samples = [];
      let session, timer, countdown, cue, collecting = false, ended = false;
      let player = 1, calls = 0;
      function finish(message = '') {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        clearInterval(countdown);
        if (cue) { try { cue.stop(); } catch { /* cue already stopped */ } }
        session?.stop();
        cancelTraining = null;
        buttons.forEach((b) => { b.disabled = false; });
        if (dialog.open) dialog.close();
        show(message);
      }

      cancelTraining = finish;
      buttons.forEach((b) => { b.disabled = true; });
      show('');
      dialog.dataset.team = team;
      players.replaceChildren();
      for (let number = 1; number <= playerCount; number++) {
        const step = document.createElement('li');
        step.textContent = number;
        players.append(step);
      }
      turnLabel.textContent = color;
      prompt.textContent = t(TEXT.keywordOpening);
      detail.textContent = '';
      progressLabel.hidden = true;
      dialog.showModal();
      const context = Match.audio();
      if (!context?.audioWorklet) { finish(t(TEXT.keywordUnavailable)); return; }
      context.resume().catch(() => {});
      const turn = () => t(TEXT.keywordPlayer).replace('{n}', player).replace('{total}', playerCount);
      const say = () => {
        prompt.textContent = t(TEXT.keywordSpeak).replace('{color}', color.toLocaleLowerCase());
        detail.textContent = t(TEXT.keywordExample).replace('{color}', color.toLocaleLowerCase());
        progressLabel.textContent = t(TEXT.keywordProgress).replace('{n}', calls).replace('{total}', samplesPerPlayer);
        progressLabel.hidden = false;
      };
      function nextTurn(delay) {
        collecting = false;
        turnLabel.textContent = turn();
        [...players.children].forEach((step, index) => {
          step.dataset.state = index + 1 < player ? 'done' : index + 1 === player ? 'active' : 'waiting';
          if (index + 1 === player) step.setAttribute('aria-current', 'step');
          else step.removeAttribute('aria-current');
        });
        const start = Date.now() + delay;
        prompt.textContent = t(TEXT.keywordWait);
        progressLabel.hidden = true;
        const wait = () => {
          const seconds = `${Math.max(1, Math.ceil((start - Date.now()) / 1000))} s`;
          if (detail.textContent !== seconds) detail.textContent = seconds;
        };
        wait();
        countdown = setInterval(wait, 200);
        timer = setTimeout(() => {
          clearInterval(countdown);
          const tone = context.createOscillator();
          cue = tone;
          const gain = context.createGain();
          gain.gain.value = 0.18;
          tone.frequency.value = 740;
          tone.connect(gain).connect(context.destination);
          tone.onended = () => { tone.disconnect(); gain.disconnect(); };
          tone.start(); tone.stop(context.currentTime + 0.15);
          timer = setTimeout(() => {
            session.reset();
            collecting = true;
            say();
            timer = setTimeout(() => finish(t(TEXT.keywordRetry)), 20000);
          }, 300);
        }, delay);
      }

      session = KeywordVoice.capture(context, (template) => {
        if (!collecting) return;
        samples.push(template);
        calls++;
        say();
        if (calls < samplesPerPlayer) return;
        clearTimeout(timer);
        if (player < playerCount) {
          player++;
          calls = 0;
          nextTurn(1500);
          return;
        }
        const saved = { ...keywordModel(), [team]: samples };
        const json = JSON.stringify(saved);
        store.set(KEY.keywords, json);
        if (store.get(KEY.keywords) !== json) { finish(t(TEXT.keywordSaveError)); return; }
        Object.assign(model, saved);
        paint();
        finish(t(TEXT.keywordReady));
      }, () => finish(t(TEXT.keywordError)));
      if (!await session.started || ended) return;
      nextTurn(10000);
    });
  }

  // Mic check (Ajustes): permission state before, the permission request (inside the tap, so Chrome can show its
  // prompt), the state after, then 6 seconds of real recognition. Each step is shown, with the fix for what failed.
  const permState = () => (navigator.permissions?.query({ name: 'microphone' }).then((p) => p.state).catch(() => '?') || Promise.resolve('?'));
  async function micTest(btn) {
    const box = $('micResult');
    const rows = [];
    let verdict = '';
    const show = () => {
      box.hidden = false;
      box.innerHTML = `<ul>${rows.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
        ${verdict ? `<p class="verdict">${esc(verdict)}</p><button class="btn small" id="micCopy" type="button">📋 ${esc(t(TEXT.mtCopy))}</button>` : ''}`;
      $('micCopy')?.addEventListener('click', async (ev) => {
        const text = [`Padel Score v${VERSION} · ${navigator.userAgent}`, ...rows.map(([k, v]) => `${k}: ${v}`), verdict].join('\n');
        try { await navigator.clipboard.writeText(text); ev.currentTarget.textContent = `✓ ${t(TEXT.mtCopied)}`; } catch { ev.currentTarget.textContent = '✗'; }
      });
    };
    btn.disabled = true;
    const access = navigator.mediaDevices?.getUserMedia
      ? navigator.mediaDevices.getUserMedia({ audio: true }).then((st) => { st.getTracks().forEach((tr) => tr.stop()); return 'ok'; }, (err) => err?.name || 'error')
      : Promise.resolve('no getUserMedia');
    rows.push([t(TEXT.mtBefore), await permState()]); show();
    const got = await access;
    rows.push([t(TEXT.mtAccess), got], [t(TEXT.mtAfter), await permState()]); show();
    if (got !== 'ok') {
      verdict = got === 'NotAllowedError' || got === 'SecurityError' ? t(TEXT.mtBlocked) : t(TEXT.mtOther);
      show(); btn.disabled = false; return;
    }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const result = await new Promise((done) => {
      const rec = new R();
      let said = '', err = '';
      rec.lang = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB' }[lang] || 'es-ES';
      rec.interimResults = true; rec.continuous = true;
      rec.onresult = (ev) => { said = [...ev.results].map((r) => r[0].transcript).join(' ').trim(); rows[3] = [t(TEXT.mtHeard), said]; show(); };
      rec.onerror = (ev) => { err = ev.error || 'error'; };
      rec.onend = () => { clearTimeout(timer); done({ said, err }); };
      const timer = setTimeout(() => rec.stop(), 6000);
      rows.push([t(TEXT.mtHeard), t(TEXT.mtSpeak)]); show();
      try { rec.start(); } catch (x) { err = x?.name || 'start failed'; clearTimeout(timer); done({ said, err }); }
    });
    rows[3] = [t(TEXT.mtHeard), result.said || t(TEXT.mtNothing)];
    if (result.err && result.err !== 'no-speech' && result.err !== 'aborted') rows.push([t(TEXT.mtRecError), result.err]);
    verdict = result.said ? t(TEXT.mtOk)
      : result.err === 'not-allowed' || result.err === 'service-not-allowed' ? t(TEXT.mtService)
      : !result.err || result.err === 'no-speech' || result.err === 'network' ? t(TEXT.mtSilent) : t(TEXT.mtOther);
    show(); btn.disabled = false;
  }

  function enterMatch(setup, mic) {
    Match.unlock({ mic: mic && loadSetup().voiceDetector !== '2', remote: !!setup.remote });
    location.hash = '#/match';
    // Keep Detector 2's microphone request in the Start or Continue tap.
    if (!match) openMatch();
  }

  function openMatch() {
    const m = readJSON(KEY.current, null);
    if (!m?.state) { location.hash = '#/'; return; }
    applySport(m.setup?.sport);
    document.body.classList.add('playing');
    matchEl.hidden = false;
    m.setup.voiceDetector = loadSetup().voiceDetector;
    match = Match.open(matchEl, {
      match: m, store, getLang: () => lang, lines, keywordModel: keywordModel(),
      onFinish: (done) => { logMatch(done); match = null; location.hash = '#/'; },
      onExit: () => { match = null; location.hash = '#/'; },
    });
  }
  // "🎙 68% · 49%": the share of each team's points that were scored by voice (matches played with the mic).
  function voicePct(e) {
    const st = e.setup?.voiceInput && Match.voiceStats(e);
    if (!st || (st.red.pct === null && st.blue.pct === null)) return '';
    const p = (team) => `<b class="t-${team}">${st[team].pct === null ? '–' : `${st[team].pct}%`}</b>`;
    return `<span class="h-voice">🎙 ${p('red')} · ${p('blue')}</span>`;
  }
  // Writes a finished match to the history (once per startedAt) and clears it as the current match.
  function logMatch(done) {
    const s = done.state;
    const ms = Math.max(0, (done.finishedAt || Date.now()) - done.startedAt - (done.pausedMs || 0));
    const log = readLog();
    if (!log.some((e) => e.at === done.startedAt)) {
      const entry = { at: done.startedAt, setup: done.setup, sets: s.sets, games: s.games, winner: s.winner, endedBy: s.endedBy, minutes: Math.round(ms / 60000), heard: done.heard || [], src: done.src, mic: done.mic, ms };
      // The heard log is kept for the 10 newest matches only, to stay well inside the phone's storage.
      const next = [entry, ...log].slice(0, 100).map((e, i) => (i < 10 ? e : { ...e, heard: undefined, src: undefined }));
      store.set(KEY.log, JSON.stringify(next));
    }
    store.del(KEY.current);
  }
  // A match that ended while the app was closed on the finish screen still goes to the history.
  function logLeftover() {
    const c = readJSON(KEY.current, null);
    if (c?.state?.finished && location.hash !== '#/match') logMatch(c);
  }

  // ---------- What's new (data/news.json, for players) and the technical changelog (CHANGELOG.md): the kit ----------
  // News the player has not seen yet get a dot in the footer. A new player has seen everything; a player from before
  // What's new existed (saved settings or history) gets its newest entry as news. The page keeps Bolo and his bubble.
  function renderNews() {
    applySport(loadSetup().sport);
    news.markSeen();
    footer.render();
    view.innerHTML = `
      <a class="back" href="#/">${esc(t(TEXT.back))}</a>
      <section class="hero news-hero">
        <div class="bolo-wrap idle">${Bolo.svg('cheer')}</div>
        <p class="bubble kit-bubble" data-tail="left">${esc(t(TEXT.newsHello))}</p>
      </section>
      <h2 class="sec">${esc(t(TEXT.news))}</h2>
      ${news.list()}
      <p class="news-more"><a href="#/changelog">${esc(t(TEXT.changelog))}</a></p>`;
  }
  function renderChangelog() {
    applySport(loadSetup().sport);
    Kit.news.changelog(view, { url: 'CHANGELOG.md', back: '#/news' });
  }

  function closeMatch() {
    if (match) { match.close(); match = null; }
    matchEl.hidden = true; matchEl.innerHTML = '';
    document.body.classList.remove('playing');
  }

  function route() {
    cancelTraining?.();
    const r = location.hash.replace(/^#\/?/, '');
    if (r === 'match') { if (!match) openMatch(); return; }
    setupDirty = false;
    closeMatch();
    if (Kit.update.apply()) return; // a new version arrived during the match or the setup: it reloads now
    logLeftover();
    if (r === 'setup') renderSetup(); else if (r === 'settings') renderSettings();
    else if (r === 'news') renderNews(); else if (r === 'changelog') renderChangelog(); else renderHub();
    window.scrollTo(0, 0);
  }

  // ---------- shell (the kit): footer with the install button, languages, updates ----------
  // The footer: «Padel Score v0.15.0 · Novedades • · RV Labs», with the install button and its help above it
  // (the iPhone steps on an iPhone). The version is plain text: a long press on it starts Bolo's party (secrets).
  Kit.strings({ loadError: TEXT.loadError });
  const footer = Kit.footer.mount(foot, { name: NAME, version: VERSION, news: { href: '#/news', unseen: () => news.unseen() }, more: false, installClass: 'btn small' });
  L.switcher(document.querySelector('.langs'));
  L.onChange((next) => { // the footer redraws itself (it watches <html lang>)
    lang = next;
    if (match) match.rerender(); else route();
  });
  window.addEventListener('hashchange', route);
  // Updates (the kit): it checks again whenever the app comes back to the screen (an installed app resumed from the
  // background never reloads by itself). When a new version takes over, the page reloads once to run the new code, but
  // never while the app is busy: a match on the scoreboard, or names typed on the new-match screen and not yet started.
  // It waits until you leave that screen (route() calls Kit.update.apply()).
  let setupDirty = false;
  Kit.update.start({ isBusy: () => !!match || setupDirty });

  // ---------- the kit's extras: what Bolo says, backup, costumes, secrets ----------
  // Bolo says a kit line in his bubble on the hub, else in a short toast.
  Kit.config({ say: (text) => { const b = view.querySelector('.hero .bubble'); if (b) { b.textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } else Kit.toast(text); } });
  // Backup (Ajustes → Tus datos): every padel-score.* key: settings and names, the history, a match in progress, the language.
  Kit.backup.start({
    more: false,
    describe: (d) => [
      Array.isArray(d.log) && d.log.length ? (d.log.length === 1 ? t(TEXT.bkOne) : t(TEXT.bkMatches).replace('{n}', d.log.length)) : '',
      d.current?.state && !d.current.state.finished ? t(TEXT.bkCurrent) : '',
      d.setup ? t(TEXT.bkSettings) : '',
    ],
  });
  // Sound (kit/sound.js): Bolo's jingle and the moments (a set, the match), in his plucky timbre (app.json sound). One mute:
  // «Bolo habla» off (the match's own switch while one is open, else the saved setting) silences them and their vibration.
  // One AudioContext with the scoreboard's beeps (Match.audio). Nothing before the first tap; never over Bolo's voice.
  Kit.sound.start({ muted: () => (match ? match.muted : !!loadSetup().muted), context: () => Match.audio() });
  // Costumes by the date (app.json costume): every Bolo on screen, the scoreboard too, and every one drawn later.
  Kit.season.start();
  // Secrets: 5 quick taps on Bolo on the hub (a line from the pool «secret»), and the party: the Konami code or a long
  // press on the version in the footer. Never during a match or with names typed (Kit.update.isBusy).
  const secretPool = () => lines.secret?.[lang] || lines.secret?.es || [];
  let lastSecret = -1;
  Kit.secrets.start({
    mascot: '#heroBolo',
    sound: (name) => Kit.sound.play(name === 'chime' ? 'win' : 'success'), // the secret: success; the party: the win
    line: () => {
      const pool = secretPool();
      if (!pool.length) return '';
      let i = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && i === lastSecret) i = (i + 1) % pool.length;
      lastSecret = i;
      return pool[i];
    },
    // What rains: Bolo cheering, dressed for the season like the Bolo on screen.
    art: () => {
      const box = document.createElement('div');
      box.innerHTML = Bolo.svg('cheer');
      // In the dark theme they wear the rim (style.css), which would turn the floor shadow into a pale plate: no shadow then.
      if (getComputedStyle(document.documentElement).getPropertyValue('--floor').trim() === '0') box.querySelector('.bolo-shadow')?.remove();
      Kit.season.dress(box.firstElementChild);
      return box.innerHTML;
    },
  });

  const getJSON = (file, fallback) => fetch(file, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : fallback)).catch(() => fallback);
  Promise.all([getJSON('data/lines.json', {}), getJSON('data/news.json', [])]).then(([l, n]) => {
    lines = l;
    news = Kit.news.create({ items: Array.isArray(n) ? n : [], store: kitStore, returning: () => !!(store.get(KEY.setup) || store.get(KEY.log)) });
    footer.render(); // the dot for news not seen yet
    playIntro(); L.set(L.lang);
  });
})();
