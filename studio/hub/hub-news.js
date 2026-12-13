import { hubNorm, hubToks, hubClassify } from "./hub-core.js";
import { adParse } from "./adopt-match.js";
import { catAttrs } from "./catattrs.js";
// Najda Live Social Feed: pure rules (no I/O) shared by the Worker and the tests.
// A "post" is only a REFERENCE to a public Telegram message (community username + message id + time + category).
// Najda comments are separate records and are never mixed into the Telegram message.
export const TGN = { text: 600, perDay: 30, gapMs: 8000, dupMs: 3600000, hideAt: 3, depth: 2, page: 20 };
const BAD = /(https?:\/\/|www\.|t\.me\/|\bbit\.ly|@\w{4,}|(?:\+?966|05)[\d\s-]{8,}|\d{9,})/i;
export const tgnRef = (c, m) => /^[A-Za-z][\w]{3,31}$/.test(String(c)) && Number.isInteger(+m) && +m > 0 && +m < 2e9 ? { c: String(c), m: +m, id: `${c}/${+m}` } : null;
export const TGN_KINDS = ["adopt", "lost", "found", "rescue", "info"], TGN_REL_MIN = 60;
export const tgnCat = k => (TGN_KINDS.includes(k) ? k : "info");
// the HTML Telegram returns for t.me/<c>/<m>?embed=1: eligible only if the message is public and renders
export const tgnEmbedOk = html => typeof html === "string" && html.includes("tgme_widget_message_text") && !html.includes("tgme_widget_message_error") && !/tgme_widget_message_(?:forwarded|service)/.test(html.slice(0, 4000)) ? true : false;
// a Najda comment: plain text only, no links/phones/mentions (spam and privacy), bounded length
export function tgnClean(t) {
  const s = String(t == null ? "" : t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F‎‏‪-‮]/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (s.length < 1) return { ok: false, why: "empty" };
  if (s.length > TGN.text) return { ok: false, why: "long" };
  if (BAD.test(s)) return { ok: false, why: "links" };
  if (/(.)\1{9,}/u.test(s) || (s.length > 12 && new Set(s.replace(/\s/g, "")).size < 4)) return { ok: false, why: "spam" };
  return { ok: true, text: s };
}
// anti-spam decision from the user's recent history: { lastAt, today, lastText, lastTextAt }
export function tgnSpam(text, h, now = Date.now()) {
  if (h.banned) return "banned";
  if (h.today >= TGN.perDay) return "daily";
  if (h.lastAt && now - h.lastAt < TGN.gapMs) return "fast";
  if (h.lastText && h.lastText === text && now - (h.lastTextAt || 0) < TGN.dupMs) return "dup";
  return "";
}
// flat comment rows → two-level thread (replies to replies attach to the top-level comment), oldest first
export function tgnThread(rows) {
  const live = rows.filter(r => !r.hidden), byId = new Map(live.map(r => [r.id, { ...r, replies: [] }])), top = [];
  for (const r of byId.values()) { let p = r.parent && byId.get(r.parent); if (p && p.parent) p = byId.get(p.parent) || p; if (p) p.replies.push(r); else if (!r.parent) top.push(r); else top.push(r); }
  const by = (a, b) => a.at - b.at; top.sort(by); top.forEach(t => t.replies.sort(by)); return top;
}
export const tgnNeedsHide = reports => reports >= TGN.hideAt;
// ---- discovery helpers: parse Telegram's public embed page (transient: text is used to filter/categorise and is NEVER stored) ----
const TAGS = s => String(s || "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
export function tgnParse(html) {
  if (typeof html !== "string" || !html.includes("tgme_widget_message_text") || html.includes("tgme_widget_message_error")) return { ok: false };   // ok = the message exists (even if not eligible: replies/forwards still move the frontier)
  const m = /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(html), tm = /<time[^>]*datetime="([^"]+)"/.exec(html), t = tm ? Math.floor(Date.parse(tm[1]) / 1000) : 0;
  return { ok: true, text: TAGS(m && m[1]), t: t > 0 ? t : 0, reply: html.includes("tgme_widget_message_reply"), fwd: /tgme_widget_message_forwarded/.test(html) };
}
const SKIP = /(\d{7,}|@\w|https?:\/\/|www\.|t\.me|\+966|05\d{8}|سعر|ريال|للبيع|ابيع|أبيع|بيع )/i;
// eligible for the feed: a root (not reply, not forward) post with real text and no contact details or sale/price wording (same policy as the groups)
export const tgnTextOk = p => !!(p && p.ok && !p.reply && !p.fwd && p.text && p.text.length >= 40 && !SKIP.test(p.text) && p.t > 0);
export const tgnKind = text => /(ضاع|ضايع|ضاعت|مفقود|فقدت|اختفت)/.test(text) ? "lost" : /(للتبني|تبني|يدور على بيت|يدوّر على بيت|ابي اتبنى|أبي أتبنى)/.test(text) ? "adopt" : /(إنقاذ|انقاذ|مصابة|مصاب|محتاج|تحتاج علاج|حالة طارئة|عاجل)/.test(text) ? "rescue" : "info";
// ids to probe after the last known one: a dense window every visit (never skips a post), plus sparse gap-detection probes every 3rd empty visit (deleted/service messages leave holes)
export const TGN_DENSE = [1, 2, 3, 4], TGN_SPARSE = [6, 10, 18];

