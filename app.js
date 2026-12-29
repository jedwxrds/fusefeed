import { scoreSkillCheck, planUnits, feedUnits, resumeQueue, dueMistakeIds, fixRuns, insertReview, recordAnswer, touchStreak, countToday, migrate, today, addDays, TOPICS, DAILY_GOAL } from './logic.js';
import { FX, cutoutLayer } from './fx.js';

const KEY = 'fusefeed.v1';
const view = document.getElementById('view');
// A quiz with no picture of its own borrows its unit's topic picture, so the card has no dead space.
const TOPIC_ANIM = { u4: { kind: 'textanim' }, u5: { kind: 'mask' }, u6: { kind: 'glow' }, u7: { kind: 'shake' }, u8: { kind: 'track' }, u9: { kind: 'slider' }, u10: { kind: 'cube' }, u11: { kind: 'macro' },
  a1: { kind: 'fx', fx: 'fringe', v: 0 }, a2: { kind: 'fx', fx: 'displace', v: 22 }, a3: { kind: 'fx', fx: 'ramp', v: 30 }, a4: { kind: 'fx', fx: 'behind' },
  a5: { kind: 'fx', fx: 'keyed', v: 1 }, a6: { kind: 'fx', fx: 'board', v: 1 }, a7: { kind: 'fx', fx: 'pulse', v: 12 }, a8: { kind: 'fx', fx: 'stagger', v: 3 }, a9: { kind: 'fx', fx: 'lightx', v: -3 }, a10: { kind: 'fx', fx: 'locked', v: 1 } };
const TYPE_LABEL = { concept: 'Concept', puzzle: 'Node puzzle', tweak: 'Tweak it', spot: 'Spot the mistake', quiz: 'Quick quiz', home: 'Try it at home' };
const TOPIC_LABEL = { basics: 'Resolve basics', nodes: 'Nodes & Merge', keyframes: 'Keyframes', masks: 'Masks', tracking: 'Tracking', expressions: 'Expressions', advanced: 'Advanced' };
const SIMPLIFIED = '<p class="simple">Simplified preview, not real Fusion</p>';
const simplified = (c) => c.id.startsWith('u0') ? '<p class="simple">Simplified preview, not real Resolve</p>' : SIMPLIFIED;
const CHEERS = ['Nailed it.', 'Yes!', 'Spot on.', 'Perfect.', 'Exactly.'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Fisher-Yates, so the right answer is never always in the same spot.
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const variant = (id = '') => [...(id.startsWith('u3-') ? 'u3-02' : id)].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 6; // which stand-in footage a card shows

let state = migrate(load());
let units = [], skill = null, unitOf = new Map(), focus = null;

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
const todayCount = () => (state.daily?.day === today() ? state.daily.count : 0);
function drawStreak() {
  const n = state.streak?.count ?? 0, t = todayCount();
  document.getElementById('streak').innerHTML = `<span class="ring" style="--p:${Math.min(t, DAILY_GOAL) / DAILY_GOAL}" aria-hidden="true"></span>
    <span><b>${Math.min(t, DAILY_GOAL)}/${DAILY_GOAL}</b> today${n ? ` · <b>${n}</b>-day streak` : ''}</span>`;
}

async function getJSON(p) { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }

async function boot() {
  const idx = await getJSON('lessons/units.json');
  units = await Promise.all(idx.units.map((f) => getJSON('lessons/' + f)));
  units.forEach((u, ui) => u.cards.forEach((c, ci) => {
    unitOf.set(c.id, { u, ui, ci });
    if (c.type === 'concept' && state.shown?.[c.id]) state.seen[c.id] = true;
  }));
  skill = await getJSON('lessons/skillcheck.json');
  drawStreak();
  document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => show(b.dataset.tab));
  show('feed');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  navigator.storage?.persist?.(); // ask the browser not to clear saved progress
}

function show(tab) {
  document.querySelector('.toast')?.remove();
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  io?.disconnect();
  if (tab === 'progress') return drawProgress();
  if (!state.skill) return state.introDone ? drawSkillCheck() : drawIntro();
  drawFeed();
}

const unitName = (u) => u.id === 'u0' ? 'Basics' : u.id === 'review' ? 'Review' : `${u.id[0] === 'a' ? 'Advanced' : 'Unit'} ${u.id.slice(1)}`;
const go = (el) => el?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });

function toast(html, sticky = false) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = sticky ? 'toast sticky' : 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = html;
  Object.assign(t.style, { top: 'calc(var(--top) + 8px)', bottom: 'auto', pointerEvents: 'none' });
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

// Measure at the available width before scaling, so container units and text wrap stay stable.
function fit(root = document) {
  root.querySelectorAll('.visual > .anim, .visual > .preview-fit').forEach((child) => {
    const vis = child.parentElement;
    const frame = child.matches('.preview-fit') ? child : document.createElement('div');
    if (frame !== child) {
      frame.className = 'preview-fit';
      child.replaceWith(frame);
      frame.append(child);
    }
    const preview = frame.firstElementChild;
    const visualStyle = getComputedStyle(vis);
    const others = [...vis.children].filter((element) => element !== frame && element.getClientRects().length);
    const reserved = others.reduce((height, element) => height + element.offsetHeight, 0);
    const gaps = others.length * (parseFloat(visualStyle.rowGap) || 0);
    const room = vis.clientHeight - parseFloat(visualStyle.paddingTop)
      - parseFloat(visualStyle.paddingBottom) - reserved - gaps;
    const width = frame.clientWidth;
    const height = Math.max(preview.offsetHeight, preview.scrollHeight);
    const contentWidth = Math.max(preview.offsetWidth, preview.scrollWidth);
    const scale = Math.min(1, Math.max(0, room - 1) / (height || 1), width / (contentWidth || 1));
    frame.style.height = `${Math.ceil(height * scale)}px`;
    preview.style.transform = `translateX(${Math.max(0, (width - contentWidth * scale) / 2)}px) scale(${scale})`;
  });
}
addEventListener('resize', () => fit());

// First card of a new day: tell the learner about rest days and milestones.
function streakNews(st) {
  const n = st.count;
  if (st.used) toast(`<div><b>Streak saved!</b> A rest day covered ${st.used > 1 ? `${st.used} missed days` : 'yesterday'}. ${n}-day streak.</div>`);
  else if ([7, 14, 30, 50, 100, 365].includes(n)) toast(`<span class="ring big" style="--p:1"></span><div><b>${n}-day streak!</b>${n % 7 === 0 && st.rest ? ' Rest day earned.' : ''}</div>`);
}

/* ---------- Visual building blocks (all simplified, not real Fusion) ---------- */

const clipDiv = (o = {}) => `<div class="clip v${o.v ?? 0}" style="transform:scale(${o.scale ?? 1}) rotate(${-(o.angle ?? 0)}deg);filter:blur(${o.blur ?? 0}px);opacity:${o.clipOpacity ?? 1}"></div>`;
const titleDiv = (x = 0.5, s = 1, glow = 0, op = 1) => `<div class="title" style="left:${x * 100}%;transform:translateX(-50%) scale(${s});opacity:${op}${glow ? `;text-shadow:0 0 ${4 + glow * 24}px var(--lime),0 0 ${glow * 40}px var(--lime)` : ''}">FUSE</div>`;
function scene(o = {}) {
  const clip = o.clip !== false ? clipDiv(o) : '';
  return `<div class="scene ${o.cls ?? ''}">${o.clip === false ? '<div class="checker"></div>' : ''}${clip}${o.bar ? '<div class="bar"></div>' : ''}${o.title ? titleDiv(o.titleX, o.titleScale, o.glow, o.opacity) : ''}${o.extra ?? ''}${o.badge ?? ''}</div>`;
}
const LAYER = { MediaIn: (v) => clipDiv({ v }), 'Full shot': (v) => clipDiv({ v }) + cutoutLayer, 'Cut-out': () => cutoutLayer, Background: () => '<div class="bar"></div>', 'Text+': () => titleDiv() };

function node(label, x, y, w = 84, cls = '', style = '') {
  return `<g class="node ${cls}" transform="translate(${x},${y})" style="${style}"><rect width="${w}" height="40" rx="10"/><text x="${w / 2}" y="25"${label.length * 7 > w - 12 ? ` textLength="${w - 12}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(label)}</text></g>`;
}
const PORT_POS = { bg: [0, 10], fg: [0, 30], mask: [40, 40] };

