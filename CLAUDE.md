# FuseFeed

Start every session by reading `docs/HANDOVER.md`: it has the rules, the checks, the current status, and the to-do list in order.

Push straight to `main` (the owner's standing instruction, 2026-12-17). No feature branches or pull requests unless the owner asks. `main` is what GitHub Pages serves, so a push goes live.

Before every push to GitHub:
1. Run the checks listed in the handover. They must all pass.
2. Bump `VERSION` in `sw.js` if any app or lesson file changed.
3. Update `docs/HANDOVER.md`: the date, the status, the to-do order (remove finished items, add new ones with a suggested approach), and a new line at the top of the handover log saying what this push did.
