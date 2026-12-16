// Fails if any card has more than 40 words of teaching text. Run: node tools/check-words.js
import { readFileSync } from 'node:fs';
import { wordCount } from '../logic.js';

const dir = new URL('../lessons/', import.meta.url);
const { units } = JSON.parse(readFileSync(new URL('units.json', dir)));
let bad = 0, n = 0, max = 0;
for (const f of units) {
  for (const c of JSON.parse(readFileSync(new URL(f, dir))).cards) {
    const w = wordCount(c);
    n++; max = Math.max(max, w);
    if (w > 40) { bad++; console.log(`TOO LONG ${c.id}: ${w} words`); }
  }
}
for (const q of JSON.parse(readFileSync(new URL('skillcheck.json', dir))).questions) {
  const w = wordCount(q);
  if (w > 40) { bad++; console.log(`TOO LONG ${q.id}: ${w} words`); }
}
console.log(`${n} cards checked, longest ${max} words, ${bad} over 40.`);
process.exit(bad ? 1 : 0);
