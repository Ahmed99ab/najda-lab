// Najda Hub: the ONE shared content model + business logic.
// Pure functions only: no DOM, no window, no fetch, no storage. The same file runs in the website, in the Cloudflare worker
// and (next month) inside the iOS/Android shells, so nothing is rebuilt per platform. Presentation lives in hub-ui.js.
//
// Rules baked in: never fabricate (items come only from real Najda listings / explicitly authorised community posts),
// always keep the original source, only stated facts become reasons, frozen features can never be switched on.

import { AD_CITIES, adParse, adScore } from "./adopt-match.js";
import { catAttrs } from "./catattrs.js";

// ---------- feature flags (independent; frozen ones are forced off no matter what is configured) ----------
export const HUB_FLAGS = ["hub", "feed", "search", "radar", "pulse", "adopt", "slideshow", "community", "clips", "stories", "discussions", "mycat", "foryou", "visual", "ux2"];   // clips/stories/discussions were unfrozen by the owner (Najda Social approval); each is still an independent flag, off unless enabled
export const HUB_FROZEN = ["deals", "live", "match"];
export function hubFlags(raw) {
  let r = raw; if (typeof r === "string") { try { r = JSON.parse(r); } catch (e) { r = {}; } }
  r = r && typeof r === "object" ? r : {};
  const all = r.all === true || r.all === "on" || r.all === 1, out = {};
  for (const k of HUB_FLAGS) out[k] = k === "hub" ? !!(r.hub === true || r.hub === "on" || r.hub === 1 || all) : k === "ux2" ? !!(out.hub && (r.ux2 === true || r.ux2 === "on" || r.ux2 === 1)) : !!(out.hub && (r[k] === true || r[k] === "on" || r[k] === 1 || all));
  for (const k of HUB_FROZEN) out[k] = false;
  return out;
}

// ---------- the content model ----------
// HubItem = { id, type: "adopt"|"lost"|"community", title, text, city, at (ms), status, media: { thumb } | null,
//             source: { kind: "najda"|"telegram", name, url }, tags: string[], href: deep link, facts: {...stated facts only} }
const clip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s; };
const AGE_AR = { kitten: "صغير", young: "شاب", adult: "بالغ", senior: "كبير بالعمر" }, SEX_AR = { m: "ذكر", f: "أنثى" };
export const TYPE_AR = { adopt: "تبني", lost: "مفقود", community: "مجتمع" };
export const hubCityOf = text => { const t = String(text || ""); for (const [city, words] of Object.entries(AD_CITIES)) if (words.some(w => t.includes(w))) return city; return ""; };

export function itemFromAdoption(a, o = {}) {
  if (!a || !a.id || a.hidden || a.flagged || (a.status && a.status !== "open")) return null;
  const tags = [AGE_AR[a.age], SEX_AR[a.sex], a.vaccinated === true && "مطعّم", a.neutered === true && "معقّم", ...(a.traits || []).map(t => ({ kids: "يتعايش مع الأطفال", cats: "يتعايش مع القطط", calm: "هادي", play: "يحب اللعب", indoor: "متعود على البيت" }[t]))].filter(Boolean);
  return { id: "adopt:" + a.id, type: "adopt", title: clip(a.name || "قط للتبني", 40), text: clip(a.about, 180), city: a.city || "", at: +a.createdAt || 0, status: "open", media: a.thumb ? { thumb: a.thumb } : null,
    source: { kind: "najda", name: "نجدة", url: `/a/${a.id}` }, tags, href: `/a/${a.id}`, facts: { age: a.age || null, sex: a.sex && a.sex !== "u" ? a.sex : null, colors: catAttrs(`${a.breed || ""} ${a.about || ""} ${a.name || ""}`).colors || null }, ref: o.ref || null };
}
export function itemFromLost(L, o = {}) {
  if (!L || !L.id || L.hide) return null;
  const at = +L.at || 0;
  return { id: "lost:" + L.id, type: "lost", title: clip(L.cap || "قطة مفقودة", 60), text: "", city: L.cityName || o.cityName?.(L.city) || "", cityKey: L.city || "", at: at < 1e12 ? at * 1000 : at, status: L.back ? "found" : "open", media: { thumb: `${o.api || ""}/img/l/${L.id}` },
    source: { kind: "telegram", name: o.sourceName || "مجتمع قطط السعودية", url: L.url || "" }, tags: L.back ? ["رجعت لأهلها"] : [], href: L.share || L.url || "", facts: { no: L.no || null } };
}
// an explicitly AUTHORISED community post: only a pointer (link + short excerpt written by the community), never rehosted media
export function itemFromCommunity(p, o = {}) {
  if (!p || !p.comm || !p.mid || p.hidden || !p.url) return null;
  const k = hubClassify(p.text || ""), at = +p.at || 0;
  return { id: `tg:${p.comm}:${p.mid}`, type: k.type === "adopt" || k.type === "lost" ? k.type : "community", title: clip(p.text, 70) || "منشور من مجتمع", text: clip(p.text, 180), city: p.city || k.city || "", at: at < 1e12 ? at * 1000 : at, status: "open", media: p.ph && o.api ? { thumb: `${o.api}/img/c/${p.comm}/${p.mid}` } : null,
    source: { kind: "telegram", name: p.commName || "مجتمع", url: p.url, comm: p.comm }, tags: k.colors || [], href: p.url, facts: {} };
}

