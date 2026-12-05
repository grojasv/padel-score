// Every Spanish sentence Bolo can say, for the recording tool (kit/tools/speech.mjs, see docs/SPEECH.md in rvlabs-skeleton).
// Clips are per sentence, so a score is covered by recording each sentence once ('Juegos tres dos.', 'Quince nada.').
// The calls come from the real engines (scoring.js, pingpong.js): many matches are played here with a seeded random
// generator, so the list is the same on every run (the CI check depends on it). What is not here is read by the phone's voice:
// the summary at the end of a match (every set score in one sentence: too many combinations) and the players' names.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export default function phrases({ root, lines }) {
  const require = createRequire(join(root, 'package.json'));
  const Scoring = require(join(root, 'scoring.js'));
  const PingPong = require(join(root, 'pingpong.js'));
  // The few words match.js adds itself, read from its TEXT table so they never drift.
  const src = readFileSync(join(root, 'match.js'), 'utf8');
  const es = (k) => src.match(new RegExp(`\\n\\s+${k}: \\{ es: '([^']*)'`))[1];
  const T = { red: es('red'), blue: es('blue'), serves: es('serves'), undo: es('undo'), games: es('games'), sets: es('sets') };
  const L = 'es', n = (x) => Scoring.NUM.es[x] ?? x;

  const out = new Set();
  const add = (s) => { if (s) out.add(s); };
  for (const team of ['red', 'blue']) add(`${T.serves.replace('{t}', T[team])}.`);
  add(`${T.undo}.`);

  // match.js fullScore(): for "marcador", a tap on Bolo, after an undo and when the match resumes.
  function fullScore(E, s, pp) {
    const parts = [];
    if (pp) {
      if (s.sets.length) parts.push(`${T.games} ${n(s.games.red)} ${n(s.games.blue)}`);
      if (s.points.red || s.points.blue) parts.push(E.call(s, [], L));
      return parts.join('. ');
    }
    if (s.sets.length) parts.push(`${T.sets} ${n(s.setsWon.red)} ${n(s.setsWon.blue)}`);
    if (!s.tiebreak) parts.push(`${T.games} ${n(s.games.red)} ${n(s.games.blue)}`);
    if (s.points.red || s.points.blue || s.tiebreak) parts.push(E.call(s, [], L));
    return parts.join('. ');
  }

  let seed = 20261205; // mulberry32: the same matches on every run
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function play(E, config, pp, runs) {
    for (let i = 0; i < runs; i++) {
      let s = E.init(config);
      const bias = 0.25 + rnd() * 0.5; // some matches are close, some one-sided
      for (let k = 0; k < 2000 && !s.finished; k++) {
        const team = rnd() < bias ? 'red' : 'blue';
        const r = E.point(s, team);
        s = r.state;
        if (!r.events.includes('match')) add(E.call(s, r.events, L, team));
        add(fullScore(E, s, pp));
      }
    }
  }
  for (const mode of ['doubles', 'singles']) {
    for (const deuce of ['golden', 'star', 'advantage']) {
      for (const superTiebreak of [true, false]) for (const firstServe of ['red', 'blue']) play(Scoring, { mode, deuce, superTiebreak, firstServe }, false, 150);
    }
    for (const bestOf of [1, 3, 5]) for (const points of [11, 6]) for (const firstServe of ['red', 'blue']) play(PingPong, { mode, bestOf, points, firstServe }, true, 150);
  }
  // Long tie-breaks and ping pong deuces are rare in random play. Every score a game can reach: anything up to nine, and
  // beyond that only near-level scores (both must win by two).
  const lead = { red: T.red.toLowerCase(), blue: T.blue.toLowerCase() };
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 20; b++) {
      if (Math.max(a, b) > 9 && Math.abs(a - b) > 2) continue;
      if (a === b) { add(`${n(a)} iguales`); continue; }
      for (const t of ['red', 'blue']) add(`${n(Math.max(a, b))} ${n(Math.min(a, b))}, ${lead[t]}`); // tie-breaks, ping pong games
      add(`${n(a)} ${n(b)}`); // a ping pong point: the server's score first
    }
  }

  // match.js ends every spoken line with punctuation, so a sentence is keyed the same at the end of a line and inside one.
  const end = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
  return { es: [...lines({ n: { es: ['5', '1'], ca: ['5', '1'], en: ['5', '1'] } }).es, ...out].map(end) };
}
