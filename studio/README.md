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

## Device Lab: real Android phones and iPhones (offline import)

`🔌 أجهزة` → «مختبر الأجهزة الحقيقية» compares two real-device runs side by side: functionality (same journey, step by step),
performance and layout (Web Vitals, launch time, jank, memory, FPS; the better value is green), UX/accessibility findings,
screens, and which backend each feature used. The runs come from `devctl` on the owner's Mac
(`~/.local/opt/devctl`, adb + pymobiledevice3, no Xcode): `devctl compare ux-compare` writes a `*.najda-device.json`
bundle (kind `najda-device-compare`, screenshots inline as `data:` JPEGs) that the panel imports. The Studio itself still
makes no network calls; imported runs stay in memory only. Code: `devicelab.js`, checked by `tests/qa-lab/studio.test.mjs`.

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

## Growth: Telegram → Najda acquisition (`growth.js`, `growth-ui.js`, `growth.css`)

Five interconnected features that give members of existing Telegram cat communities a reason to visit Najda and come back.
They share one engine and one world: the Sandbox's 1,000 virtual users and 20 simulated communities (or a private seeded copy when the Sandbox is off).
Everything is simulated; no network, no Telegram, no production, no payments.

- **Entry points:** a «مركز نجدة» strip on Home (no new bottom tab), the hub (`gHub`), and simulated Telegram entry cards (`gTg`, five journeys A-E).
- **Universal Search:** Arabic natural language («قط أبيض صغير للتبني في الرياض»), filters (city, category, age, distance, date), cross-post de-duplication with
  the original community attribution, recent searches, and «حوّل البحث إلى رادار».
- **Radar:** adoption / lost / found / nearby rescue / product discount / community discussion; each hit shows why it matched; pause, edit, delete, history, real-time alerts.
- **Deals:** simulated merchants and prices, price per kg, shipping, best total, 30-day history chart, tracking and price-drop alerts, savings. Marked «محاكاة». No checkout.
- **Match:** lost↔found across communities, adopter↔cats, rescue↔volunteers, side-by-side comparison, reasons, simulated score, confirm/reject that re-weights the model.
- **Live:** de-duplicated feed with trending, city and personalised views, community discovery and profiles, follow, save, share, radar, and links to the existing Najda screens.
- **Personas:** owner, seeker, volunteer, missing-cat owner, admin, shopper, casual. Switch from the phone (👤) or the 📈 panel; every manual action is logged as that user's journey.
- **📈 Growth Analytics (panel, or `?panel=growth&growth=run`):** start/pause/step/reset/speed, behavioural assumptions (reach, CTR, activation, notification pull, share, referral),
  the funnel (reach → click → first visit → activation → radar subscriptions → repeat → D1/D7 → shares/referrals), per-feature and per-community tables, reasons to leave and to return.
  Every figure is computed from the event log the model produced; D7 stays empty until a week of simulated time has passed. It compares features inside the model only:
  **simulation output, not real-world growth evidence.**
- **Checks:** `tests/qa-lab/growth.test.mjs` (search, radar, deals, match, live, funnel consistency and determinism, isolation) and `studio.test.mjs`.

### Growth methodology (what the numbers mean)

- **Two worlds.** The live phone/panel world is a *curated demo*: it plants guaranteed answers (white kittens in Riyadh, lost/found pairs) so every screen has something to show.
  **Experiments never use it.** `Growth.experiment` builds an unbiased world (`mode: "experiment"`): no planted items, no guaranteed searches or matches
  (e.g. journey B needs the user to have really reported a lost cat). Experiment results are only valid from the A/B runner.
- **A/B on the 1,000 users.** Users are split 500/500 by sorting persona → city → hash and alternating (balanced by construction). Both arms get the same card
  exposure rate, the same world, items, prices and clock; decisions use order-independent per-user hash draws. *Control* sees today's Najda only (browse lists, no
  search/radar/deals/match/live, native rescue alerts for volunteers); *treatment* sees today's Najda plus the five features. Control behaviour is an assumption of the model.
- **Radar** has its own journey (R: general card → personal radar → alert) with its own reach/CTR/activation and its own return attribution. Radar subscriptions
  made by other journeys keep the origin of the subscription; returns caused by radar alerts are credited to Radar.
