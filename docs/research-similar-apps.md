# FuseFeed research report (4 areas)

Method: about 40 sources searched or fetched on 2026-12-17. Claims carry the URL next to them. "[uncertain]" = secondary source, unverified, or my inference. Sites that blocked fetch (HTTP 403): medium.com (Quizlet post), support.mimo.org. Everything below is a pattern or idea, never a suggestion to copy a name, mascot, art or look.

Rule key for "For FuseFeed": ALLOWED = fits all hard rules. NOT ALLOWED = breaks a rule, listed only so nobody adds it.

Product coverage honesty notes:
- Sololearn: no teardown or engineering write-up found (search only returned Duolingo material and a forum thread). No Sololearn-specific lesson is claimed.
- Elevate / Imprint: store listings only; neither publicly documents a spaced-repetition schedule (https://apps.apple.com/us/app/id875063456 , https://apps.apple.com/app/id1482780647). Only the product claims below are sourced.
- Video/motion/compositing training reviewed: Blackmagic official training page, School of Motion, Lowepost, plus Moviola/FMC/Udemy listings.

---------------------------------------------------------------
## 1. HUD / UI

**H1. Separate "streak" from "daily goal"; make the streak need only one small action.**
Duolingo A/B tested splitting them: +3.3% relative Day-14 retention, +1% daily actives, +19% more new learners holding a streak, and learners with a 7-day streak were 2.4x likelier to return next day. Trade-off: fewer hit the bigger goal, more built the habit. https://blog.duolingo.com/improving-the-streak
For FuseFeed: Streak counts a day if the user finishes 1 card (maybe 3 for the skill check day); the 10-card daily goal is a separate ring that never breaks the streak. ALLOWED.

**H2. Early streak growth feels big; celebrate days 2-7 most.**
Duolingo: 2 to 3 days is +50%, 200 to 201 is +0.5%. Showing the streak-extension animation (incl. milestone animations) raised the chance a new learner was active 7 days later by +1.7%. https://blog.duolingo.com/how-duolingo-streak-builds-habit
For FuseFeed: a short (under 1.2 s) streak-extend flourish on first card of the day, bigger one at day 3, 7, 14, 30, 100. Animate transform/opacity only, skip under prefers-reduced-motion (swap to a static badge + text). ALLOWED.

**H3. Milestone art must read across cultures and scale to many milestones.**
Duolingo dropped a flame idea as not universal/scalable, used a character "power-up" transformation and tuned timing and rhythm over several rough passes. https://blog.duolingo.com/streak-milestone-design-animation
For FuseFeed: one reusable milestone template (a node graph that "lights up" node by node, fitting the Fusion theme), only the number and colour change. ALLOWED. Its share-card feature = NOT ALLOWED (social).

**H4. Mastery levels beat a bare percentage.**
Khan Academy: Attempted, Familiar, Proficient, Mastered; only Proficient/Mastered count toward course mastery; Mastered can drop to Familiar after a score under 70%. Khan's team argues stopping at "familiar" captures shallow learning. https://support.khanacademy.org/hc/tr/articles/5548760867853 (promotion thresholds vary by era; treat numbers as indicative)
For FuseFeed: per-topic 4-step pip (seen, familiar, solid, mastered) derived from the 1/3/7-day review passes: "mastered" = right on the 7-day review. Show a pip next to each topic, not a percent. ALLOWED.

**H5. Wrong answers should be explored, not just corrected.**
Brilliant's onboarding teardown: wrong answers lead to explanations with interactive elements, so users work through the solution. https://screensdesign.com/showcase/brilliant-learn-by-doing (third-party teardown). ustwo's Brilliant case: encouragement appears when learners struggle; celebrations on correct answers; "play" used to reduce anxiety; no measured outcomes published. https://ustwo.com/work/brilliant
For FuseFeed: on a wrong answer show a 1-line "why" (inside the 40-word cap) and let the user retry the same node puzzle once with the wrong node highlighted; copy is encouraging, no red screen shake. ALLOWED.

**H6. Placement quiz = real problems, short, adaptive; paywall-free.**
Duolingo's placement test is adaptive (uses question difficulty and right/wrong to decide what to unlock), about 5 minutes. https://venturebeat.com/2020/08/18/how-duolingo-uses-ai-in-every-part-of-its-app/ and https://blog.duolingo.com/partial-credit-improvements-to-duolingos-placement-test/ . Brilliant uses actual problems to gauge level in a 12-step onboarding (screensdesign link above). Quizlet's Learn starts with a quick review to find the starting point (campustechnology 2017: https://campustechnology.com/Articles/2017/03/09/Quizlet-Debuts-Study-Feature-That-Helps-Students-Study-Efficiently.aspx).
For FuseFeed: skill check of ~6 cards with 2 difficulty tiers, step up on right, step down on wrong, then drop the user into the feed at that tier with a "skip, start from zero" link. Keep it a feed card style, no account step. ALLOWED.

**H7. Flexible-goal framing; "commit" wording.**
Duolingo reports "continue" to "commit to my goal" button copy raised retention; letting users pick streak commitment gave ownership (Lenny's summary, interview takeaways only: https://www.lennysnewsletter.com/p/duolingo-streaks). Mobbin claims about 10,000 more daily opens from the copy change [uncertain, secondary]: https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs
For FuseFeed: onboarding asks "How many cards a day? 5 / 10 / 15" with a "Lock it in" button, stored locally. ALLOWED.

**H8. Progress visuals: rings, grids, contribution-style graphs.**
Smashing recommends grids/rings/graphs, GitHub contribution graph as the example. https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/
For FuseFeed: a 7-day dot row (7 small circles, each 44px tap target when interactive) on the home header; goal as a ring that fills per card. ALLOWED.

**H9. Compositing-training lesson: project files and short, node-by-node lessons.**
Blackmagic's own Fusion training is 4 videos of 58-74 minutes each with downloadable project files plus project-based books and online exams. https://www.blackmagicdesign.com/products/davinciresolve/training . School of Motion sequences courses so each sets up the next and uses real-brief exercises and critique. https://www.schoolofmotion.com/learning-paths/ (search snippet, https://schoolofmotion.com/learning-paths/). Lowepost uses learning paths ending in an online exam and diploma. https://www.lowepost.com/
Gap these leave: nothing in them is a daily 1-minute habit loop or a hands-on node puzzle on a phone. For FuseFeed: each "try it at home" card ships a named mini-task ("Merge a Background onto a Text node, then check the node graph") that maps to a chapter in those official project files, with a link to the chapter name only. ALLOWED. A diploma/credential screen is ALLOWED only if local and non-shareable; skip it.

---------------------------------------------------------------
## 2. Tech

**T1. Vertical feed via CSS scroll-snap, not custom JS physics.**
`scroll-snap-type: y mandatory` on the container, `scroll-snap-align: start` and `scroll-snap-stop: always` on cards, `overscroll-behavior-y: contain`. https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap (MDN example uses 100vh; use 100dvh for mobile address-bar changes, my inference [uncertain]).
For FuseFeed: replace any JS swipe handling with this if not already. Native momentum, accessibility and keyboard scrolling come free. ALLOWED.

**T2. Drag interactions (sliders, node-order) via Pointer Events.**
Use `touch-action: none` on the draggable (else the browser pans and fires `pointercancel`), `setPointerCapture` on pointerdown, move on `pointermove`, always handle `pointercancel` to unstick drags. https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
For FuseFeed: draggables get `touch-action: none` only on the handle, not the whole card, so vertical swipe still works; slider handle min 44px. Page-level scrolling must keep `pan-y`. ALLOWED.

**T3. Animate only transform and opacity; promote sparingly.**
Only these two avoid layout/paint; `will-change: transform` only on moving elements; each layer costs GPU memory. https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count
For FuseFeed: celebrate/shake/progress-fill all via transform (scaleX for the ring/bar), no width or top animation. ALLOWED.

**T4. Reduced motion handled in CSS and JS.**
CSS: gate decorative animation in a query; JS animations need `matchMedia('(prefers-reduced-motion: reduce)')` plus a change listener; keep essential feedback such as a progress indicator. https://web.dev/articles/prefers-reduced-motion
For FuseFeed: one `const calm = matchMedia(...)` flag consulted by confetti/flourish code; under reduce, show a static check + text instead. This is a hard rule. ALLOWED (required).

**T5. Service worker patterns.**
Precache the app shell on install via `cache.addAll()` with a versioned cache name; delete old caches in `activate`; cache-first for the shell; stale-while-revalidate for non-essential assets; offline fallback page. https://web.dev/articles/offline-cookbook
For FuseFeed: version the cache name with the build, keep `activate` fast (it blocks fetch events), serve card JSON cache-first, and show "new version ready, tap to refresh" instead of auto-reloading mid-card. ALLOWED.

**T6. Protect local progress from eviction.**
Safari deletes script-writable storage (IndexedDB, localStorage, SW caches) after 7 days without interaction for sites in the browser, but home-screen web apps are exempt. https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ . `navigator.storage.persist()` asks the browser to not evict storage except on user action; browser may refuse. https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist
For FuseFeed: call `persist()` after the first completed day; show a one-line "Add to Home Screen to keep your streak safe" hint on iOS Safari; add a local Export/Import progress file button (no server). ALLOWED.

**T7. Spaced-repetition algorithm choices for a tiny offline app.**
- Leitner/fixed ladder (what FuseFeed has: 1/3/7 days). Duolingo's first version used a Leitner-like method; its half-life regression had about half the prediction error (https://blog.duolingo.com/how-we-learn-how-you-learn ; paper https://preview.aclanthology.org/fix_video/P16-1174.pdf) and the abstract reports a 12% daily-engagement gain in a user study (quoted in https://www.mail-archive.com/mnemosyne-proj-users@googlegroups.com/msg09645.html [secondary]). HLR needs millions of traces to train, so it is not usable at FuseFeed scale (my inference).
- SM-2: EF starts 2.5, intervals 1 day, 6 days, then previous x EF; EF' = EF + (0.1 - (5-q)(0.08 + (5-q)0.02)), floor 1.3; quality under 3 restarts intervals; items scoring under 4 repeat same session. https://www.supermemo.com/en/blog/application-of-a-computer-to-improve-the-results-obtained-in-working-with-the-supermemo-method . Anki's variant: failures in learning don't cut ease; four buttons; late reviews feed the next interval. https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm
- FSRS: models Retrievability (recall chance now), Stability (days for R to fall 100% to 90%), Difficulty; schedules the next review when R hits your target retention (70-97% sensible range). https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS . Anki says FSRS typically needs fewer reviews for the same retention. https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm
- Quizlet's data scientist describes reviewing just before forgetting (~80% recall) and a test-date input (Medium post blocked; summarised from search results: https://campustechnology.com/Articles/2017/03/09/Quizlet-Debuts-Study-Feature-That-Helps-Students-Study-Efficiently.aspx).
- Evidence: spaced beats massed, g=0.74, but expanding gaps were not better than equal gaps in one review; more spacing is not always better. https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551 (spacing g=0.74, retrieval g=0.50, high heterogeneity) and 2023 review https://pmc.ncbi.nlm.nih.gov/articles/PMC10409703 (testing effect grows when the retention interval exceeds a day; testing with feedback beats testing alone).
For FuseFeed: keep the 1/3/7 ladder, add one tweak only: a right answer moves up one rung, a wrong answer drops to rung 1 (Anki "Again" style) and the card repeats once later in the same session. Defer SM-2/FSRS: the evidence says expanding schedules are not clearly better, and a 4-state ladder is easy to explain. If an upgrade is wanted later, FSRS-lite (see C2) is the route. ALLOWED.

**T8. Adaptive placement is just a bandit/IRT idea; keep it dumb.**
Duolingo English Test uses IRT-based adaptive testing and Thompson sampling (NeurIPS abstract https://neurips.cc/virtual/2024/107597), far beyond need. For FuseFeed: 2-tier staircase (H6). ALLOWED.

---------------------------------------------------------------
## 3. Code (dependency-free techniques, study only; you write your own)

**C1. SuperMemo SM-2 reference (spec, public).** The algorithm text above is the spec; ~15 lines of JS. https://www.supermemo.com/en/blog/application-of-a-computer-to-improve-the-results-obtained-in-working-with-the-supermemo-method . Licence of the page: not stated [uncertain]; the algorithm itself is written up publicly, implement from the spec.
Technique: card object `{ef, n, interval, due}`; on grade q, if q<3 set n=0, interval=1; else interval = n==0?1 : n==1?6 : round(interval*ef); update ef; `due = today + interval` (date stored as integer day number). For FuseFeed: only if you outgrow the ladder. ALLOWED.

**C2. femto-fsrs: ~100-line zero-dependency FSRS 5 in TypeScript.** https://github.com/RickCarlino/femto-fsrs . Licence MIT. API: `createDeck()` returns `{newCard, gradeCard}`; `gradeCard(card, daysSinceReview, grade)` returns a replacement card whose `I` is the interval (days) for 90% predicted recall; persistence is the caller's job. Technique worth studying: the whole scheduler is a pure function of (card state, elapsed days, grade), so state is just a small JSON in localStorage. For FuseFeed: study the file, port ~100 lines to plain JS if FSRS is wanted. ALLOWED (MIT, keep the notice if ported).

**C3. ts-fsrs: official FSRS TypeScript package.** https://github.com/open-spaced-repetition/ts-fsrs . MIT. Needs Node >=24 and pnpm to build, async scheduler factory; useful as a reference/test oracle only, as it would be a new dependency. Technique: `preview` shows all four possible next intervals before the answer; `review` commits one and returns a review log. For FuseFeed: use as oracle in a dev-only script to sanity-check a ported scheduler; do not ship. ALLOWED as reference, adding it as a dependency = NOT ALLOWED.

**C4. Duolingo half-life-regression repo.** https://github.com/duolingo/halflife-regression . MIT (2016 Duolingo, Inc.). `experiment.py` is pure Python, plus an R evaluation script and a 13M-trace dataset link. Technique in words: recall probability decays as 2^(-elapsed/half-life), and half-life is 2 to the power of a weighted sum of practice-history features (paper: https://preview.aclanthology.org/fix_video/P16-1174.pdf). For FuseFeed: idea only: store per-card `lastSeen` and a `halfLifeDays`, double it on right, halve it on wrong; that is a ~5-line HLR-flavoured ladder. ALLOWED.

**C5. Other small SM-2 JS repos (study only).** sm-2 by cnnrhill (ES6, 5 files, licence not shown on the page [uncertain]) https://github.com/cnnrhill/sm-2 ; supermemo npm lib, MIT, per search snippet https://npmjs.com/package/supermemo ; DolphinSR uses Anki's SM-2 changes including learning/relearning modes https://github.com/yodaiken/dolphinsr [licence not verified]. For FuseFeed: skip (not needed), do not add as dependencies. 

**C6. MDN Pointer Events drag snippet** (about 10 lines core: pointerdown, setPointerCapture, pointermove, pointerup/pointercancel). https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events . MDN example code is CC0/public-domain style per MDN's content licence [uncertain, check MDN's licence note before pasting]. For FuseFeed: reuse structure for slider and node reorder. ALLOWED.

**C7. Rive state-machine idea (concept only).** Duolingo animators build an input-driven state machine and hand a single runtime file to engineers, blending states instead of shipping a clip per reaction. https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life . Rive itself is a runtime dependency = NOT ALLOWED. For FuseFeed: copy the idea in CSS: one `data-state="idle|right|wrong|win"` attribute on the card driving transitions, instead of many bespoke animation classes. ALLOWED (idea only).

---------------------------------------------------------------
## 4. Retention

**R1. Retention is fragile in week one; target the first 7 days.** Duolingo: "retention is most fragile in the first seven days" (https://www.lennysnewsletter.com/p/duolingo-streaks, episode summary); 7-day streak learners are 3.6x likelier to complete the course (https://blog.duolingo.com/how-duolingo-streak-builds-habit). Caveat: correlation, not shown causal.
For FuseFeed: first-week track: day 1 skill check, day 2 and 3 get the bigger flourish, day 7 shows a "week one done" milestone card. ALLOWED.

**R2. Streak freezes: slack helps if cheap.** Letting learners equip 2 freezes raised daily actives +0.38% without more days off; rigid rules demotivate after a break. https://blog.duolingo.com/how-duolingo-streak-builds-habit . A 21% churn reduction figure circulates [uncertain: unsourced portfolio claim: https://jiwonvyoo.github.io/portfolio/case/duolingo/duo.html]. Mimo sells/awards freezes and "weekend tickets" via in-app currency (https://www.revenuecat.com/blog/growth/gamification-in-apps-complete-guide) [secondary].
For FuseFeed: free automatic "rest day" earned by finishing a 7-day week (max 2 banked), no currency, no purchase. ALLOWED. Paid or currency-gated freezes/repair = NOT ALLOWED (spirit of no ads/no monetisation hooks) [my reading].

**R3. Evidence that missing a day is not fatal.** Lally et al.: avg 66 days to automaticity (range 18-254, the top is extrapolated), missing one opportunity did not materially affect habit formation. https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit and https://bps.org.uk/research-digest/how-form-habit
For FuseFeed: after a lost streak, say "You showed up N days. Start a new run" with the best streak kept as a permanent stat; never shame. Smashing recommends the same tone and a 2-3 hour grace window and local-timezone days. https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ ALLOWED. (Implement: day boundary = local midnight + 3 h grace, computed client-side only.)

**R4. Loss aversion carries long streaks; novelty carries early ones.** Duolingo: as novelty fades, fear of losing a long streak becomes the main motivator. https://blog.duolingo.com/how-duolingo-streak-builds-habit . Counter-evidence: streaks count opens not learning; "streak plateau" shallow practice (secondary: https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs). A qualitative study of the Lift habit app found reminders+streaks sustain behaviour but users often abandon later (https://core.ac.uk/download/79500911.pdf).
For FuseFeed: show "best streak" and also "cards mastered" so the mastery number (H4) is the long-term hook, not only the streak. ALLOWED.

**R5. Notifications-free hooks.**
Duolingo's badge/widget tests: red badge +6% DAU and iOS streak widget +60% commitment, both cited second-hand by Smashing [uncertain]. https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ . Push needs a push service and subscription store = server and tracking.
For FuseFeed: (a) a manifest `shortcuts` entry "Today's 3 cards" for long-press on the home icon, (b) tab title/Badging API count of due reviews while open [uncertain, support varies on iOS], (c) at app open show "3 reviews due today" as the first card. ALLOWED. Web Push = NOT ALLOWED [my reading: needs a server and subscription tracking, conflicts with no-analytics/offline-only spirit; confirm with owner].

**R6. Session length: make one session tiny, let the user continue.** Smashing: keep the daily action tiny (Duolingo's single lesson). https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ ; Imprint: chapters in 2 minutes or less (https://apps.apple.com/app/id1482780647). Duolingo: consistency beat intensity early on (https://blog.duolingo.com/improving-the-streak).
For FuseFeed: after 10 cards show "Goal done. Keep going?" with a soft stop after 20; no infinite feed guilt. ALLOWED.

**R7. Variable rewards.** [uncertain] I found no primary evidence in sources reviewed that variable reward schedules improve learning retention; ustwo's Brilliant case reports whimsical celebration animations but no measured outcomes (https://ustwo.com/work/brilliant).
For FuseFeed: vary the celebration copy and art slightly (3-4 variants), purely cosmetic; no loot boxes or random prizes. ALLOWED; randomised prizes = NOT ALLOWED (gambling-like, my judgement).

**R8. Social proof/friend streaks.** Duolingo/Mobbin: friend-streak learners 22% likelier to finish daily lesson (https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs [secondary]; Duolingo post https://blog.duolingo.com/product-lessons-friend-streak/ not fetched). For FuseFeed: NOT ALLOWED (social features, accounts, leaderboards).

**R9. Mastery signal vs. gamified XP.** An analysis argues XP measures lessons done, not learning quality (https://dev.to/pocket_linguist/why-duolingos-gamification-works-and-when-it-doesnt-1d4 [opinion]); Brilliant courses give no credential on purpose (https://ustwo.com/work/brilliant); Khan shows mastery levels (H4).
For FuseFeed: skip XP numbers entirely; show topic pips plus "Fusion nodes you know" count (concrete nouns learners recognise). ALLOWED.

**R10. Evidence base for the learning itself.** Retrieval practice g=0.50 and 0.70 in two meta-analyses, bigger over delays longer than a day; feedback after retrieval beats retrieval alone; overlearning d=0.75 (https://pmc.ncbi.nlm.nih.gov/articles/PMC10409703). Authors of https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551 warn effects are heterogeneous and not guaranteed.
For FuseFeed: every quiz card ends with 1-line feedback; wrong cards re-enter review. Do not market "proven to work". ALLOWED.

**R11. AI chatbot tutors / Quizlet-style AI help.** NOT ALLOWED (no AI chatbot).

---------------------------------------------------------------
## Top 10 changes ranked by impact vs effort

| # | Change | Area | Impact | Effort | Source |
|---|--------|------|--------|--------|--------|
| 1 | Streak = finish 1 card; daily goal (10) is a separate ring that never breaks the streak | HUD/Retention | High | S | https://blog.duolingo.com/improving-the-streak |
| 2 | Celebration scale: bigger flourish on streak days 2-7, milestones at 7/14/30/100 (reduced-motion safe, transform/opacity only) | HUD | High | S | https://blog.duolingo.com/how-duolingo-streak-builds-habit |
| 3 | Free auto "rest day" earned by a 7-day week, max 2 banked, plus 3 h grace and local-timezone day | Retention | High | S | https://blog.duolingo.com/how-duolingo-streak-builds-habit , https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ |
| 4 | Wrong answer: 1-line why, one guided retry, then back to review rung 1 and repeat once in session | HUD/Tech | High | S | https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm , https://screensdesign.com/showcase/brilliant-learn-by-doing |
| 5 | Topic mastery pips (seen, familiar, solid, mastered) from the 1/3/7 ladder, replace any XP-style number | HUD/Retention | High | M | https://support.khanacademy.org/hc/tr/articles/5548760867853 |
| 6 | Progress safety: `navigator.storage.persist()`, iOS add-to-home-screen hint, local export/import file | Tech | High | S | https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ , https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist |
| 7 | Adaptive 6-card skill check (2-tier staircase) with a skip link | HUD | Med | M | https://venturebeat.com/2020/08/18/how-duolingo-uses-ai-in-every-part-of-its-app/ |
| 8 | Notification-free hooks: "N reviews due" first card, manifest shortcut, badge when open | Retention | Med | S | https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ |
| 9 | Draggables: `touch-action: none` on handles only, pointer capture, handle `pointercancel`; scroll-snap feed with `overscroll-behavior-y: contain` and 100dvh | Tech | Med | S | https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events , https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap |
| 10 | Service worker hygiene: versioned cache, fast activate, "update ready, tap to refresh" (never reload mid-card) | Tech | Med | S | https://web.dev/articles/offline-cookbook |

Deliberately not on the list: switching to SM-2/FSRS (research says expanding schedules are not clearly better: https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551; port femto-fsrs only if needed: https://github.com/RickCarlino/femto-fsrs). NOT ALLOWED under the rules: friend streaks, leaderboards, share cards (social), Web Push (server/tracking, my reading), paid freezes, AI tutor, third-party animation runtimes (new dependency), default sound.

Skipped / unchecked: Sololearn specifics, Elevate/Imprint algorithm, Quizlet Medium post (403), Mimo help centre (403), Duolingo friend-streak and notification-test posts (only seen via search snippets).
