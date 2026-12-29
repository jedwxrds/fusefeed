// Live previews for the advanced units: SVG strings, simplified, not real Fusion. Each entry is (value, moving) => SVG.
let uid = 0;
const svg = (body, label) => `<div class="scene"><svg viewBox="0 0 320 180" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">${body}</svg></div>`;
const loop = (attr, values, dur, keyTimes = '') => `<animate attributeName="${attr}" values="${values}" dur="${dur}s"${keyTimes && ` keyTimes="${keyTimes}"`} repeatCount="indefinite"/>`;
const text = (s, x, y, size = 13, fill = '#fff') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${fill}">${s}</text>`;

const CITY = `<rect x="-20" y="-20" width="360" height="220" fill="#ff9a6b"/><rect x="-20" y="-20" width="360" height="90" fill="#7a3f8f"/><circle cx="222" cy="72" r="26" fill="#ffe29a"/>
  ${[[0, 62, 46], [52, 34, 38], [96, 74, 52], [154, 48, 34], [194, 84, 50], [250, 56, 60]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="100" fill="#241a44"/>${[0, 1, 2].flatMap((r) => [0, 1].map((c) => `<rect x="${x + 8 + c * (w - 24)}" y="${y + 10 + r * 20}" width="8" height="9" fill="#ffd77a"/>`)).join('')}`).join('')}
  <rect x="-20" y="138" width="360" height="70" fill="#3a3350"/><path d="M-20 160H340" stroke="#ffe29a" stroke-width="4" stroke-dasharray="26 18"/>`;

const PERSON = 'M92 184C92 146 122 132 147 126L147 114C130 106 122 88 124 64C126 40 142 28 160 28C178 28 194 40 196 64C198 88 190 106 173 114L173 126C198 132 228 146 228 184Z';
const WISPS = 'M126 60C112 52 108 40 112 30M130 46C120 36 120 24 128 16M194 60C208 52 212 40 208 30M190 46C200 36 200 24 192 16M150 30C148 20 152 12 158 8M170 30C172 20 168 14 176 8';
const talent = `<path d="${PERSON}" fill="#35c2c9"/><ellipse cx="160" cy="72" rx="37" ry="45" fill="#3b1f2b"/><path d="M147 110H173V128Q160 140 147 128Z" fill="#d99a72"/><ellipse cx="160" cy="76" rx="27" ry="36" fill="#efb48c"/><path d="M124 72C120 38 140 26 160 26C180 26 200 38 196 72C190 54 176 48 160 50C144 48 130 54 124 72Z" fill="#3b1f2b"/>`;

const DISC = '<circle cx="160" cy="90" r="52" fill="#ff5fa8"/><path d="M178 68H149V114M149 90H173" stroke="#fff" stroke-width="10" fill="none"/>';
const NIGHT = `<rect width="320" height="180" fill="#101c3a"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 73) % 320}" cy="${(i * 41) % 110}" r="1.4" fill="#cfe0ff"/>`).join('')}<path d="M0 180V132L60 96L112 138L176 88L250 142L320 104V180Z" fill="#1f3f63"/>`;

// Source time against timeline time, both 0..1, with a car driven by the same curve.
function timeGraph(points, moving, label) {
  const X = (t) => 26 + t * 280, Y = (s) => 164 - s * 92, car = (s) => 8 + s * 256;
  const times = points.map(([t]) => t.toFixed(3)), dur = 3.6;
  const run = (attr, f) => moving ? loop(attr, points.map(f).join(';'), dur, times.join(';')) : '';
  const [t1, s1] = moving ? points[0] : points.at(-1);
  return svg(`<rect width="320" height="180" fill="#141126"/><rect width="320" height="54" fill="#2c4a63"/><path d="M0 48H320" stroke="#93a9bb" stroke-width="2" stroke-dasharray="12 10"/>
    <svg x="${car(s1)}" y="16" width="48" height="32" viewBox="0 0 48 32">${run('x', ([, s]) => car(s))}<path d="M0 26V16L9 13L16 4H32L40 13L48 17V26Z" fill="#ff9d69"/><circle cx="11" cy="26" r="5.5" fill="#111526"/><circle cx="37" cy="26" r="5.5" fill="#111526"/></svg>
    <path d="M26 64V164H310" stroke="#6d668c" stroke-width="2" fill="none"/>${text('timeline', 280, 177, 12, '#b9b2d6')}<text transform="translate(16 146) rotate(-90)" font-size="12" font-weight="800" fill="#b9b2d6">source</text>
    <path d="M${points.map(([t, s]) => `${X(t)} ${Y(s)}`).join('L')}" stroke="#5fe3ff" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${X(t1)}" cy="${Y(s1)}" r="8" fill="#e1ff82">${run('cx', ([t]) => X(t))}${run('cy', ([, s]) => Y(s))}</circle>`, label);
}