- **Retention windows** (from each user's first visit f; the first visit is not a return): D1 = return in [f+24h, f+48h); D7 = return in [f+7·24h, f+8·24h);
  "within 7 days" = any return in (f, f+7·24h]. Only users whose whole window has elapsed count, so D7 stays empty until enough simulated days pass.
- **Presets and seeds.** pessimistic / base / optimistic fix reach, CTR, activation, notification pull, sharing and referral. Each experiment runs several seeds
  (3 or 5) and reports mean ± sd plus the difference per seed and in how many seeds it is positive. Same seeds → identical report.
- **Ranking weights** (repeat, activation, CTR, D1, D7, share) are configurable and only order the features; every individual metric stays in the tables and
  re-ranking never re-runs the simulation. Rank stability = in how many seeds a feature came first.
- Everything is **simulated**: a comparison between arms inside a behavioural model, not evidence of real growth.

### First Impression Lab (same Growth engine, same panel)

- **Cards.** Five features × five designs (text-only contextual, premium visual, personalized, results preview, minimal one-CTA), built from the live engine state and
  checked against Telegram Bot API limits (text 4096 / photo caption 1024, t.me start-link buttons, no generic promo). Every card states *why now* and carries a
  «⛔ لا أريد نجدة» button; a preview or a saving is only shown when the result really exists.
- **Context.** Each user has a conversation context (adoption, missing cat, product, repeated search, community, rescue, or irrelevant chatter) and an intent. Najda
  waits for a fitting moment (detector recall/false-positive rates are assumptions), stays silent in chatter, caps frequency (3 cards, 24h cool-down, back-off after two
  ignores). Users can ignore, get fatigued, distrust personalization, prefer staying in Telegram, reject Najda completely, turn alerts off, or get what they needed and leave.
- **Instant value.** The tap opens the exact promised result (search results / side-by-side match / price comparison / preconfigured radar / community feed) with the
  conversation context kept and a «back to the chat» button. No homepage, onboarding or permission step before value (frictions only exist as test variants).
- **Separate events:** impression → click → page load → value discovered → meaningful activation (persistent service or contact, one definition for every arm).
  3 / 10 / 30-second targets are configurable hypotheses; users who click and leave before value are counted (landing abandonment).
- **Experiment:** current Najda vs + five features (all existing services kept) vs + five features + contextual optimisation, on the same 1,000 users (334/333/333,
  balanced by persona and city), presets × seeds, mean ± sd, per-seed sign counts; incremental activated / retained (7, 30 days) users per 1,000 members; best and worst
  cards with the factors that explain them; design grid (card, CTA, timing, landing, friction) on the optimised arm. Nothing is tuned for a win: the results can and do
  show trade-offs (e.g. fewer impressions and rejections, but possibly fewer activations).
- **Visual:** phone screen «مختبر الانطباع الأول» (🎬 tile in the Najda hub): Telegram conversation → card → tap → landing with a stopwatch → action; plus a replay of any
  virtual user's journey (👁) and the same lab in the Growth panel.


### Hybrid distribution (broad × precision × hybrid)

Same engine, same panel (section «استراتيجية التوزيع الهجينة»). Four arms on the same 1,000 users (250 each): current Najda, **broad** (+ five features, today's untargeted
distribution), **precision** (contextual cards only), **hybrid** (broad stream untouched + contextual value cards when genuinely relevant). All share one exposure budget
(cap per user, selectable) and the same opportunities; impressions per 1,000 are reported to show the budgets match. Results are absolute per 1,000 members (reach,
activations, retained 7/30 days, complete rejection, opt-outs, time to value), with a reach × activations × retained × rejection bubble chart, deltas with per-seed sign counts,
and a sweep of the relevance threshold (conversation intent ≥ 0 … 0.7) and frequency cap (2 … 6). 30-day retention is shown with its window coverage because faster
strategies have more activated users whose window has elapsed. Nothing is tuned for hybrid to win; it loses some metrics (e.g. opt-outs).

## Publishing without GitHub Actions
`scripts/publish-studio-local.sh` publishes the simulators from the Mac when Actions is unavailable (billing): it runs the hub sync check and `tests/qa-lab/studio.test.mjs`, copies only the `studio/*` files listed in `qa-lab/export.mjs` into the public `najda-lab` repo, pushes over HTTPS with the `gh` login (no secrets) and runs `scripts/verify-pages.mjs`. Links: `…/studio/?device=iphone`, `?device=android`, `?device=tg` (add `&full=1` for full screen). The lab report/dashboard itself still comes from `lab.yml`.
