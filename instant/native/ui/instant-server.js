// Release pipeline for Najda Instant Update: stage -> preview -> OWNER-SIGNED approval -> live -> instant rollback.
// All release STATE (revision counter, live/staging manifests, history, audit trail, used approval nonces, keyset) lives in ONE row, written only by compare-and-swap (D1 `UPDATE ... WHERE ver = ?`).
// Two concurrent publishers can therefore never both win, never reuse a revision number and never lose an update: the loser re-reads and retries. Parts are immutable and content-addressed (KV), so writing them needs no lock.
import { PARTS, DOMAIN, validateParts, compatReport, complianceReport, registryFingerprint, manifestPayload, canon, sha256, signEnv, verifyKeyset, verifyApproval, REFRESH } from "./instant.js";
const P = env => JSON.parse(env.payload), blank = () => ({ counter: 0, live: null, staging: null, history: [], releases: [], audit: [], nonces: [], keyset: null });
const log = (s, action, actor, d = {}, now = Date.now()) => { s.audit.unshift({ at: now, action, actor, ...d }); s.audit = s.audit.slice(0, 200); };
export const memStore = (jitter = () => Promise.resolve()) => { let ver = 0, state = JSON.stringify(blank()); return { async read() { await jitter(); return { state: JSON.parse(state), ver }; }, async cas(v, s) { await jitter(); if (v !== ver) return false; state = JSON.stringify(s); ver++; return true; } }; };
const READY = new WeakSet();
export const d1Store = DB => { const init = async () => { if (READY.has(DB)) return; await DB.prepare("CREATE TABLE IF NOT EXISTS native_state (id INTEGER PRIMARY KEY CHECK (id = 1), ver INTEGER NOT NULL, state TEXT NOT NULL)").run(); await DB.prepare("INSERT OR IGNORE INTO native_state (id, ver, state) VALUES (1, 0, ?)").bind(JSON.stringify(blank())).run(); READY.add(DB); };
  return { async read() { await init(); const r = await DB.prepare("SELECT ver, state FROM native_state WHERE id = 1").first(); return { state: JSON.parse(r.state), ver: r.ver }; },
    async cas(v, s) { await init(); const r = await DB.prepare("UPDATE native_state SET state = ?, ver = ver + 1 WHERE id = 1 AND ver = ?").bind(JSON.stringify(s), v).run(); return !!r.meta && r.meta.changes === 1; } }; };
