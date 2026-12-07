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