function graphSVG(g, tappable) {
  const byId = Object.fromEntries(g.nodes.map((n) => [n.id, n]));
  const end = (n, port) => port ? [n.x + PORT_POS[port][0], n.y + PORT_POS[port][1]] : [n.x, n.y + 20];
  const links = g.links.map((l, i) => {
    const a = byId[l.from], b = byId[l.to];
    const [x1, y1] = [a.x + (a.w ?? 80), a.y + 20], [x2, y2] = end(b, l.port);
    const d = `M${x1},${y1} C${x1 + 40},${y1} ${x2 - 40},${y2} ${x2},${y2}`;
    return `<g class="link ${l.port ?? ''}"><path d="${d}"/>${tappable ? `<path class="hit" data-hit="l:${i}" d="${d}"/>` : ''}</g>`;
  }).join('');
  const nodes = g.nodes.map((n) => {
    const ports = g.links.filter((l) => l.to === n.id && l.port).map((l) => l.port);
    const empty = (g.ports ?? []).filter((p) => p.node === n.id);
    const dots = [...ports.map((p) => [p]), ...empty.map((p) => [p.port, p.id])].map(([p, id]) => {
      const [px, py] = PORT_POS[p];
      return `<circle class="port ${p}${id ? ' empty' : ''}" cx="${n.x + px}" cy="${n.y + py}" r="7"/>` +
        (id && tappable ? `<circle class="hit" data-hit="p:${id}" cx="${n.x + px}" cy="${n.y + py}" r="22"/>` : '');
    }).join('');
    return node(n.label, n.x, n.y, n.w ?? 80) + (tappable ? `<rect class="hit" data-hit="n:${n.id}" x="${n.x}" y="${n.y}" width="${n.w ?? 80}" height="40" rx="10"/>` : '') + dots;
  }).join('');
  // Frame the drawing tightly so every graph is centred and drawn at the same scale.
  const xs = g.nodes.flatMap((n) => [n.x, n.x + (n.w ?? 80)]), ys = g.nodes.flatMap((n) => [n.y, n.y + 40]);
  const side = g.panel || g.ports?.length ? 26 : 10;
  const top = g.panel ? 56 : 26;
  const x0 = Math.min(...xs) - side, y0 = Math.min(...ys) - top, w = Math.max(...xs) - x0 + side, h = Math.max(...ys) - y0 + 26;
  // Items with no links (timeline clips, keyframes, Inspector fields) sit inside a labelled panel, not loose on the card.
  const panel = g.panel ? `<rect class="panel" x="${x0 + 6}" y="${y0 + 6}" width="${w - 12}" height="${h - 12}" rx="14"/><text class="panelname" x="${x0 + 22}" y="${y0 + 32}">${esc(g.panel)}</text>` : '';
  return `<svg class="graph" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="${esc(g.panel ?? 'Node graph')}">${panel}${links}${nodes}</svg>`;
}

const EASE = { smooth: 'ease-in-out', linear: 'linear', step: 'steps(1, end)' };
function curveSVG(shape, ease = 0.6, moving = true) {
  const d = shape === 'step' ? 'M10,90 H230 V20'
    : shape === 'linear' ? 'M10,90 L230,20'
    : `M10,90 C${10 + 220 * ease},90 ${230 - 220 * ease},20 230,20`;
  const fn = shape === 'smooth' ? `cubic-bezier(${(0.9 * ease).toFixed(2)},0,${(1 - 0.9 * ease).toFixed(2)},1)` : EASE[shape];
  return `<div class="curvebox"><svg class="curve" viewBox="0 0 240 118" role="img" aria-label="Animation curve: ${shape}"><path class="grid" d="M10,100 H230 M10,10 V100"/><text class="ax" x="226" y="114">time</text><path class="spline" d="${d}"/><rect class="kf" x="4" y="84" width="12" height="12" transform="rotate(45 10 90)"/><rect class="kf" x="224" y="14" width="12" height="12" transform="rotate(45 230 20)"/>${moving ? '<line class="now" x1="10" x2="10" y1="10" y2="100"/>' : ''}</svg>
    <div class="strip" aria-hidden="true"><small>Object moving with this curve</small><i style="animation-timing-function:${fn}"></i></div></div>`;
}

// A viewer above timeline-style diagrams, so the card shows a picture, not a thin strip.
function playTransform(clip, from, to) {
  clip.style.animation = 'none';
  clip.getAnimations().forEach((animation) => animation.cancel());
  clip.style.transform = to;
  if (!reduced()) clip.animate([{ transform: from }, { transform: to }], { duration: 850, easing: 'ease-in-out' });
}

const mon = (v, label, rest) => `<div class="mon" style="--rest:${rest}px">${scene({ v, badge: `<span class="badge on">${label}</span>` })}</div>`;
function glowScene(intensity) {
  return `<div class="scene" role="img" aria-label="Magenta neon sign" style="display:grid;place-items:center;background:repeating-linear-gradient(90deg,transparent 0 26px,#41223e 27px 28px),linear-gradient(#171124,#2e1630)">
    <span style="color:#ffb8e9;font-size:clamp(1rem,5vw,2.4rem);font-weight:800;letter-spacing:.18em;text-shadow:0 0 ${intensity * 35}px #ff48b9;filter:drop-shadow(0 0 ${intensity * 12}px #ff48b9)">NIGHT</span></div>`;
}

function particleScene(active, label = '') {
  return `<div class="scene sparks" style="background:radial-gradient(ellipse at bottom,#174a52,#101124 70%)">${active ? '<i></i>'.repeat(14) : ''}${label ? `<span class="badge">${label}</span>` : ''}</div>`;
}

