// Server-driven native configuration (Najda Native). DATA ONLY: flags, kill switches, rollout percentages, regional availability, categories, string overrides, a notice.
// No code, scripts or URLs are ever delivered; clients validate everything again, verify the ECDSA signature when a public key is embedded, cache the last known good
// copy, and fall back to the compiled-in defaults. Old app builds keep working: unknown fields are ignored and `cap` selects what a build understands.
export const SCHEMA = 1;
export const KILL_KEYS = ["publish", "map", "translate", "google", "push", "feed", "clips", "services", "auth"];
export const CAP_KEYS = ["privateLocation"];   // behaviours a build may switch on once the backend (rules) supports them
// protected flows (same list the Instant Update validator enforces): sign-in and emergency can never be switched off or re-worded remotely
const PROT_KILL = ["auth"], PROT_FEATURE = ["emergency"], PROT_KEY = /^(emergency|sos|auth|consent|permissions|payments|delete_account)[._]/;
export const FEATURE_KEYS = ["hub", "feed", "clips", "adopt", "lost", "map", "rescue", "volunteers", "commerce", "clinics", "emergency"];
const KEY_RE = /^[a-z0-9_.]{1,64}$/, ID_RE = /^[A-Za-z0-9_-]{1,24}$/, LANG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/, COND_RE = /^[a-z]{2,24}$/;
const bad = (errs, m) => { errs.push(m); return null; };

/** Validates + normalizes a stored/uploaded config. Returns { ok, config, errors }. Unknown top-level keys are dropped, never trusted. */
export function sanitizeNativeConfig(raw) {
  const errors = []; const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : (errors.push("not an object"), {}); const c = { schema: SCHEMA, rev: 0 };
  if (!Number.isInteger(r.rev) || r.rev < 1 || r.rev > 1e9) errors.push("rev must be an integer >= 1"); else c.rev = r.rev;
  c.killSwitches = {}; for (const [k, v] of Object.entries(r.killSwitches || {})) { if (!KILL_KEYS.includes(k)) { errors.push("unknown kill switch " + k); continue; } if (typeof v !== "boolean") { errors.push("kill switch " + k + " must be boolean"); continue; } if (v && PROT_KILL.includes(k)) { errors.push("kill switch " + k + " is protected"); continue; } if (v) c.killSwitches[k] = true; }
  c.rollout = {}; for (const [k, v] of Object.entries(r.rollout || {})) { if (!KILL_KEYS.includes(k)) { errors.push("unknown rollout feature " + k); continue; } if (!Number.isInteger(v) || v < 0 || v > 100) { errors.push("rollout " + k + " must be 0..100"); continue; } c.rollout[k] = v; }
  c.capabilities = {}; for (const [k, v] of Object.entries(r.capabilities || {})) { if (!CAP_KEYS.includes(k) || typeof v !== "boolean") { errors.push("bad capability " + k); continue; } if (v) c.capabilities[k] = true; }
  c.minBuild = {}; for (const p of ["android", "ios"]) if (r.minBuild && r.minBuild[p] != null) { if (!Number.isInteger(r.minBuild[p]) || r.minBuild[p] < 0) errors.push("minBuild." + p); else c.minBuild[p] = r.minBuild[p]; }
  c.regions = {}; for (const [id, v] of Object.entries(r.regions || {})) { if (!ID_RE.test(id)) { errors.push("bad region id " + id); continue; } const o = {}; if (v && v.enabled === false) o.enabled = false;
    o.features = {}; for (const [f, b] of Object.entries((v && v.features) || {})) { if (!FEATURE_KEYS.includes(f) || typeof b !== "boolean") { errors.push(`region ${id}: bad feature ${f}`); continue; } if (b === false && PROT_FEATURE.includes(f)) { errors.push(`region ${id}: feature ${f} is protected`); continue; } o.features[f] = b; } c.regions[id] = o; }
  c.categories = {}; if (r.categories && r.categories.rescue) { if (!Array.isArray(r.categories.rescue) || r.categories.rescue.length > 40) errors.push("categories.rescue must be an array (<=40)"); else c.categories.rescue = r.categories.rescue.filter(x => x && COND_RE.test(x.key || "")).map(x => ({ key: x.key, order: Number.isInteger(x.order) ? x.order : 0, enabled: x.enabled !== false })); }
  c.translations = {}; let n = 0; for (const [lang, m] of Object.entries(r.translations || {})) { if (!LANG_RE.test(lang) || !m || typeof m !== "object") { errors.push("bad translations language " + lang); continue; } c.translations[lang] = {};
    for (const [k, v] of Object.entries(m)) { if (!KEY_RE.test(k) || PROT_KEY.test(k) || typeof v !== "string" || v.length > 400 || /[<>]|javascript:|data:text/i.test(v) || ++n > 600) { errors.push("rejected string " + lang + "." + k); continue; } c.translations[lang][k] = v; } }
  c.sections = {}; if (r.sections && r.sections.discover) { if (!Array.isArray(r.sections.discover) || r.sections.discover.length > 12) errors.push("sections.discover"); else c.sections.discover = r.sections.discover.filter(x => x && ["feed", "clips", "map", "services"].includes(x.id)).map(x => ({ id: x.id, order: Number.isInteger(x.order) ? x.order : 0, enabled: x.enabled !== false })); }
  if (r.notice) { const t = r.notice.text || {}, o = { id: String(r.notice.id || "").slice(0, 24), severity: r.notice.severity === "warn" ? "warn" : "info", until: Number.isFinite(r.notice.until) ? r.notice.until : 0, text: {} };
    for (const [l, v] of Object.entries(t)) if (LANG_RE.test(l) && typeof v === "string" && v.length <= 240 && !/[<>]/.test(v)) o.text[l] = v; if (ID_RE.test(o.id) && Object.keys(o.text).length) c.notice = o; else errors.push("bad notice"); }
  return { ok: errors.length === 0, config: c, errors };
}

