# FuseFeed lesson unit format (read fully before writing)

A unit is one JSON file in `lessons/`. Look at lessons/u1-fusion-intro.json, u2-merge.json and u3-keyframes.json as examples: match their style exactly.

```json
{
  "id": "u4",
  "title": "Text+ and text animation",
  "topic": "keyframes",            // one of: basics, nodes, keyframes, masks, tracking, expressions, advanced
  "resolveVersion": "DaVinci Resolve 20",
  "sources": [
    { "doc": "DaVinci Resolve 20 Reference Manual", "section": "<section name>", "lines": "<line numbers in r20.txt>", "facts": "<every Resolve fact this unit relies on, in short form>" }
  ],
  "cards": [ ... 12 to 14 cards ... ]
}
```

## Hard rules (every card)
- Card ids: "u4-01", "u4-02", ... in order.
- MAX 40 WORDS per card, counting title + text + q + all choices + why + steps + slots + anim.labels + anim.badge together. Aim for 25-35.
- One idea per card. Open concept copy with a concrete payoff or a surprising fact. Plain, short English for a near-beginner who loses focus on long text. Original wording: never copy sentences from the manual.
- Every unit uses ALL SIX types: concept, quiz, puzzle, tweak, spot, home. Exactly one "home" card, as the last card.
- Never 3 cards of the same type in a row. Start with a concept card. Teach a fact on a card BEFORE any quiz/puzzle/spot asks about it.
- ACCURACY: every node name, control name, menu path, shortcut, default value or behaviour MUST be found in the manual text at manual/r20.txt (see docs/HANDOVER.md, "Getting the manual") (DaVinci Resolve 20 Reference Manual). grep it. Record the section, the line numbers and the fact in "sources". If you cannot find it, LEAVE IT OUT. NEVER guess a shortcut or menu path. If a menu path differs by platform, say "Cmd/Ctrl".
- Quiz wrong choices must be clearly wrong per the manual (not another valid way to do it).
- Spot cards must have exactly one problem; if two taps would both be fair, list both ids in "answer" as an array.

## Lesson flow

- Give the learner a visible result early. Follow the opening concept with an interaction where possible, then name the editing decision they just made.
- Give quizzes an editing situation and ask for the next action or the visible result. Use the picture to show the stated starting state. Apply the same check to skill-check questions and cite their manual lines in `skillcheck.json`.
- Teach the purpose and location of each unfamiliar control before a puzzle uses it. Keep option labels short enough to read on a phone. Prefer a preview that shows what each correct choice builds.
- For masks, distinguish a transparency preview from an Effect Mask on an existing shot. Describe which pixels remain visible and which change.
- In home cards, name the control to adjust, give an example value where it helps, and say what the learner should see on playback.

## Advanced units (a1, a2, ...)
- File `lessons/aN-*.json`, ids "a1-01"..., `"topic": "advanced"`. That topic is not in the skill check, so it always follows the learner's weak units, and "Skip to advanced" shows only these units.
- Assume the learner knows Merge, keyframes, masks and Motion Blur. Don't re-teach them. Prefer questions about why something broke over naming a control.
- Every rule above still applies, including the 40-word limit and manual line numbers.

## Card types

concept: { "id", "type": "concept", "title", "text", "anim": {...} }

quiz: { "id", "type": "quiz", "q", "choices": [3 strings], "answer": <index>, "why": "<one line>", "anim": {...optional} }

puzzle (tap items in order). Two kinds:
- node order: { "type": "puzzle", "title", "text", "nodes": [shuffled names], "answer": [names in order], "preview": "chain" }
  The "chain" preview shows a clip that reacts to MediaIn, Blur, Transform, MediaOut, Glow, Text+; other node names just show "<name> applied". Usually include MediaIn first and MediaOut last; may include one decoy node not in "answer".
- merge slots: { ..., "slots": ["Merge1 BG (bottom)", "Merge1 FG (top)"], "nodes": [...], "answer": [...], "preview": "merge" } (layers drawn for MediaIn, Background, Text+)
- step order: { "type": "puzzle", "title", "text", "nodes": [shuffled steps], "answer": [steps in order], "preview": "steps" } (each step 2-6 words)

tweak (drag a slider to match a target): { "type": "tweak", "title", "text", "param": P, "min", "max", "step", "start", "target", "tol", "subject": "title" (optional: applies the param to a FUSE title instead of the clip) }
  P is one of: zoom, blur, size, angle, centerx, ease, glow (0..1 glow strength on the title), opacity (0..1).
  Advanced live previews (fx.js): displace, noise, fringe (0 additive..1 subtractive), erode (-8..0, clean edge at -5), gamma, ramp (middle speed %), speed (-2..2), threshold (0..0.6), spill (0..1), pin (corner Y, fits at 0.83), pulse (4..30), delay (frames), outline (0..0.2), stagger (frames per letter), lightx (-5..5), extrude (0..1), gloss (5..60), turb (0..1), bounce (0..1).
  Use the real control name from the manual in "text". The value range may be simplified but say "Match the target".