function anim(a, v = 0) {
  if (!a) return '';
  const st = a.static ? ' static' : '';
  switch (a.kind) {
    case 'pages': return `<div class="anim">${mon(v, 'Viewer', 110)}<div class="pages" role="img" aria-label="Page bar: Media, Cut, Edit, Fusion, Color, Fairlight, Deliver">${['Media', 'Cut', 'Edit', 'Fusion', 'Color', 'Fairlight', 'Deliver'].map((p, i) => `<span style="--i:${i}" class="${/Edit|Fusion/.test(p) ? 'hot' : ''}"><i></i>${p}</span>`).join('')}</div></div>`;
    case 'keys': return `<div class="anim keys${a.film ? ' jkl' : ''}">${a.film ? mon(v, 'Playing', 190) : ''}<div class="keyrow">${a.keys.map((k, i) => `<div class="key" style="--i:${i};--n:${a.keys.length}"><kbd>${esc(k)}</kbd>${a.labels ? `<small>${esc(a.labels[i])}</small>` : ''}</div>`).join('')}</div>
      ${a.film ? `<div class="film">${'<i></i>'.repeat(8)}<b class="ph"></b></div>` : ''}</div>`;
    case 'flow': {
      const n = a.nodes.length, w = n > 3 ? 66 : 84, gap = (300 - w * n) / (n + 1);
      const xs = a.nodes.map((_, i) => gap + i * (w + gap));
      const lines = xs.slice(1).map((x, i) => `<path d="M${xs[i] + w},40 H${x}"/>`).join('');
      const svg = `<svg class="graph flow" viewBox="${gap - 4} 14 ${300 - 2 * gap + 8} 52" role="img" aria-label="${esc(a.nodes.join(' to '))}">${lines}<circle class="rider" r="6" style="offset-path:path('M${xs[0] + w},40 H${xs.at(-1)}');animation-duration:${n * 0.8}s"/>${a.nodes.map((t, i) => node(t, xs[i], 20, w, 'lit', `--i:${i};--n:${n};--nf:${n > 3 ? 10.5 : 12}px`)).join('')}</svg>`;
      return `<div class="anim flowbox${st}">${svg}${a.scene ? scene({ v, cls: a.blur ? 'pulseblur' : '', badge: `<span class="badge on">${esc(a.badge ?? '')}</span>` }) : ''}</div>`;
    }
    case 'stack': return `<div class="anim stack"><div class="tl">${a.tracks.map((t, i) => `<div class="track ${i ? 'dim' : 'top'}"><span>${esc(t)}</span></div>`).join('')}<i class="ph"></i><small class="phl">Playhead</small></div>
      <div class="into"><span>${esc(a.tracks[0])}</span><em>opens in Fusion</em></div></div>`;
    case 'merge': {
      const mask = a.mask || a.order;
      const svg = `<svg class="graph merge ${a.order ? 'order' : ''}" viewBox="0 10 290 145" role="img" aria-label="Merge node with Background, Foreground${mask ? ' and Effect Mask' : ''} inputs">
        <g class="link bg"><path d="M20,45 H120"/></g><g class="link fg"><path d="M20,95 C80,95 90,75 120,75"/></g>${mask ? '<g class="link mask"><path d="M160,145 V80"/></g>' : ''}
        ${node('Merge1', 120, 40, 80)}<circle class="port bg" cx="120" cy="50" r="7"/><circle class="port fg" cx="120" cy="70" r="7"/>${mask ? '<circle class="port mask" cx="160" cy="80" r="7"/>' : ''}<g class="link"><path d="M200,60 H260"/></g><text class="lab" x="236" y="48">out</text>
        <text class="lab bg" x="20" y="36">${a.order ? '1 ' : ''}Background</text><text class="lab fg" x="20" y="115">${a.order ? '2 ' : ''}Foreground</text>${mask ? `<text class="lab mask" x="172" y="140">${a.order ? '3 ' : ''}Effect Mask</text>` : ''}</svg>`;
      if (a.static || a.order) return `<div class="anim${st}">${svg}</div>`;
      const extra = a.mask ? '<div class="fgfill">FOREGROUND</div><div class="maskring"></div>' : a.apply ? '<div class="leak normal"></div><div class="leak screen"></div>' : '';
      return `<div class="anim mergebox">${svg}${scene({ v, title: !a.apply && !a.mask, cls: a.mask ? 'masked' : a.apply ? 'apply' : 'fgdrop', extra })}
        ${a.apply ? '<div class="modes"><span>Normal</span><span>Screen</span></div>' : ''}</div>`;
    }
    case 'transform': return `<div class="anim"><div class="frame">${scene({ v, cls: a.pivot ? 'xf pivot' : 'xf', extra: a.pivot ? '<i class="pv"></i>' : '' })}<span class="flab">Frame</span></div>
      ${a.pivot ? '<p class="modes">Spins around the centre, then around a moved pivot</p>' : ''}</div>`;
    case 'keyframe': return `<div class="anim kfrow${st}"><div class="insp"><span>Size</span><span class="val"></span><span class="kbtn" aria-label="Keyframe button"></span></div>
      <p class="kfcap"><span>↑ Keyframe button</span></p>
      <div class="kftrack"><i class="d d1"></i><i class="d d2"></i><b class="ph"></b></div><p class="kfcap"><span><b class="lp"></b> Playhead</span><span><b class="ld"></b> Keyframe</span></p></div>`;
    case 'curve': return `<div class="anim${st}">${curveSVG(a.shape, 0.6, !a.static)}</div>`;
    case 'result': return `<div class="anim">${scene({ v, title: true })}</div>`;
    case 'scene': return `<div class="anim"><figure class="cap">${scene({ v, blur: a.blur, scale: a.scale })}<figcaption>${esc(a.caption ?? '')}</figcaption></figure></div>`;
    case 'skim': return `<div class="anim${st}">${mon(v, a.end ? 'Out point' : 'In point', 90)}<div class="film ${a.end ? 'end' : ''}">${'<i></i>'.repeat(8)}<b class="ph"></b><span class="mark"></span></div></div>`;
    case 'split': return `<div class="anim">${mon(v, 'Split at playhead', 90)}<div class="splitclip"><i></i><i></i><b class="ph"></b></div></div>`;
    case 'viewers': return `<div class="anim viewers${st}">${[0, 5].map((blur, i) => `<figure class="vw" style="margin:0;height:auto;min-width:0"><figcaption>${i ? 'Blur1' : 'Original'}</figcaption>${scene({ v, blur })}</figure>`).join('')}</div>`;
    case 'track': return `<div class="anim"><div class="scene" style="background:linear-gradient(#356276 62%,#172233 62%)">
      <svg viewBox="0 0 320 140" width="100%" height="100%" role="img" aria-label="Caption and tracking box follow a moving car">
        <path d="M0 117H320" stroke="#8498ac" stroke-dasharray="10 13"/>
        <g transform="translate(96 0)">
          ${reduced() ? '' : '<animateTransform attributeName="transform" type="translate" values="46 0;194 0;46 0" dur="5s" repeatCount="indefinite"/>'}
          <path d="M0 91v-9l15-6 13-14h26l14 14 10 5v10z" fill="#ff9d69"/>
          <path d="M24 76l8-10h19l9 10z" fill="#263b60"/>
          <circle cx="17" cy="91" r="8" fill="#111526"/><circle cx="62" cy="91" r="8" fill="#111526"/>
          <rect x="3" y="70" width="33" height="30" fill="none" stroke="#e1ff82" stroke-dasharray="4 3"/>
          <rect x="8" y="82" width="18" height="18" fill="none" stroke="#e1ff82"/>
          <rect x="-8" y="29" width="74" height="24" rx="6" fill="#101726"/>
          <text x="29" y="46" fill="#fff" text-anchor="middle" font-size="12">LEAD CAR</text>
        </g>
      </svg></div></div>`;
    case 'glow': return `<div class="anim">${glowScene(.8)}</div>`;
    case 'textanim': return `<div class="anim">${scene({ v, extra: '<div class="title writeon">FUSE</div>' })}</div>`;
    case 'mask': if (a.effect) return `<div class="anim"><div class="scene">${clipDiv({ v })}<div class="masked-circle" style="position:absolute;inset:0;background:none">${clipDiv({ v, blur: 6 })}</div></div></div>`;
      return `<div class="anim">${scene({ v, cls: `masked-${a.shape === 'rect' ? 'rect' : 'circle'}` })}</div>`;
    case 'bounded-shake': return `<div class="anim"><div class="scene"><svg viewBox="0 0 240 100" width="100%" height="100%" role="img" aria-label="Position moves between 0.70 and 0.90">
      <rect x="162" y="22" width="42" height="48" rx="8" fill="var(--violet)" opacity=".3"/>
      <path d="M16 46 H224" stroke="var(--rail)" stroke-width="2"/>
      <circle cx="183" cy="46" r="7" fill="var(--lime)">${reduced() ? '' : '<animate attributeName="cx" values="183;162;199;176;204;183" dur="4s" repeatCount="indefinite"/>'}</circle>
      <g fill="var(--soft)" font-size="12" text-anchor="middle"><text x="162" y="86">0.70</text><text x="204" y="86">0.90</text></g>
      </svg></div></div>`;
    case 'shake': return `<div class="anim">${scene({ v, cls: 'shaking', title: true })}</div>`;
    case 'particles': return `<div class="anim">${particleScene(true)}</div>`;
    case 'cube': return `<div class="anim"><div class="scene stage3d"><div class="cube">${'<i></i>'.repeat(6)}</div></div></div>`;
    case 'macro': return `<div class="anim"><div class="macro"><span>Blur1</span><span>Glow1</span><span>Merge1</span><b>MyMacro</b></div></div>`;
    case 'fx': {
      if (Array.isArray(a.fx)) return `<div class="anim fxpair">${a.fx.map((name, i) => `<figure><figcaption>${esc(a.labels[i])}</figcaption>${FX[name](a.vs?.[i], false)}</figure>`).join('')}</div>`;
      return `<div class="anim">${FX[a.fx](a.v, !reduced())}</div>`;
    }
    case 'slider': return `<div class="anim"><div class="insp big"><span>Size</span><i class="fake"><b></b></i><span class="kbtn"></span></div></div>`;
  }
  return '';
}

/* ---------- First-run intro ---------- */

function skipTest() {
  state.introDone = true;
  state.skill = scoreSkillCheck(skill.questions, {});
  state.skippedTest = true;
  save();
  show('feed');
}

// On: only the advanced units feed the queue. Off: the full path again. Streak, history and saved cards are never touched.
function setAdvanced(on) {
  if (on) state.advanced = true; else delete state.advanced;
  delete state.resume;
  focus = null;
  if (!state.skill) return skipTest();
  save();
  show('feed');
}

function orderedUnits() {
  const order = feedUnits(units, state.skill, state.advanced);
  return state.skippedTest ? [...order.filter((u) => u.id !== 'u0'), ...order.filter((u) => u.id === 'u0')] : order;
}

function drawIntro() {
  view.innerHTML = `<section class="check intro"><div class="checktop">
    <h2 class="big">Make your first punch-in</h2></div>
    <div class="art"><div class="scene" style="aspect-ratio:9/16;height:100%;width:auto">${clipDiv({ v: variant('u3-02') })}</div></div>
    <div class="slider"><label for="first-size">Drag Size to 1.30 <output>1.00</output></label>
    <input id="first-size" type="range" min="1" max="1.3" step=".01" value="1"></div>
    <div class="choices"><button class="ghost" id="replay" disabled>Replay punch-in</button><button class="go" id="skip">Start learning</button>
    <button class="ghost" id="next">Find my starting point</button><button class="ghost" id="advanced">Skip to advanced</button></div>${SIMPLIFIED}</section>`;
  const clip = view.querySelector('.art .clip');
  const size = view.querySelector('#first-size');
  const output = view.querySelector('output');
  const replay = view.querySelector('#replay');
  replay.onclick = () => playTransform(clip, 'scale(1)', `scale(${size.value})`);
  size.oninput = () => {
    clip.getAnimations().forEach((animation) => animation.cancel());
    clip.style.transform = `scale(${size.value})`;
    output.textContent = Number(size.value).toFixed(2);
    replay.disabled = +size.value === 1;
    const matched = +size.value === 1.3;
    size.labels[0].firstChild.textContent = matched ? '✓ Punch-in matched ' : 'Drag Size to 1.30 ';
    document.getElementById('skip').textContent = matched ? 'Take the first lesson' : 'Start learning';
  };
  document.getElementById('next').onclick = () => { state.introDone = true; save(); drawSkillCheck(); };
  document.getElementById('skip').onclick = skipTest;
  document.getElementById('advanced').onclick = () => setAdvanced(true);
}