/** What a given client gets: only capabilities it declares (cap), merged hub flags, and an update hint. */
export function buildNativeConfigResponse(stored, hubFlags, q = {}) {
  const base = stored ? sanitizeNativeConfig(stored).config : { schema: SCHEMA, rev: 0, killSwitches: {}, rollout: {}, minBuild: {}, regions: {}, categories: {}, translations: {}, sections: {} };
  const cap = Math.max(1, Math.min(SCHEMA, +q.cap || 1)), build = +q.build || 0, app = q.app === "ios" ? "ios" : "android", out = { schema: cap, rev: base.rev, flags: hubFlags || {}, killSwitches: base.killSwitches, capabilities: base.capabilities || {}, rollout: base.rollout, regions: base.regions, categories: base.categories, translations: base.translations, sections: base.sections };
  if (base.notice && (!base.notice.until || base.notice.until > Date.now())) out.notice = base.notice;
  const min = base.minBuild[app] || 0; out.update = { required: !!(min && build && build < min), minBuild: min };
  return out;
}

/** Deterministic rollout bucket 0..99 for (install, feature): the same install always lands in the same bucket (FNV-1a). Mirrored in Kotlin and Swift. */
export function rolloutBucket(install, feature) { let h = 0x811c9dc5; for (const ch of new TextEncoder().encode(install + "|" + feature)) { h ^= ch; h = Math.imul(h, 0x01000193) >>> 0; } return h % 100; }
export const rolloutOn = (cfg, install, feature) => { const p = cfg.rollout && cfg.rollout[feature]; return p == null ? true : rolloutBucket(install, feature) < p; };

const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** ECDSA P-256 / SHA-256 signature of the exact response body (IEEE P1363 r||s, base64). priv = JWK (private); clients embed only the public key. */
export async function signBody(body, privJwk) { const k = await crypto.subtle.importKey("jwk", typeof privJwk === "string" ? JSON.parse(privJwk) : privJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]); return b64(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, new TextEncoder().encode(body)))); }
export async function verifyBody(body, sig, pubJwk) { const k = await crypto.subtle.importKey("jwk", pubJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]); return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, unb64(sig), new TextEncoder().encode(body)); }
