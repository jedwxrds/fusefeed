import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreSkillCheck, planUnits, dueMistakeIds, buildQueue, fixRuns, insertReview, recordAnswer, touchStreak, addDays, REVIEW_GAP, migrate, countToday, feedUnits, resumeQueue } from '../logic.js';

const read = (f) => JSON.parse(readFileSync(new URL('../lessons/' + f, import.meta.url)));
const units = read('units.json').units.map(read);
const { questions } = read('skillcheck.json');
const noTriple = (q) => q.every((c, i) => i < 2 || !(c.type === q[i - 1].type && c.type === q[i - 2].type));

test('scoring is per topic; Not sure counts as not known', () => {
  const all = Object.fromEntries(questions.map((q) => [q.id, q.answer]));
  const s = scoreSkillCheck(questions, { ...all, q4: 'unsure' });
  assert.equal(s.nodes.known, false);
  assert.equal(s.nodes.right, s.nodes.total - 1);
  assert.equal(s.basics.known, true);
});

test('beginner and advanced get different starting points', () => {
  const unsure = Object.fromEntries(questions.map((q) => [q.id, 'unsure']));
  const right = Object.fromEntries(questions.map((q) => [q.id, q.answer]));
  const beginner = planUnits(units, scoreSkillCheck(questions, unsure));
  const advanced = planUnits(units, scoreSkillCheck(questions, right));
  assert.equal(beginner[0].id, 'u0');
  assert.notEqual(advanced[0].id, beginner[0].id);
  assert.ok(!advanced.some((u) => u.id === 'u0'), 'basics hidden when basics known');
});

test('one correct answer keeps a topic in the plan, after the earlier weak keyframes unit', () => {
  const ans = Object.fromEntries(questions.map((q) => [q.id, q.topic === 'keyframes' ? 'unsure' : q.answer]));
  const scores = scoreSkillCheck(questions, ans);
  assert.equal(scores.tracking.known, false);
  assert.ok(planUnits(units, scores).some((u) => u.topic === 'tracking'));
  assert.equal(planUnits(units, scoreSkillCheck(questions, ans))[0].id, 'u3');
});

test('card order never repeats a type 3 times in a row', () => {
  const q = buildQueue(units, {}, '2026-01-01');
  assert.equal(q.length, units.reduce((n, u) => n + u.cards.length, 0));
  assert.ok(noTriple(q));
  const forced = fixRuns(['a', 'a', 'a', 'b', 'a', 'a', 'a', 'c'].map((type, i) => ({ type, id: i })));
  assert.ok(noTriple(forced));
  assert.equal(forced.length, 8);
});

test('wrong answer comes back a few cards later, without moving rendered cards', () => {
  const q = buildQueue(units, {}, '2026-01-01');
  const rendered = 3;
  const out = insertReview(q, 0, q[0], rendered);
  assert.deepEqual(out.slice(0, rendered), q.slice(0, rendered));
  const at = out.findIndex((c, i) => i > 0 && c.id === q[0].id);
  assert.ok(at >= REVIEW_GAP && at <= REVIEW_GAP + 2, `reinserted at ${at}`);
  assert.ok(out[at].review);
  assert.ok(noTriple(out));
  assert.equal(insertReview(out, at, out[at], at + 1), out, 'a practice card is not put back twice in one session');
});

test('cards scrolled past without answering go to the back on reload', () => {
  const q0 = buildQueue(units, {}, '2026-01-01');
  const q = buildQueue(units, { shown: { [q0[0].id]: true, [q0[1].id]: true } }, '2026-01-01');
  assert.notEqual(q[0].id, q0[0].id);
  assert.ok(q.slice(-4).some((c) => c.id === q0[0].id));
  assert.equal(q.length, q0.length);
});