/* ---------- Skill check ---------- */

function drawSkillCheck() {
  const qs = skill.questions, answers = {};
  let i = 0, timer = 0;
  const step = () => {
    if (i === qs.length) return finish();
    const q = qs[i];
    view.innerHTML = `<section class="check">
      <div class="checktop"><p class="kicker"><span>Skill check · ${TOPIC_LABEL[q.topic]}</span><span class="where">${i + 1}/${qs.length}</span></p>
      <div class="dots">${qs.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>
      <h2>${esc(q.q)}</h2></div><div class="visual">${anim(q.anim, i % 3)}</div>
      <div class="choices">${shuffle(q.choices.map((c, k) => k)).map((k) => `<button data-k="${k}">${esc(q.choices[k])}</button>`).join('')}
      <button data-k="unsure" class="unsure">Not sure</button><button class="ghost" id="skip">Skip test</button></div></section>`;
    document.getElementById('skip').onclick = () => { clearTimeout(timer); skipTest(); };
    view.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
      // A second tap while the answer is showing just moves on, so fast taps are never lost.
      if (view.querySelector('.picked')) { clearTimeout(timer); i++; return step(); }
      b.classList.add('picked');
      answers[q.id] = b.dataset.k === 'unsure' ? 'unsure' : +b.dataset.k;
      view.querySelector(`[data-k="${q.answer}"]`).classList.add('right');
      if (answers[q.id] !== q.answer && b.dataset.k !== 'unsure') b.classList.add('wrong');
      timer = setTimeout(() => { if (b.isConnected) { i++; step(); } }, 650);
    });
  };
  const finish = () => {
    delete state.skippedTest;
    state.skill = scoreSkillCheck(qs, answers);
    state.checkedOn = today();
    save();
    const plan = planUnits(units, state.skill);
    const hasUnits = (t) => units.some((u) => u.topic === t);
    const missed = qs.filter((q) => answers[q.id] !== q.answer);
    view.innerHTML = `<section class="check result"><div class="checktop"><p class="kicker"><span>Your starting point</span></p>
      <h2 class="big">Start with ${esc(unitName(plan[0]))}</h2><p class="text sub">${esc(plan[0].title)}</p></div>
      <div class="scroll"><ul class="topics">${TOPICS.map((t) => !state.skill[t] || !hasUnits(t) ? ''
        : `<li class="${state.skill[t].known ? 'known' : ''}"><span>${TOPIC_LABEL[t]} <small>${state.skill[t].right}/${state.skill[t].total}</small></span><button class="flip" data-t="${t}" aria-pressed="${!state.skill[t].known}">${state.skill[t].known ? 'Later' : 'Learn now'}</button></li>`).join('')}</ul>
      <details><summary style="min-height:44px;align-content:center">Preview node foundations</summary>
        ${anim({ kind: 'flow', nodes: ['MediaIn', 'Blur', 'MediaOut'] })}
        <p class="text">The effect sits between the incoming shot and the output. Choose Learn now beside Nodes &amp; Merge to start with these units.</p>
        ${SIMPLIFIED}</details>
      ${missed.length ? `<h3>Worth knowing</h3><ul class="missed">${missed.map((q) => `<li><span>${esc(q.q)}</span><b>${esc(q.choices[q.answer])}</b></li>`).join('')}</ul>` : ''}
      <p class="text">Skipped units still come later in your feed, and you can open any unit from Progress.</p></div>
      <div class="choices"><button class="go" id="go">Start my feed</button></div></section>`;
    view.querySelectorAll('.flip').forEach((b) => b.onclick = () => {
      const k = state.skill[b.dataset.t];
      k.known = !k.known; save();
      b.setAttribute('aria-pressed', String(!k.known));
      b.textContent = k.known ? 'Later' : 'Learn now';
      b.closest('li').classList.toggle('known', k.known);
      const first = planUnits(units, state.skill)[0];
      view.querySelector('.checktop h2').textContent = `Start with ${unitName(first)}`;
      view.querySelector('.checktop .sub').textContent = first.title;
    });
    document.getElementById('go').onclick = () => show('feed');
  };
  step();
}

/* ---------- Feed ---------- */

let queue = [], rendered = 0, io;
const sessionViews = new Set();

function drawFeed() {
  queue = focus ? fixRuns(focus.cards) : resumeQueue(orderedUnits(), state, today());
  queue = fixRuns(queue.flatMap((card, index) => {
    if (card.review || !sessionViews.has(card.id)) return [card];
    if (focus) return [{ ...card, review: true }];
    return index === 0 && state.resume?.id === card.id ? [{ ...card, resumed: true }] : [];
  }));
  rendered = 0;
  view.innerHTML = `${focus ? `<div class="focusbar"><span>Studying ${esc(unitName(focus))}</span><button id="exitfocus">Exit</button></div>` : ''}<div class="feed ${focus ? 'withbar' : ''}" id="feed"></div>`;
  document.getElementById('exitfocus')?.addEventListener('click', () => { focus = null; drawFeed(); });
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting || !e.target.isConnected) return;
    const el = e.target;
    document.querySelector('.toast')?.remove();
    if (el.dataset.id) {
      const card = queue[+el.dataset.qi];
      sessionViews.add(card.id);
      const before = todayCount();
      if (!card.review) state = countToday(state, today(), card.id);
      if (!focus) state.resume = { id: card.id, review: Boolean(card.review) };
      save();
      drawStreak();
      if (before < DAILY_GOAL && todayCount() === DAILY_GOAL) appendGoal(el);
    }
    if (el.dataset.passive) finishPassive(el);
    const qi = +(el.dataset.qi ?? -1);
    while (rendered < queue.length && rendered <= qi + 2) appendCard();
    if (rendered >= queue.length && !document.querySelector('.card.end') && el.classList.contains('last')) appendEnd();
  }), { threshold: 0.6 });
  const n = Math.min(3, queue.length);
  for (let k = 0; k < n; k++) appendCard();
  // Coming back on a new day: say so, once per day.
  const st = state.streak;
  if (!focus && st?.last && st.last !== today() && state.greeted !== today()) {
    state.greeted = today(); save();
    toast(st.last === addDays(today(), -1)
      ? `<div><b>Welcome back!</b><br>Complete a card to make it a ${st.count + 1}-day streak.</div>`
      : `<div><b>Welcome back!</b><br>Fresh cards first. Finish one to start a new streak.</div>`, true);
  }
  if (!queue.length) appendEnd();
}

function shell(c, qi) {
  const el = document.createElement('section');
  const where = unitOf.get(c.id);
  const steps = c.type === 'puzzle' && c.preview && !['chain', 'merge'].includes(c.preview);
  el.className = `card t-${c.type}`;
  el.dataset.qi = qi;
  el.dataset.id = c.id;
  if (!c.review && state.seen?.[c.id]) el.dataset.previouslySeen = 1;
  el.innerHTML = `<div class="top"><p class="kicker"><span>${steps ? 'Put in order' : TYPE_LABEL[c.type]}${c.review ? ' · <span class="again">Practice again</span>' : c.resumed ? ' · Resuming' : ''}</span>
      <span class="where">${esc(unitName(where.u))}${c.review ? '' : ` · ${where.ci + 1}/${where.u.cards.length}`}</span></p>
    <i class="unitbar" aria-hidden="true"><b style="width:${(100 * (where.ci + 1)) / where.u.cards.length}%"></b></i>
    ${c.title ? `<h2>${esc(c.title)}</h2>` : ''}${c.text ? `<p class="text">${esc(c.text)}</p>` : ''}${c.q ? `<h2>${esc(c.q)}</h2>` : ''}</div>
    <div class="visual"></div>
    <div class="bottom"><div class="controls"></div></div>`;
  return el;
}

function appendCard() {
  const feed = document.getElementById('feed');
  const qi = rendered++;
  const c = queue[qi];
  const el = shell(c, qi);
  // The Next button is always there (hidden until the card is done) so nothing moves when it appears.
  if (c.type !== 'tweak') el.append(nextButton(el, 'Next card'));
  if (['puzzle', 'quiz', 'tweak', 'spot'].includes(c.type)) reserveFeedback(el);
  RENDER[c.type](el, c, el.querySelector('.visual'), el.querySelector('.controls'));
  if (c.type === 'tweak') el.append(el.querySelector('button.check'));
  if (c.type === 'quiz') el.querySelector('.bottom').prepend(el.querySelector('.top h2:last-child'));
  feed.querySelector('.last')?.classList.remove('last');
  el.classList.add('last');
  feed.append(el);
  fit(el);
  io.observe(el);
  const unit = unitOf.get(c.id).u;
  const next = queue[rendered];
  if (!focus && !c.review && (!next || unitOf.get(next.id).u !== unit) &&
      !queue.slice(rendered).some((card) => !card.review && unitOf.get(card.id).u === unit)) appendUnitDone(unit);
}