// text → what is it about (rule-based, no AI): adopt / lost / other, plus city and stated colours
export function hubClassify(text) {
  const t = String(text || ""), r = adParse(t), a = catAttrs(t);
  const lost = /(ضاع|ضايع|ضاعت|مفقود|مفقوده|فقدت|اختفت|اختفى)/.test(t), adopt = /(للتبني|تبني|ابي اتبنى|أبي أتبنى|ودي اتبنى|ابغى اتبنى|يدور على بيت|يدوّر على بيت|يدور بيت)/.test(t);
  return { type: lost ? "lost" : adopt ? "adopt" : "community", city: r.want.city || hubCityOf(t), colors: a.colors || null };
}

// ---------- de-duplication: the same post shared into several communities is shown once, with every source kept ----------
const norm = s => String(s || "").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const toks = s => new Set(norm(s).split(" ").filter(w => w.length > 2));
const jac = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };
export function hubDedup(items) {
  const out = [], tk = [];
  for (const it of items.slice().sort((x, y) => x.at - y.at)) {
    const t = toks(it.title + " " + it.text); let hit = -1;
    if (t.size >= 4) for (let i = 0; i < out.length; i++) if (out[i].type === it.type && out[i].id !== it.id && (out[i].city === it.city || !out[i].city || !it.city) && jac(t, tk[i]) >= 0.8) { hit = i; break; }
    if (hit >= 0) { (out[hit].also ||= []).push(it.source); if (!out[hit].media && it.media) out[hit].media = it.media; } else { out.push({ ...it }); tk.push(t); }
  }
  return out.sort((x, y) => y.at - x.at);
}

// ---------- ranking (personalised, explainable, diverse) ----------
const DAY = 86400000, HALF = { adopt: 10 * DAY, lost: 3 * DAY, community: 2 * DAY, story: DAY, clip: 4 * DAY, disc: 5 * DAY, cat: 7 * DAY, photo: 4 * DAY, news: 2 * DAY };
// prefs: { city, follows: [type|commId], seen: {id: true}, saved: [...] }   (all stored per account, so web/iOS/Android share them)
export function hubRank(items, prefs = {}, now = Date.now()) {
  const seen = prefs.seen || {}, fol = new Set(prefs.follows || []), rows = items.map(it => {
    const age = Math.max(0, now - it.at), rec = Math.pow(0.5, age / (HALF[it.type] || 3 * DAY)), why = [];
    let s = 1.2 * rec; if (age < DAY) why.push("جديد اليوم");
    if (prefs.city && it.city === prefs.city) { s += 0.9; why.push("في مدينتك"); }
    if (fol.has(it.type) || (it.source.comm && fol.has(it.source.comm))) { s += 0.6; why.push("تتابعه"); }
    if (it.boost) s += it.boost; if (it.media) s += 0.25; if (it.also && it.also.length) { s += 0.15; why.push(`نُشر في ${it.also.length + 1} مجتمعات`); }
    if (it.type === "lost" && it.status === "found") { s -= 0.5; why.push("رجعت لأهلها"); } if (seen[it.id]) s -= 0.8;
    return { it, s, why };
  }).sort((a, b) => b.s - a.s);
  const out = [], rest = rows.slice();                           // diversity: never three of the same type/source in a row
  while (rest.length) { let i = rest.findIndex(r => !(out.length >= 2 && out[out.length - 1].it.type === r.it.type && out[out.length - 2].it.type === r.it.type)); if (i < 0) i = 0; out.push(rest.splice(i, 1)[0]); }
  return out.map(r => ({ ...r.it, why: r.why, score: Math.round(r.s * 100) / 100 }));
}

