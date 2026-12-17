// Records a first-run playthrough at 390x844 as numbered screenshots plus steps.md, for testers who
// can't drive a browser themselves. Needs the server on :8080. Run: node tools/playthrough.cjs <outDir>
const { chromium } = require('playwright');
const fs = require('fs');
const URL_ = process.env.URL || 'http://localhost:8080/';
const out = process.argv[2] || 'playthrough';
const lessons = (f) => JSON.parse(fs.readFileSync(__dirname + '/../lessons/' + f));
const cards = Object.fromEntries(lessons('units.json').units.flatMap((f) => lessons(f).cards.map((c) => [c.id, c])));
const qs = lessons('skillcheck.json').questions;
fs.mkdirSync(out, { recursive: true });
const log = [];
let n = 0;
const errors = [];

async function shot(page, what) {
  const f = `${String(++n).padStart(3, '0')}.png`;
  await page.screenshot({ path: `${out}/${f}` });
  log.push(`${f} — ${what}`);
}

async function newPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();
  let { ctx, page } = await newPage(browser);
  await page.goto(URL_);
  await page.waitForTimeout(500);
  await shot(page, 'first open (intro)');
  await page.waitForTimeout(400);
  await shot(page, 'intro 400ms later (motion)');
  await page.locator('.intro #next').tap();
  await page.waitForTimeout(400);
  // Skill check: right on the first half, "Not sure" after, like someone who knows a little.
  for (const [i, q] of qs.entries()) {
    await shot(page, `skill check question ${i + 1}/${qs.length}`);
    const k = i < qs.length / 2 ? q.answer : 'unsure';
    await page.locator(`.check [data-k="${k}"]`).tap();
    await page.waitForTimeout(200);
    if (i < 3) await shot(page, `skill check ${i + 1}: tapped ${k === 'unsure' ? '"Not sure"' : 'the right answer'}`);
    await page.waitForTimeout(600);
  }
  await shot(page, 'skill check result');
  await page.locator('#go').tap();
  await page.waitForTimeout(600);

  let answered = 0;
  for (let i = 0; i < 32; i++) {
    const card = page.locator('.feed > .card').nth(i);
    if (!(await card.count())) break;
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    const id = await card.getAttribute('data-id');
    const c = id && cards[id];
    await shot(page, `feed card ${i + 1}: ${id || 'non-lesson card'}${c ? ` (${c.type})` : ''}`);
    if (!c) continue;
    const sel = `.card[data-qi="${await card.getAttribute('data-qi')}"]`;
    const wrong = c.type !== 'concept' && c.type !== 'home' && ++answered % 4 === 0;
    let act = 'read it';
    try {
      if (c.type === 'quiz') {
        await page.locator(`${sel} .choices [data-k="${wrong ? (c.answer + 1) % c.choices.length : c.answer}"]`).tap();
        act = wrong ? 'picked a wrong answer' : 'picked the right answer';
      } else if (c.type === 'puzzle') {
        const ns = wrong ? [...c.answer].reverse() : c.answer;
        for (const x of ns) await page.locator(`${sel} .pool [data-n="${x}"]`).tap();
        act = wrong ? 'placed nodes in the wrong order' : 'placed the nodes correctly';
      } else if (c.type === 'tweak') {
        await page.locator(`${sel} input`).evaluate(async (el, wrong) => {
          for (let v = +el.min; v <= +el.max + 1e-9; v += +el.step) {
            el.value = v; el.dispatchEvent(new Event('input'));
            await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
            if (!wrong && el.closest('.card').querySelector('.match.near')) return;
          }
        }, wrong);
        await page.locator(`${sel} .check`).tap();
        act = wrong ? 'checked with the slider far off' : 'matched the slider and checked';
      } else if (c.type === 'spot') {
        const hits = await page.locator(`${sel} [data-hit]`).evaluateAll((els) => els.map((e) => e.dataset.hit));
        const right = String([c.answer].flat()[0]);
        const pick = wrong ? hits.find((h) => h !== right) || right : right;
        await page.locator(`${sel} [data-hit="${pick}"]`).first().tap({ force: true });
        act = pick === right ? 'tapped the mistake' : 'tapped the wrong part';
      } else if (c.type === 'home') {
        await page.locator(`${sel} .save`).tap();
        act = 'saved it for later';
      }
    } catch (e) { act = `tried to interact but failed: ${e.message.split('\n')[0]}`; }
    await page.waitForTimeout(250);
    if (c.type !== 'concept') await shot(page, `  → ${act}`);
    if (c.type !== 'concept' && i < 8) { await page.waitForTimeout(450); await shot(page, '  → 450ms later (motion)'); }
  }
  await page.locator('[data-tab="progress"]').tap();
  await page.waitForTimeout(500);
  await shot(page, 'Progress tab');
  await page.evaluate(() => document.scrollingElement.scrollTo(0, 99999));
  await page.waitForTimeout(300);
  await shot(page, 'Progress tab scrolled down');
  await page.reload();
  await page.waitForTimeout(700);
  await shot(page, 'reopened the app later the same day');
  await ctx.close();

  ({ ctx, page } = await newPage(browser));
  await page.goto(URL_);
  await page.waitForTimeout(500);
  await page.locator('.intro #skip').tap();
  await page.waitForTimeout(600);
  await shot(page, 'fresh start: tapped "Skip test" on the intro');
  await ctx.close();
  await browser.close();
  fs.writeFileSync(`${out}/steps.md`, `# Playthrough (390x844, touch)\n\n${log.join('\n')}\n\nConsole errors: ${errors.length ? errors.join(' | ') : 'none'}\n`);
  console.log(`${n} screenshots, ${errors.length} console errors -> ${out}`);
})();