let lastEffect;

function reward(el, next) {
  const visual = el.querySelector('.visual');
  visual.classList.add('reward');
  const upcoming = next ? unitOf.get(next.id)?.u.id : 'u8';
  const teaser = TOPIC_ANIM[upcoming] ?? { kind: upcoming === 'u3' ? 'transform' : 'result' };
  visual.innerHTML = `<div class="reward-mark" aria-hidden="true">✧ <strong>✓</strong> ✦</div>
    <div class="reward-output"></div><button class="ghost">Replay effect</button>
    <div class="reward-teaser"><div aria-hidden="true">${anim(teaser, variant(next?.id))}</div>
      <p class="text">Up next · ${esc(next?.title ?? next?.q ?? 'Caption tracking')}</p></div>${SIMPLIFIED}`;
  const output = visual.querySelector('.reward-output');
  const replay = visual.querySelector('button');
  const render = (play) => {
    const current = lastEffect;
    output.innerHTML = current?.html ?? scene({ v: variant('u3-02'), scale: 1.3 });
    const clip = output.querySelector('.clip');
    if (play && clip && !reduced()) {
      clip.animate([{ transform: 'scale(1)', opacity: .35 }, { transform: clip.style.transform || 'scale(1)', opacity: 1 }], 850);
    }
  };
  replay.onclick = () => render(true);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    render(false);
    observer.disconnect();
    if (!reduced()) visual.querySelector('.reward-mark').animate([
      { transform: 'scale(.64)', opacity: .3 }, { transform: 'scale(1.08)', opacity: 1 }, { transform: 'scale(1)' },
    ], { duration: 460, easing: 'ease-out' });
  }, { threshold: .6 });
  observer.observe(el);
  render(false);
}

function appendGoal(cardElement) {
  const el = document.createElement('section');
  el.className = 'card t-stop daily-reward';
  el.innerHTML = '<div class="top"><p class="kicker">Daily goal</p><h2 class="big">10 new cards today!</h2></div><div class="visual"></div><div class="bottom"></div>';
  reward(el, queue[+cardElement.dataset.qi + 1]);
  el.querySelector('.bottom').append(nextButton(el, 'Keep learning'));
  unlock(el);
  cardElement.after(el);
}

// A clear "unit finished" moment when the last card of a unit has gone by.
function appendUnitDone(u) {
  const el = document.createElement('section');
  el.className = 'card t-stop unitdone';
  const next = queue[rendered] && unitOf.get(queue[rendered].id).u;
  el.innerHTML = `<div class="top"><p class="kicker"><span>Unit complete</span><span class="where">${esc(unitName(u))}</span></p><h2 class="big">${esc(unitName(u))} done!</h2>
    <p class="text">${esc(u.title)}</p><p class="donecount" style="text-align:start;margin-block:1rem"></p></div>
    <div class="visual"></div><div class="bottom"></div>`;
  reward(el, queue[rendered]);
  const refresher = next && next !== u && state.skill?.[next.topic]?.known;
  if (refresher) el.querySelector('.top').insertAdjacentHTML('beforeend', `<p class="text">That's your path for now. Next up is ${esc(unitName(next))}, which you tested out of, as a quick refresher. Or pick any unit in Progress.</p>`);
  el.querySelector('.bottom').append(nextButton(el, refresher ? `Refresher: ${unitName(next)}` : next && next !== u ? `Start ${unitName(next)}` : 'Session recap'));
  unlock(el);
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    const seen = u.cards.filter((c) => state.seen?.[c.id]).length;
    const prac = dueMistakeIds(unitOf.keys(), state, today()).length;
    el.querySelector('.donecount').innerHTML = `<b>${seen}/${u.cards.length}</b> cards completed${prac ? ` · <b>${prac}</b> to practise` : ''}`;
    if (seen < u.cards.length) {
      el.classList.add('partial');
      el.querySelector('.kicker span').textContent = 'End of unit';
      el.querySelector('h2').textContent = `${unitName(u)} · ${u.cards.length - seen} left`;
      const left = u.cards.filter((card) => !state.seen?.[card.id]);
      const retry = document.createElement('button');
      retry.className = 'ghost';
      retry.textContent = 'Finish remaining cards';
      retry.onclick = () => {
        focus = { ...u, cards: left };
        drawFeed();
      };
      el.querySelector('.bottom').prepend(retry);
    }
  }, { threshold: 0.6 }).observe(el);
  document.getElementById('feed').append(el);
}

function nextButton(el, label) {
  const b = document.createElement('button');
  b.className = 'go next locked';
  b.tabIndex = -1;
  b.setAttribute('aria-hidden', 'true');
  b.innerHTML = `${label} <span aria-hidden="true">↓</span>`;
  b.onclick = () => {
    if (el.dataset.passive) finishPassive(el);
    go(el.nextElementSibling);
  };
  return b;
}
function unlock(el) {
  const b = el.querySelector('.next');
  if (!b) return;
  b.classList.remove('locked');
  b.removeAttribute('tabindex');
  b.removeAttribute('aria-hidden');
}

function appendEnd() {
  const el = document.createElement('section');
  el.className = 'card end t-stop';
  const reviews = Object.keys(state.mistakes ?? {}).length;
  const unseen = units.some((u) => u.cards.some((card) => !state.shown?.[card.id] && !state.seen?.[card.id]));
  el.innerHTML = `<div class="top"><p class="kicker"><span>All caught up</span></p><h2 class="big">${focus ? `${esc(unitName(focus))} recap` : unseen ? 'Session complete' : 'You’ve seen every card'}</h2>
    <p class="text">${reviews ? `${reviews} card${reviews > 1 ? 's' : ''} will come back for practice on later days.` : 'Nothing waiting for practice.'}</p></div>
    <div class="visual"></div>
    <div class="bottom"><button class="go" data-act="progress">Pick a unit to replay</button></div>`;
  el.querySelector('[data-act]').onclick = () => { focus = null; show('progress'); };
  reward(el);
  document.getElementById('feed').append(el);
}

// Called once a card is finished. ok=false sends it back later.
function done(el, ok) {
  const c = queue[+el.dataset.qi];
  if (['tweak', 'puzzle'].includes(c.type)) {
    const result = el.querySelector('.mine > *') ?? el.querySelector('.visual .scene');
    if (result) lastEffect = { html: result.outerHTML };
  }
  if (el.dataset.previouslySeen && !focus) return;
  const before = state.streak?.last;
  state = touchStreak(recordAnswer(state, c.id, ok, today()), today());
  if (state.streak.last !== before) streakNews(state.streak);
  save();
  drawStreak();
  if (ok) return;
  queue = insertReview(queue, +el.dataset.qi, c, rendered);
  const end = document.querySelector('.card.end');
  if (end) { end.remove(); while (rendered < queue.length) appendCard(); }
}

function finishPassive(el) {
  if (el.dataset.done) return;
  el.dataset.done = 1;
  if (state.seen?.[el.dataset.id] && !focus) return;
  done(el, true);
}

function reserveFeedback(el) {
  const slot = document.createElement('div');
  slot.className = 'fb feedback-slot';
  slot.setAttribute('role', 'status');
  Object.assign(slot.style, {
    position: 'static', animation: 'none', boxShadow: 'none',
    lineHeight: '1.25', height: '54px', flex: '0 0 54px',
    padding: 'var(--s2) var(--s3)', overflowY: 'auto', border: '1px solid transparent',
  });
  el.querySelector('.controls').after(slot);
}

function feedback(el, kind, title, why, { final = true } = {}) {
  const slot = el.querySelector('.feedback-slot');
  slot.className = 'fb feedback-slot ' + kind;
  slot.style.removeProperty('border-color');
  slot.innerHTML = `<strong>${esc(title)}</strong> ${esc(why ?? '')}`;
  slot.scrollTop = 0;
  if (!final) return;
  unlock(el);
}
const cheer = (el) => CHEERS[+el.dataset.qi % CHEERS.length];

const PUZZLE_HINTS = {
  'u3-07': ['Choose the starting frame.', 'Record the starting Size.', 'Choose the ending frame.', 'Set the ending Size.'],
  'u4-12': ['Start at Styled Text.', 'Add the Follower modifier.', 'Find Follower under Modifiers.', 'Delay staggers the letters.'],
};

