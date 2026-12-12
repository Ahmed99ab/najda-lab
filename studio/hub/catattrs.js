// 🐈 Language-independent cat attributes from free text (master brief §5 / matching v2).
// Arabic (incl. Gulf dialect), English, Hindi, Urdu, Russian, Filipino, Bengali, Indonesian, Turkish.
// Output uses fixed codes so an Arabic lost report and an English found report compare directly.
// Text says what the person wrote: attributes from text are `src:"user"`. Attributes from a
// photo model are merged with `src:"ai"` and are never treated as verified facts.
// Words before a negation ("بدون طوق", "no collar", "без ошейника", "tanpa kalung") flip or drop.

const norm = s => " " + String(s || "").toLowerCase()
  .replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ") + " ";

// Each entry: code → list of patterns (matched on word starts in the normalized text).
const COLORS = {
  white: ["ابيض", "بيضا", "بيضاء", "بيضه", "white", "सफेद", "सफ़ेद", "سفید", "бел~", "puti", "সাদা", "putih", "beyaz~", "ak kedi"],
  black: ["اسود", "سودا", "سوداء", "سوده", "black", "काला", "काली", "کالا", "کالی", "черн~", "itim", "কালো", "hitam", "siyah~", "kara kedi"],
  orange: ["برتقالي", "برتقاليه", "اشقر", "شقرا", "شقراء", "شقره", "orange", "ginger", "नारंगी", "نارنجی", "рыж~", "kahel", "কমলা", "oranye", "oren", "turuncu~", "sarman~"],
  grey: ["رمادي", "رماديه", "رصاصي", "رصاصيه", "سكني", "grey", "gray", "silver", "स्लेटी", "ग्रे", "سرمئی", "сер~", "abo", "ধূসর", "abu abu", "abu-abu", "gri~"],
  brown: ["بني", "بنيه", "brown", "chocolate", "भूरा", "भूरी", "بھورا", "بھوری", "коричнев~", "kayumanggi", "বাদামী", "coklat", "cokelat", "kahverengi~"],
  cream: ["كريمي", "بيج", "cream", "beige", "кремов~", "krem"],
};
const PATTERNS = {
  tabby: ["مخطط", "مخططه", "مقلم", "مقلمه", "تابي", "tabby", "striped", "stripes", "полосат~", "loreng", "may guhit", "tekir~", "çizgili~"],
  calico: ["ثلاث الوان", "كاليكو", "calico", "трехцвет~", "трёхцвет~", "telon", "üç renkli", "üç renk"],
  tortie: ["سلحفائي", "سلحفاتي", "tortie", "tortoiseshell", "черепахов~"],
  pointed: ["سيامي", "سياميه", "siamese", "pointed", "сиамск~"],
  spotted: ["منقط", "منقطه", "spotted", "пятнист~", "totol", "benekli~"],
};
const BREEDS = {
  persian: ["شيرازي", "شيرازيه", "فارسي", "persian", "перс~", "persia"],
  himalayan: ["هيمالايا", "himalayan", "гималай~"],
  siamese: ["سيامي", "siamese", "сиамск~"],
  scottish: ["سكوتش", "سكوتش فولد", "scottish", "scottish fold", "шотланд~"],
  british: ["بريتش", "بريطاني", "british", "британ~"],
  mainecoon: ["مين كون", "ماين كون", "maine coon", "мейн кун"],
  domestic: ["بلدي", "بلديه", "domestic", "mixed", "moggy", "kampung", "дворов~", "sokak kedisi"],
};
const HAIR = {
  long: ["شعره طويل", "شعرها طويل", "شعر طويل", "منفوش", "منفوشه", "long hair", "longhair", "long haired", "fluffy", "длинношерст~", "пушист~", "bulu panjang", "mahabang balahibo", "uzun tüylü", "tüylü~"],
  short: ["شعره قصير", "شعرها قصير", "شعر قصير", "short hair", "shorthair", "short haired", "короткошерст~", "bulu pendek", "kısa tüylü"],
};
const AGE = {
  kitten: ["قطه صغيره", "قطو صغير", "قط صغير", "بسه صغيره", "بس صغير", "قطوه صغيره", "صغيرون", "بيبي", "رضيع", "رضيعه", "عمره شهر", "عمرها شهر", "عمره شهرين", "عمرها شهرين", "kitten", "baby cat", "बिल्ली का बच्चा", "बच्चा", "بلی کا بچہ", "котен~", "котён~", "kuting", "anak kucing", "বিড়ালছানা", "yavru~"],
  adult: ["قطه كبيره", "قطو كبير", "قط كبير", "بالغ", "بالغه", "adult", "grown", "взросл~", "dewasa", "yetişkin~"],
  senior: ["كبير بالعمر", "كبيره بالعمر", "عجوز", "senior", "old cat", "elderly", "пожил~", "tua", "yaşlı~"],
};
const SEX = {
  m: ["ذكر", "قطو", "male", "boy", "tomcat", "नर", "نر", "самец", "lalaki", "jantan", "পুরুষ", "erkek~"],
  f: ["انثي", "انثى", "female", "girl", "मादा", "مادہ", "самка", "babae", "betina", "মেয়ে", "dişi~"],
};
const EYES = {
  blue: ["عيونه زرق", "عيونها زرق", "عيون زرق", "عيونه زرقا", "عيونها زرقا", "blue eyes", "blue eyed", "голубые глаза", "mata biru", "mavi göz~", "gözleri mavi"],
  green: ["عيونه خضر", "عيونها خضر", "عيون خضر", "عيونه خضرا", "عيونها خضرا", "green eyes", "green eyed", "зелен глаз", "зеленые глаза", "mata hijau", "yeşil göz~", "gözleri yeşil"],
  yellow: ["عيونه صفر", "عيونها صفر", "عيون صفر", "عيونه عسلي", "عيونها عسلي", "yellow eyes", "amber eyes", "orange eyes", "желтые глаза", "mata kuning", "sarı göz~", "gözleri sarı"],
  odd: ["عين لون وعين لون", "عيونه مختلفه", "عيونها مختلفه", "odd eyes", "odd eyed", "heterochromia", "разные глаза"],
};
const COLLAR = ["طوق", "قلاده", "كولار", "جرس", "collar", "bell", "name tag", "पट्टा", "ошейник~", "kalung", "kwelyo", "tasma~", "boyunluk~"];
const MARKS = {
  tail_short: ["ذيله مقصوص", "ذيلها مقصوص", "ذيله قصير", "ذيلها قصير", "ذيله مقطوع", "ذيلها مقطوع", "بدون ذيل", "short tail", "no tail", "bobtail", "docked tail", "без хвоста", "куцый хвост", "ekor pendek", "kısa kuyruk~", "kuyruksuz~", "kuyruğu kısa"],
  tail_bent: ["ذيله معوج", "ذيلها معوج", "ذيله ملوي", "ذيلها ملوي", "bent tail", "kinked tail", "crooked tail", "ekor bengkok", "eğri kuyruk~"],
  one_eye: ["عين وحده", "عين وحدة", "اعور", "عوراء", "one eye", "one eyed", "missing eye", "одноглаз~", "mata satu", "tek göz~"],
  ear_tip: ["اذنه مقصوصه", "اذنها مقصوصه", "اذنه مقطوعه", "اذنها مقطوعه", "ear tip", "ear tipped", "clipped ear", "notched ear", "cut ear"],
  limp: ["يعرج", "تعرج", "عرجا", "limp", "limping", "хромает~", "pincang", "aksıyor~", "topallıyor~", "topal~"],
  scar: ["جرح", "ندبه", "اثر جرح", "scar", "wound", "шрам", "luka", "yara~"],
  neutered: ["معقم", "معقمه", "مخصي", "مخصيه", "neutered", "spayed", "castrated", "кастрир~", "стерилиз~", "steril", "kısırlaştırıl~"],
};
// Negation words that cancel the next attribute word ("بدون طوق", "مو مخصي", "no collar").
const NEG = ["بدون", "ما عليه", "ما عليها", "مو", "مب", "ليس", "no", "not", "without", "без", "не", "tanpa", "bukan", "walang", "hindi", "नहीं", "بغیر", "নেই"];