function grid(warp, label) {
  const line = (f) => `<path d="M${Array.from({ length: 41 }, (_, i) => f(i / 40).map((n) => n.toFixed(1)).join(' ')).join('L')}"/>`;
  const rows = Array.from({ length: 9 }, (_, r) => line((k) => warp(k * 320, 10 + r * 20)));
  const cols = Array.from({ length: 15 }, (_, c) => line((k) => warp(20 + c * 20, k * 180)));
  return svg(`<rect width="320" height="180" fill="#17132c"/><g stroke="#5fe3ff" stroke-width="2.5" fill="none">${rows.join('')}${cols.join('')}</g>`, label);
}

const STAND = '<path d="M36 184L48 60M48 60L62 184M30 60H66" stroke="#15131f" stroke-width="6" fill="none"/><rect x="28" y="30" width="42" height="32" rx="4" fill="#15131f"/>';

const BOARD = 'M96 46L232 30V138L96 122Z';
const WALL = `<rect x="-60" y="-20" width="440" height="220" fill="#8a5a4b"/><path d="${Array.from({ length: 12 }, (_, r) => `M-60 ${r * 18 - 8}H380${Array.from({ length: 11 }, (_, c) => `M${c * 42 - 50 + (r % 2) * 21} ${r * 18 - 8}v18`).join('')}`).join('')}" stroke="#6f4438" stroke-width="2" fill="none"/><path d="${BOARD}" fill="#d9d4e6" stroke="#2a2036" stroke-width="7"/>`;
const sway = '<animateTransform attributeName="transform" type="translate" values="-22 5;22 -5;-22 5" dur="4s" repeatCount="indefinite"/>';
// Poster drawn into any four corners (top left, top right, bottom right, bottom left).
function ad([a, b, c, d]) {
  const at = (u, v) => [0, 1].map((i) => ((a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v).toFixed(1)).join(' ');
  const quad = (u0, v0, u1, v1, fill) => `<path d="M${at(u0, v0)}L${at(u1, v0)}L${at(u1, v1)}L${at(u0, v1)}Z" fill="${fill}"/>`;
  return quad(0, 0, 1, 1, '#ff5fa8') + quad(0, 0.68, 1, 1, '#5b2bd0') + quad(0.08, 0.76, 0.6, 0.84, '#fff') + quad(0.08, 0.88, 0.44, 0.93, '#ffd77a') + `<path d="M${at(0.4, 0.16)}L${at(0.66, 0.35)}L${at(0.4, 0.54)}Z" fill="#fff"/>`;
}

// Ball on a floor under one light. x = light position, shine = highlight sharpness.
function ball({ x = -3, flat, dark, noShadow, blur = 5, shine = 20 }) {
  if (dark) return svg('<rect width="320" height="180"/><path d="M0 118H320" stroke="#15131f" stroke-width="2"/>', 'Black frame');
  const id = `fx${uid++}`, hx = 160 + x * 7, len = -x * 15;
  if (flat) return svg('<rect width="320" height="180" fill="#b7b0cf"/><rect y="118" width="320" height="62" fill="#cfc8e4"/><circle cx="160" cy="88" r="46" fill="#ff5fa8"/>', 'Flat ball with no shading or shadow');
  const far = blur === 'far';
  return svg(`<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${hx}" cy="66" r="86"><stop offset="0" stop-color="#ff86c0"/><stop offset=".45" stop-color="#d63f88"/><stop offset="1" stop-color="#2c0d24"/></radialGradient><radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="${160 + x * 14}" cy="140" r="210"><stop offset="0" stop-color="#a79fc6"/><stop offset="1" stop-color="#2a2442"/></radialGradient>
      <linearGradient id="${id}s" x1="${x < 0 ? 0 : 1}" x2="${x < 0 ? 1 : 0}"><stop offset=".3" stop-color="#0a0814"/><stop offset="1" stop-color="#0a0814" stop-opacity="${far ? 0.15 : 1}"/></linearGradient><filter id="${id}b" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="${far ? 3 : blur}"/></filter><filter id="${id}h" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${(40 / (shine + 6)).toFixed(2)}"/></filter></defs>
    <rect width="320" height="118" fill="#2a2442"/><rect y="118" width="320" height="62" fill="url(#${id}f)"/>${noShadow ? '' : `<ellipse cx="${160 + len * 0.8}" cy="138" rx="${46 + Math.abs(len) * 0.7}" ry="13" fill="url(#${id}s)" opacity=".8"${blur ? ` filter="url(#${id}b)"` : ''}/>`}
    <circle cx="160" cy="88" r="46" fill="url(#${id})"/><circle cx="${hx}" cy="66" r="${(26 / Math.sqrt(shine / 5)).toFixed(1)}" fill="#fff" opacity=".85" filter="url(#${id}h)"/><circle cx="${160 + x * 27}" cy="16" r="9" fill="#ffe29a"/><path d="M${160 + x * 27} 28L${160 + x * 20} 40" stroke="#ffe29a" stroke-width="3"/>`, 'Shaded ball with a shadow under one light');
}

const STREET = `<rect x="-60" y="-20" width="440" height="220" fill="#9fb8d8"/>${[[-60, 28, 70], [18, 50, 62], [88, 36, 40], [204, 44, 46], [258, 24, 60], [324, 48, 60]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="90" fill="#5a5478"/>${[0, 1].flatMap((r) => [0, 1].map((c) => `<rect x="${x + 8 + c * (w - 26)}" y="${y + 12 + r * 24}" width="10" height="12" fill="#c9d9ee"/>`)).join('')}`).join('')}<path d="M-60 200V122H380V200Z" fill="#4a4560"/><path d="M160 122V200" stroke="#ffe29a" stroke-width="5" stroke-dasharray="12 10"/>`;
const CAR = '<path d="M140 116V102L149 99L156 90H178L187 99L198 103V116Z" fill="#35c2c9"/><circle cx="153" cy="116" r="6" fill="#111526"/><circle cx="184" cy="116" r="6" fill="#111526"/>';
const mark = (x, y, c) => `<path d="M${x - 5} ${y}h10M${x} ${y - 5}v10" stroke="${c}" stroke-width="3"/>`;
const sign = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="5" fill="#0006"/><path d="M${x - 3} ${y}V${y - 36}h6V${y}Z" fill="#ddd"/><path d="M${x - 34} ${y - 72}h62v38h-62Z" fill="#ff5fa8"/><path d="M${x + 28} ${y - 72}l8 -6v38l-8 6Z" fill="#8a2f63"/>${text('OPEN', x - 3, y - 47, 18)}`;