const RENDER = {
  concept(el, c, vis, bot) {
    el.dataset.passive = 1;
    vis.innerHTML = anim(c.id === 'u9-05' ? { kind: 'bounded-shake' } : c.anim, variant(c.id));
    if (c.id === 'u5-01') {
      const mask = vis.querySelector('.anim');
      bot.innerHTML = '<button class="ghost" aria-pressed="false">Show Effect Mask on Blur</button>';
      const toggle = bot.querySelector('button');
      toggle.onclick = () => {
        const effect = toggle.getAttribute('aria-pressed') === 'false';
        toggle.setAttribute('aria-pressed', String(effect));
        toggle.textContent = effect ? 'Show transparency' : 'Show Effect Mask on Blur';
        const template = document.createElement('template');
        template.innerHTML = anim({ ...c.anim, effect }, variant(c.id));
        mask.replaceChildren(...template.content.firstElementChild.childNodes);
      };
    }
    if (c.id === 'u4-01') {
      vis.querySelector('.anim')?.insertAdjacentHTML('afterbegin', '<div class="insp"><span>Fusion toolbar</span><strong>Text+</strong></div>');
      vis.querySelector('.graph')?.setAttribute('aria-label', 'Text+ feeds Merge Foreground, clip feeds Background');
    }
    if (c.id === 'u3-01') {
      const frame = vis.querySelector('.frame');
      if (frame) frame.replaceWith(frame.querySelector('.scene'));
    }
    const clip = vis.querySelector('.scene .clip');
    if (c.id === 'u1-01' && clip) {
      bot.innerHTML = '<button class="ghost" aria-pressed="true">Show original</button>';
      const button = bot.querySelector('button');
      clip.style.filter = 'blur(5px)';
      button.onclick = () => {
        const output = button.getAttribute('aria-pressed') === 'false';
        button.setAttribute('aria-pressed', output);
        clip.style.filter = output ? 'blur(5px)' : 'none';
        button.textContent = output ? 'Show original' : 'Show softened shot';
      };
      vis.insertAdjacentHTML('beforeend', SIMPLIFIED);
    }
    unlock(el);
  },

  quiz(el, c, vis, bot) {
    const trackerControls = c.id === 'u8-07' ? `<div class="insp" style="justify-content:space-between;white-space:nowrap" role="img"
      aria-label="Tracker Inspector transport. Reverse from end, reverse from playhead, stop, forward from playhead, forward from start.">
      <span>Tracker</span><span data-reverse>|◀</span><span>◀</span><span>■</span><span>▶</span><span>▶|</span></div>` : '';
    vis.insertAdjacentHTML('beforeend', anim(c.id === 'u5-08' ? { kind: 'mask', shape: 'rect' } : c.anim ?? TOPIC_ANIM[unitOf.get(c.id).u.id], variant(c.id)));
    if (trackerControls) vis.querySelector('.anim')?.insertAdjacentHTML('beforeend', trackerControls);
    if (c.id === 'u3-13') vis.querySelector('.clip')?.style.setProperty('animation', 'none');
    // On a review, shuffle the options so it's the idea being practised, not the button position.
    const order = shuffle(c.choices.map((_, k) => k));
    bot.innerHTML = `<div class="choices">${order.map((k) => `<button data-k="${k}">${esc(c.choices[k])}</button>`).join('')}</div>`;
    bot.querySelectorAll('.choices button').forEach((b) => b.onclick = () => {
      const ok = +b.dataset.k === c.answer;
      bot.querySelectorAll('.choices button').forEach((x) => {
        x.disabled = true;
        if (+x.dataset.k === c.answer) x.classList.add('right');
        else if (x !== b) x.classList.add('faded');
      });
      if (!ok) b.classList.add('wrong');
      const rotation = c.id === 'u3-13' && vis.querySelector('.clip');
      if (rotation) playTransform(rotation, 'scale(1.4) rotate(0deg)', 'scale(1.4) rotate(-20deg)');
      vis.querySelector('[data-reverse]')?.style.setProperty('color', 'var(--lime)');
      feedback(el, ok ? 'ok' : 'no', ok ? cheer(el) : 'Not quite.', ok ? c.why : `Answer: ${c.choices[c.answer]}. ${c.why}`);
      done(el, ok);
    });
  },

  spot(el, c, vis, bot) {
    bot.hidden = true;
    vis.innerHTML = `<p class="tapnote">Tap the part that's wrong</p>${graphSVG(c.graph, true)}${simplified(c)}`;
    vis.classList.add('noswipe');
    if (c.id === 'u2-06') {
      vis.insertAdjacentHTML('beforeend', scene({ v: variant(c.id) }));
      bot.hidden = false;
      bot.innerHTML = '<div class="wire-choices"><button class="ghost" data-wire="0">Clip → Foreground</button><button class="ghost" data-wire="1">Title → Background</button></div>';
      bot.querySelectorAll('[data-wire]').forEach((button) => button.onclick = () => vis.querySelector(`[data-hit="l:${button.dataset.wire}"]`).onclick());
    }
    vis.querySelectorAll('[data-hit]').forEach((h) => h.onclick = () => {
      if (el.dataset.done) return;
      el.dataset.done = 1;
      const answers = [c.answer].flat();
      const ok = answers.includes(h.dataset.hit);
      if (c.id === 'u2-06') {
        if (ok) vis.querySelector('.scene').insertAdjacentHTML('beforeend', titleDiv());
        bot.querySelectorAll('button').forEach((button) => { button.disabled = true; });
      }
      if (ok) h.classList.add('right');
      else { h.classList.add('miss'); vis.querySelector(`[data-hit="${answers[0]}"]`).classList.add('wrong'); }
      feedback(el, ok ? 'ok' : 'no', ok ? cheer(el) : 'Not quite. The problem is marked in red.', c.why);
      done(el, ok);
    });
  },

  puzzle(el, c, vis) {
    const picks = [];
    let missed = false;
    const v = variant(c.id);
    const top = el.querySelector('.top');
    top.insertAdjacentHTML('beforeend', `<ol class="chain slots" style="margin-block:var(--s2);align-items:stretch">${c.answer.map((answer, k) => `<li style="display:grid;align-items:center;overflow-wrap:anywhere;padding-inline:3px">${c.slots ? `<small>${esc(c.slots[k])}</small>` : ''}<b aria-hidden="true" style="visibility:hidden;grid-area:2/1">${esc(answer)}</b><b data-pick style="grid-area:2/1" aria-label="Step ${k + 1}">·</b></li>`).join('')}</ol>`);
    const slots = [...top.querySelectorAll('[data-pick]')];
    top.insertAdjacentHTML('beforeend', `<div class="pool noswipe">${c.nodes.map((n) => `<button data-n="${esc(n)}" style="min-height:44px;padding:4px 6px">${esc(n)}</button>`).join('')}</div>`);
    const status = el.querySelector('.feedback-slot');
    const preview = PREVIEW[c.preview] ?? PREVIEW.chain;
    const useTopicVisual = c.preview === 'steps' && !['u4-12', 'u5-05'].includes(c.id);
    if (c.preview === 'pages') vis.innerHTML = scene({ v }) + simplified(c);
    if (useTopicVisual) {
      const picture = anim(c.anim ?? TOPIC_ANIM[unitOf.get(c.id).u.id], v);
      if (picture) vis.innerHTML = picture + simplified(c);
      else vis.remove();
    }
    const draw = () => {
      slots.forEach((slot, k) => {
        slot.textContent = picks[k] ?? (k === picks.length ? '?' : '·');
        slot.setAttribute('aria-label', `Step ${k + 1}: ${picks[k] ?? 'empty'}`);
        slot.parentElement.classList.toggle('filled', k < picks.length);
        slot.parentElement.classList.toggle('nextslot', k === picks.length);
      });
      if (c.preview !== 'pages' && !useTopicVisual) vis.innerHTML = preview(c, picks, v) + simplified(c);
    };
    top.querySelectorAll('.pool button').forEach((b) => {
      b.addEventListener('animationend', () => b.classList.remove('shake'));
      b.onclick = () => {
        if (el.dataset.done) return;
        const n = b.dataset.n;
        if (n !== c.answer[picks.length]) {
          missed = true;
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          if (c.preview === 'merge' || c.preview === 'chain') {
            vis.innerHTML = preview(c, picks, v, n) + simplified(c);
          }
          const hint = PUZZLE_HINTS[c.id]?.[picks.length] ?? `Try “${c.answer[picks.length]}” next.`;
          feedback(el, 'no', `${n} doesn’t fit.`, hint, { final: false });
          return;
        }
        picks.push(n);
        b.disabled = true;
        b.style.opacity = '.45';
        if (status.classList.contains('no')) {
          status.replaceChildren();
          status.classList.remove('no');
          status.style.borderColor = 'transparent';
        }
        draw();
        const nextOption = [...top.querySelectorAll('.pool button')].find((option) => !option.disabled);
        if (document.activeElement === document.body) nextOption?.focus({ preventScroll: true });
        if (picks.length === c.answer.length) {
          el.dataset.done = 1;
          const what = c.preview === 'chain' || c.preview === 'merge' ? 'Connected in the right order.' : 'All in the right order.';
          feedback(el, missed ? 'meh' : 'ok', missed ? 'Solved!' : cheer(el), missed ? `${what} One slip, so you'll get another go later.` : what);
          done(el, !missed);
        }
      };
    });
    draw();
  },

  tweak(el, c, vis, bot) {
    // Practice rounds get a fresh target, so it's the skill being practised, not a remembered number.
    if (c.review) c = { ...c, target: freshTarget(c) };
    vis.innerHTML = `<div class="pair"><figure><figcaption>Target</figcaption>${tweakView(c, c.target)}</figure><figure><figcaption>Yours <span class="meter match" aria-hidden="true"><b></b></span><span class="hint" role="status" style="opacity:1;color:inherit">Match</span></figcaption><div class="mine">${tweakView(c, c.start)}</div></figure></div>${simplified(c)}`;
    bot.innerHTML = `<div class="slider noswipe"><label for="s-${c.id}"><span>${esc(TWEAK_LABEL[c.id] ?? PARAM_LABEL[c.param])}</span><output>${c.start}</output></label>
      <input id="s-${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.start}"></div><button class="go check">Check match</button>`;
    const input = bot.querySelector('input'), out = bot.querySelector('output'), mine = vis.querySelector('.mine'), meter = vis.querySelector('.match');
    const match = vis.querySelector('[role="status"]');
    let missed = false, raf = 0;
    const close = () => Math.abs(+input.value - c.target) <= c.tol;
    const sync = () => {
      out.textContent = input.value;
      mine.innerHTML = tweakView(c, +input.value);
      const m = Math.max(0, 1 - Math.abs(+input.value - c.target) / (c.max - c.min));
      meter.querySelector('b').style.width = `${m * 100}%`;
      meter.classList.toggle('near', close());
      mine.classList.toggle('near', close());
      match.textContent = close() ? 'Match: close' : 'Match';
    };
    input.oninput = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); };
    sync();
    const check = bot.querySelector('.check');
    check.onclick = () => {
      if (el.dataset.done) return go(el.nextElementSibling);
      cancelAnimationFrame(raf);
      sync();
      if (close()) {
        el.dataset.done = 1;
        input.disabled = true;
        match.textContent = 'Matched';
        check.classList.add('next');
        check.textContent = 'Next card ↓';
        const exact = +input.value === c.target;
        feedback(el, 'ok', exact ? cheer(el) : 'Close enough.', `${exact ? '' : `You had ${input.value}. `}Target was ${c.target}. ${PARAM_TIP[c.param] ?? ''}`);
        done(el, !missed);
      } else {
        missed = true;
        feedback(el, 'no', +input.value < c.target ? 'Go higher ↑' : 'Go lower ↓', '', { final: false });
      }
    };
  },

  home(el, c, vis, bot) {
    el.dataset.passive = 1;
    vis.innerHTML = `<ol class="steps">${c.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol><p class="mins">About 5 minutes in Resolve</p>`;
    if (c.id === 'u3-14') {
      vis.insertAdjacentHTML('beforeend', `<div class="home-preview">${scene({ v: variant('u3-02') })}${SIMPLIFIED}</div>`);
    }
    const saved = () => (state.saved ?? []).includes(c.id);
    bot.innerHTML = `<button class="ghost save">${saved() ? '✓ Saved to my list' : 'Save to my list'}</button>`;
    const b = bot.querySelector('button');
    b.disabled = saved();
    b.onclick = () => { if (saved()) return; state.saved = [...new Set([...(state.saved ?? []), c.id])]; save(); b.textContent = '✓ Saved to my list'; b.disabled = true; };
    if (vis.querySelector('.home-preview')) {
      bot.insertAdjacentHTML('beforeend', '<button class="ghost replay">Replay zoom</button>');
      bot.querySelector('.replay').onclick = () => playTransform(vis.querySelector('.clip'), 'scale(1)', 'scale(1.3)');
    }
    unlock(el);
  },
};