// Whole-word match; a pattern ending in "~" is a stem (Russian endings). Arabic-script
// patterns also match with the attached prefixes و / ب / ال / وال / بال ("ابيض واسود").
const AR_SCRIPT = /[\u0600-\u06FF]/;
function hits(n, list) {
  for (const w of list) {
    const stem = w.endsWith("~"), k = norm(stem ? w.slice(0, -1) : w).trim(); if (!k) continue;
    const pre = AR_SCRIPT.test(k) ? ["", "و", "ب", "ال", "وال", "بال"] : [""];
    for (const p of pre) {
      let i = n.indexOf(" " + p + k + (stem ? "" : " "));
      if (i < 0) continue;
      const before = n.slice(Math.max(0, i - 14), i + 1);
      return NEG.some(x => before.endsWith(" " + norm(x).trim() + " ")) ? -1 : 1;
    }
  }
  return 0;
}
const pickAll = (n, map) => Object.keys(map).filter(k => hits(n, map[k]) === 1);

export function catAttrs(text) {
  const n = norm(text), a = {};
  const colors = pickAll(n, COLORS); if (colors.length) a.colors = colors;
  const pat = pickAll(n, PATTERNS); if (pat.length) a.pattern = pat[0];
  if (!a.pattern && colors.length >= 3 && colors.includes("orange") && colors.includes("black") && colors.includes("white")) a.pattern = "calico";
  const br = pickAll(n, BREEDS).filter(b => !(b === "siamese" && a.pattern === "pointed" && pickAll(n, BREEDS).length > 1)); if (br.length) a.breed = br[0];
  const hr = pickAll(n, HAIR); if (hr.length === 1) a.hair = hr[0]; else if (!hr.length && ["persian", "himalayan", "mainecoon"].includes(a.breed)) a.hair = "long";
  const ag = pickAll(n, AGE); if (ag.length) a.age = ag.includes("senior") ? "senior" : ag.includes("kitten") ? "kitten" : "adult";
  const sx = pickAll(n, SEX); if (sx.length === 1) a.sex = sx[0];
  const ey = pickAll(n, EYES); if (ey.length === 1) a.eyes = ey[0];
  const co = hits(n, COLLAR); if (co) a.collar = co === 1;
  const mk = pickAll(n, MARKS); if (mk.length) a.marks = mk;
  return a;
}