// ---------- universal search over every supported content type ----------
const LOST_W = /(مفقود|ضايع|ضاعت|ضاع|فقدت|مختفي)/, ADOPT_W = /(تبني|اتبنى|أتبنى|ابي قط|أبي قط|للتبني|يدور على بيت)/, COMM_W = /(مجتمع|قروب|مجموعة|قناة)/;
export function hubSearch(q, items, ctx = {}) {
  const text = String(q || "").slice(0, 200), req = adParse(text), n = norm(text), kinds = new Set();
  if (LOST_W.test(text)) kinds.add("lost"); if (ADOPT_W.test(text)) kinds.add("adopt"); if (COMM_W.test(text)) kinds.add("community");
  if (!req.want.city && ctx.city) { req.want.city = ctx.city; req.strict.push("city"); }
  const cityT = req.want.city ? toks(req.want.city) : new Set(), qt = [...toks(text)].filter(w => !["قطه", "قطة", "قط", "ابي", "ابغى", "في", "من", "على", "عن"].includes(w) && !cityT.has(w));   // the city is a filter, never a reason to match
  const results = [];
  for (const it of items) {
    if (kinds.size && !kinds.has(it.type)) continue;
    const why = [], miss = []; let s = 0;
    if (it.type === "adopt" && ctx.ads && ctx.ads[it.id]) {                      // adoption keeps the exact ranker the Telegram card uses
      const r = adScore(req, ctx.ads[it.id]); if (!r.ok || r.score <= 0) continue; s = r.score; why.push(...r.why); miss.push(...r.miss);
      if (!why.length && !kinds.size) { const hay0 = toks(it.title + " " + it.text + " " + (it.tags || []).join(" ")); if (!qt.some(w => hay0.has(w))) continue; }   // honest zero results: a query that matches nothing real is not padded with random listings
    } else {
      if (req.want.city) { if (it.city && it.city !== req.want.city) { if (req.strict.includes("city")) continue; s -= 1; } else if (it.city) { s += 2; why.push(it.city); } }
      const hay = toks(it.title + " " + it.text + " " + it.tags.join(" ")); let m = 0; for (const w of qt) if (hay.has(w) || hay.has("ال" + w) || (w.startsWith("ال") && hay.has(w.slice(2)))) m++; const colorHit = !!(req.want.colors && it.facts.colors && req.want.colors.some(c => it.facts.colors.includes(c))); if (qt.length && !m && !colorHit && !kinds.size) continue;   // honest zero results: some word of the query must really match
      s += m; if (m) why.push("يطابق كلامك");
      if (req.want.colors && it.facts.colors && req.want.colors.some(c => it.facts.colors.includes(c))) { s += 1; why.push("اللون مثل طلبك"); }
      if (s <= 0 && !(kinds.size && kinds.has(it.type))) continue;
    }
    if (it.type === "lost" && it.status === "found") s -= 0.3;
    results.push({ ...it, why, miss, score: Math.round(s * 100) / 100 });
  }
  results.sort((a, b) => b.score - a.score || b.at - a.at);
  return { q: text, want: req.want, kinds: [...kinds], results: results.slice(0, ctx.max || 30), total: results.length };
}

// ---------- Pulse: real activity only, computed from real items and real counters passed in ----------
export function hubPulse(items, c = {}, now = Date.now()) {
  const day = items.filter(i => now - i.at < DAY), by = t => items.filter(i => i.type === t);
  const out = { adoptNew: day.filter(i => i.type === "adopt").length, adoptOpen: by("adopt").length, lostOpen: by("lost").filter(i => i.status === "open").length, reunited: by("lost").filter(i => i.status === "found").length,
    communities: new Set(items.filter(i => i.source.comm).map(i => i.source.comm)).size, cities: new Set(items.map(i => i.city).filter(Boolean)).size };
  if (typeof c.supply === "number" && c.supply > 0) out.communityWeek = c.supply;
  for (const k of ["adopted", "online"]) if (typeof c[k] === "number") out[k] = c[k];              // counters from the server, shown only when they exist
  return out;
}