function freshTarget(c) {
  const steps = Math.round((c.max - c.min) / c.step), at = (k) => +(c.min + k * c.step).toFixed(3);
  const ok = [...Array(steps + 1).keys()].map(at).filter((v) => Math.abs(v - c.target) > c.tol * 2 && Math.abs(v - c.start) > c.tol * 2 && v > c.min && v < c.max);
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : c.target;
}
const PARAM_LABEL = { zoom: 'Zoom', blur: 'Blur Size', size: 'Size', angle: 'Angle', centerx: 'Center X', ease: 'Linear → Smooth', glow: 'Glow', opacity: 'Opacity',
  displace: 'Refraction Strength', noise: 'Scale', fringe: 'Additive → Subtractive', erode: 'Erode/Dilate', gamma: 'Gamma', ramp: 'Middle speed (%)', speed: 'Speed',
  threshold: 'Lower Threshold', spill: 'Spill Suppression', pin: 'Top right corner Y', pulse: 'Divide time by', delay: 'Frames behind', outline: 'Thickness', stagger: 'Delay',
  lightx: 'Light X', extrude: 'Extrusion Depth', gloss: 'Specular Exponent', turb: 'Strength', bounce: 'Elasticity' };
const PARAM_TIP = { ease: 'Smoother curves feel calmer.', angle: 'Positive turns counter-clockwise.',
  fringe: 'Subtractive multiplies the foreground by its alpha first.', speed: 'Below zero plays backward.', erode: 'Too far eats into the subject.',
  threshold: 'Too high and the hair goes too.', pulse: 'A smaller number pulses faster.', lightx: 'Shadows fall away from the light.', gloss: 'Higher is smaller and glossier.', bounce: '1 would keep all its speed.' };

const TWEAK_LABEL = { 'u8-10': 'X Offset', 'u9-06': 'Center X', 'u10-06': 'Particle Size' };

function tweakDiagram(c, v) {
  if (c.id === 'u8-10') {
    const x = (v - .5) * 92;
    return `<path d="M76 66 L164 34" stroke="var(--mute)" stroke-dasharray="4 5"/>
      <g transform="translate(120 50)">
        ${reduced() ? '' : '<animateTransform attributeName="transform" type="translate" values="76 66;164 34;76 66" dur="3s" repeatCount="indefinite"/>'}
        <circle r="5" fill="var(--cyan)"/><path d="M0 0 H${x}" stroke="var(--lime)"/>
        <rect x="${x - 13}" y="-13" width="26" height="26" rx="3" fill="none" stroke="var(--lime)" stroke-width="2"/>
      </g>`;
  }
  if (c.id === 'u9-06') {
    const x = 16 + 208 * v;
    return `<rect x="161.6" y="22" width="41.6" height="45" fill="var(--cyan)" opacity=".2"/>
      <path d="M16 49 H224" stroke="var(--mute)" stroke-width="2"/>
      <circle cx="${x}" cy="49" r="7" fill="var(--lime)"/>
      <g fill="var(--soft)" font-size="12" text-anchor="middle"><text x="162" y="85">0.70</text><text x="203" y="85">0.90</text></g>`;
  }
  if (c.id === 'u10-06') {
    return Array.from({ length: 18 }, (_, i) => {
      const x = 32 + (i * 47) % 180, y = 18 + (i * 29) % 66;
      return `<circle cx="${x}" cy="${y}" r="${v * (1.4 + i % 3 * .45)}" fill="${i % 2 ? 'var(--cyan)' : 'var(--lime)'}"/>`;
    }).join('');
  }
  if (c.id === 'u11-06') {
    return `<g style="filter:blur(${v / 2}px)" fill="var(--cyan)">
      <rect x="48" y="24" width="144" height="52" rx="7"/><path d="M70 60 L95 36 L117 56 L143 32 L170 60 Z" fill="var(--panel)"/>
    </g>`;
  }
  return '';
}

function tweakView(c, v) {
  const diagram = tweakDiagram(c, v);
  if (diagram) return `<div class="scene"><svg viewBox="0 0 240 100" width="100%" height="100%" aria-hidden="true">${diagram}</svg></div>`;
  if (FX[c.param]) return FX[c.param](v, false);
  if (c.param === 'glow') return glowScene(v);
  if (c.param === 'ease') return curveSVG('smooth', v, true);
  const t = c.subject === 'title';
  return scene({
    v: variant(c.id), title: t, scale: { zoom: v, size: t ? 1 : v }[c.param] ?? 1, blur: c.param === 'blur' ? v : 0,
    angle: c.param === 'angle' ? v : 0, titleScale: t && c.param === 'size' ? v : 1, titleX: c.param === 'centerx' ? v : 0.5,
    glow: c.param === 'glow' ? v : 0, opacity: c.param === 'opacity' && t ? v : 1,
    clipOpacity: c.param === 'opacity' && !t ? v : 1,
  });
}