/** fn(state) mutates a FRESH copy and returns { commit, result }. A lost race re-runs fn on the new state. */
export async function mutate(store, fn, tries = 64) { for (let i = 0; i < tries; i++) { if (i) await new Promise(r => setTimeout(r, Math.random() * Math.min(40, 2 * i))); const { state, ver } = await store.read(), r = await fn(state); if (!r.commit) return r.result; if (await store.cas(ver, state)) return r.result; } return { ok: false, busy: true, errors: ["busy: another release change is in progress, retry"] }; }
export const loadState = async store => (await store.read()).state;
export const getPart = async (kv, sha) => /^[0-9a-f]{64}$/.test(sha) ? await kv.get("nr:part:" + sha) : null;   // raw text, served byte-for-byte
/** what clients fetch: the signed manifest + the signed keyset in one conditional request */
export async function getBundle(ctx, channel = "live") { const s = await loadState(ctx.store), m = channel === "staging" ? s.staging : s.live; if (!m || !s.keyset) return null; return { manifest: m, keyset: s.keyset, etag: (await sha256(m.payload + s.keyset.payload)).slice(0, 32) }; }
const epochOf = s => (s.keyset && P(s.keyset).epoch) || 1;
const trustErr = (ctx, s) => { if (!s.keyset) return "no keyset published: publish a root-signed keyset first"; const ks = P(s.keyset), k = ks.keys.find(x => x.kid === ctx.kid); if ((ks.revoked || []).includes(ctx.kid)) return `signing key ${ctx.kid} is revoked`; if (!k) return `signing key ${ctx.kid} is not in the keyset`; return null; };
export async function stage(ctx, { parts, notes = "", minCap = 1 }, now = Date.now()) {
  const v = validateParts(parts); if (!v.ok) return { ok: false, errors: v.errors }; const compat = compatReport(v.parts.screens); if (compat.some(r => !r.ok)) return { ok: false, errors: ["compatibility: a screen renders nothing on an older client; add a fallback (fb)"] };
  const comp = complianceReport(v.parts); if (comp.some(c => !c.ok)) return { ok: false, errors: comp.filter(c => !c.ok).map(c => "compliance: " + c.id) };
  const raw = {}, sha = {}; for (const k of PARTS) { raw[k] = canon(v.parts[k]); sha[k] = await sha256(raw[k]); await ctx.kv.put("nr:part:" + sha[k], raw[k]); }
  return mutate(ctx.store, async s => { const te = trustErr(ctx, s); if (te) return { commit: false, result: { ok: false, errors: [te] } }; const rev = ++s.counter;
    const payload = manifestPayload({ rev, prev: s.live ? P(s.live).rev : 0, channel: "staging", parts: sha, notes, minCap, now, kid: ctx.kid, epoch: epochOf(s) }); s.staging = await signEnv(DOMAIN.manifest, payload, ctx.kid, ctx.priv);
    s.releases.forEach(x => { if (x.state === "staged") x.state = "superseded"; }); s.releases.unshift({ id: "rel" + rev, rev, state: "staged", notes, createdAt: now, parts: sha, minCap, compliance: comp.map(c => [c.id, c.ok]) }); s.releases = s.releases.slice(0, 50);
    log(s, "stage", ctx.actor || "stage-key", { id: "rel" + rev, rev }, now); return { commit: true, result: { ok: true, id: "rel" + rev, rev, compat, compliance: comp, manifestSha: await sha256(payload), fingerprint: await registryFingerprint() } }; });
}
const deny = (s, action, why, ctx, now) => { log(s, action + "-denied", ctx.actor || "stage-key", { why }, now); return { commit: true, result: { ok: false, errors: [why] } }; };
/** Going live needs an approval token signed by the OWNER's key for exactly this staged content. The stage key cannot do it. Re-validated from stored bytes. */
export async function approve(ctx, { id, token }, now = Date.now()) {
  return mutate(ctx.store, async s => { const r = s.releases.find(x => x.id === id); if (!r) return { commit: false, result: { ok: false, errors: ["unknown release"] } }; if (r.state !== "staged") return { commit: false, result: { ok: false, errors: [`release is ${r.state}, only the current staged release can be approved`] } };
    if (!s.staging || P(s.staging).rev !== r.rev) return deny(s, "approve", "not the current staging release", ctx, now); const te = trustErr(ctx, s); if (te) return { commit: false, result: { ok: false, errors: [te] } };
    const va = await verifyApproval(token, ctx.approvers, { action: "approve", target: id, manifestSha: await sha256(s.staging.payload), now, usedNonces: s.nonces.map(n => n.n) }); if (!va.ok) return deny(s, "approve", va.why, ctx, now);
    const parts = {}; for (const k of PARTS) { const t = await getPart(ctx.kv, r.parts[k]); if (t == null || (await sha256(t)) !== r.parts[k]) return deny(s, "approve", "stored parts missing or altered", ctx, now); parts[k] = JSON.parse(t); }
    const v = validateParts(parts); if (!v.ok) return deny(s, "approve", v.errors[0], ctx, now); const rev = ++s.counter;
    const payload = manifestPayload({ rev, prev: s.live ? P(s.live).rev : 0, channel: "live", parts: r.parts, notes: r.notes, minCap: r.minCap, approvedBy: va.kid, approval: { kid: va.kid, nonce: va.approval.nonce }, now, kid: ctx.kid, epoch: epochOf(s) });
    if (s.live) s.history.unshift(s.live); s.history = s.history.slice(0, 10); s.live = await signEnv(DOMAIN.manifest, payload, ctx.kid, ctx.priv); s.nonces.unshift({ n: va.approval.nonce, exp: va.approval.exp }); s.nonces = s.nonces.filter(n => n.exp > now - 36e5).slice(0, 200);
    s.releases.forEach(x => { if (x.state === "live") x.state = "superseded"; }); r.state = "live"; r.liveRev = rev; log(s, "approve", va.kid, { id, rev }, now); return { commit: true, result: { ok: true, liveRev: rev, approvedBy: va.kid } }; });
}
/** Instant rollback: re-issue the previous live release as a NEW higher revision, signed by the CURRENT key (the old key may have been revoked). Also needs the owner's token, bound to the live revision it replaces. */
export async function rollback(ctx, { token }, now = Date.now()) {
  return mutate(ctx.store, async s => { if (!s.live || !s.history.length) return { commit: false, result: { ok: false, errors: ["nothing to roll back to"] } }; const te = trustErr(ctx, s); if (te) return { commit: false, result: { ok: false, errors: [te] } };
    const cur = P(s.live), va = await verifyApproval(token, ctx.approvers, { action: "rollback", target: cur.rev, now, usedNonces: s.nonces.map(n => n.n) }); if (!va.ok) return deny(s, "rollback", va.why, ctx, now);
    const old = P(s.history[0]), rev = ++s.counter, payload = manifestPayload({ rev, prev: cur.rev, channel: "live", parts: old.parts, notes: "Rollback to rev " + old.rev, minCap: old.minCap, approvedBy: va.kid, approval: { kid: va.kid, nonce: va.approval.nonce }, rollbackOf: old.rev, now, kid: ctx.kid, refreshMin: 5, epoch: epochOf(s) });
    s.history.shift(); s.live = await signEnv(DOMAIN.manifest, payload, ctx.kid, ctx.priv); s.nonces.unshift({ n: va.approval.nonce, exp: va.approval.exp }); s.nonces = s.nonces.slice(0, 200);
    s.releases.forEach(x => { if (x.state === "live") x.state = "rolled-back"; if (x.liveRev === old.rev) x.state = "live"; }); log(s, "rollback", va.kid, { rev, restoredFrom: old.rev, replaced: cur.rev }, now); return { commit: true, result: { ok: true, liveRev: rev, restoredFrom: old.rev, replaced: cur.rev } }; });
}
/** Keyset publication: must verify against the compiled-in roots and have a higher seq. This is how keys are rotated, revoked and recovered without an app release. */
export async function publishKeyset(ctx, env, now = Date.now()) {
  return mutate(ctx.store, async s => { const cur = s.keyset ? P(s.keyset) : null, v = await verifyKeyset(env, { roots: ctx.roots, floorSeq: cur ? cur.seq + 1 : 0, revokedRoots: cur ? cur.revokedRoots || [] : [] }); if (!v.ok) return { commit: false, result: { ok: false, errors: [v.why] } }; if (cur && (v.keyset.epoch || 1) < (cur.epoch || 1)) return { commit: false, result: { ok: false, errors: ["keyset epoch cannot go backwards"] } };
    s.keyset = env; log(s, "keyset", v.root, { seq: v.keyset.seq, active: v.keyset.keys.map(k => k.kid), revoked: v.keyset.revoked || [] }, now); return { commit: true, result: { ok: true, seq: v.keyset.seq } }; });
}
const ctEq = async (a, b) => { const x = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(a)))), y = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(b)))); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return d === 0; };
/** Worker adapter. GET manifest/part are public (signed + content-addressed). POST needs the stage key (X-Tgn-Key); going live / rollback ALSO need an owner-signed approval token. */
export async function handleInstant(request, env, u, json, cors = {}) {
  const store = env.INSTANT_STORE || (env.DB ? d1Store(env.DB) : null), kv = env.PENDING, jh = { ...cors, "Content-Type": "application/json" };
  const ctx = () => ({ store, kv, kid: env.NATIVE_KID || "op-1", priv: env.NATIVE_CONFIG_PRIV ? JSON.parse(env.NATIVE_CONFIG_PRIV) : null, roots: JSON.parse(env.NATIVE_ROOT_PUB || "[]"), approvers: JSON.parse(env.NATIVE_APPROVER_PUB || "[]"), actor: "stage-key" });
  const keyOk = async () => !!env.TGN_KEY && await ctEq(request.headers.get("X-Tgn-Key") || "", env.TGN_KEY);
  // brute-force throttle for the owner endpoints: only FAILED key attempts count (10 per minute per client), the owner is never throttled while the key is right
  const failedKey = async () => { if (!kv) return false; const k = "rl:inst:" + (request.headers.get("CF-Connecting-IP") || "x") + ":" + Math.floor(Date.now() / 60000); const n = +(await kv.get(k).catch(() => 0) || 0); await kv.put(k, String(n + 1), { expirationTtl: 120 }).catch(() => {}); failedKey.last = n >= 10; return failedKey.last; };
  if (u.pathname === "/v1/native-manifest" && request.method === "GET") { if (!store) return json({ error: "no_state_store" }, 503); const b = await getBundle({ store }, u.searchParams.get("channel") === "staging" ? "staging" : "live"); if (!b) return json({ error: "none" }, 404);
    const h = { ...jh, ETag: '"' + b.etag + '"', "Cache-Control": "public, max-age=30" }; if (request.headers.get("If-None-Match") === h.ETag) return new Response(null, { status: 304, headers: h }); return new Response(JSON.stringify(b), { headers: h }); }
  const pm = u.pathname.match(/^\/v1\/native-part\/([0-9a-f]{64})$/); if (pm && request.method === "GET") { const p = await getPart(kv, pm[1]); return p ? new Response(p, { headers: { ...jh, "Cache-Control": "public, max-age=31536000, immutable" } }) : json({ error: "none" }, 404); }
  if (u.pathname === "/v1/native-release" || u.pathname === "/v1/native-keyset") { if (!(await keyOk())) { const lim = await failedKey(); return json(lim ? { error: "rate_limited" } : { error: "forbidden" }, lim ? 429 : 403); } if (!store) return json({ error: "no_state_store" }, 503);
    if (request.method === "GET" && u.pathname === "/v1/native-release") { const s = await loadState(store); return json({ live: s.live && P(s.live), staging: s.staging && P(s.staging), keyset: s.keyset && P(s.keyset), releases: s.releases.slice(0, 20), audit: s.audit.slice(0, 50), refresh: REFRESH }); }
    if (request.method !== "POST") return null; const body = await request.text(); if (body.length > 200000) return json({ error: "too_large" }, 413); const b = JSON.parse(body || "{}"), c = ctx();
    if (u.pathname === "/v1/native-keyset") { if (!c.roots.length) return json({ error: "no_root_keys_configured" }, 503); const r = await publishKeyset(c, b.keyset); return json(r, r.ok ? 200 : 400); }
    if (!c.priv) return json({ error: "no_signing_key" }, 503);
    if (b.action === "stage") { const r = await stage(c, b); return json(r, r.ok ? 200 : 400); }
    if (b.action === "approve" || b.action === "rollback") { if (!c.approvers.length) return json({ error: "no_approver_configured" }, 503); const r = b.action === "approve" ? await approve(c, { id: String(b.id || ""), token: b.token }) : await rollback(c, { token: b.token }); return json(r, r.ok ? 200 : r.busy ? 409 : 403); }
    return json({ ok: false, errors: ["unknown action"] }, 400); }
  return null;
}
