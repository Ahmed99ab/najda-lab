// 🏠 Adoption matching (master brief §7 / matching v2 Phase C).
// "أبي قطة صغيرة بيضاء في الرياض تتعايش مع الأطفال" / "I want a small white kitten in Riyadh
// that is good with children" → a structured request with STRICT requirements and FLEXIBLE
// preferences, matched against open adoption listings.
// Never invents: temperament, health and compatibility come only from what the listing says
// (traits / vaccinated / neutered / about). Unknown is said as unknown, never as yes.

import { catAttrs } from "./catattrs.js";

const norm = s => " " + String(s || "").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]+/gu, " ") + " ";

export const AD_CITIES = {   // Arabic listing city name → words people type (ar + en)
  "الرياض": ["الرياض", "رياض", "riyadh"], "جدة": ["جده", "جدة", "jeddah", "jedda", "jidda"], "مكة المكرمة": ["مكه", "مكة", "makkah", "mecca"],
  "المدينة المنورة": ["المدينه", "المدينة", "madinah", "medina"], "الدمام": ["الدمام", "dammam"], "الخبر": ["الخبر", "khobar", "al khobar"],
  "الطائف": ["الطايف", "الطائف", "taif"], "تبوك": ["تبوك", "tabuk"], "أبها": ["ابها", "أبها", "abha"], "بريدة": ["بريده", "بريدة", "buraidah", "buraydah"],
  "الأحساء": ["الاحساء", "الأحساء", "ahsa", "al ahsa", "hofuf"], "حائل": ["حايل", "حائل", "hail"], "جازان": ["جازان", "جيزان", "jazan", "jizan"],
  "خميس مشيط": ["خميس مشيط", "khamis mushait"], "الجبيل": ["الجبيل", "jubail"], "ينبع": ["ينبع", "yanbu"], "نجران": ["نجران", "najran"],
};
const TRAIT_WORDS = {
  kids: ["اطفال", "الاطفال", "عيال", "العيال", "بزران", "ورعان", "children", "kids", "child", "बच्चों", "بچوں", "детьми", "anak anak", "anak-anak", "bata"],
  cats: ["قطط ثانيه", "قطط ثانية", "عندي قطط", "قطط ثانيين", "other cats", "with cats", "another cat", "другими кошками", "kucing lain"],
  calm: ["هادي", "هاديه", "هادئ", "هادئه", "calm", "quiet", "gentle", "спокойн", "tenang"],
  play: ["يحب اللعب", "لعوب", "نشيط", "playful", "active", "игрив", "aktif"],
  indoor: ["متعود على البيت", "بيتي", "داخل البيت", "indoor", "house cat"],
};
const VAX = ["مطعم", "مطعمه", "مطعّم", "مطعّمه", "تطعيم", "vaccinated", "vaccines", "привит", "vaksin"];
const NEUT = ["معقم", "معقمه", "مخصي", "neutered", "spayed", "стерилиз", "steril"];
const STRICT = ["لازم", "ضروري", "بس", "فقط", "شرط", "must", "only", "has to", "have to", "need", "required", "обязательно", "только", "harus", "hanya"];
const ANY_CITY = ["اي مدينه", "أي مدينة", "any city", "anywhere", "مو مهم المدينه", "اي مكان"];

const find = (n, words) => { for (const w of words) { const k = norm(w).trim(), i = n.indexOf(" " + k + " "); if (i >= 0) return i; } return -1; };
const strictAt = (n, i) => i >= 0 && STRICT.some(w => { const k = " " + norm(w).trim() + " ", j = n.lastIndexOf(k, i); return j >= 0 && i - j <= 24; });

export function adParse(text) {
  const n = norm(text), a = catAttrs(text), want = {}, strict = [];
  for (const [city, words] of Object.entries(AD_CITIES)) if (find(n, words) >= 0) { want.city = city; break; }
  const anyCity = find(n, ANY_CITY) >= 0;
  if (a.age) want.age = a.age; else if (find(n, ["شاب", "young", "молод"]) >= 0) want.age = "young";
  if (find(n, ["kitten", "قطوه صغيره", "قطه صغيره", "قطو صغير", "صغيره", "صغير", "small"]) >= 0 && !want.age) want.age = "kitten";
  for (const k of ["sex", "colors", "hair", "breed"]) if (a[k]) want[k] = a[k];
  for (const [t, words] of Object.entries(TRAIT_WORDS)) { const i = find(n, words); if (i >= 0) { (want.traits = want.traits || []).push(t); if (strictAt(n, i)) strict.push("t:" + t); } }
  { const i = find(n, VAX); if (i >= 0) { want.vaccinated = true; if (strictAt(n, i)) strict.push("vaccinated"); } }
  { const i = find(n, NEUT); if (i >= 0) { want.neutered = true; if (strictAt(n, i)) strict.push("neutered"); } }
  for (const [k, words] of [["sex", ["انثى", "انثي", "ذكر", "female", "male", "girl", "boy"]], ["age", ["kitten", "صغير", "صغيره", "adult", "بالغ"]]]) if (want[k] && strictAt(n, find(n, words))) strict.push(k);
  if (want.city && !anyCity) strict.push("city");   // adoption is local unless they say any city
  return { want, strict };
}

