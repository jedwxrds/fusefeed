import { scoreSkillCheck, planUnits, buildQueue, insertReview, recordAnswer, touchStreak, today, TOPICS } from './logic.js';

const KEY = 'fusefeed.v1';
const view = document.getElementById('view');
const TYPE_LABEL = { concept: 'Concept', puzzle: 'Node puzzle', tweak: 'Tweak it', spot: 'Spot the mistake', quiz: 'Quick quiz', home: 'Try it at home' };
const TOPIC_LABEL = { basics: 'Resolve basics', nodes: 'Nodes & Merge', keyframes: 'Keyframes', masks: 'Masks', tracking: 'Tracking', expressions: 'Expressions' };
const SIMPLIFIED = '<p class="simple">Simplified preview, not real Fusion</p>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

let state = load();
let units = [], skill = null;

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
function bump() { state = touchStreak(state, today()); save(); drawStreak(); }
function drawStreak() {
  const n = state.streak?.count ?? 0;
  document.getElementById('streak').textContent = n ? `${n}-day streak` : '';
}

async function getJSON(p) { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }

async function boot() {
  const idx = await getJSON('lessons/units.json');
  units = await Promise.all(idx.units.map((f) => getJSON('lessons/' + f)));
  skill = await getJSON('lessons/skillcheck.json');
  drawStreak();
  document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => show(b.dataset.tab));
  show('feed');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}

function show(tab) {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  if (tab === 'progress') return drawProgress();
  if (!state.skill) return drawSkillCheck();
  drawFeed();
}

/* ---------- Visual building blocks (all simplified, not real Fusion) ---------- */

const clipDiv = (o = {}) => `<div class="clip" style="transform:scale(${o.scale ?? 1}) rotate(${-(o.angle ?? 0)}deg);filter:blur(${(o.blur ?? 0) * 0.6}px)"></div>`;
function scene(o = {}) {
  const clip = o.clip !== false ? clipDiv(o) : '';
  const bar = o.bar ? '<div class="bar"></div>' : '';
  const title = o.title ? `<div class="title" style="left:${(o.titleX ?? 0.5) * 100}%;transform:translateX(-50%) scale(${o.titleScale ?? 1})">FUSE</div>` : '';
  return `<div class="scene">${clip}${bar}${title}${o.badge ?? ''}</div>`;
}
const LAYER = { MediaIn: () => clipDiv(), Background: () => '<div class="bar"></div>', 'Text+': () => '<div class="title" style="left:50%;transform:translateX(-50%)">FUSE</div>' };

function node(label, x, y, w = 80, cls = '') {
  return `<g class="node ${cls}" transform="translate(${x},${y})"><rect width="${w}" height="40" rx="10"/><text x="${w / 2}" y="25">${esc(label)}</text></g>`;
}
const PORT_POS = { bg: [0, 10, 'bg'], fg: [0, 30, 'fg'], mask: [40, 40, 'mask'] };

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
    return node(n.label, n.x, n.y, n.w) + (tappable ? `<rect class="hit" data-hit="n:${n.id}" x="${n.x}" y="${n.y - 2}" width="${n.w ?? 80}" height="44" rx="10"/>` : '') + dots;
  }).join('');
  return `<svg class="graph" viewBox="0 0 300 200" role="img" aria-label="Node graph">${links}${nodes}</svg>`;
}

function curveSVG(shape, ease = 0.6, moving = true) {
  const d = shape === 'step' ? 'M10,90 H150 V20 H230'
    : shape === 'linear' ? 'M10,90 L230,20'
    : `M10,90 C${10 + 220 * ease},90 ${230 - 220 * ease},20 230,20`;
  return `<svg class="curve" viewBox="0 0 240 110" role="img" aria-label="Animation curve"><path class="grid" d="M10,100 H230 M10,10 V100"/><path class="spline" d="${d}"/><rect class="kf" x="4" y="84" width="12" height="12" transform="rotate(45 10 90)"/><rect class="kf" x="224" y="14" width="12" height="12" transform="rotate(45 230 20)"/>${moving ? `<circle class="rider" r="6" style="offset-path:path('${d}')"/>` : ''}</svg>`;
}

