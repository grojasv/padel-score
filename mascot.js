/* Bolo, the Rally Fighter, drawn as inline SVG.
 * Browser: Bolo.svg('happy', { gold: true }). Node: require('./mascot.js').
 * The app moves .bolo-pupils, blinks .bolo-eyes and animates .bolo-mouth. */
(function (root) {
  'use strict';

  const C = {
    ink: '#181723',
    ball: '#d8ed43',
    ballLo: '#b2cd34',
    seam: '#ffffed',
    hair: '#242539',
    hairHi: '#50546e',
    gold: '#ffda3d',
    goldLo: '#e99524',
    blue: '#1f5fbf',
    blueLo: '#17488f',
    orange: '#ff913e',
    white: '#fffdf3',
  };
  const PP = { ball: '#ff973c', ballLo: '#df5815' };
  const MOODS = ['idle', 'happy', 'fierce', 'sad', 'cheer'];
  const STROKE = `stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`;
  const RACKET_HOLES = [[-7, -39], [0, -41], [7, -39], [-11, -32], [-4, -33], [4, -33], [11, -32],
    [-8, -25], [0, -26], [8, -25], [-4, -18], [4, -18], [0, -12]];

  // Both silhouettes meet the same headband.
  const HAIR = {
    base: {
      outline: 'M53 91 Q42 80 38 66 Q30 61 24 61 Q48 41 78 46 Q74 35 61 20 Q101 15 127 49 Q135 44 138 37 Q153 59 147 83 L130 91 Q102 82 78 94 L60 104 Q55 104 53 91 Z',
      shade: 'M55 92 Q49 73 59 65 Q54 80 62 91 L60 100 Z M108 74 Q125 65 130 56 Q128 68 123 75 Z',
    },
    powered: {
      outline: 'M53 91 Q39 85 29 62 Q45 69 57 66 Q43 49 45 30 Q63 44 74 47 Q68 27 80 10 Q88 32 101 43 Q104 22 124 7 Q122 32 128 45 Q139 32 155 26 Q142 47 143 59 Q151 57 163 48 Q161 70 147 83 L130 91 Q102 82 78 94 L60 104 Q55 104 53 91 Z',
      shade: 'M57 92 Q49 78 47 68 L64 75 Q51 56 50 42 Q66 59 80 63 Q74 42 79 25 Q88 48 103 63 Q105 41 118 26 Q115 48 125 64 Q140 52 146 40 Q142 62 131 75 Z',
    },
  };

  function hair(gold) {
    const { outline, shade } = gold ? HAIR.powered : HAIR.base;
    return `<g class="bolo-hair${gold ? ' gold' : ''}">
      <path d="${outline}" fill="${gold ? C.gold : C.hair}" ${STROKE}/>
      <path d="${shade}" fill="${gold ? C.goldLo : C.hairHi}"/>
    </g>`;
  }

  function headband() {
    return `<g ${STROKE}>
      <path d="M142 88 Q154 69 176 74 Q170 82 168 90 Q158 96 145 94 Z" fill="${C.blue}"/>
      <path d="M145 91 Q170 89 179 103 Q172 104 166 109 Q151 104 143 96 Z" fill="${C.blueLo}"/>
      <path d="M46 102 Q58 72 101 72 Q138 72 149 88 L145 99 Q106 85 46 106 Z" fill="${C.blue}"/>
      <ellipse cx="145" cy="93" rx="6" ry="7" fill="${C.blueLo}"/>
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

  function face(mood, id) {
    const brow = mood === 'fierce'
      ? `<path d="${BROWS.fierce}" fill="${C.ink}" stroke="${C.ink}" stroke-width="2.5"/>`
      : `<path d="${BROWS[mood]}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
    if (mood === 'cheer') {
      return `${mirrored(brow)}<g class="bolo-eyes">${mirrored(`<path d="M60 144 Q75 125 89 143" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>`)}</g>`;
    }

    const eye = EYES[mood];
    const irisY = mood === 'fierce' ? 139 : 138;
    const pupil = (x) => `<ellipse cx="${x}" cy="${irisY}" rx="7.5" ry="10" fill="${C.ink}"/>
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
    else shape = `<path d="M80 164 Q100 168 123 157 Q119 187 101 190 Q89 191 80 164 Z" fill="${C.ink}"/>
      <path d="M85 167 Q100 169 118 161 L115 168 Q100 175 88 172 Z" fill="#fffdf3" stroke="none"/>
      <path d="M92 181 Q102 174 114 177 Q109 186 101 188 Q96 188 92 181 Z" fill="${C.orange}" stroke="none"/>`;
    return `<g class="bolo-mouth" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shape}</g>`;
  }


  function racket(pingpong) {
    return `<g transform="translate(32 154) rotate(-17)" ${STROKE}>
      <path d="M-5 -14 H5 V9 Q0 12 -5 9 Z" fill="${C.orange}"/>
      ${pingpong
        ? '<ellipse cy="-27" rx="19" ry="20" fill="#e63946"/><path d="M-11 -34 Q-8 -40 -2 -41" fill="none" stroke="#ff9da1" stroke-width="2.5"/>'
        : `<path d="M0 -51 C21 -51 26 -33 12 -15 Q4 -5 0 -5 Q-4 -5 -12 -15 C-26 -33 -21 -51 0 -51 Z" fill="${C.blue}"/>
        <g fill="${C.white}" stroke-width="1.25">${RACKET_HOLES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3"/>`).join('')}</g>`}
    </g>`;
  }

  function limbs(pingpong) {
    return `<g ${STROKE}>
      <path d="M51 137 Q48 159 32 156 M150 137 Q166 153 177 131 M80 172 L72 194 M120 172 L128 195"
        fill="none" stroke-width="7"/>
      <path d="M57 202 Q62 193 68 195 Q70 186 77 191 Q84 195 82 209 Q70 216 55 210 Q53 205 57 202 Z
        M120 208 Q116 194 123 191 Q130 186 133 195 Q143 195 148 204 Q151 212 139 213 Q128 214 120 208 Z" fill="${C.orange}"/>
      <path d="M57 201 Q65 200 68 207 Q65 212 55 209 Q53 205 57 201 Z M140 198 Q136 202 136 208 Q142 213 148 209 Q149 203 140 198 Z" fill="${C.white}" stroke-width="2"/>
      <path d="M57 209 Q68 213 80 207 M122 207 Q132 213 146 209 M68 197 L72 199 M74 195 L77 197 M125 196 L129 194 M129 200 L133 198" fill="none" stroke="${C.white}" stroke-width="2"/>
      ${racket(pingpong)}
      <path d="M26 163 Q18 158 22 152 Q24 148 29 150 Q34 146 38 151 Q42 156 37 162 Q33 168 26 163 Z
        M168 137 Q163 134 165 128 Q165 124 169 122 Q171 116 176 119 Q182 115 187 121 Q194 121 194 127 Q196 133 188 139 Q180 145 173 141 Z" fill="${C.white}"/>
      <path d="M28 153 L33 155 M27 157 L31 159 M170 124 Q175 122 179 125 Q181 128 176 130 M184 122 Q188 124 188 128 M173 133 Q178 135 180 132" fill="none" stroke-width="2"/>
    </g>`;
  }

  // Unique IDs keep hidden hub artwork from intercepting SVG references on the scoreboard.
  let uid = 0;
  function draw(mood, opts, headOnly) {
    if (!MOODS.includes(mood)) mood = 'idle';
    const pingpong = (opts.sport || api.sport) === 'pingpong';
    const ball = pingpong ? PP : C;
    const id = `bolo${++uid}-eyes`;
    const view = headOnly ? '19 3 165 185' : '0 0 200 220';
    return `<svg class="bolo mood-${mood}" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bolo">${headOnly ? '' : `
  <ellipse class="bolo-shadow" cx="101" cy="213" rx="49" ry="4" fill="${C.ink}" opacity="0.16"/>`}
  <g class="bolo-body">${headOnly ? '' : `
    ${limbs(pingpong)}`}
    <circle cx="100" cy="127" r="55" fill="${ball.ball}" ${STROKE}/>
    <path d="M150 123 A50 50 0 0 1 57 151 Q86 183 122 163 Q146 149 150 123 Z" fill="${ball.ballLo}"/>
    ${pingpong
      ? '<path d="M54 120 Q56 107 65 101" fill="none" stroke="#fff3cd" stroke-width="4" stroke-linecap="round"/>'
      : `<path d="M58 100 Q69 126 55 152 M142 97 Q130 123 145 152" fill="none" stroke="${C.seam}" stroke-width="5.5" stroke-linecap="round"/>`}
    ${hair(!!opts.gold)}
    ${headband()}
    <g transform="translate(0 -14)">
      ${face(mood, id)}
      <path d="M100 149 Q96 154 101 155" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>
      ${mouth(mood)}
    </g>
  </g>
</svg>`;
  }

  const svg = (mood = 'idle', opts = {}) => draw(mood, opts, false);
  const head = (mood = 'happy', opts = {}) => draw(mood, opts, true);
  const api = { svg, head, MOODS, C, sport: 'padel' };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Bolo = api;
})(typeof self !== 'undefined' ? self : this);
