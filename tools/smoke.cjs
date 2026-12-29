// Browser check at 390x844 with touch. Needs a server: python3 -m http.server 8080. Run: node tools/smoke.cjs [shotsDir]
const { chromium } = require('playwright');
const fs = require('fs');
const URL_ = process.env.URL || 'http://localhost:8080/';
const shots = process.argv[2];
const lessons = (f) => JSON.parse(fs.readFileSync(__dirname + '/../lessons/' + f));
const cards = Object.fromEntries(lessons('units.json').units.flatMap((f) => lessons(f).cards.map((c) => [c.id, c])));
const qs = lessons('skillcheck.json').questions;
const errors = [];
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; };

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page };
}

async function touchDrag(page, sel, dx, dy) {
  const box = await page.locator(sel).boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const send = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
  // Start inside the element (touch-action is decided by where the finger lands), then drag.
  const sx = dx ? box.x + 10 : x;
  await send('touchStart', sx, y);
  for (let i = 1; i <= 10; i++) await send('touchMove', sx + (dx * i) / 10, y + (dy * i) / 10);
  await send('touchEnd');
  await page.waitForTimeout(600);
}

async function skillCheck(page, pick) {
  await page.waitForSelector('#next, .check [data-k]');
  if (await page.locator('.intro #next').count()) { await page.locator('.intro #next').tap(); await page.waitForTimeout(300); }
  for (const q of qs) {
    const k = pick(q);
    await page.locator(`.check [data-k="${k}"]`).tap();
    await page.waitForTimeout(760); // the app shows right/wrong briefly before moving on
  }
  return page.locator('.check h2').innerText();
}