// Merge photo-model attributes as uncertain hints (never overwrite what the person wrote).
export function withAi(a, ai) {
  if (!ai || typeof ai !== "object") return a;
  const out = { ...a, ai: {} };
  for (const k of ["colors", "pattern", "hair", "age", "collar", "eyes"]) if (ai[k] != null && a[k] == null) out.ai[k] = ai[k];
  if (!Object.keys(out.ai).length) delete out.ai;
  return out;
}

// Arabic labels for explanations.
export const AR = {
  colors: { white: "أبيض", black: "أسود", orange: "برتقالي", grey: "رمادي", brown: "بني", cream: "كريمي" },
  pattern: { tabby: "مخطط", calico: "ثلاث ألوان", tortie: "سلحفائي", pointed: "سيامي اللون", spotted: "منقط" },
  breed: { persian: "شيرازي", himalayan: "هيمالايا", siamese: "سيامي", scottish: "سكوتش", british: "بريتش", mainecoon: "مين كون", domestic: "بلدي" },
  hair: { long: "شعر طويل", short: "شعر قصير" },
  age: { kitten: "صغير", adult: "بالغ", senior: "كبير بالعمر" },
  sex: { m: "ذكر", f: "أنثى" },
  eyes: { blue: "عيون زرق", green: "عيون خضر", yellow: "عيون صفر/عسلي", odd: "عيون مختلفة اللون" },
  marks: { tail_short: "ذيل قصير/مقصوص", tail_bent: "ذيل معوج", one_eye: "عين وحدة", ear_tip: "أذن مقصوصة", limp: "يعرج", scar: "أثر جرح", neutered: "معقّم" },
};
