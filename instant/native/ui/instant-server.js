// Release pipeline for Najda Instant Update: stage -> preview -> owner approval -> live -> instant rollback. Works on any KV-like { get(k), put(k, v) } (Cloudflare KV in the Worker, a Map in the Lab).
// Every issued manifest is signed once at issue time, so reading needs no private key. Parts are content-addressed (immutable, cache-forever). Revisions only ever increase:
// a rollback is a NEW, higher-numbered, signed manifest that points back at older parts, so a replayed old manifest can never win.
import { PARTS, UI_SCHEMA, validateParts, resolveTree, buildManifest, canon, sha256, signText } from "./instant.js";
const J = s => (s ? JSON.parse(s) : null);
const blank = () => ({ counter: 0, live: null, staging: null, history: [], releases: [] });
export const loadState = async kv => J(await kv.get("nr:state")) || blank();
const save = (kv, s) => kv.put("nr:state", JSON.stringify(s));
export const getPart = async (kv, sha) => /^[0-9a-f]{64}$/.test(sha) ? J(await kv.get("nr:part:" + sha)) : null;
export async function getManifest(kv, channel) { const s = await loadState(kv); const r = channel === "staging" ? s.staging : s.live; return r ? { manifest: r.manifest, sig: r.sig } : null; }
/** Compatibility gate: every screen must still produce something for every UI cap from 1..UI_SCHEMA, and a build that cannot read the release is told so (minCap). */
export function compatReport(screens) { const rows = []; for (let cap = 1; cap <= UI_SCHEMA; cap++) for (const [id, s] of Object.entries(screens)) { const t = s.minCap <= cap ? resolveTree(s.root, cap) : null; rows.push({ cap, id, ok: s.minCap > cap || !!t, rendered: !!t }); } return rows; }
export async function stage(kv, { parts, notes = "", minCap = 1 }, privJwk, now = Date.now()) {
  const v = validateParts(parts); if (!v.ok) return { ok: false, errors: v.errors };
  const compat = compatReport(v.parts.screens); if (compat.some(r => !r.ok)) return { ok: false, errors: ["compatibility: a screen renders nothing on an older client; add a fallback (fb)"] };
  const s = await loadState(kv); for (const k of PARTS) await kv.put("nr:part:" + await sha256(canon(v.parts[k])), canon(v.parts[k]));
  const rev = ++s.counter, m = await buildManifest({ rev, prev: s.live ? s.live.manifest.rev : 0, channel: "staging", parts: v.parts, notes, minCap, now });
  s.staging = { manifest: m, sig: await signText(canon(m), privJwk) }; s.releases.unshift({ id: "rel" + rev, rev, state: "staged", notes, createdAt: now, parts: m.parts, minCap });
  await save(kv, s); return { ok: true, id: "rel" + rev, rev, compat };
}
/** Owner approval: only a staged release can go live; re-validated from stored bytes; the live manifest records who approved. */
export async function approve(kv, id, by, privJwk, now = Date.now()) {
  const s = await loadState(kv), r = s.releases.find(x => x.id === id); if (!r) return { ok: false, errors: ["unknown release"] }; if (r.state !== "staged") return { ok: false, errors: [`release is ${r.state}, only staged releases can be approved`] };
  if (!by) return { ok: false, errors: ["approver required"] }; const parts = {}; for (const k of PARTS) parts[k] = await getPart(kv, r.parts[k]); if (PARTS.some(k => parts[k] == null)) return { ok: false, errors: ["stored parts missing"] };
  const v = validateParts(parts); if (!v.ok) return { ok: false, errors: v.errors }; const rev = ++s.counter;
  const m = await buildManifest({ rev, prev: s.live ? s.live.manifest.rev : 0, channel: "live", parts: v.parts, notes: r.notes, minCap: r.minCap, approvedBy: by, now });
  if (s.live) s.history.unshift(s.live); s.history = s.history.slice(0, 10); s.live = { manifest: m, sig: await signText(canon(m), privJwk) };
  s.releases.forEach(x => { if (x.state === "live") x.state = "superseded"; }); r.state = "live"; r.liveRev = rev; await save(kv, s); return { ok: true, liveRev: rev };
}
/** Instant rollback: re-issue the previous live release as a new higher revision. One step, no rebuild, no store review. */
export async function rollback(kv, by, privJwk, now = Date.now()) {
  const s = await loadState(kv); if (!s.live || !s.history.length) return { ok: false, errors: ["nothing to roll back to"] }; if (!by) return { ok: false, errors: ["approver required"] };
  const old = s.history[0], rev = ++s.counter, m = { ...old.manifest, rev, prev: s.live.manifest.rev, issuedAt: now, approvedBy: by, rollbackOf: old.manifest.rev, notes: ("Rollback to rev " + old.manifest.rev).slice(0, 160) };
  const bad = s.live; s.history.shift(); s.live = { manifest: m, sig: await signText(canon(m), privJwk) };
  s.releases.forEach(x => { if (x.state === "live") x.state = "rolled-back"; if (x.liveRev === old.manifest.rev) x.state = "live"; }); await save(kv, s); return { ok: true, liveRev: rev, restoredFrom: old.manifest.rev, replaced: bad.manifest.rev };
}
/** Worker adapter. GET manifest/part are public (signed + content-addressed). POST release actions need the owner key. Signing key = existing worker secret NATIVE_CONFIG_PRIV. */
export async function handleInstant(request, env, u, json, cors = {}) {
  const kv = env.PENDING; if (u.pathname === "/v1/native-manifest" && request.method === "GET") { const r = await getManifest(kv, u.searchParams.get("channel") === "staging" ? "staging" : "live"); return r ? new Response(JSON.stringify(r), { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=30" } }) : json({ error: "none" }, 404); }
  const pm = u.pathname.match(/^\/v1\/native-part\/([0-9a-f]{64})$/); if (pm && request.method === "GET") { const p = await kv.get("nr:part:" + pm[1]); return p ? new Response(p, { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=31536000, immutable" } }) : json({ error: "none" }, 404); }
  if (u.pathname === "/v1/native-release" && request.method === "POST") { if (!env.TGN_KEY || request.headers.get("X-Tgn-Key") !== env.TGN_KEY) return json({ error: "forbidden" }, 403); if (!env.NATIVE_CONFIG_PRIV) return json({ error: "no_signing_key" }, 503);
    const b = await request.json().catch(() => null) || {}, priv = JSON.parse(env.NATIVE_CONFIG_PRIV); const r = b.action === "stage" ? await stage(kv, b, priv) : b.action === "approve" ? await approve(kv, String(b.id || ""), "owner", priv) : b.action === "rollback" ? await rollback(kv, "owner", priv) : { ok: false, errors: ["unknown action"] };
    return json(r, r.ok ? 200 : 400); }
  if (u.pathname === "/v1/native-release" && request.method === "GET") { if (!env.TGN_KEY || request.headers.get("X-Tgn-Key") !== env.TGN_KEY) return json({ error: "forbidden" }, 403); const s = await loadState(kv); return json({ live: s.live && s.live.manifest, staging: s.staging && s.staging.manifest, releases: s.releases.slice(0, 20) }); }
  return null;
}
