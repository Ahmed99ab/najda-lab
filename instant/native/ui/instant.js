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
const TXT_BAD = /[<>]|javascript:|data:text|https?:|\{\{|\$\{|eval\(|\b(tel|mailto|sms|intent|file|ftp|whatsapp):|www\./i, PHONE_RE = /[0-9٠-٩۰-۹]{5,}/, ID_RE = /^[a-z][a-z0-9-]{0,31}$/, KEY_RE = /^[a-z0-9_.]{1,64}$/;
export const PROTECTED_KILL = ["auth"], PROTECTED_FEATURES = ["emergency"], PROT_KEY = /^(emergency|sos|auth|consent|permissions|payments|delete_account)[._]/;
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
const okText = s => typeof s === "string" && s.length > 0 && s.length <= LIMITS.str && !TXT_BAD.test(s) && !PHONE_RE.test(s.replace(/[\s\-().,]/g, ""));   // no phone numbers in remote copy: a remote string must never be able to show a fake emergency number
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
  for (const [id, s] of Object.entries(raw)) { if (!ID_RE.test(id)) { errors.push("bad screen id " + id); continue; } if (PROTECTED.includes(id)) { errors.push(`screen ${id} is protected and compiled into the app`); continue; } if (!ROUTES.includes(id)) { errors.push(`screen ${id} is not a compiled destination`); continue; }
    if (!Number.isInteger(s.v) || s.v < 1) errors.push(id + ": v must be an integer >= 1"); const cnt = { n: 0, minCap: s.minCap || 1 }, e = []; checkNode(s.root, 1, cnt, e, id); errors.push(...e); if (!e.length) out[id] = { v: s.v, minCap: Math.max(1, Math.min(UI_SCHEMA + 1, s.minCap || 1)), title: s.title || null, root: s.root }; }
  return { ok: !errors.length, screens: out, errors };
}
/** What one client actually renders: nodes newer than its UI cap (or unknown to it) become their fallback or vanish. Old builds therefore keep working. */
export function resolveTree(node, cap, known = COMPONENTS) {
  const d = known[node.c]; if (!d || d.since > cap) return node.fb ? resolveTree(node.fb, cap, known) : null;
  const o = { c: node.c, p: node.p || {} }; if (node.id) o.id = node.id; if (node.k) o.k = node.k.map(k => resolveTree(k, cap, known)).filter(Boolean); return o;
}
export const text = (v, lang, tr = {}) => !v ? "" : v.t ? ((tr[lang] || {})[v.t] ?? (tr.en || {})[v.t] ?? "") : (v[lang] ?? v.en ?? Object.values(v)[0] ?? "");

// ---------- crypto envelope: signatures over RAW BYTES, identical on the Worker, Swift and Kotlin ----------
// A signed object is { payload: "<exact JSON text>", sig: base64(r||s, 64 bytes), kid }. The signed message is UTF-8("<domain>\n" + payload). Nobody re-serialises JSON before verifying,
// so no platform needs a canonical-JSON implementation. Domains make a signature made for one purpose useless for another. Parts are hashed as the exact bytes served (sha256, lowercase hex).
export const DOMAIN = { manifest: "najda-manifest-v1", keyset: "najda-keyset-v1", approval: "najda-approval-v1" };
export const PARTS = ["config", "tokens", "screens", "i18n"];
const enc = s => new TextEncoder().encode(s), ALG = { name: "ECDSA", namedCurve: "P-256" }, SIGN = { name: "ECDSA", hash: "SHA-256" };
export const canon = o => JSON.stringify(o, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
export const hexOf = u8 => [...u8].map(b => b.toString(16).padStart(2, "0")).join("");
export const sha256 = async s => hexOf(new Uint8Array(await crypto.subtle.digest("SHA-256", typeof s === "string" ? enc(s) : s)));
const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** pub = base64 of the 65-byte uncompressed point (04||x||y): CryptoKit `P256.Signing.PublicKey(x963Representation:)`, JCA via x/y, WebCrypto `raw`. */
export async function genKey() { const kp = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]); return { priv: await crypto.subtle.exportKey("jwk", kp.privateKey), pub: b64(new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey))) }; }
export async function signEnv(domain, payload, kid, privJwk) { const k = await crypto.subtle.importKey("jwk", privJwk, ALG, false, ["sign"]); return { payload, sig: b64(new Uint8Array(await crypto.subtle.sign(SIGN, k, enc(domain + "\n" + payload)))), kid }; }
export async function verifyEnv(domain, env, pubB64) { try { if (!env || typeof env.payload !== "string" || typeof env.sig !== "string") return false; const s = unb64(env.sig); if (s.length !== 64) return false;
  return await crypto.subtle.verify(SIGN, await crypto.subtle.importKey("raw", unb64(pubB64), ALG, false, ["verify"]), s, enc(domain + "\n" + env.payload)); } catch { return false; } }
