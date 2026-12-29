// Pure logic shared by the app and the tests. No DOM here.
export const TOPICS = ['basics', 'nodes', 'keyframes', 'masks', 'tracking', 'expressions', 'advanced'];
export const REVIEW_DAYS = [1, 3, 7]; // wait before each later-day review
export const REVIEW_GAP = 7; // a wrong card comes back this many cards later

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (day, n) => {
  const d = new Date(day + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return today(d);
};

// answers: { questionId: choiceIndex | 'unsure' }. A topic is "known" only with at least two correct answers and no misses.
export function scoreSkillCheck(questions, answers) {
  const out = {};
  for (const q of questions) {
    const t = (out[q.topic] ??= { right: 0, total: 0 });
    t.total++;
    if (answers[q.id] === q.answer) t.right++;
  }
  for (const t of Object.values(out)) t.known = t.total >= 2 && t.right === t.total;
  return out;
}

// Units in path order, skipping known topics. Basics only appears if basics is weak.
export function planUnits(units, scores) {
  const weak = (topic) => !scores?.[topic]?.known;
  const plan = units.filter((u) => weak(u.topic));
  // Everything known: keep the furthest unit so the feed is never empty.
  return plan.length ? plan : units.filter((u) => u.topic !== 'basics').slice(-1);
}

const textOf = (c) => [c.title, c.text, c.q, ...(c.choices ?? []), c.why, ...(c.steps ?? []), ...(c.slots ?? []), ...(c.anim?.labels ?? []), c.anim?.badge]
  .filter((s) => typeof s === 'string');
export const wordCount = (card) => textOf(card).join(' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Reorder so no type appears 3 times in a row, starting at index `from`. Keeps order otherwise.
export function fixRuns(queue, from = 0) {
  const q = queue.slice();
  for (let i = Math.max(from, 2); i < q.length; i++) {
    if (q[i].type === q[i - 1].type && q[i].type === q[i - 2].type) {
      const j = q.findIndex((c, k) => k > i && c.type !== q[i].type);
      if (j === -1) break; // shortcut: nothing left to swap with; only happens at the very tail
      q.splice(i, 0, q.splice(j, 1)[0]);
    }
  }
  return q;
}

// Weak units first, then the rest of the path, so the feed never dead-ends. Advanced only: just the advanced units.
export function feedUnits(units, scores, advanced = false) {
  if (advanced) return units.filter((u) => u.topic === 'advanced');
  const plan = planUnits(units, scores);
  return [...plan, ...units.filter((u) => !plan.includes(u))];
}

// Answering a due review removes it or moves its due date forward.
export function dueMistakeIds(cardIds, state, day) {
  const available = new Set(cardIds);
  return Object.entries(state.mistakes ?? {})
    .filter(([id, mistake]) => available.has(id) && mistake?.due <= day)
    .map(([id]) => id);
}

// Unseen cards, with reviews due today spread in one at a time (never a wall of reviews on opening).
export function buildQueue(orderedUnits, state, day) {
  const all = new Map(orderedUnits.flatMap((u) => u.cards.map((c) => [c.id, c])));
  const due = dueMistakeIds(all.keys(), state, day).map((id) => ({ ...all.get(id), review: true }));
  const unseen = [...all.values()].filter((c) => !state.seen?.[c.id] && !state.mistakes?.[c.id]);
  // Cards scrolled past without answering go to the back, so a reload opens on something new.
  const fresh = [...unseen.filter((c) => !state.shown?.[c.id]), ...unseen.filter((c) => state.shown?.[c.id])];
  // Open on something new (never a homework card), then one practice card as a quick win, then spread the rest.
  if (fresh[0]?.type === 'home') { const k = fresh.findIndex((c) => c.type !== 'home'); if (k > 0) fresh.unshift(...fresh.splice(k, 1)); }
  const out = [];
  let d = 0;
  fresh.forEach((c, i) => { out.push(c); if (d < due.length && (i === 0 || i % 3 === 0)) out.push(due[d++]); });
  return fixRuns([...out, ...due.slice(d)]);
}

// Put a wrong card back REVIEW_GAP cards after `pos`. Cards before `rendered` are already on screen and stay put.
// A card already back for practice is not put back again today (it is scheduled for tomorrow instead).
export function insertReview(queue, pos, card, rendered = pos + 1) {
  if (card.review || queue.some((c) => c.id === card.id && c.review)) return queue;
  const q = queue.slice();
  q.splice(Math.min(Math.max(pos + REVIEW_GAP, rendered), q.length), 0, { ...card, review: true });
  return fixRuns(q, rendered);
}

// Returns a new state. Wrong: schedule tomorrow. Right on a scheduled card: next interval, then done.
export function recordAnswer(state, cardId, correct, day) {
  const s = structuredClone(state);
  s.seen = { ...s.seen, [cardId]: true };
  s.mistakes ??= {};
  s.right ??= {};
  const m = s.mistakes[cardId];
  if (!correct) s.mistakes[cardId] = { step: 0, due: addDays(day, REVIEW_DAYS[0]) };
  else if (m && m.due <= day) {
    const step = m.step + 1;
    if (step >= REVIEW_DAYS.length) delete s.mistakes[cardId];
    else s.mistakes[cardId] = { step, due: addDays(day, REVIEW_DAYS[step]) };
  }
  if (correct && !s.mistakes[cardId]) s.right[cardId] = true;
  return s;
}

// Every full week of streak banks one rest day (max 2). Missed days are covered by banked rest days automatically.
export const MAX_REST = 2;
export function touchStreak(state, day) {
  const st = state.streak ?? { last: null, count: 0 };
  if (st.last === day) return state;
  const missed = st.last ? Math.round((new Date(day + 'T12:00:00') - new Date(st.last + 'T12:00:00')) / 864e5) - 1 : Infinity;
  let rest = st.rest ?? 0;
  let count = 1;
  if (missed <= rest) { rest -= missed; count = st.count + 1; }
  if (count % 7 === 0) rest = Math.min(MAX_REST, rest + 1);
  return { ...state, streak: { ...st, last: day, count, rest, used: missed > 0 && count > 1 ? missed : 0 } };
}

export const DAILY_GOAL = 10;

// Old saves (Phase 1) only gain missing fields; nothing existing is renamed or dropped.
export function migrate(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  return { seen: {}, mistakes: {}, right: {}, saved: [], homeDone: {}, ...s };
}

// Count each lesson on its first view, including across sessions and days.
export function countToday(state, day, id) {
  if (state.shown?.[id] || state.seen?.[id]) return state;
  const count = state.daily?.day === day ? state.daily.count : 0;
  return { ...state, shown: { ...state.shown, [id]: true }, daily: { day, count: count + 1 } };
}

// The feed anchor may already be completed, or may have been an early review.
// Keep the remaining queue available even when the learner skipped ahead.
export function resumeQueue(units, state, day) {
  const anchor = state.resume;
  const index = units.findIndex((u) => u.cards.some((c) => c.id === anchor?.id));
  if (index < 0) return buildQueue(units, state, day);

  const unit = units[index];
  const position = unit.cards.findIndex((c) => c.id === anchor.id);
  const card = unit.cards[position];
  const order = [
    { ...unit, cards: unit.cards.slice(position + 1) },
    ...units.slice(index + 1),
    ...units.slice(0, index),
    { ...unit, cards: unit.cards.slice(0, position) },
  ];
  const queue = buildQueue(order, state, day);
  return fixRuns([anchor.review ? { ...card, review: true } : card, ...queue]);
}
