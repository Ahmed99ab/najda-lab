// Najda App Studio: synthetic, deterministic, lab-only data.
// No network, no production IDs, no real users. Everything here is invented.
(() => {
  const NS = (window.NajdaStudio = window.NajdaStudio || {});

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // ---------- Original procedural cat art (SVG, no photos) ----------
  const FUR = [
    { base: "#e8963c", dark: "#b8681f", name: "برتقالي" }, { base: "#9aa3ad", dark: "#6b737c", name: "رمادي" },
    { base: "#2f2b29", dark: "#151312", name: "أسود" }, { base: "#f3efe8", dark: "#d6cfc3", name: "أبيض" },
    { base: "#e9d2a6", dark: "#c4a46c", name: "كريمي" }, { base: "#8a5a3b", dark: "#5e3a24", name: "بني" },
    { base: "#f3efe8", dark: "#e8963c", name: "شيرازي ملوّن", calico: true },
  ];
  const EYES = ["#f2c94c", "#6fcf97", "#56ccf2", "#c08a2b", "#9b8cf2"];
  const BG = [["#d5e9df", "#9fd1b9"], ["#fff1d6", "#f6c98b"], ["#e2ecff", "#a9c2f5"], ["#fde2e4", "#f4a9b1"], ["#efe6ff", "#c3a9f2"], ["#e6f4ea", "#d7a83e"], ["#173b31", "#28765d"]];

  function catSVG(seed, { w = 400, h = 400, pose = null, label = "" } = {}) {
    const r = rng(hash(seed));
    const fur = FUR[Math.floor(r() * FUR.length)];
    const eye = EYES[Math.floor(r() * EYES.length)];
    const bg = BG[Math.floor(r() * BG.length)];
    const stripes = r() > 0.5 && !fur.calico;
    const p = pose ?? Math.floor(r() * 3);
    const cx = w / 2, cy = h * 0.47, s = Math.min(w, h) / 400;
    const tilt = (r() - 0.5) * 14;
    const id = "g" + hash(seed + w + h).toString(36);
    const stripe = stripes ? `<g stroke="${fur.dark}" stroke-width="${7 * s}" stroke-linecap="round" opacity=".7"><path d="M${cx - 18 * s} ${cy - 58 * s} l6 22"/><path d="M${cx} ${cy - 62 * s} v24"/><path d="M${cx + 18 * s} ${cy - 58 * s} l-6 22"/></g>` : "";
    const patch = fur.calico ? `<ellipse cx="${cx - 34 * s}" cy="${cy - 30 * s}" rx="${30 * s}" ry="${24 * s}" fill="#e8963c"/><ellipse cx="${cx + 38 * s}" cy="${cy + 6 * s}" rx="${22 * s}" ry="${18 * s}" fill="#2f2b29"/>` : "";
    const body = p === 1
      ? `<ellipse cx="${cx}" cy="${cy + 120 * s}" rx="${120 * s}" ry="${70 * s}" fill="${fur.base}"/><path d="M${cx + 110 * s} ${cy + 120 * s} q${70 * s} ${-10 * s} ${50 * s} ${-90 * s}" stroke="${fur.base}" stroke-width="${22 * s}" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${cx}" cy="${cy + 125 * s}" rx="${86 * s}" ry="${95 * s}" fill="${fur.base}"/><path d="M${cx + 70 * s} ${cy + 190 * s} q${80 * s} ${-20 * s} ${60 * s} ${-110 * s}" stroke="${fur.base}" stroke-width="${20 * s}" fill="none" stroke-linecap="round"/>`;
    const eyesOpen = p !== 2;
    const eyesSvg = eyesOpen
      ? `<ellipse cx="${cx - 32 * s}" cy="${cy}" rx="${15 * s}" ry="${17 * s}" fill="${eye}"/><ellipse cx="${cx + 32 * s}" cy="${cy}" rx="${15 * s}" ry="${17 * s}" fill="${eye}"/><ellipse cx="${cx - 32 * s}" cy="${cy}" rx="${5 * s}" ry="${13 * s}" fill="#111"/><ellipse cx="${cx + 32 * s}" cy="${cy}" rx="${5 * s}" ry="${13 * s}" fill="#111"/><circle cx="${cx - 27 * s}" cy="${cy - 6 * s}" r="${4 * s}" fill="#fff"/><circle cx="${cx + 37 * s}" cy="${cy - 6 * s}" r="${4 * s}" fill="#fff"/>`
      : `<path d="M${cx - 46 * s} ${cy} q14 ${12 * s} 28 0 M${cx + 18 * s} ${cy} q14 ${12 * s} 28 0" stroke="#222" stroke-width="${4 * s}" fill="none" stroke-linecap="round"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#${id})"/>
<circle cx="${w * 0.82}" cy="${h * 0.16}" r="${40 * s}" fill="#fff" opacity=".25"/><circle cx="${w * 0.12}" cy="${h * 0.8}" r="${60 * s}" fill="#fff" opacity=".18"/>
${body}
<g transform="rotate(${tilt} ${cx} ${cy})">
<path d="M${cx - 78 * s} ${cy - 20 * s} L${cx - 70 * s} ${cy - 105 * s} L${cx - 20 * s} ${cy - 66 * s} Z" fill="${fur.base}"/><path d="M${cx + 78 * s} ${cy - 20 * s} L${cx + 70 * s} ${cy - 105 * s} L${cx + 20 * s} ${cy - 66 * s} Z" fill="${fur.base}"/>
<path d="M${cx - 66 * s} ${cy - 36 * s} L${cx - 63 * s} ${cy - 86 * s} L${cx - 34 * s} ${cy - 62 * s} Z" fill="#f4a9b1"/><path d="M${cx + 66 * s} ${cy - 36 * s} L${cx + 63 * s} ${cy - 86 * s} L${cx + 34 * s} ${cy - 62 * s} Z" fill="#f4a9b1"/>
<ellipse cx="${cx}" cy="${cy + 4 * s}" rx="${88 * s}" ry="${74 * s}" fill="${fur.base}"/>${patch}${stripe}
${eyesSvg}
<path d="M${cx - 8 * s} ${cy + 26 * s} h${16 * s} l${-8 * s} ${9 * s} z" fill="#e57a8a"/>
<path d="M${cx} ${cy + 35 * s} q${-10 * s} ${12 * s} ${-20 * s} ${4 * s} M${cx} ${cy + 35 * s} q${10 * s} ${12 * s} ${20 * s} ${4 * s}" stroke="#333" stroke-width="${3 * s}" fill="none" stroke-linecap="round"/>
<g stroke="#fff" stroke-width="${2.5 * s}" opacity=".85" stroke-linecap="round"><path d="M${cx - 40 * s} ${cy + 30 * s} h${-56 * s}"/><path d="M${cx - 40 * s} ${cy + 38 * s} l${-52 * s} ${10 * s}"/><path d="M${cx + 40 * s} ${cy + 30 * s} h${56 * s}"/><path d="M${cx + 40 * s} ${cy + 38 * s} l${52 * s} ${10 * s}"/></g>
</g>${label ? `<text x="${w / 2}" y="${h - 22 * s}" text-anchor="middle" font-family="sans-serif" font-size="${22 * s}" font-weight="700" fill="#fff" stroke="#0005" stroke-width="3" paint-order="stroke">${label}</text>` : ""}
</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  const artCache = new Map();
  NS.art = (seed, opts = {}) => {
    const k = seed + "|" + JSON.stringify(opts);
    if (!artCache.has(k)) artCache.set(k, catSVG(seed, opts));
    return artCache.get(k);
  };
  NS.furName = seed => { const r = rng(hash(seed)); return FUR[Math.floor(r() * FUR.length)].name; };

  // ---------- Seed world ----------
  const CITIES = [
    { name: "الرياض", areas: ["النرجس", "الملقا", "العليا", "الروضة", "السويدي"] },
    { name: "جدة", areas: ["الروضة", "الصفا", "أبحر", "الحمراء", "السلامة"] },
    { name: "الدمام", areas: ["الفيصلية", "الشاطئ", "المزروعية"] },
    { name: "الخبر", areas: ["العقربية", "الثقبة", "الراكة"] },
    { name: "مكة", areas: ["العزيزية", "الشوقية"] },
    { name: "المدينة", areas: ["قباء", "العزيزية"] },
    { name: "أبها", areas: ["المنسك", "الموظفين"] },
    { name: "الطائف", areas: ["الحوية", "الشفا"] },
  ];
  const PEOPLE = [
    ["نورة", "noura"], ["عبدالله", "abdullah"], ["سارة", "sara"], ["فهد", "fahad"], ["ريم", "reem"], ["خالد", "khalid"],
    ["لمى", "lama"], ["تركي", "turki"], ["هيا", "haya"], ["ماجد", "majed"], ["جود", "joud"], ["سلطان", "sultan"],
    ["دانة", "dana"], ["فيصل", "faisal"], ["العنود", "alanoud"], ["بندر", "bandar"], ["شهد", "shahad"], ["نواف", "nawaf"],
  ];
  const MERCHANTS = [["متجر خرخشة", "khurkhasha"], ["بيت المواء", "meow_home"], ["مخلب للمستلزمات", "mikhlab"], ["رفق للعناية", "rifq_care"]];
  const CATNAMES = ["لولو", "سمسم", "ميشو", "زعفران", "قهوة", "نمير", "بسبوسة", "فلفل", "غيمة", "توت", "مشمش", "كراميل", "سكّر", "ليمون", "زيتون", "عسل", "بندق", "ثلج", "دخان", "حلاوة", "شمسة", "ريحان"];
  const COMMENTS = ["الله يحفظه 🧡", "وش هالجمال!", "أقدر أساعد بالتوصيل", "كم عمره؟", "تم المشاركة في قروب الحي", "الله يجزاك خير", "عندي رمل زايد لو تحتاجون", "يا قلبي 😿", "تابعت معكم، أنا قريب", "متى موعد البيطري؟", "منو يقدر يستضيفه يومين؟", "شكله صحته تحسنت ماشاءالله"];

  function buildSeed() {
    const r = rng(20261207);
    const pick = a => a[Math.floor(r() * a.length)];
    const int = (a, b) => a + Math.floor(r() * (b - a + 1));
    const users = [];
    const roles = ["member", "creator", "volunteer", "member", "volunteer", "creator"];
    PEOPLE.forEach(([name, h], i) => {
      const city = pick(CITIES);
      users.push({ id: "u" + i, name, handle: h + "_sim", role: roles[i % roles.length], city: city.name, area: pick(city.areas), bio: "", followers: int(40, 9000), hue: int(0, 359), sim: true });
    });
    MERCHANTS.forEach(([name, h], i) => {
      const city = pick(CITIES);
      users.push({ id: "m" + i, name, handle: h + "_sim", role: "merchant", city: city.name, area: pick(city.areas), followers: int(300, 15000), hue: int(0, 359), sim: true });
    });
    const bios = { member: "أحب القطط وأساعد لما أقدر 🐾", creator: "أوثّق قصص الإنقاذ بالصور والمقاطع ✨", volunteer: "متطوع نجدة: نقل، تغذية، استضافة مؤقتة 🦺", merchant: "مستلزمات قطط بأسعار ودّية، وجزء من الأرباح للإنقاذ 🛍" };
    users.forEach(u => (u.bio = bios[u.role]));
    users.push({ id: "me", name: "أنت (تجريبي)", handle: "you_sim", role: "member", city: "الرياض", area: "النرجس", bio: "حسابك التجريبي داخل الاستوديو", followers: 12, hue: 160, sim: true });
    const others = users.filter(u => u.id !== "me");
    const people = others.filter(u => u.role !== "merchant");
    const merchants = others.filter(u => u.role === "merchant");

    const communities = [
      { id: "c0", name: "متطوعين الرياض", emoji: "🦺", topic: "إنقاذ", members: 2840 },
      { id: "c1", name: "تبني جدة", emoji: "🏡", topic: "تبني", members: 1930 },
      { id: "c2", name: "مفقودات الشرقية", emoji: "🔎", topic: "مفقود", members: 1210 },
      { id: "c3", name: "مصوّري القطط", emoji: "📸", topic: "صور", members: 4120 },
      { id: "c4", name: "تغذية الشوارع", emoji: "🥣", topic: "إنقاذ", members: 980 },
      { id: "c5", name: "عناية القطط الكبار", emoji: "🧓", topic: "عناية", members: 640 },
      { id: "c6", name: "سوق نجدة الخيري", emoji: "🛍", topic: "سوق", members: 1500 },
    ].map(c => ({ ...c, desc: `مجتمع تجريبي عن ${c.topic}. كل الأعضاء والمحتوى اصطناعي.`, joined: false }));

    const products = [
      ["رمل قطط ممتاز ١٠ لتر", 45, "🪣"], ["أكل رطب ١٢ علبة", 60, "🥫"], ["بيت كرتون قابل للطي", 35, "📦"], ["قفص نقل آمن", 120, "🧳"],
      ["لعبة ريشة", 15, "🪶"], ["مشط إزالة الوبر", 25, "🪮"], ["طوق عاكس بالاسم", 30, "🏷"], ["خدش كرتون", 40, "🧱"],
    ].map(([title, price, icon], i) => ({ id: "p" + i, title, price, icon, merchant: merchants[i % merchants.length].id, stock: int(3, 40), sold: int(0, 120), rating: (3.8 + r() * 1.2).toFixed(1), art: "prod" + i }));

    const cats = [];
    const posts = [];
    const now = Date.now();
    let t = now;
    const ago = () => (t -= int(8, 140) * 60000);
    // rescue cases
    const rescue = [];
    const rStatus = ["جديد", "متطوع بالطريق", "تم الإنقاذ", "تحت العلاج", "جاهز للتبني"];
    for (let i = 0; i < 6; i++) {
      const u = pick(people), city = CITIES[i % 3];
      const id = "r" + i;
      rescue.push({ id, by: u.id, cat: pick(CATNAMES), city: city.name, area: pick(city.areas), km: +(0.4 + r() * 9).toFixed(1), status: rStatus[i % rStatus.length], urgent: i < 3, need: pick(["نقل للعيادة", "استضافة مؤقتة", "أكل وماء", "قفص نقل"]), goal: int(2, 8) * 100, raised: int(0, 500), volunteers: [], art: "rescue" + i });
      posts.push({ id: "po_r" + i, kind: "rescue", ref: id, by: u.id, at: ago(), text: pick(["لقيته عند باب العمارة يرجف، أحد قريب يقدر يساعد؟", "قطة مصابة برجلها جنب الحديقة، نحتاج نقل للعيادة 🚑", "صغار مع أمهم بموقف السيارات، المكان خطر", "قطو كبير تعبان ما ياكل من يومين"]), media: [id + "a", id + "b", id + "c"].slice(0, int(1, 3)) });
    }
    const adopt = [];
    for (let i = 0; i < 8; i++) {
      const u = pick(people), city = pick(CITIES), name = CATNAMES[(i * 3) % CATNAMES.length];
      const id = "a" + i;
      adopt.push({ id, by: u.id, cat: name, age: pick(["٣ شهور", "٦ شهور", "سنة", "سنتين", "٤ سنوات"]), gender: pick(["ذكر", "أنثى"]), city: city.name, vaccinated: r() > 0.3, neutered: r() > 0.5, temper: pick(["هادي ويحب الحضن", "لعّيب ونشيط", "خجول بالبداية", "اجتماعي مع القطاوة"]), apps: int(0, 6), art: "adopt" + i });
      posts.push({ id: "po_a" + i, kind: "adopt", ref: id, by: u.id, at: ago(), text: `${name} يدور بيت 🏡 تبني مجاني لعائلة تهتم. ${pick(["مطعّم ومعقّم", "متعود على الرمل", "يحب الأطفال"])}`, media: [id + "a", id + "b", id + "c", id + "d"].slice(0, int(2, 4)) });
    }
    const lost = [];
    for (let i = 0; i < 6; i++) {
      const u = pick(people), city = pick(CITIES), kind = i % 3 === 2 ? "found" : "lost";
      const id = "l" + i;
      lost.push({ id, by: u.id, kind, cat: kind === "lost" ? pick(CATNAMES) : "قط غير معروف", city: city.name, area: pick(city.areas), when: pick(["اليوم", "أمس", "قبل ٣ أيام"]), mark: pick(["طوق أحمر", "ذيل قصير", "عين وحدة خضرا", "بقعة بيضا على الصدر"]), sightings: int(0, 4), art: "lost" + i });
      posts.push({ id: "po_l" + i, kind, ref: id, by: u.id, at: ago(), text: kind === "lost" ? `ضاعت ${lost[i].cat} في حي ${lost[i].area}، علامتها: ${lost[i].mark}. أي معلومة تفرق 🙏` : `لقيت قط في حي ${lost[i].area} عليه ${lost[i].mark}، أكيد له أهل`, media: [id + "a", id + "b"].slice(0, int(1, 2)) });
    }
    for (let i = 0; i < 10; i++) {
      const u = pick(people.filter(p => p.role === "creator").concat(people));
      posts.push({ id: "po_p" + i, kind: "photo", by: u.id, at: ago(), text: pick(["سمسم صار يلعب بعد أسبوع علاج 🧡", "قيلولة الظهر الرسمية 😴", "قبل وبعد: من الشارع للكنبة", "أول يوم في البيت الجديد ✨", "مين يعرف وش اسم هاللون؟", "كل يوم ينتظرني عند الباب"]), media: Array.from({ length: int(1, 5) }, (_, k) => `ph${i}_${k}`), community: r() > 0.6 ? pick(communities).id : null });
    }
    products.slice(0, 4).forEach((p, i) => posts.push({ id: "po_m" + i, kind: "market", ref: p.id, by: p.merchant, at: ago(), text: `وصل ${p.title} ✨ جزء من الأرباح يروح لصندوق الإنقاذ`, media: [p.art, p.art + "b"] }));
    posts.forEach(p => { p.likes = int(3, 900); p.shares = int(0, 60); p.saves = int(0, 40); p.views = p.likes * int(4, 12); });
    // shuffle feed by time
    posts.sort(() => r() - 0.5).forEach((p, i) => (p.at = now - i * int(6, 50) * 60000));

    const comments = {};
    posts.forEach(p => {
      comments[p.id] = Array.from({ length: int(0, 5) }, (_, k) => ({ id: p.id + "c" + k, by: pick(others).id, text: pick(COMMENTS), at: p.at + k * 60000, likes: int(0, 30) }));
    });
    const clips = Array.from({ length: 8 }, (_, i) => {
      const u = pick(people);
      return { id: "cl" + i, by: u.id, art: "clip" + i, anim: ["bounce", "sway", "zoom", "pan"][i % 4], text: pick(["أول خطوة له بعد العلاج 🐾", "لحظة الإنقاذ من تحت السيارة", "ردة فعله على الريشة 😂", "يوم التبني الرسمي 🏡", "روتين تغذية الشارع بالليل 🌙", "قبل/بعد ٣٠ يوم"]), sound: "صوت أصلي · " + u.name, likes: int(100, 20000), comments: int(4, 400), shares: int(2, 900), views: int(2000, 300000), dur: int(7, 14) };
    });
    const stories = people.slice(0, 9).map((u, i) => ({ user: u.id, frames: Array.from({ length: int(1, 4) }, (_, k) => ({ art: `st${i}_${k}`, text: pick(["تحديث الحالة ⬇️", "وصلنا العيادة", "مين يبي يتبنى؟", "شكراً للمتبرعين 🧡", "تغذية الليلة ✔️", ""]) })), seen: false }));

    const notifications = [
      { id: "n0", icon: "🧡", text: "نورة أعجبها منشورك", at: now - 5 * 60000, read: false },
      { id: "n1", icon: "🚑", text: "بلاغ إنقاذ جديد قريب منك (١٫٢ كم)", at: now - 30 * 60000, read: false },
      { id: "n2", icon: "🏡", text: "طلب التبني لـ مشمش صار «قيد المراجعة»", at: now - 3 * 3600000, read: true },
    ];
    return {
      v: 1, users, communities, products, posts, comments, clips, stories, rescue, adopt, lost, notifications,
      me: "me", following: ["u0", "u2", "u4"], liked: {}, saved: {}, reacted: {}, cart: [], orders: [], wallet: 500, tips: [],
      applications: [], sightings: [], metrics: { A: {}, B: {} }, approvals: {}, votes: { A: 0, B: 0 }, notes: [],
    };
  }

  NS.buildSeed = buildSeed;
  NS.rng = rng;
  NS.hash = hash;
  NS.CITIES = CITIES;
  NS.CATNAMES = CATNAMES;
  NS.COMMENTS = COMMENTS;
})();