const J = s => { try { return JSON.parse(s); } catch { return null; } };
const no = why => ({ ok: false, why });

// ---------- trust chain: compiled-in ROOT keys -> keyset (signed by a root) -> operational signing keys -> manifests ----------
// Roots live OFFLINE with the owner (never on the Worker, never in CI). The Worker holds only an operational key. Rotation, revocation and recovery are keyset changes, not app releases.
/** keyset payload: { kind:"najda.keyset", v:1, seq, epoch, issuedAt, keys:[{kid,pub,notBefore,notAfter|null}], revoked:[kid], revokedRoots:[rootKid] }. seq only ever increases. epoch (default 1) is raised only after a key compromise: releases of an older epoch are void and the revision floor restarts, so a leaked key cannot poison the floor with a huge revision. */
export async function verifyKeyset(env, { roots, floorSeq = 0, revokedRoots = [] }) {
  const root = (roots || []).find(r => r.kid === (env && env.kid)); if (!root) return no("keyset signed by an unknown root"); if (revokedRoots.includes(root.kid)) return no("keyset signed by a revoked root");
  if (!(await verifyEnv(DOMAIN.keyset, env, root.pub))) return no("bad keyset signature"); const k = J(env.payload);
  if (!k || k.kind !== "najda.keyset" || k.v !== 1 || !Number.isInteger(k.seq) || !Array.isArray(k.keys) || (k.epoch != null && !(Number.isInteger(k.epoch) && k.epoch >= 1)) || k.keys.some(x => !x || typeof x.kid !== "string" || typeof x.pub !== "string" || !Number.isFinite(x.notBefore))) return no("bad keyset format");
  if ((k.revokedRoots || []).includes(root.kid)) return no("a keyset cannot be signed by a root it revokes"); if (k.seq < floorSeq) return no(`keyset seq ${k.seq} is older than ${floorSeq} (rollback)`);
  return { ok: true, keyset: k, root: root.kid };
}
export async function verifyManifest(env, keyset, { channel = "live", cap = UI_SCHEMA, floorRev = 0 } = {}) {
  const key = keyset.keys.find(x => x.kid === (env && env.kid)); if (!key) return no("unknown signing key"); if ((keyset.revoked || []).includes(key.kid)) return no("signing key revoked");
  if (!(await verifyEnv(DOMAIN.manifest, env, key.pub))) return no("bad signature (tamper or wrong key)"); const m = J(env.payload);
  if (!m || m.kind !== "najda.manifest" || m.v !== 1) return no("unknown manifest format"); if (m.kid !== key.kid) return no("manifest kid does not match its signer");
  if (m.issuedAt < key.notBefore || (key.notAfter != null && m.issuedAt > key.notAfter)) return no("signing key was not valid when this was issued");
  if ((m.epoch || 1) !== (keyset.epoch || 1)) return no(`release belongs to trust epoch ${m.epoch || 1}, current is ${keyset.epoch || 1}`); if (m.channel !== channel) return no(`channel ${m.channel} is not ${channel}`); if (m.minCap > cap) return { ok: false, soft: true, why: "release needs a newer app build" };
  if (m.rev < floorRev) return no(`rev ${m.rev} is older than installed ${floorRev} (replay)`); return { ok: true, manifest: m, key: key.kid };
}
export const verifyPart = async (raw, sha) => typeof raw === "string" && /^[0-9a-f]{64}$/.test(sha) && (await sha256(raw)) === sha;

// ---------- owner approval tokens: the stage key can NEVER make anything live ----------
// The owner signs { action, target, manifestSha, nonce, exp } with an approver key that exists only on the owner's device; the Worker holds the PUBLIC half. A token is bound to one release (by manifest hash),
// is short-lived (<= 15 min), one-time (nonce recorded in the same atomic write that goes live) and recorded in the audit trail.
export const APPROVAL_MAX_MS = 15 * 60e3;
export async function makeApproval(action, target, manifestSha, kid, privJwk, now = Date.now(), ttl = 10 * 60e3) { const nonce = hexOf(crypto.getRandomValues(new Uint8Array(16)));
  return signEnv(DOMAIN.approval, canon({ kind: "najda.approval", v: 1, action, target: String(target), manifestSha: manifestSha || null, nonce, iat: now, exp: now + ttl }), kid, privJwk); }
