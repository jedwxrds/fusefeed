# FuseFeed

Bite-sized DaVinci Resolve Fusion lessons for your phone. Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Try it on your phone
Open https://jedwxrds.github.io/fusefeed/ (GitHub Pages, built from `main`). Add it to your home screen to use it offline.

## Try it on a computer
    cd fusefeed
    python3 -m http.server 8080
Open http://localhost:8080 and switch your browser's dev tools to a phone view (390 x 844).

## Checks
    node --test tests/*.test.js     # scoring, card order, wrong answers coming back
    node tools/check-words.js       # no card over 40 words
    node tools/smoke.cjs            # browser run at 390x844 (needs the server above and Playwright)
    node tools/tour.cjs             # opens every card, reports overflow and console errors

## Files
- `lessons/*.json`: all lesson content, with the source manual section and Resolve version per unit
- `logic.js`: scoring, feed order, review scheduling (no DOM)
- `app.js`, `style.css`, `index.html`: the app
- `sw.js`: offline cache. **Bump `VERSION` in sw.js whenever you change any file**, or phones keep the old copy.
- `docs/HANDOVER.md`: start here when picking the project up
