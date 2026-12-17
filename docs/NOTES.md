# FuseFeed working notes

Read this first when picking the project up on another machine or session.

## Rules that never change
- Progress lives in localStorage key `fusefeed.v1`. Keep every field readable; new fields are optional with safe defaults. Test: "an old Phase 1 save loads with nothing lost".
- Bump `VERSION` in `sw.js` on every release, and add new lesson files to its precache list.
- Every Resolve fact (node name, menu path, shortcut) is checked against the DaVinci Resolve 20 Reference Manual and recorded in that unit's `sources`. If it can't be verified, leave it out. Never guess a shortcut.
- Original wording only. In-app previews are labelled "Simplified preview, not real Fusion".
- Max 40 words per card (`node tools/check-words.js`), never the same card type 3 times in a row, tap targets ≥44px, no sideways scroll at 390x844, respect reduced motion, no sound.
- No accounts, analytics, ads, social, AI chatbot, or new dependencies.

## Checks before every commit
- `node --test tests/*.test.js`
- `node tools/check-words.js`
- `python3 -m http.server 8080` then `node tools/smoke.cjs`

## Status (2026-12-17)
- Units: Resolve basics (u0, only shown if the skill check finds gaps) plus units 1–11. 159 cards.
- Tester ratings (Beginner / Easily bored / Designer):
  R1 6.8/6.4/6.4, R2 7.0/6.8/6.8, R3 7.0/5.5/6.5, R4 7.5/6.0/7.0, R5 7.5/6.0/6.5. 8.5 not reached.
- Open complaints from round 5:
  - Concept and spot cards leave dead space; some quizzes have no picture.
  - Unit-done "to practise" count disagrees with Progress.
  - The intro and the skill check feel long; daily reward is weak.
  - Feed repeats skill-check questions (u1-13, u2-03).
  - Try-it-at-home steps need to say which node goes on which viewer.
- GitHub Pages is not enabled; turn it on in repo Settings → Pages.

## Research
See `research-similar-apps.md` (retention, HUD and tech ideas from similar apps).