// ================= intelligence: relevance, intent, urgency, facts, fingerprint (all rule-based, reusing the Hub classifier/attribute/normalisation code; no AI) =================
const AR = "؀-ۿ", pre = "(?:ال|لل|وال|و|ب|ل|ف)?";
const CATW = new RegExp(`(?:^|[^${AR}])${pre}(?:قط|قطة|قطه|قطط|قطتين|قطتان|قططي|قطو|قطتي|قطتنا|قطيطة|قطيط|بسة|بسه|بسبس|هرة|هره|كتن|كيتن|سيامي|سيامية|شيرازي|شيرازية|هملايا|سكوتش|بريطاني|بريطانية|مواء)(?=$|[^${AR}])|\\b(?:cats?|kittens?|kitty)\\b`, "i");
const RECRUIT = /(وظيف|توظيف|مطلوب\s+(?:موظف|سائق|عامل|مندوب|محاسب|مبرمج|مسوق)|شاغر|سيرة ذاتية|دوام\s+(?:جزئي|كامل))/, MONEY = /(قرض|تمويل|ارباح|أرباح|استثمار|تسويق شبكي|عمولة|كوبون|كود خصم|عرض خاص|اشتراك|متابعين|اكسبلور|سكليف|اجازة مرضية|إجازة مرضية|تقارير طبية|نقل عفش|مقاول|توصيل طلبات|للبيع|ابيع|أبيع|سعر|ريال|بيع\s)/;
const R_ADOPT = /(للتبني|تبني|اتبنى|أتبنى|ابي قط|أبي قط|ابغى قط|يدور على بيت|يدوّر على بيت|يحتاج بيت|تحتاج بيت|بيت دافي)/, R_LOST = /(ضاع|ضايع|ضاعت|مفقود|فقدت|اختفت|اختفى)/, R_FOUND = /(لقيت|لقينا|وجدت|وجدنا|شفت قط|شفنا قط|عندي قطة لقيتها|لقطة تايهة)/,
  R_RESCUE = /(إنقاذ|انقاذ|مصاب|مصابة|مجروح|مجروحة|تنزف|دهس|حادث|مسموم|مسمومة|تحتاج علاج|يحتاج علاج|محتاجة علاج|رضيع|صغار.*(?:شارع|عمارة|سطح)|عالقة|عالق)/, R_ASK = /(\?|؟|كيف |ليش |هل |نصيحة|تجربتي|تجربة|احد جرب|أحد جرب|وش رأيكم|ايش رايكم)/, R_URG = /(عاجل|مصاب|مصابة|تنزف|دهس|حادث|مسموم|مسمومة|تحتاج علاج|عالقة|عالق|محبوس|محبوسة|ساعدوني|أرجوكم|ارجوكم)/;
// → { rel 0..100, k, urg, city, f:{colors,age,sex}, fp } ; rel < TGN_REL_MIN means "not shown" (spam, unrelated, or not sure enough)
export function tgnMeta(text) {
  const t = String(text || ""), out = { rel: 0, k: "info", urg: 0, city: "", f: {}, fp: tgnFp(t) };
  if (!t || RECRUIT.test(t) || MONEY.test(t) || !CATW.test(t)) return { ...out, rel: !t || RECRUIT.test(t) || MONEY.test(t) ? 0 : 25 };
  const c = hubClassify(t), w = adParse(t).want || {}, a = catAttrs(t);
  const k = R_LOST.test(t) ? "lost" : R_RESCUE.test(t) ? "rescue" : R_FOUND.test(t) ? "found" : R_ADOPT.test(t) || c.type === "adopt" ? "adopt" : R_ASK.test(t) ? "info" : "";
  let rel = 45 + (k ? 25 : 0) + (c.city || w.city ? 10 : 0) + (t.length >= 60 ? 10 : 0); if (k === "info") rel -= 10;
  out.rel = Math.min(100, rel); out.k = k || "info"; out.urg = (k === "lost" || k === "rescue" || k === "found") && R_URG.test(t) ? 1 : 0; out.city = c.city || w.city || "";
  out.f = { ...(a.colors ? { colors: a.colors } : {}), ...(w.age ? { age: w.age } : {}), ...(w.sex ? { sex: w.sex } : {}) };
  return out;
}
// bottom-k token sketch (24 smallest FNV hashes of the normalised tokens): enough to detect the same post cross-posted to several communities, and it reveals no text
const fnv = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h; };
export function tgnFp(text) { const t = [...hubToks(text)]; return t.length < 4 ? "" : [...new Set(t.map(fnv))].sort((a, b) => a - b).slice(0, 24).map(x => x.toString(16)).join(","); }
export function tgnSim(a, b) {
  if (!a || !b) return 0; const A = new Set(a.split(",")), B = new Set(b.split(",")), U = [...new Set([...A, ...B])].sort((x, y) => parseInt(x, 16) - parseInt(y, 16)).slice(0, 24);
  return U.length ? U.filter(x => A.has(x) && B.has(x)).length / U.length : 0;
}
export const TGN_DUP = 0.7, TGN_DUP_DAYS = 7;
// ================= cases: a verified owner turns a post into a tracked Najda case =================
export const CASE_OUT = ["adopted", "found", "rescued", "closed"];
export const tgnCode = () => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(5); crypto.getRandomValues(b); return "NJ" + [...b].map(x => A[x % A.length]).join(""); };
export const tgnHasCode = (html, code) => typeof html === "string" && !!code && TAGS(html.slice(html.indexOf("tgme_widget_message_text"))).toUpperCase().replace(/[\s-]/g, "").includes(code);
