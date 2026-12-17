# FuseFeed handover

Read this first in any new session. **Update it before every push** (see CLAUDE.md).

Last updated: 2026-12-17, by the round 7 fixes push (end of the 2026-12-17 session). Branch `main`, remote `jedwxrds/fusefeed` (private).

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
- Subagents: workers and 3 testers run on GPT 6.2 Sol via the Codex CLI (`codex login --device-auth`, sandboxed: `-s workspace-write` for workers, `-s read-only` for testers; no network inside, so no browser). One Designer tester runs live on Sonnet. The lead (Opus) plans, reviews and runs checks.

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
Last run: 17/17 tests pass. Longest card 40 words. Smoke 31/31. Tour: 0 console errors; u3-09 and u7-06 (ease-curve tweak) overflow, see to-do 1.
`node tools/playthrough.cjs <dir>` records a scripted first run (screenshots + steps.md) for testers that can't drive a browser (GPT testers in Codex's sandbox).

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
  R6 (new setup): GPT 6.2 Sol Beginner 6.4 / Easily bored 5.9 / Designer 6.3 (judging a recorded playthrough), Sonnet Designer 6.8 (live). Target: all four 8.5+, cap round 8.
- GitHub Pages: on, the repo is public. Live at https://jedwxrds.github.io/fusefeed/, built from `main`, so a change shows there only after it is merged. Repo description can't be edited from a cloud session (proxy blocks settings writes); the owner sets it under About.

## To do, in order (with suggested approach)
1. **Ease-curve tweak overflows** (u3-09, u7-06): the dot under each curve hangs below the graph and overlaps the slider panel; the card also has a big empty gap above "Check match". Fix the ease preview's sizing in app.js/style.css; rerun `node tools/tour.cjs`.
2. **Round 8 (last of the 3-round cap).** Round 7 complaints (`.testers/r7/reports.md`, not in git) were handed to the Codex workers: hook-first punch-in card before the skill check, no jumps and no dead gaps, daily counter capped at 10/10, no repeats in a session, celebration moments, distinct glow/tracking/particle previews. Record a playthrough (`node tools/playthrough.cjs .testers/r8/play`, plus tour shots in `.testers/r8/tour`), run the 3 GPT testers and the Sonnet Designer, fix their top complaints, push.
   - Setup in a new session: `npm i -g @openai/codex`, then `codex login --device-auth` (device code sign-in is on in the owner's ChatGPT security settings). Run Codex with `< /dev/null` or it waits for input forever.
3. **Easily bored stays lowest** (5.8–6.0 every round). Their ask: make and replay an effect in the first 10 seconds, consecutive cards building on one short edit, and a session-end replay plus a teaser of the next effect.

## Handover log (newest first)
- 2026-12-17 · Round 7 fixes (Codex workers): hook-first changes, tighter layouts, capped daily counter, celebrations, new topic previews, lesson continuity; general fix for visual overflow (18 cards → 2 left). sw.js v11. Session ended before round 8.
- 2026-12-17 · Round 6 fixes: no layout jump on answers, rebuilt puzzle layout, toasts below the header, feed resumes at the last viewed card (`state.resume`, optional), swiped concept cards count as seen, stopping-point and Progress cleanup, lesson hooks. Smoke checks the new resume. sw.js v10.
- 2026-12-17 · Round 6 part 1: Codex workers (GPT 6.2 Sol) cleared the old to-do list (one-screen intro, Skip test → unit 1, daily-goal celebration, shared practise count + test, tracker/particle previews, u1-13/u2-03 rewritten, at-home viewer steps, u8/u9 puzzles) and restyled the app. Added tools/playthrough.cjs; smoke test taps the new intro. sw.js v9.
- 2026-12-17 · Owner asked for pushes straight to `main` (rule added to CLAUDE.md). Dead-space fix and README link now on `main`, so they are live (PR #1 closes as merged).
- 2026-12-17 · README links the live site; handover notes Pages is on and serves `main`.
- 2026-12-17 · To-do #1 dead space: quizzes without a picture borrow a topic picture by unit (`TOPIC_ANIM` in app.js), link-less spot cards (u0-05, u3-12, u7-12, u9-12) draw inside a labelled panel (`graph.panel`), spot visuals are centred. sw.js v8.
- 2026-12-17 · Phase 2 (units 4–11) and round 5 fixes pushed (04e1011). Added this handover, CLAUDE.md, tour tool, tester prompts, unit-format brief.