function anim(a) {
  if (!a) return '';
  const st = a.static ? ' static' : '';
  switch (a.kind) {
    case 'pages': return `<div class="anim pages">${['Media', 'Cut', 'Edit', 'Fusion', 'Color', 'Fairlight', 'Deliver'].map((p, i) => `<span style="--i:${i}" class="${/Edit|Fusion/.test(p) ? 'hot' : ''}">${p}</span>`).join('')}</div>`;
    case 'keys': return `<div class="anim keys">${a.keys.map((k, i) => `<kbd style="--i:${i};--n:${a.keys.length}">${esc(k)}</kbd>`).join('')}</div>`;
    case 'flow': {
      const w = a.nodes.length > 3 ? 64 : 80, gap = (300 - w * a.nodes.length) / (a.nodes.length + 1);
      const xs = a.nodes.map((_, i) => gap + i * (w + gap));
      const lines = xs.slice(1).map((x, i) => `<path d="M${xs[i] + w},40 H${x}"/>`).join('');
      return `<div class="anim"><svg class="graph flow" viewBox="0 0 300 80" role="img" aria-label="Nodes connected left to right">${lines}${a.nodes.map((n, i) => node(n, xs[i], 20, w)).join('')}<circle class="rider" r="6" style="offset-path:path('M${xs[0] + w},40 H${xs.at(-1)}')"/></svg></div>`;
    }
    case 'stack': return `<div class="anim stack">${a.tracks.map((t, i) => `<div class="track ${i ? 'dim' : 'top'}">${esc(t)}${i ? '<em>ignored</em>' : '<em>→ Fusion</em>'}</div>`).join('')}</div>`;
    case 'merge': return `<div class="anim${st}"><svg class="graph merge ${a.order ? 'order' : ''}" viewBox="0 0 300 150" role="img" aria-label="Merge node with Background, Foreground and Effect Mask inputs">
      <g class="link bg"><path d="M20,45 H120"/></g><g class="link fg"><path d="M20,95 C80,95 90,75 120,75"/></g>${a.mask || a.order ? '<g class="link mask"><path d="M150,145 V100"/></g>' : ''}
      ${node('Merge1', 120, 40, 80)}<g class="link"><path d="M200,60 H260"/></g>
      <text class="lab bg" x="20" y="36">1 Background</text><text class="lab fg" x="20" y="115">2 Foreground</text>${a.mask || a.order ? '<text class="lab mask" x="160" y="140">3 Effect Mask</text>' : ''}</svg>
      ${a.apply ? '<div class="modes"><span>Normal</span><span>Screen</span></div>' : ''}</div>`;
    case 'transform': return `<div class="anim"><div class="frame"><div class="sq ${a.pivot ? 'pivot' : ''}"></div>${a.pivot ? '<i class="pv"></i>' : ''}</div></div>`;
    case 'keyframe': return `<div class="anim kfrow"><span>Size</span><i class="track"><b></b></i><span class="kbtn" aria-label="Keyframe button"></span></div>`;
    case 'curve': return `<div class="anim${st}">${curveSVG(a.shape, 0.6, !a.static)}</div>`;
    case 'result': return `<div class="anim">${scene({ title: true })}</div>`;
  }
  return '';
}

/* ---------- Skill check ---------- */

function drawSkillCheck() {
  const qs = skill.questions, answers = {};
  let i = 0;
  const step = () => {
    if (i === qs.length) return finish();
    const q = qs[i];
    view.innerHTML = `<section class="check">
      <div class="checktop"><p class="kicker">Skill check · ${i + 1} of ${qs.length}</p>
      <div class="dots">${qs.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>
      <h2>${esc(q.q)}</h2>${anim(q.anim)}</div>
      <div class="choices">${q.choices.map((c, k) => `<button data-k="${k}">${esc(c)}</button>`).join('')}
      <button data-k="unsure" class="unsure">Not sure</button></div></section>`;
    view.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
      answers[q.id] = b.dataset.k === 'unsure' ? 'unsure' : +b.dataset.k;
      i++; step();
    });
  };
  const finish = () => {
    state.skill = scoreSkillCheck(qs, answers);
    state.checkedOn = today();
    save();
    const plan = planUnits(units, state.skill);
    view.innerHTML = `<section class="check"><div class="checktop"><p class="kicker">Your starting point</p>
      <h2>Start with: ${esc(plan[0].title)}</h2>
      <ul class="topics">${TOPICS.map((t) => state.skill[t] ? `<li class="${state.skill[t].known ? 'known' : ''}"><span>${TOPIC_LABEL[t]}</span><b>${state.skill[t].known ? 'Skip' : 'Learn'}</b></li>` : '').join('')}</ul></div>
      <div class="choices"><button class="go" id="go">Start my feed</button></div></section>`;
    document.getElementById('go').onclick = () => show('feed');
  };
  step();
}

