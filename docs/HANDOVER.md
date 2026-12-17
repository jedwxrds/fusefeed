# FuseFeed handover

Read this first in any new session. **Update it before every push** (see CLAUDE.md).

Last updated: 2026-12-17, by the push-to-main commit. Branch `main`, remote `jedwxrds/fusefeed` (private).

## What it is
A phone-first offline PWA that teaches DaVinci Resolve Fusion with swipeable cards. Plain HTML/CSS/JS, lessons in JSON, no build step, no dependencies. 6 card types: concept, node puzzle, tweak slider, spot the mistake, quick quiz, try it at home. Skill check (10 questions, each with "Not sure") picks the starting unit. Resolve basics (u0) shows only if the check finds gaps.

## Rules that never change
- **Progress must survive.** localStorage key `fusefeed.v1`. Keep every field readable: skill, seen, mistakes, right, streak, saved, homeDone, checkedOn. Optional fields added since: shown, introDone, greeted, daily, streak.rest, streak.used. New fields must be optional with safe defaults. The test "an old Phase 1 save loads with nothing lost" must keep passing.
- **Bump `VERSION` in `sw.js`** on every release, and add any new lesson file to its precache list. Otherwise phones keep the old copy.
- **Accuracy.** Every node name, menu path, shortcut or default value is checked against the DaVinci Resolve 20 Reference Manual and recorded in that unit's `sources` with line numbers. Can't verify it? Leave it out. Never guess a shortcut.
- Original wording only, never copied from the manual or courses. In-app previews say "Simplified preview, not real Fusion".
- Max 40 words per card. Never the same card type 3 times in a row. Tap targets ≥44px. No sideways scroll at 390x844. Puzzle and slider drags never trigger a swipe. Respect reduced motion. No sound.
- No accounts, analytics, ads, social features, AI chatbot, or new dependencies.
- Ask the owner before adding a dependency, deleting files you didn't create, or publishing online. If the same fix fails 3 times, stop and report.
- Subagents run on Sonnet (Opus used too much quota).

## Getting the manual (not in git: large, and Blackmagic's copyright)
```
mkdir -p manual && cd manual
curl -LO https://documents.blackmagicdesign.com/UserManuals/DaVinci_Resolve_20_Reference_Manual.pdf
mv DaVinci_Resolve_20_Reference_Manual.pdf r20.pdf && pdftotext r20.pdf r20.txt
```
Line numbers in the units' `sources` refer to this `r20.txt` (plain `pdftotext`, no flags).

## Checks (run all before every commit)
```
node --test tests/*.test.js      # 14 tests, incl. old-save migration
node tools/check-words.js        # 40-word limit
python3 -m http.server 8080 &    # then:
node tools/smoke.cjs             # 31 browser checks at 390x844
node tools/tour.cjs tour-shots   # opens all 159 cards, reports overflow and console errors
```
Last run: 14/14 tests pass. Longest card 39 words. Smoke 31/31. Tour: 0 console errors; u2-11's picture overflows by 7px.

## Files
- `lessons/units.json`: order of units. `lessons/uN-*.json`: one unit each. `lessons/skillcheck.json`: the skill check.
- `logic.js`: scoring, feed order, reviews, streak (no DOM; tested in `tests/logic.test.js`).
- `app.js`, `style.css`, `index.html`: the app. `sw.js`: offline cache.
- `docs/unit-format.md`: the brief for writing a new unit (format plus accuracy rules).
- `docs/tester-prompts.md`: the three tester persona prompts (Beginner, Easily bored, Designer).
- `docs/research-similar-apps.md`: research on similar apps (retention, HUD, tech).

## Status
- Course: u0 basics plus units 1–11, 159 cards. All units have manual sources.
- Tester ratings (Beginner / Easily bored / Designer), target 8.5 for all three in one round:
  R1 6.8/6.4/6.4 · R2 7.0/6.8/6.8 · R3 7.0/5.5/6.5 · R4 7.5/6.0/7.0 · R5 7.5/6.0/6.5. Not reached.
- GitHub Pages: on, the repo is public. Live at https://jedwxrds.github.io/fusefeed/, built from `main`, so a change shows there only after it is merged. Repo description can't be edited from a cloud session (proxy blocks settings writes); the owner sets it under About.

## To do, in order (with suggested approach)
1. **"To practise" counts disagree** (Beginner's #3). The unit-done card and Progress count differently.
   - Use one helper in `logic.js` (due mistakes not yet re-answered) for both screens, and add a test.
2. **Feed repeats the skill check** (Beginner's #2). u1-13 and u2-03 ask the skill check's questions again.
   - Rewrite those two cards with a new angle, verified in the manual.
   - Or skip a quiz whose answer the user got right in the skill check.
3. **Boredom: long intro and skill check, weak reward** (Easily bored, stuck at 6.0).
   - Cut the intro to 1 screen.
   - Let "Skip test" start at unit 1.
   - Make the daily goal end with a short celebration card, with a reduced-motion fallback.
   - Use ideas from `docs/research-similar-apps.md` top 10.
4. **Slider polish** (Designer's #3).
   - Make the track thicker and the thumb bigger.
   - Label the match meter.
   - Keep the panel height after a check, so there is no jump.
5. **Try-it-at-home steps** (Beginner's #7). Say "open the Fusion page" and which node goes on viewer 1 and viewer 2. Verify the viewer keys in the manual.
6. **Small fixes.**
   - u2-11 overflows by 7px.
   - Use one alignment for all buttons (Skip intro and Next).
   - The unit-done "7/8" number is a thin weight.
   - Quiz buttons change height when answers wrap.
   - Left over from dead space: wide 3-node rows (u8-03, concept `flow` chains) are width-limited and small. Try wrapping long rows onto two lines in the data, or less frame padding in `graphSVG`.
7. **Stand-in visuals.** The u8/u9 sliders use Center X; the u10/u11 sliders use Size/Blur. Draw a tracker box, a particle spread, and so on.
8. **Concept-heavy units.** u8 has 8 concept cards and u9 has 7. Turn 2–3 of each into puzzles or spot cards.
9. **Tester round 6.** Run all three from `docs/tester-prompts.md` (Sonnet). Fix the top 3 from each, then repeat until all three rate 8.5+.

## Handover log (newest first)
- 2026-12-17 · Owner asked for pushes straight to `main` (rule added to CLAUDE.md). Dead-space fix and README link now on `main`, so they are live (PR #1 closes as merged).
- 2026-12-17 · README links the live site; handover notes Pages is on and serves `main`.
- 2026-12-17 · To-do #1 dead space: quizzes without a picture borrow a topic picture by unit (`TOPIC_ANIM` in app.js), link-less spot cards (u0-05, u3-12, u7-12, u9-12) draw inside a labelled panel (`graph.panel`), spot visuals are centred. sw.js v8.
- 2026-12-17 · Phase 2 (units 4–11) and round 5 fixes pushed (04e1011). Added this handover, CLAUDE.md, tour tool, tester prompts, unit-format brief.