test('wrong answers return on later days, then retire after spaced reviews', () => {
  const d = '2026-03-10', id = 'u1-03';
  let s = recordAnswer({}, id, false, d);
  assert.equal(s.mistakes[id].due, addDays(d, 1));
  assert.ok(!buildQueue(units, s, d).some((c) => c.id === id), 'not shown again from scratch today');
  s = recordAnswer(s, id, true, d); // right in the same session: still due tomorrow
  assert.equal(s.mistakes[id].due, addDays(d, 1));
  const tomorrow = buildQueue(units, s, addDays(d, 1));
  const at = tomorrow.findIndex((c) => c.id === id);
  assert.ok(at === 1, `a due practice card comes right after the first new card, got ${at}`);
  assert.ok(tomorrow[at].review);
  let day = addDays(d, 1);
  for (let i = 0; i < 3; i++) { s = recordAnswer(s, id, true, day); day = s.mistakes[id]?.due ?? day; }
  assert.equal(s.mistakes[id], undefined);
});

test('streak counts consecutive days and resets after a gap', () => {
  let s = touchStreak({}, '2026-03-01');
  s = touchStreak(s, '2026-03-01');
  s = touchStreak(s, '2026-03-02');
  assert.equal(s.streak.count, 2);
  assert.equal(touchStreak(s, '2026-03-05').streak.count, 1);
});

test('every unit has 12+ cards (except basics), unique ids, a source and a Resolve version', () => {
  const ids = new Set();
  for (const u of units) {
    if (u.id !== 'u0') assert.ok(u.cards.length >= 12, u.id);
    assert.ok(u.sources.length && u.resolveVersion);
    for (const c of u.cards) { assert.ok(!ids.has(c.id), c.id); ids.add(c.id); }
  }
  const types = new Set(units.flatMap((u) => u.cards.map((c) => c.type)));
  assert.deepEqual([...types].sort(), ['concept', 'home', 'puzzle', 'quiz', 'spot', 'tweak']);
});

test('an old Phase 1 save loads with nothing lost', () => {
  const old = {
    skill: { basics: { right: 2, total: 2, known: true }, nodes: { right: 1, total: 3, known: false } },
    checkedOn: '2026-12-16', seen: { 'u1-01': true, 'u1-03': true }, mistakes: { 'u1-03': { step: 0, due: '2026-12-17' } },
    right: { 'u1-01': true }, streak: { last: '2026-12-16', count: 3 }, saved: ['u1-14'], homeDone: { 'u1-14': true },
  };
  const m = migrate(structuredClone(old));
  for (const [k, v] of Object.entries(old)) assert.deepEqual(m[k], v, k);
  assert.deepEqual(migrate(null).seen, {});
  const q = buildQueue(units.filter((u) => u.topic === 'nodes'), m, '2026-12-17');
  assert.equal(q[1].id, 'u1-03', 'due review comes second');
  assert.ok(!q.some((c) => c.id === 'u1-01'), 'seen card stays seen');
});

test('a full week banks a rest day that covers a missed day', () => {
  let s = {};
  for (let i = 0; i < 7; i++) s = touchStreak(s, addDays('2026-03-01', i));
  assert.equal(s.streak.count, 7);
  assert.equal(s.streak.rest, 1);
  s = touchStreak(s, addDays('2026-03-07', 2)); // skipped one day
  assert.equal(s.streak.count, 8, 'rest day kept the streak');
  assert.equal(s.streak.rest, 0);
  assert.equal(s.streak.used, 1);
  assert.equal(touchStreak(s, addDays('2026-03-09', 3)).streak.count, 1, 'no rest left: streak restarts');
  assert.equal(touchStreak({ streak: { last: '2026-03-01', count: 3 } }, '2026-03-02').streak.count, 4, 'old saves without rest still work');
});

test('daily goal counts today and resets tomorrow', () => {
  let s = countToday({}, '2026-12-17', 'first');
  s = countToday(s, '2026-12-17', 'second');
  assert.equal(s.daily.count, 2);
  assert.equal(countToday(s, '2026-12-17', 'first'), s);
  assert.equal(countToday(s, '2026-12-18', 'first'), s);
  assert.equal(countToday(s, '2026-12-18', 'third').daily.count, 1);
});

test('feed continues into skipped units after the weak ones', () => {
  const right = Object.fromEntries(questions.map((q) => [q.id, q.answer]));
  const order = feedUnits(units, scoreSkillCheck(questions, right)).map((u) => u.id);
  assert.ok(order.indexOf('u8') < order.indexOf('u1'), 'tracking remains in the suggested path');
  assert.deepEqual([...order].sort(), units.map((u) => u.id).sort());
});