/* ---------- Feed ---------- */

let queue = [], rendered = 0, sinceStop = [], io;

function drawFeed() {
  const plan = planUnits(units, state.skill);
  queue = buildQueue(plan, state, today());
  rendered = 0; sinceStop = [];
  view.innerHTML = '<div class="feed" id="feed"></div>';
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    if (el.dataset.passive && !el.dataset.done) { el.dataset.done = 1; done(el, true); }
    const qi = +(el.dataset.qi ?? -1);
    while (rendered < queue.length && rendered <= qi + 2) appendCard();
    if (rendered >= queue.length && !document.querySelector('.card.end') && el.classList.contains('last')) appendEnd();
  }), { threshold: 0.6 });
  const n = Math.min(3, queue.length);
  for (let k = 0; k < n; k++) appendCard();
  if (!queue.length) appendEnd();
}

function shell(c, qi) {
  const el = document.createElement('section');
  el.className = `card t-${c.type}`;
  el.dataset.qi = qi;
  el.dataset.id = c.id;
  el.innerHTML = `<div class="top"><p class="kicker">${TYPE_LABEL[c.type]}${c.review ? ' · <span class="again">Again</span>' : ''}</p>
    ${c.title ? `<h2>${esc(c.title)}</h2>` : ''}${c.text ? `<p class="text">${esc(c.text)}</p>` : ''}${c.q ? `<h2>${esc(c.q)}</h2>` : ''}<div class="visual"></div></div>
    <div class="bottom"></div>`;
  return el;
}

function appendCard() {
  const feed = document.getElementById('feed');
  const qi = rendered++;
  const c = queue[qi];
  const el = shell(c, qi);
  RENDER[c.type](el, c, el.querySelector('.visual'), el.querySelector('.bottom'));
  feed.querySelector('.last')?.classList.remove('last');
  el.classList.add('last');
  feed.append(el);
  io.observe(el);
  sinceStop.push(c);
  if (sinceStop.length === 10) appendStop();
}

function appendStop() {
  const titles = [...new Set(sinceStop.map((c) => c.title ?? c.q))];
  sinceStop = [];
  const el = document.createElement('section');
  el.className = 'card t-stop';
  el.innerHTML = `<div class="top"><p class="kicker">Nice stopping point</p><h2>10 cards down</h2>
    <p class="text">Here's what you just covered:</p><ul class="learned">${titles.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
    <div class="bottom"><button class="go" data-act="progress">See my progress</button><p class="hint">Or swipe up to keep going</p></div>`;
  el.querySelector('[data-act]').onclick = () => show('progress');
  document.getElementById('feed').append(el);
}

function appendEnd() {
  const el = document.createElement('section');
  el.className = 'card end t-stop';
  el.innerHTML = `<div class="top"><p class="kicker">All caught up</p><h2>That's every card for now</h2>
    <p class="text">Mistakes come back on later days. Units 4 to 11 arrive in the next update.</p></div>
    <div class="bottom"><button class="go" data-act="progress">See my progress</button></div>`;
  el.querySelector('[data-act]').onclick = () => show('progress');
  document.getElementById('feed').append(el);
}

// Called once a card is finished. ok=false sends it back later.
function done(el, ok) {
  const c = queue[+el.dataset.qi];
  state = recordAnswer(state, c.id, ok, today());
  bump();
  if (ok) return;
  queue = insertReview(queue, +el.dataset.qi, c, rendered);
  const end = document.querySelector('.card.end');
  if (end) { end.remove(); while (rendered < queue.length) appendCard(); }
}

function feedback(el, ok, why) {
  const f = document.createElement('p');
  f.className = 'fb ' + (ok ? 'ok' : 'no');
  f.setAttribute('role', 'status');
  f.textContent = (ok ? 'Yes! ' : 'Not quite. ') + (why ?? '');
  el.querySelector('.bottom').append(f);
}

