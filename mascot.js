/* Bolo: the Padel Score mascot, drawn as inline SVG.
 * Browser: Bolo.svg('happy', { gold: true }). Node: require('./mascot.js').
 * The app moves .bolo-pupils, blinks .bolo-eyes and animates .bolo-mouth. */
(function (root) {
  'use strict';

  const C = {
    ink: '#181723',
    ball: '#d8ed43',
    ballHi: '#f5ffa6',
    ballLo: '#91b527',
    seam: '#ffffed',
    hair: '#222337',
    hairHi: '#606887',
    gold: '#ffc72f',
    goldHi: '#fff7b2',
    iris: '#258778',
  };
  const PP = { ball: '#ff973c', ballHi: '#ffd387', ballLo: '#df5815' };
  const MOODS = ['idle', 'happy', 'fierce', 'sad', 'cheer'];

  // Each form has its own silhouette and shadow shapes.
  const HAIR = {
    base: {
      outline: 'M49 117 Q31 113 28 99 L12 79 Q36 87 49 81 Q27 65 21 41 Q47 56 65 53 Q56 34 57 20 Q73 36 96 40 Q112 22 133 11 Q130 33 120 46 Q150 27 179 28 Q168 54 148 67 Q167 59 187 67 Q173 90 153 97 Q164 100 170 113 Q154 115 147 124 Q142 107 127 97 Q128 112 121 123 Q115 106 103 100 Q91 113 73 120 Q83 109 83 98 Q62 110 49 117 Z',
      shade: 'M30 52 Q56 66 77 63 Q71 48 62 32 Q80 47 98 48 Q109 32 123 23 Q118 41 107 56 Q138 40 170 34 Q157 56 130 72 Q156 64 177 70 Q160 86 137 90 Q149 96 156 108 Q141 97 121 89 Q123 103 121 111 Q111 98 102 95 Q91 103 83 107 Q88 97 90 90 Q68 97 49 109 Q42 102 33 92 Q52 95 63 84 Q46 78 30 52 Z',
      shine: 'M43 58 Q65 72 83 66 Q97 54 111 47 M119 62 Q140 47 158 43 M62 91 Q80 87 96 74',
    },
    powered: {
      outline: 'M48 119 Q28 110 18 86 Q31 91 45 92 Q25 69 25 44 Q46 62 61 64 Q50 47 54 20 Q72 41 81 47 Q78 25 91 7 Q97 27 110 42 Q120 20 141 10 Q136 32 137 53 Q151 35 175 28 Q162 54 157 74 Q173 63 188 63 Q176 89 158 101 Q167 103 173 112 Q156 113 147 124 Q141 105 129 97 Q130 113 121 122 Q115 106 103 100 Q91 113 74 119 Q82 108 83 98 Q63 109 48 119 Z',
      shade: 'M29 52 Q47 74 68 78 Q58 55 58 34 Q76 60 91 61 Q85 40 91 19 Q99 41 107 57 Q121 40 133 23 Q128 49 125 67 Q147 56 163 40 Q151 68 144 82 Q160 76 176 70 Q163 95 145 99 Q135 94 122 90 Q124 103 121 111 Q110 97 102 94 Q90 104 83 106 Q88 98 91 89 Q62 102 49 111 Q36 103 29 94 Q45 100 56 93 Q39 77 29 52 Z',
      shine: 'M43 67 Q56 85 71 87 M65 44 Q76 64 91 74 M93 37 Q100 55 106 71 M129 40 Q119 59 118 75 M153 57 Q143 72 133 80',
    },
  };

  function hair(gold) {
    const { outline, shade, shine } = gold ? HAIR.powered : HAIR.base;
    return `<g class="bolo-hair${gold ? ' gold' : ''}">
      <path d="${outline}" fill="${gold ? '#e89422' : C.ink}"/>
      <path d="${shade}" fill="${gold ? C.gold : C.hair}"/>
      <path d="${shine}" fill="none" stroke="${gold ? C.goldHi : C.hairHi}" stroke-width="4" stroke-linecap="round" opacity="${gold ? '0.95' : '0.8'}"/>
      <path d="${outline}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
    </g>`;
  }

  function aura(id) {
    return `<path class="bolo-aura" d="M75 212 Q28 197 29 157 Q15 164 6 177 Q15 143 11 124 Q24 134 27 141 Q16 111 9 91 Q28 97 35 111 Q36 77 53 60 Q51 29 72 13 Q65 50 91 69 Q102 54 108 19 Q130 48 130 68 Q146 55 157 15 Q170 55 156 86 Q173 84 190 71 Q179 106 175 135 Q183 129 195 104 Q196 147 177 168 L191 160 Q183 198 127 212 Z" fill="url(#${id})" stroke="#ffdf6a" stroke-width="2" opacity="0.62"/>`;
  }

  function sparks() {
    return `<g class="bolo-sparks" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 130 L25 144 L14 146 L29 167 M190 117 L171 139 L183 138 L168 160 M42 185 L35 193 L47 199" stroke="#ef9a22" stroke-width="5"/>
      <path d="M11 130 L25 144 L14 146 L29 167 M190 117 L171 139 L183 138 L168 160 M42 185 L35 193 L47 199" stroke="#fff9cd" stroke-width="2"/>
    </g>`;
  }

  const EYES = {
    idle: 'M60 129 Q73 121 92 134 Q91 148 77 149 Q63 148 60 129 Z',
    happy: 'M59 128 Q73 119 92 132 Q92 148 77 150 Q63 150 59 128 Z',
    fierce: 'M57 124 Q73 127 92 139 Q89 150 75 148 Q62 146 57 124 Z',
    sad: 'M60 137 Q77 134 92 127 Q92 149 76 149 Q65 149 60 137 Z',
  };
  const BROWS = {
    idle: 'M62 123 Q73 117 87 126',
    happy: 'M61 122 Q70 114 85 121',
    fierce: 'M57 123 Q68 121 93 136 L91 140 Q73 130 59 128 Z',
    sad: 'M63 131 Q79 128 88 121',
    cheer: 'M63 124 Q73 118 85 122',
  };
  const mirrored = (shape) => `${shape}<g transform="translate(200 0) scale(-1 1)">${shape}</g>`;

  function face(mood, gold, id) {
    const brow = mood === 'fierce'
      ? `<path d="${BROWS.fierce}" fill="${gold ? '#ffda50' : C.ink}" stroke="${C.ink}" stroke-width="2.5"/>`
      : `<path d="${BROWS[mood]}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
    if (mood === 'cheer') {
      return `${mirrored(brow)}<g class="bolo-eyes">${mirrored(`<path d="M60 144 Q75 125 89 143" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>`)}</g>`;
    }

    const eye = EYES[mood];
    const irisY = mood === 'fierce' ? 139 : 138;
    const pupil = (x) => `<ellipse cx="${x}" cy="${irisY}" rx="7.5" ry="10" fill="${gold ? C.iris : C.ink}"/>${gold ? `
      <ellipse cx="${x}" cy="${irisY - 1}" rx="3.5" ry="6" fill="${C.ink}"/>` : ''}
      <circle cx="${x - 2}" cy="${irisY - 3}" r="2.5" fill="#fff"/>`;
    return `<g class="bolo-eyes">
      <clipPath id="${id}"><path d="${eye}"/><path d="${eye}" transform="translate(200 0) scale(-1 1)"/></clipPath>
      ${mirrored(`<path d="${eye}" fill="#fffdf3" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`)}
      <g clip-path="url(#${id})"><g class="bolo-pupils">${pupil(78)}${pupil(122)}</g></g>
    </g>${mirrored(brow)}`;
  }

  function mouth(mood) {
    let shape;
    if (mood === 'sad') shape = `<path d="M90 174 Q101 166 111 174" fill="none"/>`;
    else if (mood === 'idle') shape = `<path d="M87 169 Q100 180 114 167 M111 164 L116 169" fill="none"/>`;
    else if (mood === 'fierce') shape = `<path d="M88 173 Q101 168 113 171 Q111 180 98 180 Q91 179 88 173 Z" fill="#fffdf3"/>`;
    else shape = `<path d="M81 167 Q99 172 119 165 Q116 188 100 189 Q87 189 81 167 Z" fill="#561e35"/>
      <path d="M85 170 Q100 173 115 169 L113 174 Q100 178 87 174 Z" fill="#fffdf3" stroke="none"/>
      <path d="M92 183 Q99 178 110 182 Q106 187 100 187 Q95 187 92 183 Z" fill="#ff8e88" stroke="none"/>`;
    return `<g class="bolo-mouth" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shape}</g>`;
  }

  function collar() {
    return `<g stroke="${C.ink}" stroke-width="3" stroke-linejoin="round">
      <path d="M48 179 Q69 189 88 191 L100 198 L114 191 Q136 187 152 179 A66 66 0 0 1 48 179 Z" fill="#f57b32"/>
      <path d="M82 189 Q92 190 100 197 Q110 191 119 189 L113 204 Q100 208 87 204 Z" fill="#3155a9"/>
      <path d="M56 185 Q67 192 77 194 M124 195 Q137 192 144 185" fill="none" stroke="#ffbd61" stroke-width="2.5" stroke-linecap="round"/>
    </g>`;
  }

  // Unique IDs keep hidden hub artwork from intercepting SVG references on the scoreboard.
  let uid = 0;
  function svg(mood = 'idle', opts = {}) {
    if (!MOODS.includes(mood)) mood = 'idle';
    const gold = !!opts.gold;
    const pp = (opts.sport || api.sport) === 'pingpong';
    const ball = pp ? PP : C;
    const id = `bolo${++uid}`;
    return `<svg class="bolo mood-${mood}" viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bolo">
  <defs>
    <radialGradient id="${id}-ball" cx="36%" cy="28%" r="77%">
      <stop stop-color="${ball.ballHi}"/><stop offset="0.58" stop-color="${ball.ball}"/><stop offset="1" stop-color="${ball.ballLo}"/>
    </radialGradient>${gold ? `
    <radialGradient id="${id}-aura" cx="50%" cy="77%" r="77%"><stop stop-color="#fff5a2"/><stop offset="0.66" stop-color="#ffc438" stop-opacity="0.7"/><stop offset="1" stop-color="#ffac28" stop-opacity="0.18"/></radialGradient>` : ''}
  </defs>
  <ellipse class="bolo-shadow" cx="100" cy="213" rx="50" ry="5" fill="#101321" opacity="0.22"/>
  <g class="bolo-body">${gold ? `
    ${aura(`${id}-aura`)}` : ''}
    <circle cx="100" cy="140" r="66" fill="url(#${id}-ball)" stroke="${C.ink}" stroke-width="3.5"/>
    ${pp ? '<path d="M45 134 Q49 113 67 106" fill="none" stroke="#fff3cd" stroke-opacity="0.85" stroke-width="5" stroke-linecap="round"/>'
    : `<circle cx="100" cy="140" r="61" fill="none" stroke="${C.ballHi}" stroke-width="3" stroke-dasharray="0.4 4.2" stroke-linecap="round" opacity="0.75"/>
    <path d="M51 101 Q66 124 54 148 Q47 164 48 179 M149 101 Q134 124 146 148 Q153 164 152 179" fill="none" stroke="${C.seam}" stroke-width="5" stroke-linecap="round"/>`}
    ${collar()}
    ${hair(gold)}
    ${face(mood, gold, `${id}-eyes`)}
    <path d="M100 146 L96 155 Q99 158 103 155 M61 154 L66 158 M139 154 L134 158" fill="none" stroke="${pp ? '#9a471d' : '#62781c'}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${mouth(mood)}${gold ? `
    ${sparks()}` : ''}
  </g>
</svg>`;
  }

  const head = (mood = 'happy', opts = {}) => svg(mood, opts).replace('viewBox="0 0 200 220"', 'viewBox="6 4 188 206"');

  const api = { svg, head, MOODS, C, sport: 'padel' };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Bolo = api;
})(typeof self !== 'undefined' ? self : this);
