// Najda Instant Update: data-only server-driven UI, shared by the Worker, the Lab demo and (as the reference spec) the SwiftUI / Compose clients.
// NOTHING here is code. The server ships DATA (screen trees, tokens, strings, flags). Each native client owns the registry of components it was built and
// store-reviewed with; a node it does not know is replaced by its fallback or skipped. No scripts, no URLs, no expressions, no executable payloads.
import { sanitizeNativeConfig } from "../../native-config.js";
export const UI_SCHEMA = 2;                       // highest UI schema this module understands. 1 = flags/strings only (legacy config), 2 = screens + tokens + manifest
export const PROTECTED = ["emergency", "sos", "auth", "consent", "permissions", "payments", "delete-account"];   // compiled into the app; remote data can never replace them
export const ROUTES = ["home", "cats", "create", "network", "profile", "search", "inbox", "activity", "petpass", "ai", "clips", "stories", "radar", "matches", "deals", "live", "discussions", "communities"];
export const SHEETS = ["share", "city", "filters"];
export const SHARE_KINDS = ["app", "cat", "listing"];
export const SOURCES = ["feed.adopt", "feed.lost", "clips", "services"];   // native components bind to existing, validated endpoints: the tree never carries URLs
// since = first client UI cap that implements the component. container = may have children. props = allowed props with a type check.
export const COMPONENTS = {
  stack: { since: 1, container: true, props: { gap: "n8" } }, row: { since: 1, container: true, props: { gap: "n8", wrap: "bool" } },
  card: { since: 1, container: true, props: { tone: "tone" } }, spacer: { since: 1, props: { size: "n8" } }, divider: { since: 1 },
  text: { since: 1, props: { text: "i18n", style: "tstyle" } }, badge: { since: 1, props: { text: "i18n", tone: "tone" } },
  banner: { since: 1, props: { title: "i18n", body: "i18n", tone: "tone", action: "action" } }, button: { since: 1, props: { label: "i18n", action: "action", kind: "bkind" } },
  tileGrid: { since: 1, container: true, props: { cols: "cols" } }, tile: { since: 1, props: { icon: "icon", label: "i18n", action: "action" } },
  storiesRow: { since: 1, props: {} }, catCard: { since: 2, props: { source: "source", action: "action" } }, serviceList: { since: 2, props: { source: "source" } }, radarSummary: { since: 3, props: {} },
};
const REQUIRED = { text: ["text"], button: ["label"], tile: ["label", "icon"], banner: ["title"], badge: ["text"], catCard: ["source"], serviceList: ["source"] };   // accessibility: every tappable/readable element carries a text label (icon-only controls are rejected)
export const COMPONENT_CAP = Math.max(...Object.values(COMPONENTS).map(c => c.since));
const ICONS = ["compass", "paw", "heart", "search", "map", "bell", "people", "radar", "deal", "disc", "live", "vet", "plus", "star"], TONES = ["plain", "accent", "calm", "warn"], TSTYLES = ["title", "body", "caption"], BKINDS = ["primary", "secondary"];
const TXT_BAD = /[<>]|javascript:|data:text|https?:|\{\{|\$\{|eval\(/i, ID_RE = /^[a-z][a-z0-9-]{0,31}$/, KEY_RE = /^[a-z0-9_.]{1,64}$/;
export const LIMITS = { depth: 8, nodes: 150, bytes: 65536, str: 200 };

// ---------- design tokens: dynamic, but bounded and accessible ----------
const ROLES = ["bg", "surface", "text", "muted", "accent", "onAccent"];
export const CONTRAST_MIN = 4.5;
const hex = h => { const m = /^#([0-9a-f]{6})$/i.exec(h || ""); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const lum = rgb => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(rgb[0]) + .7152 * f(rgb[1]) + .0722 * f(rgb[2]); };
export const contrast = (a, b) => { const x = hex(a), y = hex(b); if (!x || !y) return 0; const l1 = lum(x), l2 = lum(y); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
/** tokens = { night:{bg,surface,text,muted,accent,onAccent}, dawn:{...}, radius:0..28, space:.75..1.25, font:.9..1.15 }. Danger/emergency colours are NOT tokens: they are compiled in. */
export function sanitizeTokens(raw) {
  const errors = [], t = { night: {}, dawn: {}, radius: 16, space: 1, font: 1 }, r = raw && typeof raw === "object" ? raw : (errors.push("tokens: not an object"), {});
  for (const mode of ["night", "dawn"]) { const m = r[mode] || {}; for (const k of Object.keys(m)) if (!ROLES.includes(k)) errors.push(`tokens.${mode}: unknown role ${k}`);
    for (const k of ROLES) { if (!hex(m[k])) errors.push(`tokens.${mode}.${k}: needs #rrggbb`); else t[mode][k] = m[k].toLowerCase(); }
    if (!errors.length || ROLES.every(k => t[mode][k])) for (const [a, b] of [["text", "bg"], ["text", "surface"], ["muted", "bg"], ["muted", "surface"], ["onAccent", "accent"], ["accent", "bg"]]) if (t[mode][a] && t[mode][b] && contrast(t[mode][a], t[mode][b]) < CONTRAST_MIN) errors.push(`tokens.${mode}: ${a} on ${b} contrast ${contrast(t[mode][a], t[mode][b]).toFixed(2)} < ${CONTRAST_MIN}`); }
  const num = (k, lo, hi, d) => { if (r[k] == null) return d; if (typeof r[k] !== "number" || r[k] < lo || r[k] > hi) { errors.push(`tokens.${k}: ${lo}..${hi}`); return d; } return r[k]; };
  t.radius = num("radius", 0, 28, 16); t.space = num("space", .75, 1.25, 1); t.font = num("font", .9, 1.15, 1);
  return { ok: !errors.length, tokens: t, errors };
}

// ---------- screens ----------
const okText = s => typeof s === "string" && s.length > 0 && s.length <= LIMITS.str && !TXT_BAD.test(s);
const i18nOk = v => v && typeof v === "object" && ((v.t && KEY_RE.test(v.t)) || (Object.keys(v).length && Object.entries(v).every(([l, s]) => /^[a-z]{2,3}$/.test(l) && okText(s))));
function checkAction(a, errs, at) { if (a == null) return; if (typeof a !== "object") return errs.push(at + ": action must be an object"); const { type, to } = a;
  if (type === "navigate") { if (!ROUTES.includes(to)) errs.push(`${at}: navigate to unknown route ${to}`); } else if (type === "back") { } else if (type === "sheet") { if (!SHEETS.includes(to)) errs.push(`${at}: unknown sheet ${to}`); }
  else if (type === "share") { if (!SHARE_KINDS.includes(to)) errs.push(`${at}: unknown share kind ${to}`); } else if (type === "report") { }   // opens the compiled-in emergency flow
  else errs.push(`${at}: action type ${type} is not allowed`); if (Object.keys(a).some(k => !["type", "to"].includes(k))) errs.push(at + ": action has extra fields"); }
function checkNode(n, d, cnt, errs, at) {
  if (++cnt.n > LIMITS.nodes) { errs.push("too many nodes"); return; } if (d > LIMITS.depth) { errs.push(at + ": too deep"); return; }
  if (!n || typeof n !== "object") return errs.push(at + ": node must be an object"); const def = COMPONENTS[n.c]; if (!def) return errs.push(`${at}: unknown component ${n.c}`);
  if (def.since > 1 && n.fb == null && !(cnt.minCap >= def.since)) errs.push(`${at}: ${n.c} needs a fallback (fb) so older clients still render something`);
  for (const rq of REQUIRED[n.c] || []) if (!(n.p && n.p[rq] != null)) errs.push(`${at}: ${n.c} requires ${rq}`);
  if (n.id != null && !ID_RE.test(n.id)) errs.push(at + ": bad node id");
  if (Array.isArray(n.k)) { const ids = n.k.map(c => c && c.id).filter(Boolean); if (new Set(ids).size !== ids.length) errs.push(at + ": duplicate sibling ids (list identity must come from the element)"); }
  for (const [k, v] of Object.entries(n.p || {})) { const ty = def.props && def.props[k]; if (!ty) { errs.push(`${at}: prop ${k} not allowed on ${n.c}`); continue; }
    if (ty === "i18n" ? !i18nOk(v) : ty === "action" ? (checkAction(v, errs, at + "." + k), false) : ty === "tone" ? !TONES.includes(v) : ty === "tstyle" ? !TSTYLES.includes(v) : ty === "bkind" ? !BKINDS.includes(v) : ty === "icon" ? !ICONS.includes(v) : ty === "source" ? !SOURCES.includes(v) : ty === "cols" ? ![2, 3, 4].includes(v) : ty === "n8" ? !(Number.isInteger(v) && v >= 0 && v <= 48) : ty === "bool" ? typeof v !== "boolean" : false) errs.push(`${at}: bad value for ${k}`); }
  if (n.k != null) { if (!def.container || !Array.isArray(n.k)) errs.push(`${at}: ${n.c} cannot have children`); else n.k.forEach((c, i) => checkNode(c, d + 1, cnt, errs, `${at}/${n.c}[${i}]`)); }
  if (n.fb != null) { if (n.fb.c && COMPONENTS[n.fb.c] && COMPONENTS[n.fb.c].since > (def.since || 1) && def.since > 1) errs.push(at + ": fallback must not be newer than the node"); checkNode(n.fb, d + 1, cnt, errs, at + ".fb"); }
}
export function sanitizeScreens(raw) {
  const errors = [], out = {}; if (!raw || typeof raw !== "object") return { ok: false, screens: {}, errors: ["screens: not an object"] };
  if (JSON.stringify(raw).length > LIMITS.bytes) errors.push("screens: over size limit");
  for (const [id, s] of Object.entries(raw)) { if (!ID_RE.test(id)) { errors.push("bad screen id " + id); continue; } if (PROTECTED.includes(id)) { errors.push(`screen ${id} is protected and compiled into the app`); continue; }
    if (!Number.isInteger(s.v) || s.v < 1) errors.push(id + ": v must be an integer >= 1"); const cnt = { n: 0, minCap: s.minCap || 1 }, e = []; checkNode(s.root, 1, cnt, e, id); errors.push(...e); if (!e.length) out[id] = { v: s.v, minCap: Math.max(1, Math.min(UI_SCHEMA + 1, s.minCap || 1)), title: s.title || null, root: s.root }; }
  return { ok: !errors.length, screens: out, errors };
}
/** What one client actually renders: nodes newer than its UI cap (or unknown to it) become their fallback or vanish. Old builds therefore keep working. */
export function resolveTree(node, cap, known = COMPONENTS) {
  const d = known[node.c]; if (!d || d.since > cap) return node.fb ? resolveTree(node.fb, cap, known) : null;
  const o = { c: node.c, p: node.p || {} }; if (node.id) o.id = node.id; if (node.k) o.k = node.k.map(k => resolveTree(k, cap, known)).filter(Boolean); return o;
}
export const text = (v, lang, tr = {}) => !v ? "" : v.t ? ((tr[lang] || {})[v.t] ?? (tr.en || {})[v.t] ?? "") : (v[lang] ?? v.en ?? Object.values(v)[0] ?? "");

// ---------- release parts + signed manifest ----------
export const PARTS = ["config", "tokens", "screens", "i18n"];
const enc = s => new TextEncoder().encode(s);
export const canon = o => JSON.stringify(o, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
export async function sha256(s) { const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc(s))); return [...h].map(b => b.toString(16).padStart(2, "0")).join(""); }
const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const ALG = { name: "ECDSA", namedCurve: "P-256" };
export async function signText(t, privJwk) { const k = await crypto.subtle.importKey("jwk", privJwk, ALG, false, ["sign"]); return b64(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc(t)))); }
export async function verifyText(t, sig, pubJwk) { try { const k = await crypto.subtle.importKey("jwk", pubJwk, ALG, false, ["verify"]); return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, unb64(sig), enc(t)); } catch { return false; } }
/** Validates every part of a candidate release (the same checks run at stage time on the server and again on the client). Returns { ok, parts(normalised), errors }. */
export function validateParts(p) {
  const errors = [], out = {}; const c = sanitizeNativeConfig(p.config || {}); if (!c.ok) errors.push(...c.errors.map(e => "config: " + e)); out.config = c.config;
  const t = sanitizeTokens(p.tokens); errors.push(...t.errors); out.tokens = t.tokens; const s = sanitizeScreens(p.screens || {}); errors.push(...s.errors); out.screens = s.screens;
  const tr = {}; for (const [l, m] of Object.entries(p.i18n || {})) { if (!/^[a-z]{2,3}$/.test(l) || typeof m !== "object") { errors.push("i18n: bad language " + l); continue; } tr[l] = {}; for (const [k, v] of Object.entries(m)) { if (!KEY_RE.test(k) || !okText(v)) errors.push(`i18n.${l}.${k}: rejected`); else tr[l][k] = v; } } out.i18n = tr;
  return { ok: !errors.length, parts: out, errors };
}
export async function buildManifest({ rev, prev, channel, parts, notes, minCap = 1, approvedBy = null, now = Date.now(), rollbackOf = null }) {
  const m = { kind: "najda.manifest", v: 1, rev, prev: prev || 0, channel, issuedAt: now, minCap, notes: String(notes || "").slice(0, 160), approvedBy, rollbackOf, parts: {} };
  for (const k of PARTS) m.parts[k] = await sha256(canon(parts[k] ?? {})); return m;
}
/**
 * Reference CLIENT. Mirrors what SwiftUI / Compose must do (see docs/instant-update-architecture.md).
 * store = { get(), set(x) } holding { manifest, parts } of the last good release; fetchManifest() -> { manifest, sig }; fetchPart(name, sha) -> object.
 * Order: verify signature -> channel/rev rules -> download parts -> verify every hash -> validate every part -> swap atomically. Any failure keeps the cache.
 */
export function createClient({ pub, store, fetchManifest, fetchPart, cap = UI_SCHEMA, channel = "live", compiled }) {
  const log = [];
  const note = (ok, msg) => { log.push({ ok, msg, at: Date.now() }); return { ok, msg }; };
  async function refresh() {
    let r; try { r = await fetchManifest(); } catch (e) { return note(false, "offline or server error: keeping cached release"); }
    const { manifest: m, sig } = r || {}; if (!m || !sig) return note(false, "no manifest");
    if (!(await verifyText(canon(m), sig, pub))) return note(false, "REJECTED: bad signature (tamper or wrong key)");
    if (m.kind !== "najda.manifest" || m.v !== 1) return note(false, "REJECTED: unknown manifest format");
    if (m.channel !== channel) return note(false, `REJECTED: channel ${m.channel} is not ${channel}`);
    if (m.minCap > cap) return note(false, "kept cache: release needs a newer app build");
    const cur = store.get(); if (cur && m.rev < cur.manifest.rev) return note(false, `REJECTED: rev ${m.rev} is older than installed ${cur.manifest.rev} (replay)`);
    if (cur && m.rev === cur.manifest.rev) return note(true, "up to date");
    const got = {}; try { for (const k of PARTS) got[k] = await fetchPart(k, m.parts[k]); } catch (e) { return note(false, "part download failed: keeping cache"); }
    for (const k of PARTS) if ((await sha256(canon(got[k]))) !== m.parts[k]) return note(false, `REJECTED: ${k} hash mismatch (tampered part)`);
    const v = validateParts(got); if (!v.ok) return note(false, "REJECTED: release failed client validation: " + v.errors[0]);
    store.set({ manifest: m, parts: v.parts }); return note(true, `applied rev ${m.rev}${m.rollbackOf ? " (rollback of " + m.rollbackOf + ")" : ""}`);
  }
  /** Screen for display: protected ids are ALWAYS the compiled-in version, whatever the cache or server says. */
  function screen(id) { if (PROTECTED.includes(id)) return { source: "compiled", tree: compiled[id] }; const cur = store.get(), s = cur && cur.parts.screens[id];
    if (s && s.minCap <= cap) { const t = resolveTree(s.root, cap); if (t) return { source: "remote", rev: cur.manifest.rev, tree: t }; } return { source: "compiled", tree: compiled[id] || null }; }
  const tokens = () => (store.get() && store.get().parts.tokens) || compiled.tokens, strings = () => (store.get() && store.get().parts.i18n) || compiled.i18n || {};
  return { refresh, screen, tokens, strings, log, rev: () => (store.get() ? store.get().manifest.rev : 0) };
}