test('several due reviews: new card first, never two reviews back to back', () => {
  const s = { mistakes: Object.fromEntries(units[1].cards.slice(0, 4).map((c) => [c.id, { step: 0, due: '2026-01-01' }])) };
  const q = buildQueue(units, s, '2026-01-02');
  assert.ok(!q[0].review && q[1].review, 'opens on something new, then one practice card');
  assert.ok(q.every((c, i) => !(c.review && q[i + 1]?.review)), 'no two reviews in a row');
  const u3 = units.find((u) => u.id === 'u3'), home = u3.cards.find((c) => c.type === 'home');
  const seen = Object.fromEntries(u3.cards.filter((c) => c !== home).map((c) => [c.id, true]));
  const day2 = buildQueue([u3, units[0]], { seen }, '2026-01-02');
  assert.notEqual(day2[0].type, 'home', 'never opens on a homework card');
  assert.ok(day2.some((c) => c.id === home.id), 'the homework card is still in the feed');
});


test('practice counts only due mistakes for the supplied cards until they are re-answered', () => {
  const day = '2026-12-17';
  const state = { mistakes: {
    due: { due: day, step: 0 },
    overdue: { due: addDays(day, -1), step: 2 },
    future: { due: addDays(day, 1), step: 0 },
    missing: { due: day, step: 0 },
  } };
  const cards = ['due', 'overdue', 'future', 'clean'];
  assert.deepEqual(dueMistakeIds(cards, state, day), ['due', 'overdue']);
  const correct = recordAnswer(state, 'due', true, day);
  const wrong = recordAnswer(correct, 'overdue', false, day);
  assert.deepEqual(dueMistakeIds(cards, wrong, day), []);
  assert.deepEqual(dueMistakeIds(cards, {}, day), []);
});

test('resume opens the exact viewed card and continues its unit before returning to earlier cards', () => {
  const day = '2026-12-17';
  const maskIndex = units.findIndex((u) => u.id === 'u5');
  const [, anchor] = units[maskIndex].cards;
  const state = { resume: { id: anchor.id }, shown: { [anchor.id]: true }, seen: { [anchor.id]: true } };
  const queue = resumeQueue(units, state, day);
  assert.equal(queue[0].id, anchor.id);
  assert.equal(queue.filter((c) => c.id === anchor.id).length, 1);
  assert.ok(queue[1].id.startsWith('u5-'));
  assert.ok(queue.findIndex((c) => c.id.startsWith('u6-')) < queue.findIndex((c) => c.id.startsWith('u4-')));
  assert.ok(noTriple(queue));
});

test('resume keeps an early review and safely ignores an obsolete card ID', () => {
  const day = '2026-12-17';
  const id = units[0].cards[0].id;
  const state = { mistakes: { [id]: { due: addDays(day, 1), step: 0 } } };
  const queue = resumeQueue(units, { ...state, resume: { id, review: true } }, day);
  assert.equal(queue[0].id, id);
  assert.equal(queue[0].review, true);
  assert.deepEqual(resumeQueue(units, { ...state, resume: { id: 'removed' } }, day), buildQueue(units, state, day));
});

test('advanced only: the feed holds just the advanced units; otherwise they come after the weak ones', () => {
  const none = scoreSkillCheck(questions, {});
  assert.deepEqual(feedUnits(units, none, true).map((u) => u.id), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10']);
  assert.equal(feedUnits(units, none).length, units.length);
  // A beginner card left half way must not leak into the advanced feed.
  const q = resumeQueue(feedUnits(units, none, true), { resume: { id: 'u2-03' }, mistakes: { 'u1-03': { step: 0, due: '2026-01-01' } } }, '2026-12-29');
  assert.ok(q.length && q.every((c) => c.id.startsWith('a')));
});

test('units never show the same card type 3 times in a row', () => {
  for (const u of units) assert.ok(noTriple(u.cards), u.id);
});