export async function verifyApproval(env, approvers, { action, target, manifestSha = null, now = Date.now(), usedNonces = [] }) {
  const ap = (approvers || []).find(a => a.kid === (env && env.kid)); if (!ap) return no("not an authorised approver"); if (!(await verifyEnv(DOMAIN.approval, env, ap.pub))) return no("bad approval signature"); const a = J(env.payload);
  if (!a || a.kind !== "najda.approval" || a.v !== 1) return no("bad approval format"); if (a.action !== action) return no("approval is for a different action"); if (a.target !== String(target)) return no("approval is for a different release");
  if (manifestSha != null && a.manifestSha !== manifestSha) return no("approval does not match the staged content (changed after review)"); if (typeof a.nonce !== "string" || !/^[0-9a-f]{16,64}$/.test(a.nonce)) return no("bad nonce");
  if (usedNonces.includes(a.nonce)) return no("approval already used (replay)"); if (!(a.exp > now)) return no("approval expired"); if (a.exp - now > APPROVAL_MAX_MS) return no("approval lifetime too long");
  return { ok: true, approval: a, kid: ap.kid };
}

// ---------- release building, validation, compatibility, store-compliance report ----------
export function validateParts(p) {
  const errors = [], out = {}; const c = sanitizeNativeConfig(p.config || {}); if (!c.ok) errors.push(...c.errors.map(e => "config: " + e)); out.config = c.config;
  for (const k of PROTECTED_KILL) { if (c.config.killSwitches && c.config.killSwitches[k]) errors.push(`config: kill switch ${k} is protected (sign-in and emergency never depend on remote config)`); if (c.config.rollout && c.config.rollout[k] != null) errors.push(`config: rollout ${k} is protected`); }
  for (const [rid, rg] of Object.entries(c.config.regions || {})) for (const f of PROTECTED_FEATURES) if (rg.features && rg.features[f] === false) errors.push(`config: region ${rid} cannot disable ${f}`);
  const t = sanitizeTokens(p.tokens); errors.push(...t.errors); out.tokens = t.tokens; const s = sanitizeScreens(p.screens || {}); errors.push(...s.errors); out.screens = s.screens;
  const tr = {}; for (const [l, m] of Object.entries(p.i18n || {})) { if (!/^[a-z]{2,3}$/.test(l) || typeof m !== "object") { errors.push("i18n: bad language " + l); continue; } tr[l] = {}; for (const [k, v] of Object.entries(m)) { if (!KEY_RE.test(k) || !okText(v)) errors.push(`i18n.${l}.${k}: rejected`); else if (PROT_KEY.test(k)) errors.push(`i18n.${l}.${k}: protected namespace (emergency, sign-in, consent, permissions and payments strings are compiled into the app)`); else tr[l][k] = v; } } out.i18n = tr;
  return { ok: !errors.length, parts: out, errors };
}
/** Every screen must still produce something for every UI level 1..UI_SCHEMA, or be skipped explicitly by minCap. */
export function compatReport(screens) { const rows = []; for (let cap = 1; cap <= UI_SCHEMA; cap++) for (const [id, s] of Object.entries(screens)) { const t = s.minCap <= cap ? resolveTree(s.root, cap) : null; rows.push({ cap, id, ok: s.minCap > cap || !!t, rendered: !!t }); } return rows; }
/** Fingerprint of everything remote data is allowed to express. Pinned in a test: changing the registry, actions, routes or sources fails CI until the change is reviewed on purpose. */
export const registryFingerprint = () => sha256(canon({ schema: UI_SCHEMA, components: COMPONENTS, routes: ROUTES, sheets: SHEETS, share: SHARE_KINDS, sources: SOURCES, protected: PROTECTED, protectedKill: PROTECTED_KILL, protectedFeatures: PROTECTED_FEATURES }));
const strings = (o, out = []) => { if (typeof o === "string") out.push(o); else if (o && typeof o === "object") for (const v of Array.isArray(o) ? o : Object.values(o)) strings(v, out); return out; };
const nodes = (n, out = []) => { if (n && typeof n === "object") { out.push(n); (n.k || []).forEach(c => nodes(c, out)); if (n.fb) nodes(n.fb, out); } return out; };
/** What the owner sees before approving, and what App Store / Play review needs: remote data can only select among compiled, reviewed behaviours. */
export function complianceReport(parts) {
  const all = strings(parts), allNodes = Object.values(parts.screens || {}).flatMap(s => nodes(s.root)), r = [];
  const chk = (id, ok, detail) => r.push({ id, ok: !!ok, detail });
  chk("no-executable-content", !all.some(x => /<\s*script|javascript:|eval\(|\bfunction\s*\(|=>|\bwasm\b|\bimport\s*\(|\$\{|\{\{/.test(x)), "no script, expression or template syntax in any string");
  chk("no-urls-or-deeplinks", !all.some(x => /[a-z][a-z0-9+.-]*:\/\/|\bwww\.|\b(tel|mailto|sms|intent|file|whatsapp):/i.test(x)), "no URL, scheme or phone link anywhere; native components use compiled endpoints");
  chk("registered-components-only", allNodes.every(n => COMPONENTS[n.c]), "every node is a component built into the app");
  chk("actions-allowlisted", allNodes.every(n => !n.p || Object.values(n.p).every(v => !(v && typeof v === "object" && "type" in v) || ["navigate", "back", "sheet", "share", "report"].includes(v.type))), "navigate / back / sheet / share / report only");
  chk("compiled-destinations-only", Object.keys(parts.screens || {}).every(id => ROUTES.includes(id) && !PROTECTED.includes(id)), "remote screens replace existing destinations, never create new ones");
  chk("protected-flows-untouched", !Object.keys(parts.screens || {}).some(id => PROTECTED.includes(id)) && !Object.values(parts.i18n || {}).some(m => Object.keys(m).some(k => PROT_KEY.test(k))) && !PROTECTED_KILL.some(k => parts.config && parts.config.killSwitches && parts.config.killSwitches[k]), "emergency, sign-in, consent, permissions, payments, account deletion");
  chk("no-phone-numbers-in-copy", !strings({ s: parts.screens, i: parts.i18n }).some(x => PHONE_RE.test(x.replace(/[\s\-().,]/g, ""))), "a remote string cannot present a fake emergency number");
  chk("old-builds-still-render", compatReport(parts.screens || {}).every(x => x.ok), "UI levels 1.." + UI_SCHEMA + " each get a fallback");
  chk("tokens-accessible", sanitizeTokens(parts.tokens).ok, "WCAG AA contrast on every role pair, bounded radius/spacing/scale");
  return r;
}
export function manifestPayload({ rev, prev = 0, epoch = 1, channel, parts, notes = "", minCap = 1, approvedBy = null, approval = null, rollbackOf = null, now = Date.now(), kid, refreshMin = REFRESH.defaultMin }) {
  return canon({ kind: "najda.manifest", v: 1, kid, rev, prev, epoch, channel, issuedAt: now, minCap, refreshMin: Math.min(REFRESH.maxMin, Math.max(REFRESH.minMin, refreshMin)), notes: String(notes).slice(0, 160), approvedBy, approval, rollbackOf, parts });
}

// ---------- update propagation: cheap on battery and data ----------
// No timers, no background polling. One conditional request (ETag, usually a 304 of a few hundred bytes) on cold start and on foreground, throttled by the signed `refreshMin`,
// with exponential back-off + jitter after failures. Parts are fetched only when their hash changed. Rendering never waits for the network: the verified cache paints first.
export const REFRESH = { minGapMs: 5 * 60e3, defaultMin: 30, minMin: 5, maxMin: 1440, backoffBaseMs: 60e3, backoffMaxMs: 6 * 3600e3 };
export function refreshPolicy({ lastCheckAt = 0, failures = 0, refreshMin } = {}, now, reason = "foreground", rnd = .5) {
  if (!lastCheckAt) return { check: true, waitMs: 0, why: "first check" };
  const since = now - lastCheckAt, every = Math.min(REFRESH.maxMin, Math.max(REFRESH.minMin, refreshMin || REFRESH.defaultMin)) * 60e3;
  if (failures > 0 && reason !== "push") { const back = Math.min(REFRESH.backoffMaxMs, REFRESH.backoffBaseMs * 2 ** (failures - 1)) * (.8 + .4 * rnd); if (since < back) return { check: false, waitMs: Math.ceil(back - since), why: "backing off after failures" }; }
  const need = reason === "launch" ? REFRESH.minGapMs : reason === "push" ? 60e3 : every;
  return since >= need ? { check: true, waitMs: 0, why: reason } : { check: false, waitMs: need - since, why: `checked ${Math.round(since / 1000)}s ago` };
}

// ---------- reference CLIENT (SwiftUI / Compose must mirror this; see docs/instant-update-architecture.md) ----------
/**
 * store = { get() -> record|null, set(record) } where record = { keyset: env|null, release: { manifest: env, parts: { name: rawText } }|null, floor: { rev, ksSeq, revokedRoots }, meta: { lastCheckAt, failures, etag, refreshMin } }.
 * NOTHING in the cache is trusted: load() (cold start) re-verifies keyset signature, manifest signature, key validity/revocation, every part hash and every part's content, and drops the cache on any failure.
 * fetchBundle({ etag }) -> { status: 304 } | { manifest: env, keyset: env, etag };  fetchPart(name, sha) -> raw text.
 */
export function createClient({ roots, store, fetchBundle, fetchPart, cap = UI_SCHEMA, channel = "live", compiled, now = Date.now, rnd = Math.random }) {
  const log = []; let live = null; const note = (ok, msg, x = {}) => { log.push({ ok, msg, at: now() }); return { ok, msg, ...x }; };
  const blank = () => ({ keyset: null, release: null, floor: { rev: 0, ksSeq: 0, epoch: 1, revokedRoots: [] }, meta: { lastCheckAt: 0, failures: 0, etag: null, refreshMin: REFRESH.defaultMin } });
  const rec = () => { const r = store.get() || blank(); r.floor = { ...blank().floor, ...r.floor }; r.meta = { ...blank().meta, ...r.meta }; return r; };
  /** best verified keyset among the one compiled into this build and the cached/fetched one (highest seq wins) */
  async function bestKeyset(extra, r) { let best = null; for (const env of [compiled && compiled.keyset, r.keyset, extra]) { if (!env) continue; const v = await verifyKeyset(env, { roots, floorSeq: 0, revokedRoots: r.floor.revokedRoots }); if (v.ok && (!best || v.keyset.seq > best.keyset.seq) && v.keyset.seq >= r.floor.ksSeq && (v.keyset.epoch || 1) >= r.floor.epoch) best = { ...v, env }; } return best; }
  /** remember what a verified keyset taught us; a higher epoch restarts the revision floor */
  const adopt = (r, ks) => { r.keyset = ks.env; r.floor.ksSeq = Math.max(r.floor.ksSeq, ks.keyset.seq); r.floor.revokedRoots = [...new Set([...r.floor.revokedRoots, ...(ks.keyset.revokedRoots || [])])]; if ((ks.keyset.epoch || 1) > r.floor.epoch) { r.floor.epoch = ks.keyset.epoch; r.floor.rev = 0; } };
  async function verifyRelease(ks, release, floorRev) {
    const mv = await verifyManifest(release.manifest, ks, { channel, cap, floorRev }); if (!mv.ok) return mv; const m = mv.manifest, raw = {}, got = {};
    for (const k of PARTS) { raw[k] = release.parts[k]; if (!(await verifyPart(raw[k], m.parts[k]))) return no(`${k} hash mismatch (tampered part)`); got[k] = J(raw[k]); if (got[k] == null) return no(k + " is not valid JSON"); }
    const v = validateParts(got); if (!v.ok) return no("release failed client validation: " + v.errors[0]); return { ok: true, manifest: m, parts: v.parts };
  }
  /** COLD START: call before first render. Verifies everything in the cache again; anything doubtful is discarded (floor kept, so old revisions stay rejected). */
  async function load() {
    const r = rec(), ks = await bestKeyset(null, r); live = null; if (!ks) return note(false, "no trusted keyset: using compiled defaults");
    adopt(r, ks);   // an unverifiable cached keyset is discarded, never trusted
    if (!r.release) { store.set(r); return note(true, "no cached release"); }
    const v = await verifyRelease(ks.keyset, r.release, 0);
    if (!v.ok) { r.release = null; store.set(r); return note(false, "cache REJECTED at startup (" + v.why + "): using compiled defaults"); }
    live = { manifest: v.manifest, parts: v.parts, keyset: ks.keyset }; store.set(r); return note(true, `cache verified: rev ${v.manifest.rev}`);
  }
  async function refresh({ reason = "foreground", force = false } = {}) {
    const r = rec(), pol = refreshPolicy(r.meta, now(), reason, rnd()); if (!force && !pol.check) return note(true, "skipped: " + pol.why, { skipped: true, waitMs: pol.waitMs });
    r.meta.lastCheckAt = now(); let b; try { b = await fetchBundle({ etag: r.meta.etag }); } catch { r.meta.failures++; store.set(r); return note(false, "offline or server error: keeping cached release"); }
    if (b && b.status === 304) { r.meta.failures = 0; store.set(r); return note(true, "up to date (304)"); } if (!b || !b.manifest || !b.keyset) { r.meta.failures++; store.set(r); return note(false, "no manifest"); }
    const ks = await bestKeyset(b.keyset, r); if (!ks) { store.set(r); return note(false, "REJECTED: keyset is not signed by a trusted root"); }
    if (ks.env !== r.keyset) { adopt(r, ks);
      if (r.release) { const again = await verifyRelease(ks.keyset, r.release, 0); if (!again.ok) { r.release = null; live = null; note(false, "cached release dropped: no longer valid under the new keyset (" + again.why + ")"); } } }
    const mv = await verifyManifest(b.manifest, ks.keyset, { channel, cap, floorRev: r.floor.rev }); if (!mv.ok) { r.meta.failures = mv.soft ? 0 : r.meta.failures + 1; store.set(r); return note(false, (mv.soft ? "kept cache: " : "REJECTED: ") + mv.why); }
    const m = mv.manifest; r.meta.refreshMin = m.refreshMin || REFRESH.defaultMin; if (r.release && JSON.parse(r.release.manifest.payload).rev === m.rev && live) { r.meta.failures = 0; r.meta.etag = b.etag || null; store.set(r); return note(true, "up to date"); }
    const parts = {}; try { for (const k of PARTS) parts[k] = r.release && JSON.parse(r.release.manifest.payload).parts[k] === m.parts[k] && (await verifyPart(r.release.parts[k], m.parts[k])) ? r.release.parts[k] : await fetchPart(k, m.parts[k]); } catch { r.meta.failures++; store.set(r); return note(false, "part download failed: keeping cache"); }
    const v = await verifyRelease(ks.keyset, { manifest: b.manifest, parts }, r.floor.rev); if (!v.ok) { r.meta.failures++; store.set(r); return note(false, "REJECTED: " + v.why); }
    r.release = { manifest: b.manifest, parts }; r.floor.rev = Math.max(r.floor.rev, m.rev); r.meta.failures = 0; r.meta.etag = b.etag || null; live = { manifest: v.manifest, parts: v.parts, keyset: ks.keyset }; store.set(r);   // ONE write: all-or-nothing swap
    return note(true, `applied rev ${m.rev}${m.rollbackOf ? " (rollback of " + m.rollbackOf + ")" : ""}`);
  }
  const lockReport = (n, c) => { if (!n) return n; const o = { ...n }; if (o.p && o.p.action && o.p.action.type === "report") o.p = { ...o.p, ...(compiled.reportLabel ? { label: compiled.reportLabel, title: compiled.reportLabel } : {}), locked: true }; if (o.k) o.k = o.k.map(x => lockReport(x, c)); return o; };
  /** Protected ids are ALWAYS the compiled-in version. Any control that fires the emergency flow keeps its compiled label, whatever remote copy says. */
  function screen(id) { if (PROTECTED.includes(id)) return { source: "compiled", tree: compiled[id] }; const s = live && live.parts.screens[id];
    if (s && s.minCap <= cap) { const t = resolveTree(s.root, cap); if (t) return { source: "remote", rev: live.manifest.rev, tree: lockReport(t, compiled) }; } return { source: "compiled", tree: compiled[id] || null }; }
  const tokens = (screenId) => (live && !PROTECTED.includes(screenId) ? live.parts.tokens : compiled.tokens);
  /** keys in a protected namespace come from the compiled, store-reviewed bundle only */
  const strings = () => { const o = {}, c = compiled.i18n || {}, rm = live ? live.parts.i18n : {}; for (const l of new Set([...Object.keys(c), ...Object.keys(rm)])) o[l] = { ...c[l], ...Object.fromEntries(Object.entries(rm[l] || {}).filter(([k]) => !PROT_KEY.test(k))) }; return o; };
  const str = (key, lang) => { const c = compiled.i18n || {}; if (PROT_KEY.test(key)) return (c[lang] || {})[key] ?? (c.en || {})[key] ?? ""; const m = strings(); return (m[lang] || {})[key] ?? (m.en || {})[key] ?? ""; };
  const config = () => (live ? live.parts.config : compiled.config) || {}, killed = k => !PROTECTED_KILL.includes(k) && !!(config().killSwitches || {})[k];
  return { load, refresh, screen, tokens, strings, str, config, killed, log, rev: () => (live ? live.manifest.rev : 0), state: () => live };
}
