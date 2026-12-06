/* Padel Score effects: vibration, confetti, the court drawn at match start and the result card to share (kit/share.js).
 * Browser only: window.Fx = { calm, buzz, confetti, courtIntro, powerUp, shareSpec, shareMatch }. Every layer ignores taps
 * (pointer-events: none), so nothing here delays a point. With "reduce motion" on, the animations do not run. */
(() => {
  'use strict';
  const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Android only: iPhone Safari has no vibration.
  function buzz(pattern) { try { navigator.vibrate?.(pattern); } catch { /* not allowed now */ } }
  function layer(cls, ms) {
    const d = document.createElement('div');
    d.className = cls;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), ms);
    return d;
  }

  function powerUp(mascot, impact, duration) {
    if (calm()) return;
    const { left, top, width, height } = mascot.getBoundingClientRect();
    const flash = layer('power-flash', duration);
    flash.setAttribute('aria-hidden', 'true');
    flash.style.setProperty('--power-x', `${left + width / 2}px`);
    flash.style.setProperty('--power-y', `${top + height * 0.6}px`);
    flash.style.setProperty('--power-impact', `${impact}ms`);
    flash.style.setProperty('--power-tail', `${duration - impact}ms`);
    return flash;
  }

  const SHADES = { red: ['#d81f33', '#ff8a93', '#9c0f22'], blue: ['#86dc2a', '#4ade80', '#0f8a3c'] };
  // n pieces in the team's colour, falling over the whole screen: about 30 for a game, 70 for a set, 140 for the match.
  function confetti(team, n = 30) {
    if (calm()) return;
    const cols = [...(SHADES[team] || []), '#ffffff', '#ffcf24'];
    const r = Math.random;
    let html = '';
    for (let i = 0; i < n; i++) {
      html += `<i style="left:${(r() * 100).toFixed(1)}%;background:${cols[i % cols.length]};width:${6 + Math.round(r() * 8)}px;height:${8 + Math.round(r() * 10)}px;`
        + `--dx:${((r() - 0.5) * 30).toFixed(1)}vw;--rot:${Math.round(r() * 900 - 450)}deg;--d:${(r() * 0.5).toFixed(2)}s;--t:${(1.4 + r() * 1.2).toFixed(2)}s"></i>`;
    }
    layer('fx-confetti', 3400).innerHTML = html;
  }

  // Match start: the court lines draw themselves and a ball flies from the receiver's half to the server's half.
  // el: the match element (its two .half give the positions, so it works sideways and upright). ball: '' or 'pp'.
  function courtIntro(el, serverTeam, ball = '') {
    if (calm()) return;
    const halves = [...el.querySelectorAll('.half')];
    const to = halves.find((h) => h.dataset.team === serverTeam), from = halves.find((h) => h !== to);
    if (!to || !from) return;
    const W = window.innerWidth, H = window.innerHeight, p = Math.round(Math.min(W, H) * 0.05);
    const x = (f) => Math.round(p + (W - 2 * p) * f), y = (f) => Math.round(p + (H - 2 * p) * f);
    const paths = W >= H // the net runs between the two halves
      ? [`M${x(0)} ${y(0)}H${x(1)}V${y(1)}H${x(0)}Z`, `M${x(0.5)} ${y(0)}V${y(1)}`, `M${x(0.22)} ${y(0)}V${y(1)}`, `M${x(0.78)} ${y(0)}V${y(1)}`, `M${x(0.22)} ${y(0.5)}H${x(0.78)}`]
      : [`M${x(0)} ${y(0)}H${x(1)}V${y(1)}H${x(0)}Z`, `M${x(0)} ${y(0.5)}H${x(1)}`, `M${x(0)} ${y(0.22)}H${x(1)}`, `M${x(0)} ${y(0.78)}H${x(1)}`, `M${x(0.5)} ${y(0.22)}V${y(0.78)}`];
    const box = layer('fx-court', 2000);
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${paths.map((d, i) => `<path d="${d}" pathLength="1" style="--i:${i}"/>`).join('')}</svg><b class="fx-ball ${ball}"></b>`;
    const mid = (h) => { const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [fx, fy] = mid(from), [tx, ty] = mid(to);
    box.querySelector('.fx-ball').animate?.([
      { transform: `translate(${fx}px,${fy}px) scale(0.4)`, opacity: 0 },
      { transform: `translate(${fx}px,${fy}px) scale(0.8)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${(fx + tx) / 2}px,${(fy + ty) / 2}px) scale(1.9)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${tx}px,${ty}px) scale(1)`, opacity: 1, offset: 0.85 },
      { transform: `translate(${tx}px,${ty}px) scale(2.8)`, opacity: 0 },
    ], { duration: 1300, delay: 250, fill: 'both', easing: 'ease-in-out' });
  }

  // ---------- the result card: the kit's share card (kit/share.js) ----------
  // d: { sport, title, date, red, blue, cols: [{ red, blue }], winner: 'red' | 'blue' | 'draw', minutes }
  // Bolo cheering (gold when someone won, dressed for today), the winner as the headline, the sets from the winner's side
  // as the big value, then who played whom and the sport, the time and the date. Kit.share.open shows it first ("this is
  // what you send") with Share and Save; nothing is uploaded.
  const SPORT = { padel: { es: 'Pádel', ca: 'Pàdel', en: 'Padel' }, pingpong: { es: 'Ping pong', ca: 'Ping-pong', en: 'Ping pong' } };
  const UNIT = { padel: { es: 'sets', ca: 'sets', en: 'sets' }, pingpong: { es: 'juegos', ca: 'jocs', en: 'games' } };
  const VS = { es: 'contra', ca: 'contra', en: 'vs' };
  const span = (min) => { const h = Math.floor(min / 60), mm = min % 60; return h ? `${h} h${mm ? ` ${mm} min` : ''}` : `${min} min`; };
  // app: app.json (Kit.app()), for the text that goes with the image: "¡Gana Ana · Bea!\nAna · Bea contra Carla · Dani: 6-4, 6-3\n…".
  // The big score in the app's blue on a light card, in the ball's yellow on a dark one. Kept on purpose (checked with kit 1.3.1):
  // without it the kit writes the score in near-black navy on a light card and a paler blue on a dark one, both duller.
  const dark = (theme) => (theme || document.documentElement.dataset.theme || (matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  function shareSpec(d, app = {}, theme) {
    const K = window.Kit, sport = d.sport === 'pingpong' ? 'pingpong' : 'padel';
    const won = d.winner === 'red' || d.winner === 'blue';
    const a = d.winner === 'blue' ? 'blue' : 'red', b = a === 'red' ? 'blue' : 'red'; // the winner first, like a result is told
    const value = d.cols.map((c) => `${c[a]}-${c[b]}`).join(', ') || '0-0'; // 6-4, 3-6, 10-7: a comma, so a wrapped score never ends a line on a lone dot
    const lines = [`${d[a]} ${K.t(VS)} ${d[b]}`, [K.t(SPORT[sport]), d.minutes ? span(d.minutes) : '', d.date].filter(Boolean).join(' · ')];
    const play = app.name && app.url ? K.t('shPlay', { name: app.name, url: app.url }) : '';
    return {
      title: d.title, value, label: K.t(UNIT[sport]), lines,
      text: [d.title, `${lines[0]}: ${value}`, lines[1], play].filter(Boolean).join('\n'),
      theme, colors: { accent: dark(theme) ? '#ffcf24' : '#1f5fbf' },
      pose: won ? 'cheer' : 'happy',
      mascot: (pose) => window.Bolo.svg(pose, { gold: won, sport }),
    };
  }
  // From a tap: the preview sheet opens and draws the card inside (app.json is already loaded by then: no wait to speak of).
  async function shareMatch(d) {
    const Kit = window.Kit;
    if (!Kit?.share) return null;
    const app = await (Kit.app ? Kit.app().catch(() => ({})) : {});
    return Kit.share.open(shareSpec(d, app));
  }

  window.Fx = { calm, buzz, confetti, courtIntro, powerUp, shareSpec, shareMatch };
})();