// ---------- saved search (Radar): one portable record, the same on every platform ----------
export const radarKey = (q, city) => { let h = 2166136261; for (const ch of norm(q) + "|" + (city || "")) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
export function radarRecord(q, city, ctx = {}) { const r = hubSearch(q, [], { city }); return { k: radarKey(q, r.want.city || city), q: String(q).slice(0, 120), city: r.want.city || city || "", kinds: r.kinds, want: r.want, at: ctx.at || 0 }; }

// ---------- deep links: one scheme for the web, iOS Universal Links, Android App Links and Telegram start parameters ----------
export const hubPath = {
  hub: () => "/hub", search: (q, gc) => `/hub?q=${encodeURIComponent(q)}${gc ? "&gc=" + gc : ""}`, item: id => `/hub/i/${encodeURIComponent(id)}`, community: c => `/hub/c/${encodeURIComponent(c)}`, pulse: () => "/hub/pulse", adopt: () => "/hub/adopt",
};
export function hubParse(input) {
  let p = String(input || ""), qs = ""; const i = p.indexOf("?"); if (i >= 0) { qs = p.slice(i + 1); p = p.slice(0, i); } p = p.replace(/^https?:\/\/[^/]+/, "");
  const sp = new URLSearchParams(qs), gc = /^gc[A-Z2-7]{6}$/.test(sp.get("gc") || "") ? sp.get("gc") : null;
  const hf = /^[a-z_]{3,20}$/.test(sp.get("hf") || "") ? sp.get("hf") : null;   // which contextual card/feature sent the visit
  if (/^\/hub\/i\/.+/.test(p)) return { route: "item", id: decodeURIComponent(p.slice(7)), gc, hf };
  if (/^\/hub\/c\/.+/.test(p)) return { route: "community", comm: decodeURIComponent(p.slice(7)), gc, hf };
  if (p === "/hub/pulse") return { route: "pulse", gc, hf }; if (p === "/hub/adopt") return { route: "adopt", gc, hf };
  if (p === "/hub" || p === "/hub/") return sp.get("q") ? { route: "search", q: sp.get("q").slice(0, 200), gc } : { route: "hub", gc, hf };
  return null;
}
// Telegram start_param / startapp (A-Z a-z 0-9 _ -): "hub", "q_<b64url>", "i_<id>", "c_<comm>"
export const hubTgParam = r => (r.route === "search" ? "q_" + btoa(unescape(encodeURIComponent(r.q))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : r.route === "item" ? "i_" + r.id.replace(/:/g, "~") : r.route === "community" ? "c_" + r.comm : "hub");
export function hubFromTgParam(s) {
  s = String(s || ""); if (s === "hub") return { route: "hub" }; if (s.startsWith("i_")) return { route: "item", id: s.slice(2).replace(/~/g, ":") }; if (s.startsWith("c_")) return { route: "community", comm: s.slice(2) };
  if (s.startsWith("q_")) { try { return { route: "search", q: decodeURIComponent(escape(atob(s.slice(2).replace(/-/g, "+").replace(/_/g, "/")))) }; } catch (e) { return null; } } return null;
}

// ---------- moderation: community-level consent and removal are applied in ONE place ----------
export function hubVisible(items, policy = {}) {
  const off = new Set(policy.optedOut || []), hid = new Set(policy.hidden || []);
  return items.filter(i => !hid.has(i.id) && !(i.source.comm && off.has(i.source.comm)));
}

// shared text normalisation (same one the dedup/search engines use), exported so the live-feed fingerprint stays consistent with them
export const hubNorm = norm, hubToks = toks;

// Test fixtures stay in the data (never deleted) but are isolated from every user-facing surface: feed, search, case counts and stories.
// Rule (documented in docs/content-integrity.md): a title/text marked (تجربة) / 🧪 / تجريبي, or an id that is a known synthetic (sim*, syn*, demo*, numeric lost id >= 900000).
export function isFixture(x) {
  const o = x || {}, t = `${o.title || ""} ${o.text || ""} ${o.sub || ""}`, id = String(o.id || o.ref || "").replace(/^[a-z]+:/i, "");
  return /\(تجربة\)|🧪|تجريبي|\(حالة تجريبية\)/.test(t) || /^(sim|syn|demo)/i.test(id) || (/^\d{6,}$/.test(id) && +id >= 900000 && +id < 1000000);
}