spot: { "type": "spot", "title", "text", "graph": { "nodes": [{"id","label","x","y","w"(opt)}], "links": [{"from","to","port":"bg|fg|mask"(opt)}], "ports": [{"node","port","id"}] (opt, empty input dots), "panel": "Timeline" (opt, frames link-less items as a labelled panel) }, "answer": "n:<nodeId>" | "l:<linkIndex>" | "p:<portId>" | [..several..], "why" }
  Layout: x 10..240, y 20..180, nodes 80 wide (w up to 130), 40 tall; leave >= 20px between nodes; keep it tidy and left-to-right.

home: { "type": "home", "title", "text", "steps": [4 short steps] } — a 5-minute task in Resolve at home. Include “open the Fusion page” and name the node for viewer 1 and the node for viewer 2. Cite the manual for the viewer assignments and any keys you name.

## anim kinds (for concept and quiz)
- flow: { "kind": "flow", "nodes": ["MediaIn1","Glow1","MediaOut1"], "scene": true (opt), "blur": true (opt), "badge": "<short>" (opt) }
- merge: { "kind": "merge", "static": true } | { "kind":"merge", "order": true } | { "kind":"merge", "mask": true } | { "kind":"merge", "apply": true }
- keys: { "kind": "keys", "keys": ["Shift","S"], "labels": ["...","..."] (opt) }
- scene: { "kind": "scene", "blur": 0-8 (opt), "scale": 1-2 (opt), "caption": "<short>" }
- transform: { "kind": "transform", "pivot": true (opt) }
- keyframe: { "kind": "keyframe" }   (Inspector Keyframe button turning orange)
- curve: { "kind": "curve", "shape": "smooth|linear|step" }
- result: { "kind": "result" }  (title over clip)
- track: { "kind": "track" }  (a tag following a moving car)
- slider: { "kind": "slider" }
- viewers: { "kind": "viewers" }
- NEW: glow: { "kind": "glow" } (title glowing) · textanim: { "kind": "textanim" } (title writes on letter by letter) · mask: { "kind": "mask", "shape": "circle|rect" } (clip revealed through a shape) · shake: { "kind": "shake" } (camera shake on the clip) · particles: { "kind": "particles" } (sparks emitting) · cube: { "kind": "cube" } (a 3D box turning) · macro: { "kind": "macro" } (several nodes collapsing into one)
- fx: { "kind": "fx", "fx": "<name in fx.js>", "v": <value> } or a labelled pair { "kind": "fx", "fx": ["a","b"], "labels": ["..",".."], "vs": [0, 1] }. New picture? Add one entry to `FX` in fx.js; it works in concept, quiz, step-puzzle and tweak cards.

## Check before you finish
From the repo root, run `node tools/check-words.js` and `node --test tests/*.test.js`.
(check-words reads lessons/units.json — temporarily you may test your file with: node -e "import('./logic.js').then(({wordCount})=>{const u=JSON.parse(require('fs').readFileSync('lessons/<file>','utf8'));for(const c of u.cards){const n=wordCount(c);if(n>40)console.log(c.id,n)}})" )
Do NOT edit lessons/units.json, app.js, style.css, logic.js or any file other than your own unit files.

## First run and effect previews

`skillcheck.json` includes an `intro` tweak for the pre-placement punch-in. Use its starting value, range, step and target for the vertical simulation. The numbers are exercise settings. Show the crop as Size changes and enable replay once the crop changes. Keep the placement check optional. The intro card sits outside the scored questions and the course queue.

A single multiple-choice result can suggest where to start. Require hands-on evidence before marking that topic as tested out.

- Keep the picture visible at entry. When a connection is rejected, show its consequence in the same preview and keep prior correct placements. Preview, controls and compact feedback each keep their position while answering.
- A step puzzle may use `anim` as a target picture. In u5-05, the animation shows the goal: a circular patch of blur within an otherwise sharp shot. The exercise starts with Blur already in the image path, and selecting Blur before adding Ellipse connects the mask.
- Use two views of the same shot in u1-07, sharp at MediaIn1 and soft at Blur1. u1-09 starts with the sharp image and u1-13 starts with the soft image.
- In u4-01, pair the title composite with a Text+ toolbar cue and show Text+ branching into Merge Foreground. For u2-06, keep the wires separated and show the plain clip while the title sits underneath.
- The u6-03 preview needs bright lettering against a dark backdrop. In u8-04, keep the caption attached to the moving subject and show the nested tracking boxes. In u10-04, show the particles only after pRender is placed.
- For a reward, replay the last effect the learner built and tease the next unit’s effect. The opener, first blur, Merge title, Glow halo, moving caption and sparks provide distinct replay material.
