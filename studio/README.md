# Najda App Studio (ستوديو تطبيق نجدة)

A product-prototyping lab inside Najda Lab. The owner tries features in phone frames, compares A/B designs,
and approves features before they are built into the real Najda app.

- Live: https://ahmed99ab.github.io/najda-lab/studio/ (linked from the lab dashboard)
- Files: `index.html`, `studio.css`, `data.js` (synthetic world + procedural cat art), `app.js` (one app instance),
  `studio.js` (frames, A/B, toggles, versions, simulation, approvals).
- Published by `qa-lab/export.mjs` through `.github/workflows/lab.yml` (no separate pipeline).
- Checked by `tests/qa-lab/studio.test.mjs`.

## Isolation (must stay true)

- No network: CSP `connect-src 'none'`, and the test forbids `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`,
  `EventSource`, and any `http(s)://` URL in the Studio scripts.
- No production data: users, posts, cats, merchants, orders and payments are invented in `data.js`.
- State lives only in the browser's `localStorage` (`najda-studio:v1`; versions in `najda-studio:snapshots:v1`).
  Export and import use JSON files of kind `najda-studio-version`.

## Quick links

- `?device=iphone|android|tg` picks the frame. `?ab=1` opens A/B side by side. `?full=1` opens the app full screen (best on a phone).

## Plugging in real simulators later (not built yet)

`studio.js` keeps a device registry (`NajdaStudio.DEVICES`). Today's frames are `kind: "web-frame"`.
The disabled `ios-sim` and `android-emu` entries are placeholders for `kind: "simulator-stream"`:

1. Build the app in CI (a macOS runner for the iOS Simulator, a Linux AVD for Android). Production secrets are never used.
2. Stream the simulator screen to a lab-only URL and send taps back through it.
3. Add a `mount(el)` for that kind in `studio.js` that renders the stream inside the same frame slot, so A/B,
   toggles (as launch arguments), versions and approvals keep working unchanged.

This needs the owner's go-ahead first (§10: zero cost; macOS minutes are not free on private repositories).

## On a real phone

Opening the Studio on a phone (`pointer: coarse` and a narrow screen) goes straight into the app full screen, using
the phone's own frame style (iPhone or Android). It can be installed to the home screen (`manifest.webmanifest`,
`icon-*.png`, service worker `../sw.js`). Back button and gesture navigate inside the prototype. 🧪 opens the Studio
tools and 💬 opens the design assistant.

## Design assistant (`assistant.js`)

A free, offline, rule-based assistant for short Gulf-Arabic commands ("احذف القصص"، "خله داكن"، "غيّر اللون أزرق"،
"كبّر الخط"، "وريني السوق"، "تراجع"). It changes `configs[side].toggles`, `variant` and `configs[side].custom`
(`acc`, `acc2`, `font`, `radius`, `gap`, `appName`, `floatNav`, `hide`). Those are saved in versions like
everything else. Requests it can't apply go to `state.requests`, are listed in ✅ approvals and are included in the
approvals export, for the developer to build. No AI service, no network, no cost.

## Telegram post embeds PoC (`tg/`)

Isolated page that shows allowlisted public Telegram posts with Telegram's official embed (`t.me/<ch>/<id>?embed=1`),
from a references-only `tg/feed.json` made by `qa-lab/tg-embed/probe.mjs`. Its own CSP allows only `t.me` frames and
`telegram.org` scripts. 🧪 shows measured results on the device. Research, Meet2Vibe analysis and test evidence:
`qa-lab/tg-embed/REPORT.md`.

## Live Social Sandbox (`sim.js`, `sim-ui.js`, `sim-run.mjs`)

A lightweight agent-based simulation of a whole community inside the Studio. Open 🌐 in the toolbar, or
`?sandbox=1` (`&user=1` for user mode: full screen, no lab controls; long-press the «نجدة» logo to get them back).

- **World:** 1,000 virtual users with a persona (lurker, casual, rescuer, adopter, shopper, photo lover, critic),
  an interest vector, a daily rhythm, propensities to like/comment/share/follow, a budget and a lognormal
  willingness to pay. 100 of them are creators (some are merchants). 20 simulated Telegram communities post
  Telegram-style cards with simulated attribution (`t.me/<name>_sim/<n>`, marked SIM). Nothing connects to Telegram.
- **Agents decide by themselves:** each session ranks candidate posts with the configurable recommender
  (recency, engagement, interest, social graph, community, locality, exploration, boost for new accounts; presets
  hybrid/chrono/engagement/interest/fairness), then rolls seeded probabilities to view, like, comment, share,
  follow, apply for adoption or buy. Nothing is scripted: your account starts at 0 followers, and its growth comes
  only from these decisions. DMs and comments you send may get replies, depending on the agent.
- **Time:** real time ×1 to ×3600, pause, fast-forward. Discrete-event scheduler with a circadian activity curve.
- **Commerce:** each agent sees one fixed price arm (A/B/C multipliers you set) and buys only if its value ≥ price.
- **Reproducible:** seeded RNG, no `Math.random`/`Date.now` in the engine. An experiment = seed + config + log
  of your actions. 🔁 rebuilds the world from those and compares the state hash. Export/import as
  `najda-sandbox-experiment` JSON. The live world is saved in IndexedDB (`najda-sandbox`), never in production.
- **Growth Lab:** `node qa-lab/studio/sim-run.mjs [days] [seeds]` runs headless experiments (algorithms, content
  topics, price arms) and writes `sim-report.json`, shown on the lab dashboard under its own «محاكاة» heading,
  separate from the real-user Growth Lab.
- **Simulated, not evidence:** every number is the output of a behavioural model with made-up parameters. Use it
  to compare designs and form hypotheses, then test them with real users.