const RENDER = {
  concept(el, c, vis, bot) { el.dataset.passive = 1; vis.innerHTML = anim(c.anim); bot.innerHTML = '<p class="hint">Swipe up for the next card</p>'; },

  quiz(el, c, vis, bot) {
    vis.innerHTML = anim(c.anim);
    bot.innerHTML = `<div class="choices">${c.choices.map((t, k) => `<button data-k="${k}">${esc(t)}</button>`).join('')}</div>`;
    bot.querySelectorAll('button').forEach((b) => b.onclick = () => {
      const ok = +b.dataset.k === c.answer;
      bot.querySelectorAll('button').forEach((x) => { x.disabled = true; if (+x.dataset.k === c.answer) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      feedback(el, ok, c.why);
      done(el, ok);
    });
  },

  spot(el, c, vis) {
    vis.innerHTML = graphSVG(c.graph, true) + SIMPLIFIED;
    vis.classList.add('noswipe');
    vis.querySelectorAll('[data-hit]').forEach((h) => h.onclick = () => {
      if (el.dataset.done) return;
      el.dataset.done = 1;
      const ok = h.dataset.hit === c.answer;
      h.classList.add(ok ? 'right' : 'wrong');
      vis.querySelector(`[data-hit="${c.answer}"]`).classList.add('right');
      feedback(el, ok, c.why);
      done(el, ok);
    });
  },

  puzzle(el, c, vis, bot) {
    const picks = [];
    let missed = false;
    const draw = () => {
      const slotted = c.slots ?? c.answer.map((_, k) => `${k + 1}`);
      const chain = `<ol class="chain ${c.slots ? 'slots' : ''}">${slotted.map((s, k) => `<li class="${picks[k] ? 'filled' : ''}">${c.slots ? `<small>${esc(s)}</small>` : ''}<b>${esc(picks[k] ?? '?')}</b></li>`).join('')}</ol>`;
      vis.innerHTML = chain + (c.preview === 'steps' ? '' : previewPuzzle(c, picks) + SIMPLIFIED);
    };
    bot.innerHTML = `<div class="pool noswipe">${c.nodes.map((n) => `<button data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
    bot.querySelectorAll('button').forEach((b) => b.onclick = () => {
      if (el.dataset.done) return;
      const n = b.dataset.n;
      if (n !== c.answer[picks.length]) {
        missed = true;
        b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
        return;
      }
      picks.push(n);
      b.disabled = true;
      draw();
      if (picks.length === c.answer.length) {
        el.dataset.done = 1;
        feedback(el, !missed, missed ? 'Got there. This one comes back later.' : 'Connected in the right order.');
        done(el, !missed);
      }
    });
    draw();
  },

  tweak(el, c, vis, bot) {
    const target = tweakView(c, c.target), mine = tweakView(c, c.start);
    vis.innerHTML = `<div class="pair"><figure><figcaption>Target</figcaption>${target}</figure><figure><figcaption>Yours</figcaption><div class="mine">${mine}</div></figure></div>${SIMPLIFIED}`;
    bot.innerHTML = `<div class="slider noswipe"><label for="s-${c.id}">${esc(PARAM_LABEL[c.param])}: <output>${c.start}</output></label>
      <input id="s-${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.start}"></div><button class="go check">Check</button>`;
    const input = bot.querySelector('input'), out = bot.querySelector('output');
    let missed = false;
    input.oninput = () => { out.textContent = input.value; vis.querySelector('.mine').innerHTML = tweakView(c, +input.value); };
    bot.querySelector('.check').onclick = () => {
      if (el.dataset.done) return;
      bot.querySelector('.fb')?.remove();
      if (Math.abs(+input.value - c.target) <= c.tol) {
        el.dataset.done = 1;
        feedback(el, true, `Target was ${c.target}.`);
        done(el, !missed);
      } else {
        missed = true;
        feedback(el, false, +input.value < c.target ? 'Go higher.' : 'Go lower.');
      }
    };
  },

  home(el, c, vis, bot) {
    el.dataset.passive = 1;
    vis.innerHTML = `<ol class="steps">${c.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol><p class="mins">About 5 minutes in Resolve</p>`;
    const saved = () => (state.saved ?? []).includes(c.id);
    bot.innerHTML = `<button class="go save">${saved() ? 'Saved to my list' : 'Save to my list'}</button>`;
    const b = bot.querySelector('button');
    b.disabled = saved();
    b.onclick = () => { state.saved = [...new Set([...(state.saved ?? []), c.id])]; save(); b.textContent = 'Saved to my list'; b.disabled = true; };
  },
};

const PARAM_LABEL = { zoom: 'Zoom', blur: 'Blur Size', size: 'Size', angle: 'Angle', centerx: 'Center X', ease: 'Linear → Smooth' };

function tweakView(c, v) {
  if (c.param === 'ease') return curveSVG('smooth', v * 0.9, true);
  const t = c.subject === 'title';
  return scene({
    title: t, scale: { zoom: v, size: t ? 1 : v }[c.param] ?? 1, blur: c.param === 'blur' ? v : 0,
    angle: c.param === 'angle' ? v : 0, titleScale: t && c.param === 'size' ? v : 1, titleX: c.param === 'centerx' ? v : 0.5,
  });
}

function previewPuzzle(c, picks) {
  if (c.preview === 'merge') {
    // Layers stack in slot order: first slot is the bottom.
    return `<div class="scene">${picks.map((p) => LAYER[p]?.() ?? '').join('')}</div>`;
  }
  const has = (n) => picks.includes(n);
  const out = has('MediaOut');
  return scene({
    clip: has('MediaIn'), blur: has('Blur') ? 6 : 0, scale: has('Transform') ? 1.4 : 1,
    badge: `<span class="badge ${out ? 'on' : ''}">${out ? 'Reaches MediaOut: in your edit' : 'Not reaching MediaOut yet'}</span>`,
  });
}

/* ---------- Progress ---------- */

function drawProgress() {
  const cardsOf = (t) => units.filter((u) => u.topic === t).flatMap((u) => u.cards);
  const rows = TOPICS.map((t) => {
    const cs = cardsOf(t);
    const pct = cs.length ? Math.round(100 * cs.filter((c) => state.seen?.[c.id] && !state.mistakes?.[c.id]).length / cs.length) : 0;
    const tag = !cs.length ? 'Coming soon' : state.skill?.[t]?.known ? 'Tested out' : `${pct}%`;
    return `<li><span>${TOPIC_LABEL[t]}</span><i class="meter"><b style="width:${state.skill?.[t]?.known ? 100 : pct}%"></b></i><em>${tag}</em></li>`;
  }).join('');
  const all = new Map(units.flatMap((u) => u.cards.map((c) => [c.id, c])));
  const saved = (state.saved ?? []).filter((id) => all.has(id));
  const reviews = Object.keys(state.mistakes ?? {}).length;
  view.innerHTML = `<section class="progress">
    <div class="stats"><div class="stat"><b>${state.streak?.count ?? 0}</b><span>day streak</span></div>
    <div class="stat"><b>${reviews}</b><span>cards to review</span></div></div>
    <h3>Skill map</h3><ul class="skillmap">${rows}</ul>
    <h3>Try it at home</h3>
    ${saved.length ? `<ul class="homelist">${saved.map((id) => `<li><label><input type="checkbox" data-id="${id}" ${state.homeDone?.[id] ? 'checked' : ''}> ${esc(all.get(id).title)}</label><ol>${all.get(id).steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></li>`).join('')}</ul>` : '<p class="text">Nothing saved yet. Tap "Save to my list" on a Try it at home card.</p>'}
    <h3>Your data</h3>
    <div class="actions"><button id="exp">Export progress</button><button id="imp">Import progress</button><button id="retake">Retake skill check</button></div>
    <input type="file" id="file" accept="application/json,.json" hidden>
    <p class="fine">Saved on this phone only. Lessons checked against the DaVinci Resolve 20 Reference Manual.</p></section>`;
  view.querySelectorAll('.homelist input').forEach((x) => x.onchange = () => { state.homeDone = { ...state.homeDone, [x.dataset.id]: x.checked }; save(); });
  document.getElementById('exp').onclick = exportProgress;
  const file = document.getElementById('file');
  document.getElementById('imp').onclick = () => file.click();
  file.onchange = () => file.files[0] && importProgress(file.files[0]);
  document.getElementById('retake').onclick = () => { delete state.skill; save(); show('feed'); };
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
    state = data.state;
    save();
    drawStreak();
    alert('Progress imported.');
    show('progress');
  } catch (e) {
    alert('Could not import: ' + e.message + '. Your current progress is unchanged.');
  }
}

boot().catch((e) => { view.innerHTML = `<p class="text pad">Could not load lessons: ${esc(e.message)}</p>`; console.error(e); });