const PREVIEW = {
  steps(c, picks, v) {
    if (c.id === 'u5-05') {
      const mask = picks.length < 2 ? '' : `<div style="position:absolute;inset:0;clip-path:circle(21% at ${picks.length === 3 ? '68%' : '50%'} 50%)">${clipDiv({ v, blur: 6 })}</div>`;
      return scene({ v, blur: picks.length < 2 ? 6 : 0, extra: mask });
    }
    if (c.id === 'u4-12') return scene({ v, extra: picks.length >= 3 ? '<div class="title writeon">FUSE</div>' : '' });
    return '';
  },
  merge(c, picks, v, rejected) {
    // Layers stack in slot order: first slot is the bottom.
    return `<div class="scene"><div class="checker"></div>${(rejected ? picks.filter((p) => p !== 'Text+') : picks).map((p) => LAYER[p]?.(v) ?? '').join('')}<span class="badge ${picks.length === c.answer.length ? 'on' : ''}">${rejected ? (c.nodes.includes('Cut-out') ? 'Wrong layer' : 'Title hidden') : picks.length ? (picks.length === c.answer.length ? 'Composite done' : `${picks.at(-1)} added`) : 'Add Background'}</span></div>`;
  },
  chain(c, picks, v, rejected) {
    if (c.id === 'u10-04') {
      return particleScene(!rejected && picks.includes('pRender'), picks.includes('pEmitter') ? 'Render particles' : 'Add an emitter');
    }
    // The clip is shown from the start (dimmed) so the card has something to look at before the first tap.
    const has = (n) => picks.includes(n);
    const out = has('MediaOut'), last = picks.at(-1);
    const msg = rejected ? 'Output disconnected' : out ? 'Reaches MediaOut: in your edit' : last === 'MediaIn' ? 'Clip loaded' : last ? `${last} applied` : 'Your clip, waiting for MediaIn';
    return scene({ v, clipOpacity: rejected ? .22 : 1, cls: has('MediaIn') ? '' : 'idle', blur: has('Blur') ? 6 : 0, scale: has('Transform') ? 1.4 : 1, title: has('Text+') || has('Glow'), glow: has('Glow') ? 0.8 : 0, badge: `<span class="badge ${out ? 'on' : ''}">${msg}</span>` });
  },
  zoom(c, picks, v) {
    const n = picks.length;
    return `${scene({ v, scale: n >= 4 ? 1.3 : 1, badge: `<span class="badge ${n >= 4 ? 'on' : ''}">Size ${n >= 4 ? '1.3' : '1.0'}</span>` })}
      <div class="kftrack small"><i class="d" style="left:8%;opacity:${n >= 2 ? 1 : 0}"></i><i class="d" style="left:80%;opacity:${n >= 4 ? 1 : 0}"></i><b class="ph" style="left:${n >= 3 ? 82 : 10}%;animation:none"></b></div>`;
  },
};

/* ---------- Progress ---------- */

function drawProgress() {
  const seenIn = (u) => u.cards.filter((c) => state.seen?.[c.id]).length;
  const cardsOf = (t) => units.filter((u) => u.topic === t).flatMap((u) => u.cards);
  const rows = TOPICS.map((t) => {
    const cs = cardsOf(t);
    const pct = cs.length ? Math.round(100 * cs.filter((c) => state.seen?.[c.id] && !state.mistakes?.[c.id]).length / cs.length) : 0;
    const known = state.skill?.[t]?.known && cs.length;
    const tag = !cs.length ? 'Coming soon' : known ? `Tested out · ${pct}% mastered` : `${pct}% mastered`;
    return `<li class="${cs.length ? '' : 'soon'}"><span>${TOPIC_LABEL[t]}</span><i class="meter"><b style="width:${pct}%"></b></i><em>${tag}</em></li>`;
  }).join('');
  const order = orderedUnits();
  // "Up next" is the unit the feed will actually serve next.
  const nextCard = resumeQueue(order, state, today())[0];
  const current = nextCard && unitOf.get(nextCard.id).u;
  const unitRows = [...units].sort((x, y) => state.advanced ? (y.topic === 'advanced') - (x.topic === 'advanced') : 0).map((u) => {
    const n = seenIn(u), all = u.cards.length;
    const action = 'Open';
    return `<li class="${u === current ? 'current' : ''}"><div><b>${esc(unitName(u))}</b><span>${esc(u.title)}</span><i class="meter"><b style="width:${(100 * n) / all}%"></b></i><small>${n}/${all} cards</small></div>
      <button data-unit="${u.id}" class="${u === current ? '' : 'ghostbtn'}" aria-label="${action} ${esc(unitName(u))}">${action}</button></li>`;
  }).join('');
  const all = new Map(units.flatMap((u) => u.cards.map((c) => [c.id, c])));
  const saved = (state.saved ?? []).filter((id) => all.has(id));
  const reviews = dueMistakeIds(all.keys(), state, today());
  const t = todayCount();
  view.innerHTML = `<section class="progress">
    <div class="stats"><div class="stat"><b>${state.streak?.count ?? 0}</b><span>day streak${state.streak?.rest ? ` · ${state.streak.rest} rest day${state.streak.rest > 1 ? 's' : ''}` : ''}</span></div>
    <div class="stat"><b>${Math.min(t, DAILY_GOAL)}/${DAILY_GOAL}</b><span>cards today${t > DAILY_GOAL ? ` · +${t - DAILY_GOAL} extra` : ''}</span></div>
    <div class="stat"><b>${reviews.length}</b><span>to practise</span></div></div>
    ${reviews.length ? `<button class="go review" id="review">Practise ${reviews.length} card${reviews.length > 1 ? 's' : ''} now</button>` : ''}
    <button class="ghost" id="advanced">${state.advanced ? 'Back to the full path' : 'Skip to advanced'}</button>
    <h3>Units</h3><ul class="units">${unitRows}</ul>
    <h3>Skill map</h3><ul class="skillmap">${rows}</ul>
    <h3>Try it at home</h3>
    ${saved.length ? `<ul class="homelist">${saved.map((id) => `<li><label><input type="checkbox" data-id="${id}" ${state.homeDone?.[id] ? 'checked' : ''}> ${esc(all.get(id).title)}</label><ol>${all.get(id).steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></li>`).join('')}</ul>` : '<p class="text">Nothing saved yet. Tap "Save to my list" on a Try it at home card.</p>'}
    <h3>Your data</h3>
    <div class="actions"><button id="exp">Export progress</button><button id="imp">Import progress</button><button id="retake">Retake skill check</button></div>
    <input type="file" id="file" accept="application/json,.json" hidden>
    <p class="fine">Saved on this phone only. Each full week of streak banks a rest day (up to 2) that covers a missed day. Lessons checked against the DaVinci Resolve 20 Reference Manual.</p></section>`;
  document.getElementById('advanced').onclick = () => setAdvanced(!state.advanced);
  view.querySelectorAll('[data-unit]').forEach((b) => b.onclick = () => {
    const u = units.find((x) => x.id === b.dataset.unit);
    if (u === current) { focus = null; return show('feed'); }
    const left = u.cards.filter((c) => !state.seen?.[c.id]);
    focus = { ...u, cards: left.length ? left : u.cards };
    show('feed');
  });
  document.getElementById('review')?.addEventListener('click', () => {
    focus = { id: 'review', title: 'Practice', cards: reviews.map((id) => ({ ...all.get(id), review: true })) };
    show('feed');
  });
  view.querySelectorAll('.homelist input').forEach((x) => x.onchange = () => { state.homeDone = { ...state.homeDone, [x.dataset.id]: x.checked }; save(); });
  document.getElementById('exp').onclick = exportProgress;
  const file = document.getElementById('file');
  document.getElementById('imp').onclick = () => file.click();
  file.onchange = () => file.files[0] && importProgress(file.files[0]);
  document.getElementById('retake').onclick = () => { delete state.skill; delete state.advanced; delete state.resume; focus = null; save(); show('feed'); };
}

function exportProgress() {
  const blob = new Blob([JSON.stringify({ app: 'fusefeed', version: 1, exported: today(), state }, null, 2)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `fusefeed-progress-${today()}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importProgress(f) {
  try {
    const data = JSON.parse(await f.text());
    if (data?.app !== 'fusefeed' || typeof data.state !== 'object' || !data.state) throw new Error('not a FuseFeed file');
    state = migrate(data.state);
    save();
    drawStreak();
    alert('Progress imported.');
    show('progress');
  } catch (e) {
    alert('Could not import: ' + e.message + '. Your current progress is unchanged.');
  }
}

boot().catch((e) => { view.innerHTML = `<p class="text pad">Could not load lessons: ${esc(e.message)}</p>`; console.error(e); });