// Particle paths from one emitter; push(t, i) returns the offset a force adds at t = 0..1.
function sparks(push, label) {
  return svg(`<rect width="320" height="180" fill="#141126"/>${Array.from({ length: 13 }, (_, i) => {
    const at = (t) => { const [dx, dy] = push(t, i); return [24 + t * (210 + (i * 37) % 70) + dx, 90 + (i - 6) * 11 * t + dy].map((n) => n.toFixed(1)); };
    const [x, y] = at(1);
    return `<path d="M${Array.from({ length: 25 }, (_, k) => at(k / 24).join(' ')).join('L')}" stroke="#ff9d3d" stroke-opacity=".45" stroke-width="2" fill="none"/><circle cx="${x}" cy="${y}" r="4" fill="#ffd77a"/>`;
  }).join('')}<rect x="12" y="78" width="24" height="24" rx="5" fill="#ff5fa8"/>`, label);
}

export const FX = {
  displace(v, moving) {
    const id = `fx${uid++}`;
    return svg(`<filter id="${id}" filterUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="220" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".022 .05" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${v}" xChannelSelector="R" yChannelSelector="G">${moving ? loop('scale', `${v};${v * 0.2};${v}`, 2.6) : ''}</feDisplacementMap></filter>
      <g filter="url(#${id})">${CITY}</g>`, 'City view bent by a displacement map');
  },
  noise(v) {
    const id = `fx${uid++}`, f = 0.004 * v;
    return svg(`<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="3" seed="7"/><feColorMatrix values="2.6 0 0 0 -.8  2.6 0 0 0 -.8  2.6 0 0 0 -.8  0 0 0 0 1"/></filter><rect width="320" height="180" filter="url(#${id})"/>`, 'Gray cloudy noise');
  },
  radial: () => grid((x, y) => { const dx = x - 160, dy = y - 90, d = Math.hypot(dx, dy) || 1, p = 26 * Math.exp(-(((d - 52) / 24) ** 2)); return [x + dx / d * p, y + dy / d * p]; }, 'Grid pushed out from its center in a ring'),
  xy: () => grid((x, y) => [x + 9 * Math.sin(y / 17), y], 'Grid shifted sideways only'),

  // 0 = additive merge of a straight image, 1 = subtractive merge.
  fringe: (v) => svg(`${NIGHT}<circle cx="160" cy="90" r="56" fill="none" stroke="#fff" stroke-width="10" opacity="${(1 - v).toFixed(2)}"/>${DISC}`, 'Round logo over a night sky, with a bright edge'),
  darkedge: () => svg(`<rect width="320" height="180" fill="#8fd0ff"/><path d="M0 180V132L60 96L112 138L176 88L250 142L320 104V180Z" fill="#f4fbff"/><circle cx="160" cy="90" r="54" fill="none" stroke="#1a1030" stroke-width="7" opacity=".75"/>${DISC}`, 'Round logo with a dark halo'),
  // RGB channels only: straight color runs past the alpha, premultiplied is black outside it.
  straight: () => svg('<rect width="320" height="180" fill="#ff5fa8"/><path d="M178 68H149V114M149 90H173" stroke="#fff" stroke-width="10" fill="none"/>', 'Logo color filling the whole frame'),
  premult: () => svg(`<rect width="320" height="180"/>${DISC}`, 'Logo on black'),
  // 0 = lift applied to the premultiplied image, 1 = divided first.
  lift: (v) => svg(`${NIGHT}${v ? '' : '<rect width="320" height="180" fill="#fff" opacity=".34"/>'}${DISC}<circle cx="160" cy="90" r="52" fill="#fff" opacity=".2"/>`, v ? 'Only the logo is brighter' : 'Haze over the whole background'),

  // Below 0 the matte shrinks: the pale fringe goes first, then the subject.
  erode(v) {
    const left = 5 + v;
    return svg(`<rect width="320" height="180" fill="#241a44"/>${left > 0 ? `<path d="${PERSON}" fill="#dff7c8" stroke="#dff7c8" stroke-width="${left * 2.4}"/>` : ''}${talent}${left < 0 ? `<path d="${PERSON}" fill="none" stroke="#241a44" stroke-width="${-left * 4}"/>` : ''}`, 'Cut-out person with a pale edge');
  },
  gamma: (v) => svg(`<rect width="320" height="180"/><path d="${WISPS}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity="${(0.22 ** (1 / v)).toFixed(3)}"/><path d="${PERSON}" fill="#fff"/>`, 'White person matte with gray hair strands'),
  cutout: () => svg(`<rect width="320" height="180" fill="#241a44"/><path d="${WISPS}" stroke="#3b1f2b" stroke-width="5" fill="none" stroke-linecap="round"/>${talent}`, 'Person cut out on a plain background'),
  strokes: () => svg(`${CITY}<rect x="252" y="96" width="44" height="84" rx="8" fill="#a45b3a"/>${talent}<path d="M160 60V160M124 160L196 158" stroke="#3f8cff" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M262 112L284 160" stroke="#ff4d4d" stroke-width="7" stroke-linecap="round"/>`, 'Blue strokes on a person, a red stroke on a chair'),
  behind: () => svg(`${CITY}${text('FUSE', 160, 112, 92, '#e1ff82')}${talent}`, 'Big title behind a person'),
  doublepoly: () => svg(`<defs><linearGradient id="fxd${++uid}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="320" height="180" fill="#100d1e"/><path d="M176 28C214 40 214 140 176 152L282 146C300 110 300 64 282 34Z" fill="url(#fxd${uid})"/><rect x="66" y="28" width="134" height="124" rx="44" fill="#fff"/><rect x="66" y="28" width="134" height="124" rx="44" fill="none" stroke="#ff9d69" stroke-width="4"/><path d="M160 24C250 14 300 40 300 90C300 140 250 166 160 156" fill="none" stroke="#56d364" stroke-width="4" stroke-dasharray="9 7"/>`, 'Mask with a sharp left edge and a soft right edge'),

  ramp(v, moving) { // v = middle-section speed in percent
    const mid = 0.4 * v / 100, a = (1 - mid) / 2;
    return timeGraph([[0, 0], [0.3, a], [0.7, a + mid], [1, 1]], moving, 'Speed graph: fast, slow, fast');
  },
  speed(v, moving) { // constant speed, may be negative
    const travel = Math.min(1, Math.abs(v)), stop = Math.abs(v) > 1 ? 1 / Math.abs(v) : 1;
    const pts = v < 0 ? [[0, 1], [stop, 1 - travel]] : [[0, 0], [stop, travel]];
    return timeGraph(stop < 1 ? [...pts, [1, pts[1][1]]] : pts, moving, `Speed graph at ${v} times speed`);
  },
  stretch: (v, moving) => timeGraph([[0, 0], [0.25, 0.7], [0.55, 0.7], [1, 0.15]], moving, 'Speed graph: forward, hold, then backward'),

  // --- Green screen (a5)
  plate: (v) => svg(`<defs><linearGradient id="fxp${++uid}"><stop offset="0" stop-color="${v ? '#2fbf57' : '#1c7a39'}"/><stop offset="1" stop-color="${v ? '#2fbf57' : '#4fe07a'}"/></linearGradient></defs><rect width="320" height="180" fill="url(#fxp${uid})"/>${v ? '' : `<path d="${WISPS}" stroke="#3b1f2b" stroke-width="5" fill="none" stroke-linecap="round"/>${STAND}${talent}`}`, v ? 'Even green, no person' : 'Person on an unevenly lit green screen, a light stand at the left'),
  keyed: (v) => svg(`${CITY}${v ? '' : STAND}<path d="${WISPS}" stroke="#3b1f2b" stroke-width="5" fill="none" stroke-linecap="round"/>${talent}`, v ? 'Person over a city' : 'Person over a city, with a light stand left in'),
  // v = lower Threshold handle: everything at or below it turns black, the rest is rescaled up to white.
  threshold(v) {
    const g = (x) => { const n = Math.round(255 * Math.max(0, (x - v) / (1 - v))); return `rgb(${n},${n},${n})`; };
    return svg(`<rect width="320" height="180" fill="${g(0.12)}"/>${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % 320}" cy="${(i * 53) % 180}" r="${5 + i % 4 * 3}" fill="${g(0.2 + i % 3 * 0.05)}"/>`).join('')}<path d="${WISPS}" stroke="${g(0.62)}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="${PERSON}" fill="#fff"/>`, 'Matte: white person, gray hair, dirty background');
  },
  holes: (v) => svg(`<rect width="320" height="180"/><path d="${WISPS}" stroke="#999" stroke-width="5" fill="none" stroke-linecap="round"/><path d="${PERSON}" fill="#fff"/>${v ? '' : '<g fill="#555"><ellipse cx="150" cy="72" rx="9" ry="13"/><ellipse cx="174" cy="84" rx="7" ry="9"/><ellipse cx="138" cy="158" rx="15" ry="9"/><ellipse cx="184" cy="150" rx="9" ry="12"/></g>'}`, v ? 'Solid white matte' : 'Matte with gray holes in the face and shirt'),
  core: () => svg(`<rect width="320" height="180"/><path d="${PERSON}" fill="#fff" stroke="#000" stroke-width="16"/>`, 'Smaller, solid white matte with no hair'),
  spill: (v) => svg(`${CITY}<path d="${WISPS}" stroke="#3b1f2b" stroke-width="5" fill="none" stroke-linecap="round"/>${talent}<g fill="none" stroke="#37ff70" opacity="${(0.9 * (1 - v)).toFixed(2)}"><path d="${WISPS}" stroke-width="4"/><path d="${PERSON}" stroke-width="6"/></g>`, 'Person over a city with a green edge'),

  // --- Screen replacement (a6). v = height of the top-right corner, 0..1 up the frame.
  pin: (v) => svg(`${WALL}${ad([[96, 46], [232, 180 * (1 - v)], [232, 138], [96, 122]])}<path d="${BOARD}" fill="none" stroke="#e1ff82" stroke-width="3" stroke-dasharray="7 5"/>${[[96, 46], [232, 180 * (1 - v)], [232, 138], [96, 122]].map(([x, y]) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="#fff" stroke="#111526"/>`).join('')}`, 'Poster being pinned to a billboard'),
  board: (v, moving) => svg(`<g>${moving ? sway : ''}${WALL}${v ? ad([[96, 46], [232, 30], [232, 138], [96, 122]]) : ''}</g>`, v ? 'Poster fixed to a billboard as the camera moves' : 'Blank billboard on a wall'),
  slip: (v, moving) => svg(`<g>${moving ? sway : ''}${WALL}</g>${ad([[112, 40], [248, 24], [248, 132], [112, 116]])}`, 'Poster sliding off its billboard'),
  pattern: (v) => svg(`${WALL}<path d="${v ? 'M22 24H88V150H22Z' : 'M96 46L232 30V138L96 122Z'}" fill="#e1ff8233" stroke="#e1ff82" stroke-width="3"/><g transform="translate(${v ? 40 : 6} 0)">${talent}</g>`, v ? 'Outline on clear wall beside a person' : 'Outline partly covered by a person'),
  steady: (v) => svg(`<rect width="320" height="180" fill="#07060d"/><g transform="${v ? 'rotate(7 164 84) scale(.92) translate(20 -6)' : ''}">${WALL}</g>${v ? '<path d="M164 70V98M150 84H178" stroke="#e1ff82" stroke-width="3"/>' : ''}`, v ? 'Whole frame tilts while the billboard stays put' : 'Normal frame'),

  // --- Expressions (a7)
  pulse(v, moving) { // sin(time/v)/2+.5 over 120 frames
    const f = (t) => Math.sin(t / v) / 2 + 0.5, pts = Array.from({ length: 121 }, (_, t) => [20 + t * 1.55, 160 - f(t) * 118]);
    const r = Array.from({ length: 41 }, (_, i) => (12 + 34 * f(i * 3)).toFixed(1));
    return svg(`<rect width="320" height="180" fill="#141126"/><path d="M20 32V166H212" stroke="#6d668c" stroke-width="2" fill="none"/><path d="M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}" stroke="#5fe3ff" stroke-width="4" fill="none"/>
      <circle cx="264" cy="96" r="${r[20]}" fill="#ff5fa8">${moving ? loop('r', r.join(';'), 5) : ''}</circle>${text('Size', 116, 24, 13, '#b9b2d6')}`, `Wave graph for sin of time divided by ${v}`);
  },
  link: (v, moving) => svg(`<rect width="320" height="180" fill="#141126"/>${[['Text1', 90, 1], ['Text2', 230, v]].map(([n, x, k]) => `<circle cx="${x}" cy="84" r="${48 * k}" fill="${k === 1 ? '#ff5fa8' : '#5fe3ff'}">${moving ? loop('r', [30, 60, 30].map((n) => n * k).join(';'), 3) : ''}</circle>${text(n, x, 166, 14)}`).join('')}<path d="M152 84H172" stroke="#e1ff82" stroke-width="4"/>`, 'Second shape follows the first at a different size'),
  delay(v, moving) { // Text2 repeats Text1's rise v frames later, 60-frame view
    const f = (t) => 1 / (1 + Math.exp(-(t - 22) / 3)), line = (d, c) => `<path d="M${Array.from({ length: 61 }, (_, t) => `${(26 + t * 4.5).toFixed(1)} ${(148 - f(t - d) * 100).toFixed(1)}`).join('L')}" stroke="${c}" stroke-width="5" fill="none"/>`;
    const dot = (d, c, y) => `<circle cx="${(26 + 270 * f(30 - d)).toFixed(1)}" cy="${y}" r="7" fill="${c}">${moving ? loop('cx', Array.from({ length: 31 }, (_, i) => (26 + 270 * f(i * 2 - d)).toFixed(1)).join(';'), 2.6) : ''}</circle>`;
    return svg(`<rect width="320" height="180" fill="#141126"/><path d="M26 40V154H300" stroke="#6d668c" stroke-width="2" fill="none"/>${line(0, '#ff5fa8')}${line(v, '#5fe3ff')}${dot(0, '#ff5fa8', 14)}${dot(v, '#5fe3ff', 30)}${text('Pink: Text1 · Blue: Text2', 160, 173, 13, '#b9b2d6')}`, `Two matching curves, the second ${v} frames later`);
  },
  iif: () => svg(`<rect width="320" height="180" fill="#141126"/><text x="34" y="66" font-family="monospace" font-size="20" font-weight="700" fill="#fff" textLength="252">iif(<tspan fill="#5fe3ff">Blend == 0</tspan>, <tspan fill="#e1ff82">0</tspan>, <tspan fill="#ff9d69">1</tspan>)</text>${[['test', 142, '#5fe3ff'], ['then', 230, '#e1ff82'], ['else', 268, '#ff9d69']].map(([s, x, c]) => `<path d="M${x} 78v22" stroke="${c}" stroke-width="3"/>${text(s, x, 120, 15, c)}`).join('')}`, 'Test, then and else parts of an iif expression'),
  caption: (v, moving) => svg(`${NIGHT}<g>${moving ? '<animateTransform attributeName="transform" type="translate" values="-40 14;40 -14;-40 14" dur="4s" repeatCount="indefinite"/>' : ''}${text('TOKYO', 160, 88, 46)}${text('Day one', 160, 88 + 180 * v, 17, '#e1ff82')}</g>`, 'Caption staying below a moving title'),
  readout: () => svg(`${CITY}<rect x="70" y="66" width="180" height="42" rx="8" fill="#101726"/>${text('Made at 15:43', 160, 93, 21, '#e1ff82')}`, 'Title that reads Made at 15:43'),

  // --- Titles (a8)
  layers: (v) => svg(`${CITY}${[['<rect x="56" y="52" width="208" height="76" rx="16" fill="#101726" opacity=".85"/>', 3], [`<g transform="translate(5 6)">${text('NEON', 160, 109, 58, '#ff5fa8')}</g>`, 2], ['', 1]].filter(([, n]) => v >= n).map(([s]) => s).join('')}${text('NEON', 160, 109, 58)}`, 'Title built from fill, shadow and box'),
  outline: (v) => svg(`${CITY}<text x="160" y="112" text-anchor="middle" font-size="66" font-weight="800" fill="#fff" stroke="#101726" stroke-width="${v * 100}" stroke-linejoin="round" paint-order="stroke">FUSE</text>`, 'Title with a dark outline'),
  box: (v) => svg(`${NIGHT}<rect x="${v ? 34 : 104}" y="66" width="${v ? 252 : 112}" height="46" rx="10" fill="#ff5fa8"/>${text(v ? 'ALEXANDRIA' : 'ANA', 160, 99, 30)}`, 'Box sized to its text'),
  // v = Follower delay in frames; each letter takes 10 frames to rise, shown at frame 16.
  stagger(v, moving) {
    const letters = [...'MOTION'].map((l, i) => {
      const k = Math.min(1, Math.max(0, (16 - i * v) / 10)), y = 104 + 50 * (1 - k), x = 70 + i * 36;
      const kf = [0, i * v / 60, (i * v + 10) / 60, 1].map((n) => n.toFixed(3)).join(';');
      return `<g opacity="${(0.12 + 0.88 * k).toFixed(2)}">${moving ? loop('opacity', '0;0;1;1', 2.5, kf) : ''}<text x="${x}" y="${y.toFixed(1)}" text-anchor="middle" font-size="40" font-weight="800" fill="#fff">${l}${moving ? loop('y', '154;154;104;104', 2.5, kf) : ''}</text></g>`;
    });
    return svg(`${NIGHT}${letters.join('')}`, `Letters rising one after another, ${v} frames apart`);
  },
  order: (v) => svg(`${NIGHT}${[...'MOTION'].map((l, i) => { const k = 1 - (v ? Math.abs(i - 2.5) - 0.5 : i / 2.5) * 0.45; return `<g opacity="${Math.max(0.1, k).toFixed(2)}">${text(l, 70 + i * 36, 104 + 50 * (1 - Math.max(0, k)), 40)}</g>`; }).join('')}`, v ? 'Middle letters arrive first' : 'Left letters arrive first'),
  scramble: () => svg(`${NIGHT}${text('AC#ES& G7ANT%D', 160, 82, 27, '#e1ff82')}${text('ACCESS GRANTED', 160, 124, 27)}`, 'Scrambled text above the finished words'),
  // Title of 50 frames trimmed to 75: 0 = plain keyframes, 1 = stretched hold, 2 = the original.
  trim: (v) => svg(`<rect width="320" height="180" fill="#141126"/>${[['In', 0, 10, '#56d364'], ['Hold', 10, v === 1 ? 65 : 40, '#6d5bd0'], ['Out', v === 1 ? 65 : 40, v === 1 ? 75 : 50, '#ff9d69']].map(([n, a, b, c]) => `<rect x="${16 + a * 3.84}" y="62" width="${(b - a) * 3.84 - 2}" height="46" rx="5" fill="${c}"/>${text(n, 16 + (a + b) * 1.92, 90, 15)}`).join('')}${v ? '' : `<rect x="208" y="62" width="96" height="46" rx="5" fill="none" stroke="#ff6b6b" stroke-width="2" stroke-dasharray="6 5"/>${text('empty', 256, 90, 15, '#ff9d9d')}`}${text(v === 2 ? '50 frames' : '75 frames', v === 2 ? 112 : 160, 138, 15, '#b9b2d6')}`, v === 1 ? 'Longer title, the hold grows' : v ? 'Original title' : 'Longer title, animation ends early'),

  // --- Lit 3D (a9). lightx: -5 (left) .. 5 (right).
  lightx: (v) => ball({ x: v }),
  unlit: () => ball({ flat: true }),
  nolight: () => ball({ dark: true }),
  noshadow: () => ball({ noShadow: true }),
  shadow: (v) => ball({ x: -3, blur: [0, 5, 'far'][v] }),
  gloss: (v) => ball({ x: -2, shine: v }),
  penumbra(v) {
    const id = `fx${uid++}`, r = 34 + v * 1.6;
    return svg(`<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="160" cy="90" r="${r}"><stop offset="${(34 / r).toFixed(3)}" stop-color="#ffe9b8"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="#1b1730"/><circle cx="160" cy="90" r="${r}" fill="url(#${id})"/>`, 'Pool of light on a wall');
  },
  extrude: (v) => svg(`${NIGHT}${Array.from({ length: Math.round(v * 40) }, (_, i, n = Math.round(v * 40)) => `<g transform="translate(${n - i} ${(n - i) * 0.6})">${text('BOLD', 154, 106, 68, '#5a1742')}</g>`).join('')}${text('BOLD', 154, 106, 68, '#ff8cc3')}`, '3D title with depth'),

  // --- Camera tracking and particles (a10)
  tracks: (v) => svg(`${STREET}${[[34, 60], [70, 96], [104, 58], [142, 118], [196, 126], [232, 72], [262, 104], [292, 58], [84, 150], [240, 156], [160, 164]].map(([x, y]) => mark(x, y, '#56d364')).join('')}${CAR}${v ? '' : `${mark(168, 98, '#ff4d4d')}${mark(182, 104, '#ff4d4d')}${mark(154, 104, '#ff9d3d')}`}`, v ? 'Green track marks on the street and buildings' : 'Track marks, with red ones on a moving car'),
  cloud: (v, moving) => svg(`<rect width="320" height="180" fill="#141126"/><g stroke="#3a3350" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${40 + i * 40} 170L${115 + i * 15} 96"/>`).join('')}<path d="M26 170H294M58 140H262M84 116H236"/></g>${Array.from({ length: 44 }, (_, i) => `<circle cx="${40 + (i * 61) % 240}" cy="${40 + (i * 37) % 118}" r="2.4" fill="#e1ff82"/>`).join('')}<path d="M60 128Q160 98 262 124" stroke="#5fe3ff" stroke-width="3" fill="none"/><g transform="translate(150 104)">${moving ? '<animateMotion path="M-90 24Q10 -6 112 20" dur="4s" repeatCount="indefinite"/>' : ''}<rect width="24" height="16" x="-12" y="-8" rx="3" fill="#ff5fa8"/><path d="M12 -5L21 -9V9L12 5Z" fill="#ff5fa8"/></g>`, 'Points in 3D space with a camera path'),
  locked: (v, moving) => svg(`<g>${moving ? sway : ''}${STREET}${v ? sign(206, 146) : ''}</g>${v ? '' : sign(226, 124)}`, v ? 'A 3D sign standing on the street' : 'A 3D sign floating off the ground'),
  turb: (v) => sparks((t, i) => [0, v * Math.min(1, t * 3) * (26 * Math.sin(t * 5 + i * 1.9) + 14 * Math.sin(t * 9 + i * 4))], 'Particle paths, some wobbling'),
  gravity: (v) => sparks((t) => [0, v * 150 * t * t], 'Particle paths bending down'),
  bounce(v) { // Elasticity is the share of speed kept, so each bounce reaches v squared of the last height.
    let x = 30, h = 116, d = `M30 ${156 - h}`;
    for (let i = 0; i < 6 && h > 2; i++) { const w = 26 * Math.sqrt(h / 116); d += i ? `Q${x + w} ${156 - 2 * h} ${x + 2 * w} 156` : `Q${x + w * 0.9} ${156 - h} ${x + w} 156`; x += i ? 2 * w : w; h *= v * v; }
    return svg(`<rect width="320" height="180" fill="#141126"/><path d="M0 162H320" stroke="#6d668c" stroke-width="6"/><path d="${d}" stroke="#ffb35c" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="2 8"/><circle cx="30" cy="40" r="7" fill="#ffd77a"/>`, 'Path of a bouncing spark');
  },
};

export const cutoutLayer = `<svg viewBox="0 0 320 180" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">${talent}</svg>`;