(async () => {
  const browser = await chromium.launch();

  // 1. Beginner vs advanced starting points
  let { ctx, page } = await newPage(browser);
  await page.goto(URL_);
  const begin = await skillCheck(page, () => 'unsure');
  await ctx.close();
  ({ ctx, page } = await newPage(browser));
  await page.goto(URL_);
  const adv = await skillCheck(page, (q) => q.answer);
  check(begin !== adv, `different starts: beginner "${begin}" vs advanced "${adv}"`);
  await ctx.close();

  // 2. Play every card type by touch (beginner path covers all types)
  ({ ctx, page } = await newPage(browser));
  await page.goto(URL_);
  await skillCheck(page, () => 'unsure');
  await page.locator('#go').tap();
  const seenTypes = new Set();
  let wrongDone = false, sideways = 0;
  for (let i = 0; i < 24; i++) {
    const card = page.locator('.feed > .card').nth(i);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const id = await card.getAttribute('data-id');
    const width = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.card')].map((c) => c.scrollWidth)));
    if (width > 390) sideways++;
    if (!id) continue; // stop card
    const c = cards[id];
    const type = c.type;
    if (shots && !seenTypes.has(type)) await page.screenshot({ path: `${shots}/card-${type}.png` });
    seenTypes.add(type);
    const sel = `.card[data-qi="${await card.getAttribute('data-qi')}"]`;
    if (type === 'quiz') {
      const k = !wrongDone ? (c.answer + 1) % c.choices.length : c.answer;
      if (!wrongDone) wrongDone = id;
      await page.locator(`${sel} .choices [data-k="${k}"]`).tap();
    } else if (type === 'puzzle') {
      const before = await page.$eval('#feed', (f) => f.scrollTop);
      await touchDrag(page, `${sel} .pool`, 0, -300);
      check(before === await page.$eval('#feed', (f) => f.scrollTop), `${id}: swipe on puzzle does not change card`);
      for (const n of c.answer) await page.locator(`${sel} .pool [data-n="${n}"]`).tap();
    } else if (type === 'tweak') {
      const before = await page.$eval('#feed', (f) => f.scrollTop);
      const v0 = await page.locator(`${sel} input`).inputValue();
      await touchDrag(page, `${sel} .slider input`, 0, -250); // vertical swipe on the slider
      const mid = await page.$eval('#feed', (f) => f.scrollTop);
      await touchDrag(page, `${sel} .slider input`, 200, 0); // horizontal drag
      const v1 = await page.locator(`${sel} input`).inputValue();
      check(before === mid && before === await page.$eval('#feed', (f) => f.scrollTop) && v0 !== v1, `${id}: slider drag moves slider (${v0}→${v1}), not the feed`);
      // Practice rounds pick a fresh target, so find it by the closeness meter instead of the JSON value.
      await page.locator(`${sel} input`).evaluate(async (el) => {
        for (let v = +el.min; v <= +el.max + 1e-9; v += +el.step) {
          el.value = v; el.dispatchEvent(new Event('input'));
          await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
          if (el.closest('.card').querySelector('.match.near')) return;
        }
      });
      await page.locator(`${sel} .check`).tap();
    } else if (type === 'spot') {
      await page.locator(`${sel} [data-hit="${[c.answer].flat()[0]}"]`).tap({ force: true });
    } else if (type === 'home') {
      await page.locator(`${sel} .save`).tap();
    }
    if (type !== 'concept' && type !== 'home') {
      const fb = await page.locator(`${sel} .fb`).last().innerText().catch(() => '');
      check(fb.length > 10, `${id} (${type}) gives feedback: ${fb.slice(0, 50)}`);
    }
  }
  check(await page.locator('.card .where').first().innerText().then((t) => /\d+\/\d+/.test(t)), 'cards show unit progress');
  check(seenTypes.size === 6, `all 6 card types played: ${[...seenTypes].join(', ')}`);
  check(sideways === 0, 'no sideways scrolling at 390px');
  const again = await page.locator(`.card[data-id="${wrongDone}"] .again`).count();
  check(again === 1, `wrong answer (${wrongDone}) came back later in the feed`);
  check(await page.locator('.card.t-stop').count() >= 1, 'Nice stopping point card shown after 10 cards');

  // 3. Progress survives reload
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fusefeed.v1')));
  await page.reload();
  await page.waitForSelector('.feed .card');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('fusefeed.v1')));
  check(Object.keys(after.seen).length >= Object.keys(saved.seen).length && after.saved.length > 0, `progress kept after reload (${Object.keys(after.seen).length} cards seen, ${after.saved.length} saved)`);
  const firstId = await page.locator('.feed > .card').first().getAttribute('data-id');
  check(saved.resume ? firstId === saved.resume.id : (!saved.seen[firstId] || saved.mistakes[firstId]), `feed resumes where you left off (${firstId})`);
  await page.locator('[data-tab="progress"]').tap();
  if (shots) await page.screenshot({ path: `${shots}/progress.png`, fullPage: true });
  check(await page.locator('.homelist > li').count() > 0, 'saved Try it at home list shows in Progress');

  // 4. Offline
  await page.evaluate(() => navigator.serviceWorker.ready);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('.feed .card', { timeout: 5000 }).catch(() => {});
  check(await page.locator('.feed .card').count() > 0, 'loads and shows cards with network off');
  await ctx.setOffline(false);
  await ctx.close();

  // 5. Reduced motion
  ({ ctx, page } = await newPage(browser, { reducedMotion: 'reduce' }));
  await page.goto(URL_);
  await skillCheck(page, () => 'unsure');
  await page.locator('#go').tap();
  const anim = await page.$eval('.pages span', (e) => getComputedStyle(e).animationName);
  check(anim === 'none', 'reduced motion stops animations');
  if (shots) await page.screenshot({ path: `${shots}/card-concept-first.png` });
  await ctx.close();

  // 6. Skip to advanced: from the intro, and back and forth from Progress with progress kept
  ({ ctx, page } = await newPage(browser));
  await page.goto(URL_);
  await page.locator('#advanced').tap();
  const first = () => page.locator('.feed > .card').first().getAttribute('data-id');
  await page.waitForSelector('.feed .card');
  check(await first() === 'a1-01', `Skip to advanced opens ${await first()}`);
  const loaded = () => page.evaluate(() => JSON.parse(localStorage.getItem('fusefeed.v1')));
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('fusefeed.v1')); s.streak = { last: '2026-01-01', count: 5 }; s.saved = ['u1-14']; localStorage.setItem('fusefeed.v1', JSON.stringify(s)); });
  await page.reload();
  await page.waitForSelector('.feed .card');
  await page.locator('[data-tab="progress"]').tap();
  if (shots) await page.screenshot({ path: `${shots}/progress-advanced.png` });
  await page.locator('#advanced').tap();
  await page.waitForSelector('.feed .card');
  const back = await first(), kept = await loaded();
  check(back.startsWith('u1') && !kept.advanced && kept.saved.includes('u1-14') && kept.streak, `Back to the full path opens ${back}, saved cards and streak kept`);
  await page.locator('[data-tab="progress"]').tap();
  await page.locator('#advanced').tap();
  await page.waitForSelector('.feed .card');
  check((await first()).startsWith('a1') && (await loaded()).advanced, 'Progress button skips to advanced again');
  await ctx.close();

  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
})();
