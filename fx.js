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
};

export const cutoutLayer = `<svg viewBox="0 0 320 180" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">${talent}</svg>`;