const TR_AR = { kids: "يتعايش مع الأطفال", cats: "يتعايش مع القطط", calm: "هادي", play: "يحب اللعب", indoor: "متعود على البيت" };
const AGE_AR = { kitten: "صغير", young: "شاب", adult: "بالغ", senior: "كبير بالعمر" };

// → { ok, score, why[], unknown[], miss[] }. ok=false when a strict requirement is contradicted.
export function adScore(req, ad) {
  const { want, strict } = req, S = new Set(strict), why = [], unknown = [], miss = [];
  if (!ad || ad.status !== "open" || ad.hidden || ad.flagged) return { ok: false, score: 0, why, unknown, miss: ["مو متاح"] };
  let score = 0;
  const fail = (k, txt) => { if (S.has(k)) return true; score -= 1; miss.push(txt); return false; };
  if (want.city) { if (norm(ad.city).trim() === norm(want.city).trim()) { score += 2; why.push(ad.city); } else if (fail("city", `في ${ad.city || "مدينة ثانية"}`)) return { ok: false, score, why, unknown, miss }; }
  if (want.age) {
    if (!ad.age) unknown.push("العمر");
    else if (ad.age === want.age || (want.age === "kitten" && ad.age === "young" && !S.has("age"))) { score += ad.age === want.age ? 1.5 : 0.5; why.push(AGE_AR[ad.age] || ad.age); }
    else if (fail("age", AGE_AR[ad.age] || ad.age)) return { ok: false, score, why, unknown, miss };
  }
  if (want.sex) {
    if (!ad.sex || ad.sex === "u") unknown.push("الجنس");
    else if (ad.sex === want.sex) { score += 1; why.push(ad.sex === "f" ? "أنثى" : "ذكر"); }
    else if (fail("sex", ad.sex === "f" ? "أنثى" : "ذكر")) return { ok: false, score, why, unknown, miss };
  }
  const look = catAttrs(`${ad.breed || ""} ${ad.about || ""} ${ad.name || ""}`);
  if (want.colors) { if (!look.colors) unknown.push("اللون"); else if (want.colors.some(c => look.colors.includes(c))) { score += 1; why.push("اللون مثل طلبك"); } else { score -= 0.5; miss.push("لون ثاني"); } }
  if (want.hair) { if (!look.hair) unknown.push("طول الشعر"); else if (look.hair === want.hair) { score += 0.5; why.push(want.hair === "long" ? "شعر طويل" : "شعر قصير"); } else { score -= 0.5; miss.push("طول شعر ثاني"); } }
  if (want.breed && look.breed === want.breed) { score += 0.5; why.push("السلالة مثل طلبك"); }
  for (const t of want.traits || []) {
    const has = (ad.traits || []).includes(t);
    if (has) { score += 1; why.push(TR_AR[t]); }
    else if (S.has("t:" + t)) return { ok: false, score, why, unknown: [...unknown, TR_AR[t]], miss };   // strict + not stated = not shown (we can't promise it)
    else unknown.push(TR_AR[t]);
  }
  for (const [k, ar] of [["vaccinated", "مطعّم"], ["neutered", "معقّم"]]) if (want[k]) {
    if (ad[k] === true) { score += 1; why.push(ar); } else if (S.has(k)) return { ok: false, score, why, unknown, miss: [...miss, "غير " + ar] }; else miss.push("غير " + ar);
  }
  return { ok: true, score: Math.round(score * 10) / 10, why, unknown, miss };
}

export const adCityKey = c => norm(c).trim().replace(/\s+/g, "_");

export function adRank(req, ads, max = 5) {
  return ads.map(ad => ({ ad, r: adScore(req, ad) })).filter(x => x.r.ok && x.r.score > 0)
    .sort((x, y) => y.r.score - x.r.score || (+y.ad.createdAt || 0) - (+x.ad.createdAt || 0)).slice(0, max);
}

// One Arabic line per listing: only stated facts, plus what is unknown.
export function adLine(x) {
  return `🐈 ${x.ad.name || "قط للتبني"}: ${x.r.why.join("، ") || "قريب من طلبك"}${x.r.miss.length ? ` · يختلف: ${x.r.miss.slice(0, 2).join("، ")}` : ""}${x.r.unknown.length ? ` (ما ذكروا: ${x.r.unknown.slice(0, 3).join("، ")})` : ""}`;
}
