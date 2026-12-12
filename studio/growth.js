// Najda Studio · Growth engine: Universal Search, Radar, Deals, Match, Live and the Telegram→Najda acquisition funnel.
// One deterministic model on top of the Live Social Sandbox world (1,000 virtual users, 20 simulated communities).
// Everything here is SIMULATED: seeded RNG, synthetic content, no network, no Telegram, no production data.
// Results are the output of a behavioural model with configurable assumptions, never real-world evidence.
(() => {
  const NS = (window.NajdaStudio = window.NajdaStudio || {});
  const HOUR = 3600000, DAY = 86400000;
  const mk = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hs = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const norm = s => String(s || "").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[؟?!،,.:؛]/g, " ").replace(/\s+/g, " ").trim();

  const COLORS = ["برتقالي", "رمادي", "أسود", "أبيض", "كريمي", "بني", "شيرازي ملوّن"];
  const COLOR_WORDS = { "أبيض": ["ابيض", "بيضا", "بيضاء", "ابيظ"], "أسود": ["اسود", "سوداء", "سودا"], "رمادي": ["رمادي", "رمادي"], "برتقالي": ["برتقالي", "جنجر", "زنجبيلي"], "كريمي": ["كريمي", "بيج"], "بني": ["بني", "بنيه"], "شيرازي ملوّن": ["شيرازي", "ملون", "كاليكو"] };
  const KIND_WORDS = {
    adopt: ["تبن", "اتبن", "ابغي اتبنى", "للتبني"], lost: ["مفقود", "ضايع", "ضاع", "فقدت", "ضيعت"], found: ["لقيت", "لقينا", "معثور", "وجدت", "لقى"],
    rescue: ["انقاذ", "مصاب", "جريح", "عالق", "عاجل", "طارئ", "انقذ"], talk: ["نقاش", "سالفه", "رايكم", "تجربه", "موضوع"], product: ["اكل", "رمل", "منتج", "سعر", "خصم", "عرض", "لعبه", "شنطه", "صندوق"],
  };
  const KIND_AR = { adopt: "تبني", lost: "مفقود", found: "معثور عليه", rescue: "إنقاذ", talk: "نقاش", product: "منتجات", story: "قصة نجاح" };
  const KIND_ICON = { adopt: "🏡", lost: "🔎", found: "📍", rescue: "🚑", talk: "💬", product: "🛍", story: "🎉" };
  const GP = { owner: "مالك قطة", seeker: "باحث عن تبني", volunteer: "متطوع إنقاذ", missing: "صاحب قط مفقود", admin: "مدير مجتمع", shopper: "متسوق مستلزمات", casual: "عضو عادي" };
  const JOURNEYS = {
    A: { id: "A", feature: "search", icon: "🔎", title: "نقاش تبني ← بحث موحّد ← رادار", from: "تبني الشرقية", tg: "في ٣ مجتمعات ثانية فيه قطط بيضاء صغيرة للتبني في الرياض. تبي نوريك كلها في مكان واحد؟", cta: "ابحث في كل المجتمعات" },
    B: { id: "B", feature: "match", icon: "🧩", title: "بلاغ مفقود ← مطابقة ← إشعار", from: "مفقودات الرياض", tg: "قط يشبه قطك انذكر في مجتمع ثاني قبل ساعات. نقارن لك الصور والمكان؟", cta: "شوف المطابقة" },
    C: { id: "C", feature: "deals", icon: "🏷", title: "نقاش منتج ← عروض ← تتبع سعر", from: "سوق مستلزمات القطط", tg: "الأكل اللي تسأل عنه أرخص ١٨٪ بعد الشحن في متجر ثاني (سعر محاكى). تبي تتابع السعر؟", cta: "قارن الأسعار" },
    D: { id: "D", feature: "live", icon: "📡", title: "محتوى مجتمع ← نجدة لايف ← متابعة", from: "قطط الرياض", tg: "نجدة لايف: ما يحصل الحين في ٢٠ مجتمع قطط، مرتب بدون تكرار ولا ضجيج.", cta: "افتح لايف" },
    R: { id: "R", feature: "radar", icon: "📡", title: "بطاقة عامة ← رادار شخصي ← إشعار", from: "قطط الرياض", tg: "ما تحتاج تراجع المجتمعات كل يوم. فعّل رادار وخلّنا نراقب لك ونعلمك لما يجي شي يناسبك.", cta: "فعّل رادارك" },
    E: { id: "E", feature: "rescue", icon: "🚑", title: "بلاغ إنقاذ ← متطوعين قريبين ← سير الإنقاذ", from: "إنقاذ جدة", tg: "فيه ٣ متطوعين قريبين من البلاغ. نربطهم فيه بدون ما تطلع من المحادثة؟", cta: "اعرض المتطوعين" },
  };
  const FEATURES = { search: "البحث الموحّد", radar: "الرادار", deals: "العروض", match: "المطابقة", live: "نجدة لايف", rescue: "الإنقاذ (قائم)", native: "نجدة الحالية" };
  const REASONS = { irrelevant: "البطاقة مو في سياق كلامه", distrust: "ما وثق بالبطاقة المخصّصة", fatigue: "تعب من تكرار البطاقات", reject_all: "رفض نجدة بالكامل", confusing: "ما فهم القيمة بسرعة", slow_load: "الصفحة تأخرت", left_before_value: "ضغط وخرج قبل ما يوصل للنتيجة", gate: "وقف عند طلب التسجيل", permission: "رفض طلب الإذن", nothing_for_me: "ما لقى شي له في نجدة الحالية", no_results: "ما لقى نتائج مناسبة", low_match: "المطابقة ضعيفة", no_saving: "الوفر قليل", boring: "المحتوى ما شدّه", no_nearby: "ما فيه حالات قريبة", ignore: "ما فهم القيمة من البطاقة", stay_tg: "فضّل يبقى في تيليجرام", nothing_for_me: "ما لقى شي يناسبه في نجدة الحالية", late_alert: "إشعار متأخر", no_alerts: "ما وصله شي مفيد بعد التفعيل" };
  const PRESETS = {
    pessimistic: { reach: 0.004, ctr: 0.18, activation: 0.35, notifVisit: 0.3, organic: 0.006, share: 0.06, refer: 0.2, card: 1, abandonDays: 5, detect: 0.55, fpos: 0.08, reject: 0.014, optout: 0.008 },
    base: { reach: 0.008, ctr: 0.34, activation: 0.55, notifVisit: 0.5, organic: 0.012, share: 0.12, refer: 0.35, card: 1, abandonDays: 5, detect: 0.7, fpos: 0.05, reject: 0.008, optout: 0.004 },
    optimistic: { reach: 0.012, ctr: 0.45, activation: 0.7, notifVisit: 0.65, organic: 0.02, share: 0.2, refer: 0.5, card: 1, abandonDays: 5, detect: 0.85, fpos: 0.03, reject: 0.004, optout: 0.002 },
  };
  const DEFAULT_RANK = { repeat: 0.35, act: 0.25, ctr: 0.15, d1: 0.1, d7: 0.1, share: 0.05 };
  const DEFAULT_A = { reach: 0.008, ctr: 0.34, activation: 0.55, notifVisit: 0.5, organic: 0.012, share: 0.12, refer: 0.35, card: 1, abandonDays: 5, moment: 0.06, detect: 0.7, fpos: 0.05, reject: 0.008, optout: 0.004, patience: 14, giveup: 90, t3: 3, t10: 10, t30: 30 };

  const PRODUCTS = [
    ["f1", "أكل قطط جاف (دجاج)", "food", 1.5, 38], ["f2", "أكل قطط جاف (سلمون)", "food", 2, 61], ["f3", "أكل قطط جاف للصغار", "food", 1, 33], ["f4", "أكل رطب أكياس (٢٤)", "food", 2.04, 72],
    ["l1", "رمل قطط تكتل ١٠ لتر", "litter", 8.5, 42], ["l2", "رمل قطط بالفحم ٥ لتر", "litter", 4.2, 31], ["l3", "رمل قطط خفيف ١٢ لتر", "litter", 6, 47],
    ["a1", "شجرة قطط ١٢٠ سم", "gear", 0, 189], ["a2", "ناقل قطط سفر", "gear", 0, 115], ["a3", "نافورة ماء", "gear", 0, 99], ["a4", "مخدش كرتون", "gear", 0, 36], ["a5", "حزام وطوق آمن", "gear", 0, 29],
  ];
  const MERCH = [["m1", "متجر ألف", 18, 150], ["m2", "سوق باء", 12, 0], ["m3", "بيت القطط", 25, 200], ["m4", "مخزن جيم", 15, 120]];
  const CAT_AR = { food: "أكل", litter: "رمل", gear: "مستلزمات" };

  // ---------------- First Impression model (cards, conversation context, landing, frictions) ----------------
  // Every number below is a *hypothesis* of the simulation (editable through Growth.A / design), never a measurement.
  const VAR = {
    text: { ad: "نص سياقي فقط", attr: 0.95, clar: 0.78, read: 1.8, load: 0 }, visual: { ad: "بطاقة مرئية", attr: 1.12, clar: 0.85, read: 1.7, load: 0.7 },
    personal: { ad: "توصية مخصّصة", attr: 1.08, clar: 0.82, read: 2.0, load: 0, priv: true }, preview: { ad: "معاينة نتائج فورية", attr: 1.15, clar: 0.9, read: 2.0, load: 0.2 },
    minimal: { ad: "بطاقة مصغّرة (دعوة واحدة)", attr: 1.0, clar: 0.95, read: 1.2, load: 0 },
  };
  const CTX = { adopt: { j: "A" }, missing: { j: "B" }, product: { j: "C" }, repeat: { j: "R" }, talk: { j: "D" }, rescue: { j: "E" } };
  const CTX_AR = { adopt: "نقاش تبني", missing: "بلاغ مفقود", product: "نقاش منتج", repeat: "بحث متكرر", talk: "نقاش مجتمع", rescue: "حالة إنقاذ", chatter: "سوالف عامة (مو مجال نجدة)" };
  const CTX_LINE = { adopt: "ابغي قطة صغيرة للتبني، أحد عنده أو يعرف أحد؟", missing: "قطتي ضاعت من يومين، أحد شافها؟", product: "أي أكل قطط تنصحون فيه؟ الأسعار ارتفعت", repeat: "للمرة الثالثة أدور على قطة للتبني في المجتمعات، ما ألقى شي يناسبني", talk: "وش أخبار القطط عندكم اليوم؟", rescue: "فيه قط مصاب عند البقالة، مين يقدر يساعد؟", chatter: "صباح الخير يا شباب، من يشوف مباراة اليوم؟" };
  const CTXW = { seeker: { adopt: 0.4, repeat: 0.2, talk: 0.1, chatter: 0.3 }, missing: { missing: 0.45, repeat: 0.15, talk: 0.1, chatter: 0.3 }, shopper: { product: 0.5, talk: 0.05, chatter: 0.45 }, volunteer: { rescue: 0.4, talk: 0.15, adopt: 0.05, chatter: 0.4 }, owner: { product: 0.15, talk: 0.2, missing: 0.05, adopt: 0.1, chatter: 0.5 }, admin: { talk: 0.3, rescue: 0.1, adopt: 0.1, chatter: 0.5 }, casual: { talk: 0.2, adopt: 0.1, product: 0.05, chatter: 0.65 } };
  const NEED_MET = { A: 0.18, B: 0.3, C: 0.08, D: 0.02, R: 0.05, E: 0.2, N: 0.1 };
  // the experiment arms: control = Najda today; features/treatment = + five features; fi = + five features + contextual first-impression optimisation
  const ARM_DESIGN = { control: { variant: "text", cta: "generic", timing: "random", landing: "feature", friction: "none", ctx: false, cap: 4, cool: 0 }, treatment: { variant: "text", cta: "generic", timing: "random", landing: "deep", friction: "none", ctx: false, cap: 4, cool: 0 }, fi: { variant: "auto", cta: "specific", timing: "moment", landing: "deep", friction: "none", ctx: true, cap: 3, cool: 24 } };
  ARM_DESIGN.features = ARM_DESIGN.treatment;
  // hybrid = today's broad distribution kept as is (same opportunities, same cards) PLUS contextual value cards at fitting moments, sharing one exposure budget (cap)
  ARM_DESIGN.hybrid = { variant: "auto", cta: "specific", timing: "moment", landing: "deep", friction: "none", ctx: true, hybrid: true, cap: 4, cool: 0, minInt: 0.3 };
  ARM_DESIGN.fi.minInt = 0;
  const DESIGN_AXES = { variant: ["auto", "text", "visual", "personal", "preview", "minimal"], cta: ["specific", "generic"], timing: ["moment", "random", "scheduled"], landing: ["deep", "feature", "hub"], friction: ["none", "permission", "register"] };
  const TG = { text: 4096, caption: 1024, btn: 64, rowMax: 8, payload: 64 };   // Telegram Bot API limits the cards must respect

  class Growth {
    constructor({ sim, seed = 20261213, mode = "demo", arms = 2 } = {}) {
      this.mode = mode; this.curated = mode === "demo"; this.rankW = { ...DEFAULT_RANK };   // "demo": curated scenarios (guaranteed answers); "experiment": unbiased world, nothing is guaranteed
      this.seed = seed; this.sim = sim || new NS.Sim({ seed, users: 1000 }); if (!sim) this.sim.run(DAY);
      const W = (this.W = this.sim.world); this.users = W.users.filter(u => u.sim && u.id !== "me"); this.comms = W.communities;
      this.R = mk(seed ^ 0x9e3779b9); this.t = this.sim.t; this.step = 0; this.A = { ...DEFAULT_A };
      this.mw = { color: 42, place: 28, time: 18, age: 8, gender: 4 }; this.mstat = {}; this.nid = 0;
      this.radars = {}; this.notes = {}; this.saved = {}; this.track = {}; this.follow = {}; this.recent = {}; this.requests = {}; this.fu = {};
      this.log = []; this.counts = {}; this.liveFeed = []; this.sav = {};
      this.assignPersonas(); this.buildItems(); this.buildDeals(); this.wh = {}; this.design = {}; this.onlyArm = null; if (mode === "experiment") this.assignArms(arms);
      if (this.curated) { const v0 = this.byPersona("seeker").find(u => u.city === "الرياض") || this.byPersona("seeker")[0] || this.users[0]; v0.want = { ...v0.want, color: "أبيض", ageMax: 6 }; this.viewer = v0.id; }   // demo viewer: a Riyadh adopter looking for a white kitten
      else this.viewer = this.users[0].id;
    }
    rnd() { return this.R(); }
    pick(a) { return a[Math.floor(this.R() * a.length)]; }
    user(id) { return this.users.find(u => u.id === id) || this.users[0]; }
    byPersona(p) { return this.users.filter(u => u.gp === p); }
    comm(id) { return this.comms.find(c => c.id === id) || this.comms[0]; }
    ev(type, o = {}) { const e = { t: this.t, type, ...o }; this.log.push(e); if (this.log.length > 90000) this.log.splice(0, 20000); this.counts[type] = (this.counts[type] || 0) + 1; return e; }

    // ---------------- world ----------------
    assignPersonas() {
      const W = this.W, lostBy = new Set(W.lost.map(l => l.by)), admins = new Set(this.comms.map(c => (c.memberIds || [])[0]));
      this.users.forEach(u => {
        const h = hs(u.id) % 100;
        u.gp = admins.has(u.id) ? "admin" : lostBy.has(u.id) ? "missing" : u.p === "adopter" ? "seeker" : u.p === "rescuer" ? "volunteer" : u.p === "shopper" ? "shopper" : u.p === "photo" ? "owner" : h < 25 ? "owner" : h < 32 ? "missing" : "casual";
        const r = mk(hs(u.id + "|need"));
        u.want = { color: r() < 0.55 ? COLORS[Math.floor(r() * COLORS.length)] : null, ageMax: r() < 0.6 ? 6 + Math.floor(r() * 12) : null, product: PRODUCTS[Math.floor(r() * 8)][0] };
        u.comm = (this.comms.find(c => (c.memberIds || []).includes(u.id)) || this.comms[hs(u.id) % this.comms.length]).id;
      });
      this.users.forEach(u => { if (u.gp === "missing" && !this.users.some(x => x !== u && x.gp === "missing")) u.gp = "casual"; });
    }
    seedWithFur(color, key) { for (let j = 0; j < 400; j++) { const s = `${key}~${j}`; if (NS.furName(s) === color) return s; } return key; }
    mkItem(o) {
      const id = o.id || "g" + ++this.nid, photo = o.photo || (o.color ? this.seedWithFur(o.color, id) : id);
      const color = o.color || NS.furName(photo), r = mk(hs(id));
      const it = { id, kind: o.kind, by: o.by, city: o.city, area: o.area, color, photo, ageMo: o.ageMo ?? (o.kind === "adopt" ? 2 + Math.floor(r() * 30) : 6 + Math.floor(r() * 60)), gender: o.gender || (r() < 0.5 ? "ذكر" : "أنثى"), at: o.at ?? this.t, title: o.title, text: o.text || "", comm: o.comm, urgent: !!o.urgent, dupOf: o.dupOf || null, ref: o.ref || null, eng: Math.floor(r() * 40), tag: o.tag || "" };
      it.cluster = it.dupOf || it.id; return it;
    }
    commFor(kind, key) { const tp = { adopt: "adopt", lost: "lost", found: "lost", rescue: "rescue", talk: "local", story: "rescue", product: "shop" }[kind], pool = this.comms.filter(c => c.tpc === tp), all = pool.length ? pool : this.comms; return all[hs(key) % all.length].id; }
    ageLabel(m) { return m < 12 ? `${m} شهور` : m < 24 ? "سنة" : `${Math.round(m / 12)} سنوات`; }
    buildItems() {
      const W = this.W, T = this.t, r = mk(this.seed ^ 77), items = (this.items = []);
      const add = o => { const it = this.mkItem(o); items.push(it); return it; };
      W.adopt.forEach(a => add({ id: a.id, kind: "adopt", by: a.by, city: a.city, area: (NS.CITIES.find(c => c.name === a.city)?.areas || [""])[hs(a.id) % 3], ageMo: /سنة/.test(a.age) ? 12 : /شهر/.test(a.age) ? 4 : undefined, title: `${a.cat} للتبني`, text: `${a.temper || "لطيف"}${a.vaccinated ? "، مطعّم" : ""}`, comm: this.commFor("adopt", a.id), at: T - (hs(a.id) % 60) * HOUR, ref: a.id }));
      W.rescue.forEach(a => add({ id: a.id, kind: "rescue", by: a.by, city: a.city, area: a.area, urgent: a.urgent, title: `${a.cat} يحتاج ${a.need}`, text: `${a.status} · ${a.km} كم`, comm: this.commFor("rescue", a.id), at: T - (hs(a.id) % 48) * HOUR, ref: a.id }));
      W.lost.forEach(a => add({ id: a.id, kind: a.kind === "found" ? "found" : "lost", by: a.by, city: a.city, area: a.area, title: `${a.kind === "found" ? "لقيت" : "ضاع"} ${a.cat}`, text: `${a.mark || ""} · ${a.when}`, comm: this.commFor("lost", a.id), at: T - (hs(a.id) % 72) * HOUR, ref: a.id }));
      W.posts.filter(p => ["adopt", "rescue", "lost", "care", "local"].includes(p.tp)).slice(0, 60).forEach(p => add({ id: "t" + p.id, kind: "talk", by: p.by, city: this.user(p.by)?.city || "الرياض", area: this.user(p.by)?.area, title: p.text.slice(0, 60), text: p.text, comm: this.commFor("talk", p.id), at: T - (hs(p.id) % 96) * HOUR, color: "رمادي", photo: p.media?.[0] || p.id }));
      // anchors: the headline demo query always has answers (white kittens in Riyadh, different communities)
      if (this.curated) ["الملقا", "النرجس", "العليا"].forEach((area, i) => add({ id: "anc_w" + i, kind: "adopt", by: this.users[10 + i].id, city: "الرياض", area, color: "أبيض", ageMo: 3 + i, title: "قطة بيضاء صغيرة للتبني", text: "مطعّمة وتاكل وحدها", comm: this.commFor("adopt", "anc_w" + i + "x"), at: T - (i + 1) * 5 * HOUR }));
      // planted lost/found pairs across different communities + decoys (the cross-community match demo)
      if (this.curated) items.filter(i => i.kind === "lost").slice(0, 9).forEach((L, k) => {
        const other = this.comms.find(c => c.id !== L.comm && hs(L.id + c.id) % 3 === 0) || this.comms[(this.comms.findIndex(c => c.id === L.comm) + 5) % this.comms.length];
        if (k % 3 !== 2) add({ id: "pf" + k, kind: "found", by: this.users[200 + k].id, city: L.city, area: k % 3 === 0 ? L.area : (NS.CITIES.find(c => c.name === L.city)?.areas[1] || L.area), color: L.color, ageMo: L.ageMo + (k % 3), gender: L.gender, title: "لقيت قطة تشبه المفقودة", text: "ضايعة عندنا من الصباح", comm: other.id, at: L.at + (3 + k) * HOUR });
        else add({ id: "pd" + k, kind: "found", by: this.users[220 + k].id, city: L.city, area: L.area, color: COLORS[(COLORS.indexOf(L.color) + 2) % COLORS.length], title: "لقيت قط في الحارة", text: "ما أعرف صاحبه", comm: other.id, at: L.at + 6 * HOUR });
      });
      // cross-posts: the same case shared into another community (deduplicated everywhere)
      items.filter(i => ["adopt", "lost", "found", "rescue"].includes(i.kind) && (hs(i.id + "dup") % 100 < 22 || (this.curated && (i.id === "anc_w0" || i.id === "anc_w1")))).forEach((i, k) => {
        const c = this.comms[(this.comms.findIndex(x => x.id === i.comm) + 3 + (k % 4)) % this.comms.length];
        add({ id: i.id + "~d", kind: i.kind, by: this.users[(hs(i.id) + 40) % this.users.length].id, city: i.city, area: i.area, color: i.color, photo: i.photo, ageMo: i.ageMo, gender: i.gender, urgent: i.urgent, title: i.title, text: "إعادة نشر: " + i.text, comm: c.id, at: i.at + 2 * HOUR, dupOf: i.id });
      });
      items.forEach(i => { i.ref = i.ref || null; });
    }
    buildDeals() {
      const r = mk(this.seed ^ 555); this.offers = [];
      PRODUCTS.forEach(([pid, name, cat, kg, base]) => MERCH.forEach(([mid, mname, ship, free]) => {
        if (r() < 0.2) return; let p = base * (0.88 + r() * 0.3); const hist = [];
        for (let d = 0; d < 30; d++) { p = clamp(p * (0.97 + r() * 0.06), base * 0.7, base * 1.35); hist.push(+p.toFixed(1)); }
        this.offers.push({ pid, mid, merchant: mname + " (محاكى)", price: hist[29], hist, ship, free, name, cat, kg, base });
      }));
      this.day = 0;
    }
    total(o) { return +(o.price + (o.free && o.price >= o.free ? 0 : o.ship)).toFixed(1); }
    unit(o) { return o.kg ? +(this.total(o) / o.kg).toFixed(1) : null; }
    offersOf(pid) { return this.offers.filter(o => o.pid === pid).sort((a, b) => this.total(a) - this.total(b)); }
    product(pid) { const p = PRODUCTS.find(x => x[0] === pid); return p ? { id: p[0], name: p[1], cat: p[2], kg: p[3], base: p[4] } : null; }
    dealsToday() { return PRODUCTS.map(p => { const of = this.offersOf(p[0]); if (!of.length) return null; const best = of[0], med = of[Math.floor(of.length / 2)], save = Math.round((1 - this.total(best) / this.total(of[of.length - 1])) * 100), prev = best.hist[27]; return { pid: p[0], name: p[1], cat: p[2], kg: p[3], best, save, drop: Math.round((1 - best.price / prev) * 100), med }; }).filter(Boolean).sort((a, b) => b.save - a.save); }

    // ---------------- search ----------------
    parse(q) {
      const n = norm(q), out = { kinds: [], city: null, area: null, color: null, ageMax: null, ageMin: null, tokens: [] };
      const words = n.split(" "), bare = w => w.replace(/^(ال|لل|ل|و|ب)(?=.{3})/, ""), W = words.flatMap(w => [w, bare(w)]);
      for (const [k, ws] of Object.entries(KIND_WORDS)) if (ws.some(x => W.some(w => w.startsWith(x)))) out.kinds.push(k);
      if (out.kinds.includes("found") && out.kinds.includes("lost")) out.kinds = ["lost", "found"];
      for (const [c, ws] of Object.entries(COLOR_WORDS)) if (ws.some(x => W.includes(x))) out.color = c;
      NS.CITIES.forEach(c => { if (n.includes(norm(c.name))) out.city = c.name; c.areas.forEach(a => { if (n.split(" ").includes(norm(a))) { out.area = a; out.city ||= c.name; } }); });
      if (W.some(w => /^(صغير|صغيره|صغار|كتن|كيتن|رضيع)/.test(w))) out.ageMax = 6; else if (W.some(w => /^شاب/.test(w))) { out.ageMin = 6; out.ageMax = 24; } else if (W.some(w => /^(كبير|بالغ)/.test(w))) out.ageMin = 36;
      out.tokens = n.split(" ").filter(w => w.length > 2 && !/^(ابحث|ابغي|ابي|عن|قط|قطه|في|من|لل|مع|على)$/.test(w));
      return out;
    }
    km(u, it) { const a = this.user(u); if (!a || !it.city) return 9999; const h = (hs(a.id + it.id) % 40) / 10; return a.city === it.city ? (a.area === it.area ? 1 + h : 6 + h * 5) : 380 + h * 100; }
    search(q, f = {}, viewer = this.viewer) {
      const p = this.parse(q), kinds = f.kind ? [f.kind] : p.kinds, city = f.city || p.city, area = f.area || p.area, ageMax = f.ageMax ?? p.ageMax, ageMin = f.ageMin ?? p.ageMin;
      const pool = [];
      this.items.forEach(it => {
        let s = 0; if (kinds.length && !kinds.includes(it.kind)) return;
        if (kinds.length) s += 30; if (city) { if (it.city !== city) return; s += 25; } if (area) { if (it.area === area) s += 12; }
        if (p.color) { if (it.kind === "talk") return; if (it.color !== p.color) return; s += 20; }
        if (ageMax != null && it.kind !== "talk" && it.ageMo > ageMax) return; if (ageMin != null && it.kind !== "talk" && it.ageMo < ageMin) return;
        if (ageMax != null || ageMin != null) s += 12;
        if (f.sinceH && this.t - it.at > f.sinceH * HOUR) return;
        const d = this.km(viewer, it); if (f.maxKm && d > f.maxKm) return;
        const body = norm(it.title + " " + it.text); const hit = p.tokens.filter(t => body.includes(t)).length; s += hit * 6;
        s += 10 * clamp(1 - (this.t - it.at) / (72 * HOUR), 0, 1) + (it.urgent ? 4 : 0) - Math.min(d, 60) / 30;
        if (!kinds.length && !city && !p.color && !hit && p.tokens.length) return;
        pool.push({ it, s: +s.toFixed(1), km: Math.round(d) });
      });
      // de-duplicate cross-posts: one result per cluster, remembering every community it appeared in
      const byC = new Map(); pool.forEach(x => { const c = x.it.cluster, cur = byC.get(c); if (!cur) byC.set(c, { ...x, also: [x.it.comm] }); else { cur.also.push(x.it.comm); if (x.s > cur.s || (!x.it.dupOf && cur.it.dupOf)) { cur.it = x.it; cur.s = Math.max(cur.s, x.s); } } });
      const results = [...byC.values()].map(x => ({ ...x, also: [...new Set(x.also)] })).sort((a, b) => b.s - a.s);
      const prods = (!kinds.length || kinds.includes("product")) ? this.productSearch(p) : [];
      const groups = {}; results.forEach(x => (groups[x.it.kind] ||= []).push(x));
      if (prods.length) groups.product = prods;
      return { q, parsed: p, results, groups, products: prods, total: results.length + prods.length, dups: pool.length - results.length };
    }
    productSearch(p) { const toks = p.tokens.filter(t => !/^(للتبني|تبني|اكل|رمل)$/.test(t) || p.kinds.includes("product")); return this.dealsToday().filter(d => !p.tokens.length ? false : p.tokens.some(t => norm(d.name).includes(t)) || (p.kinds.includes("product") && p.tokens.some(t => norm(CAT_AR[d.cat]).includes(t)))).slice(0, 6).map(d => ({ product: d, s: 20, km: 0 })); }
    addRecent(viewer, q) { const a = (this.recent[viewer] ||= []); const i = a.indexOf(q); if (i >= 0) a.splice(i, 1); a.unshift(q); a.length = Math.min(a.length, 6); }
    suggestions(viewer = this.viewer) { const u = this.user(viewer), c = u.city; return [`قط أبيض صغير للتبني في ${c}`, `قطط مفقودة في ${u.area || c}`, `إنقاذ عاجل في ${c}`, "أكل قطط جاف عرض", "قطة معثور عليها قريبة"]; }

    // ---------------- radar ----------------
    radarFromSearch(q, f = {}, viewer = this.viewer) { const p = this.parse(q), cat = (f.kind || p.kinds[0] || "adopt"); return this.addRadar(viewer, { cat: ["adopt", "lost", "found", "rescue"].includes(cat) ? cat : "adopt", name: q.slice(0, 40), crit: { city: f.city || p.city, area: f.area || p.area, color: p.color, ageMax: f.ageMax ?? p.ageMax } }); }
    addRadar(u, { cat, name, crit = {} }) {
      const r = { id: "r" + ++this.nid, owner: u, cat, name: name || this.radarName(cat, crit), crit, paused: false, at: this.t, hits: [], history: [{ t: this.t, what: "أنشئ" }] };
      (this.radars[u] ||= []).push(r); this.ev("radar_create", { u, cat, manual: u === this.viewer }); this.backfill(r); return r;
    }
    radarName(cat, c) { return `${{ adopt: "تبني", lost: "مفقودة", found: "معثور عليها", rescue: "إنقاذ قريب", deal: "عروض", community: "نقاش" }[cat]}${c.color ? " · " + c.color : ""}${c.city ? " · " + c.city : ""}`; }
    editRadar(u, id, patch) { const r = (this.radars[u] || []).find(x => x.id === id); if (!r) return; Object.assign(r, patch); r.history.push({ t: this.t, what: "عُدّل" }); return r; }
    delRadar(u, id) { this.radars[u] = (this.radars[u] || []).filter(x => x.id !== id); }
    radarMatch(r, it) {
      const c = r.crit, why = [];
      if (r.cat === "community") return c.comm === it.comm ? ["من مجتمع تتابعه"] : null;
      if (["deal"].includes(r.cat) || it.kind !== r.cat) return null;
      why.push(`النوع: ${KIND_AR[it.kind]}`);
      if (c.city) { if (it.city !== c.city) return null; why.push(`المدينة: ${it.city}`); }
      if (c.area && it.area === c.area) why.push(`الحي: ${it.area}`);
      if (c.color) { if (it.color !== c.color) return null; why.push(`اللون: ${it.color}`); }
      if (c.ageMax != null) { if (it.ageMo > c.ageMax) return null; why.push(`العمر ${this.ageLabel(it.ageMo)}`); }
      return why;
    }
    backfill(r) { this.items.forEach(it => { if (this.t - it.at > 72 * HOUR || it.dupOf) return; const why = this.radarMatch(r, it); if (why) r.hits.push({ id: it.id, why, at: it.at, seen: true }); }); }
    notify(u, n) { if (this.fu[u]?.optout || this.fu[u]?.rejected) return; const a = (this.notes[u] ||= []); a.unshift({ id: "n" + ++this.nid, t: this.t, read: false, ...n }); a.length = Math.min(a.length, 40); this.ev("notify", { u, kind: n.kind, feature: n.feature }); }
    onNewItem(it) {
      if (it.dupOf) return;
      Object.entries(this.radars).forEach(([u, rs]) => rs.forEach(r => { if (r.paused) return; const why = this.radarMatch(r, it); if (!why) return; r.hits.unshift({ id: it.id, why, at: this.t, seen: false }); this.notify(u, { kind: "radar", feature: "radar", item: it.id, radar: r.id, text: `رادار «${r.name}»: ${it.title}`, why }); }));
      if (it.kind === "found" || it.kind === "lost") this.matchNotify(it);
      if (it.kind === "rescue" && this.armMap) this.users.forEach(u => { if (u.gp === "volunteer" && u.city === it.city && this.fu[u.id]?.act && this.fu[u.id]?.j === "N" && this.ur(u, "nat" + it.id) < 0.4) this.notify(u.id, { kind: "native", feature: "native", item: it.id, text: `حالة إنقاذ جديدة في ${it.city}`, why: ["تنبيه نجدة الحالي"] }); });
    }
    matchNotify(it) { this.matchesFor(it).filter(m => m.score >= 70).slice(0, 1).forEach(m => { const L = this.items.find(i => i.id === m.lost), owner = L?.by; if (owner && !this.mstat[m.id] && this.armOf(owner) !== "control") this.notify(owner, { kind: "match", feature: "match", item: it.id, match: m.id, text: `تطابق محتمل ${m.score}٪ (محاكى) لقطك المفقود`, why: m.reasons }); }); }

    // ---------------- match ----------------
    scorePair(L, F) {
      const w = this.mw, rs = [], keys = []; let s = 0;
      if (L.color === F.color) { s += w.color; rs.push(`نفس اللون: ${L.color}`); keys.push("color"); }
      if (L.city === F.city) { if (L.area === F.area) { s += w.place; rs.push(`نفس الحي: ${L.area}`); } else { s += w.place * 0.55; rs.push(`نفس المدينة: ${L.city}`); } keys.push("place"); }
      const dh = Math.abs(L.at - F.at) / HOUR; if (dh < 24) { s += w.time; rs.push("نفس اليوم تقريباً"); keys.push("time"); } else if (dh < 72) { s += w.time * 0.5; rs.push("خلال ٣ أيام"); keys.push("time"); }
      if (Math.abs(L.ageMo - F.ageMo) <= 4) { s += w.age; rs.push("عمر متقارب"); keys.push("age"); }
      if (L.gender === F.gender) { s += w.gender; rs.push(`الجنس: ${L.gender}`); keys.push("gender"); }
      if (L.comm !== F.comm) rs.push("مجتمعان مختلفان: قد ما يشوفون بعض");
      return { score: Math.min(96, Math.round(s)), reasons: rs, keys };
    }
    matchesFor(it) {
      const isL = it.kind === "lost", pool = this.items.filter(x => x.kind === (isL ? "found" : "lost") && !x.dupOf);
      return pool.map(o => { const L = isL ? it : o, F = isL ? o : it, sc = this.scorePair(L, F); return { id: `m:${L.id}|${F.id}`, type: "lost-found", lost: L.id, found: F.id, ...sc, status: this.mstat[`m:${L.id}|${F.id}`]?.s || "new" }; }).filter(m => m.score >= 45 && m.status !== "rejected").sort((a, b) => b.score - a.score);
    }
    allMatches() { const out = []; this.items.filter(i => i.kind === "lost" && !i.dupOf).forEach(L => this.matchesFor(L).slice(0, 2).forEach(m => out.push(m))); return out.sort((a, b) => b.score - a.score); }
    seekerMatches(u) { const w = this.user(u).want, me = this.user(u); return this.items.filter(i => i.kind === "adopt" && !i.dupOf && i.city === me.city).map(i => { let s = 40, rs = [`في مدينتك: ${i.city}`]; if (w.color && i.color === w.color) { s += 30; rs.push(`اللون المفضّل: ${i.color}`); } if (w.ageMax && i.ageMo <= w.ageMax) { s += 20; rs.push(`العمر ${this.ageLabel(i.ageMo)}`); } if (i.area === me.area) { s += 6; rs.push("قريب منك"); } return { id: `s:${u}|${i.id}`, type: "seeker-cat", item: i.id, score: Math.min(95, s), reasons: rs, status: this.mstat[`s:${u}|${i.id}`]?.s || "new" }; }).filter(m => m.status !== "rejected").sort((a, b) => b.score - a.score); }
    volunteersFor(it) { return this.users.filter(u => u.gp === "volunteer" && u.city === it.city).map(u => { let s = 50 + (u.area === it.area ? 25 : 8) + (hs(u.id + it.id) % 15); return { id: `v:${it.id}|${u.id}`, type: "rescue-vol", item: it.id, vol: u.id, score: Math.min(95, s), reasons: [`متطوع في ${u.city}`, u.area === it.area ? `نفس الحي: ${u.area}` : "قريب من الحالة", "متاح حسب نشاطه"], status: this.mstat[`v:${it.id}|${u.id}`]?.s || "new" }; }).sort((a, b) => b.score - a.score).slice(0, 5); }
    feedback(id, ok, viewer = this.viewer) {
      const L = id.startsWith("m:") ? this.items.find(i => i.id === id.slice(2).split("|")[0]) : null, F = id.startsWith("m:") ? this.items.find(i => i.id === id.split("|")[1]) : null;
      this.mstat[id] = { s: ok ? "confirmed" : "rejected", t: this.t };
      if (L && F) { const { keys } = this.scorePair(L, F); keys.forEach(k => (this.mw[k] = clamp(this.mw[k] + (ok ? 2 : -2.5), 4, 60))); }
      this.ev(ok ? "match_confirm" : "match_reject", { u: viewer, manual: viewer === this.viewer });
      if (ok && L) this.notify(L.by, { kind: "match", feature: "match", item: F?.id, text: "تأكد تطابق قطك المفقود (محاكاة)", why: ["تأكيد من المستخدم"] });
    }
    newLostRequest(u, { color, area, city, name }) { const me = this.user(u), it = this.mkItem({ kind: "lost", by: u, city: city || me.city, area: area || me.area, color, title: `ضاع ${name || "قطي"}`, text: "بلاغ جديد من المستخدم", comm: me.comm, at: this.t }); this.items.push(it); this.ev("lost_report", { u, manual: u === this.viewer }); this.onNewItem(it); return it; }

    // ---------------- live ----------------
    followComm(u, c, on = true) { const s = (this.follow[u] ||= new Set()); on ? s.add(c) : s.delete(c); this.ev(on ? "follow" : "unfollow", { u, comm: c, manual: u === this.viewer }); }
    trending() { return this.items.filter(i => !i.dupOf && this.t - i.at < 36 * HOUR).map(i => ({ it: i, s: i.eng + (i.urgent ? 25 : 0) + (i.kind === "rescue" ? 8 : 0) - (this.t - i.at) / HOUR })).sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.it); }
    feedFor(u, { city = null, kind = null, comm = null, personal = false } = {}) {
      const me = this.user(u), fo = this.follow[u] || new Set(), seen = new Set(), out = [];
      this.items.slice().sort((a, b) => b.at - a.at).forEach(i => {
        if (seen.has(i.cluster)) return; if (city && i.city !== city) return; if (kind && i.kind !== kind) return; if (comm && i.comm !== comm) return;
        if (personal && !(fo.has(i.comm) || i.city === me.city)) return; seen.add(i.cluster); out.push(i);
      }); return out;
    }
    alsoIn(it) { return [...new Set(this.items.filter(x => x.cluster === it.cluster).map(x => x.comm))]; }
    discoverComms(u) { const me = this.user(u), fo = this.follow[u] || new Set(); return this.comms.map(c => ({ c, s: (fo.has(c.id) ? -5 : 0) + (c.topic && me.city && (c.name + c.topic).includes(me.city) ? 6 : 0) + ((c.memberIds || []).length) / 20 + (hs(u + c.id) % 10) / 10 })).sort((a, b) => b.s - a.s).map(x => x.c); }

    // ---------------- time ----------------
    tick(hours = 1) { for (let h = 0; h < hours; h++) { this.t += HOUR; this.step++; this.spawn(); if ((this.step % 24) === 0) this.priceDay(); if (this.funnelOn) this.funnel(); } }
    spawn() {
      const r = this.R, n = 1 + Math.floor(r() * 3), kinds = ["adopt", "adopt", "rescue", "lost", "found", "talk", "story"];
      for (let k = 0; k < n; k++) {
        const kind = this.pick(kinds), u = this.pick(this.users), city = r() < 0.55 ? u.city : this.pick(NS.CITIES).name, area = this.pick((NS.CITIES.find(c => c.name === city) || NS.CITIES[0]).areas);
        let color = COLORS[Math.floor(r() * COLORS.length)]; if (kind === "found" && this.curated) { const L = this.pick(this.items.filter(i => i.kind === "lost")); if (L && r() < 0.6) { color = L.color; } }
        const it = this.mkItem({ kind, by: u.id, city, area, color, title: { adopt: "قط يدوّر على بيت", rescue: "حالة تحتاج مساعدة", lost: "ضاع قطنا", found: "لقيت قط", talk: "وش رايكم؟", story: "تم إنقاذه وتبنّيه 🎉" }[kind], text: kind === "talk" ? "نقاش جديد في المجتمع" : "", comm: this.commFor(kind, "s" + this.step + k), at: this.t, urgent: kind === "rescue" && r() < 0.4 });
        this.items.push(it); this.ev("item", { kind, comm: it.comm }); this.onNewItem(it);
        if (r() < 0.2 && ["adopt", "lost", "found", "rescue"].includes(kind)) { const c = this.pick(this.comms); if (c.id !== it.comm) this.items.push(this.mkItem({ ...it, id: it.id + "~d", dupOf: it.id, photo: it.photo, comm: c.id, text: "إعادة نشر", at: this.t + HOUR / 2 })); }
      }
      this.items.forEach(i => { if (this.t - i.at < 6 * HOUR && r() < 0.3) i.eng += 1 + Math.floor(r() * 3); });
    }
    priceDay() {
      const r = this.R; this.day++;
      this.offers.forEach(o => { let p = o.price; if (r() < 0.12) p *= 0.78 + r() * 0.14; else if (r() < 0.25) p *= 0.97 + r() * 0.08; p = clamp(p, o.base * 0.6, o.base * 1.4); const dropped = o.price - p > o.price * 0.07; o.price = +p.toFixed(1); o.hist.push(o.price); if (o.hist.length > 60) o.hist.shift();
        if (dropped) { this.ev("price_drop", { pid: o.pid }); Object.entries(this.track).forEach(([u, m]) => { if (m[o.pid]) this.notify(u, { kind: "deal", feature: "deals", product: o.pid, text: `نزل سعر «${o.name}» إلى ${o.price} ر.س عند ${o.merchant}`, why: ["منتج تتابعه", "سعر محاكى"] }); }); } });
    }
    trackProduct(u, pid, on = true) { const m = (this.track[u] ||= {}); if (on) { const best = this.offersOf(pid)[0]; m[pid] = { at: this.t, start: best ? this.total(best) : 0 }; } else delete m[pid]; this.ev(on ? "track_price" : "untrack", { u, pid, manual: u === this.viewer }); }
    savings(u) { const m = this.track[u] || {}; let s = 0; const rows = Object.entries(m).map(([pid, t]) => { const best = this.offersOf(pid)[0], worst = this.offersOf(pid).slice(-1)[0]; const save = best && worst ? +(this.total(worst) - this.total(best)).toFixed(1) : 0; s += save; return { pid, save, start: t.start, now: best ? this.total(best) : 0 }; }); return { rows, total: +s.toFixed(1) }; }

    // ---------------- Telegram → Najda funnel ----------------
    // Decisions use per-user hash draws (seed|user|hour|tag), so they do not depend on iteration order and every arm gets identically distributed chances.
    ur(u, tag) { return (hs(`${this.seed}|${u.id}|${this.step}|${tag}`) % 1000003) / 1000003; }
    armOf(id) { return (this.armMap && this.armMap[id]) || this.demoPolicy || "treatment"; }   // demoPolicy: which experience the live demo world shows (control / treatment / fi)
    assignArms(n = 2) {
      // stratified split: sort by persona then city then hash and deal users round-robin, so every arm gets the same persona and city mix
      const labels = n === 4 ? ["control", "features", "fi", "hybrid"] : n === 3 ? ["control", "features", "fi"] : ["control", "treatment"]; this.armMap = {}; const order = this.users.slice().sort((a, b) => (a.gp + a.city).localeCompare(b.gp + b.city) || hs(this.seed + a.id) - hs(this.seed + b.id));
      order.forEach((u, i) => { this.armMap[u.id] = labels[i % labels.length]; });
    }
    circ(h) { return 0.25 + 0.75 * Math.max(0, Math.sin(((h - 6) / 24) * Math.PI * 2 - Math.PI / 2 + Math.PI)); }
    affinity(u, j) {
      const a = { seeker: { A: 1.4, D: 0.7, C: 0.5, B: 0.3, E: 0.3, R: 1.1, N: 1.1 }, missing: { B: 1.8, D: 0.5, A: 0.3, C: 0.3, E: 0.3, R: 1.1, N: 0.9 }, shopper: { C: 1.8, D: 0.6, A: 0.4, B: 0.2, E: 0.2, R: 0.4, N: 0.5 }, volunteer: { E: 1.8, D: 0.8, B: 0.4, A: 0.3, C: 0.3, R: 0.9, N: 1.4 }, owner: { C: 1.1, B: 0.9, D: 1, A: 0.5, E: 0.5, R: 0.7, N: 0.7 }, admin: { D: 1.5, E: 0.8, B: 0.7, A: 0.6, C: 0.4, R: 0.6, N: 0.7 }, casual: { D: 1.2, A: 0.6, C: 0.5, B: 0.4, E: 0.4, R: 0.6, N: 0.6 } };
      return (a[u.gp] || a.casual)[j];
    }
    pickJourney(u) { const ks = [...Object.keys(JOURNEYS), "N"], ws = ks.map(j => this.affinity(u, j)), s = ws.reduce((a, b) => a + b, 0); let x = this.ur(u, "journey") * s; for (let i = 0; i < ks.length; i++) if ((x -= ws[i]) < 0) return ks[i]; return "D"; }
    personaCrit(u) { const w = u.want; return { seeker: { cat: "adopt", city: u.city, color: w.color, ageMax: w.ageMax }, missing: { cat: "found", city: u.city }, volunteer: { cat: "rescue", city: u.city }, owner: { cat: "lost", city: u.city }, admin: { cat: "community", comm: u.comm }, shopper: { cat: "deal", pid: w.product }, casual: { cat: "adopt", city: u.city } }[u.gp]; }
    value(u, j) {
      // the VALUE a visitor actually finds: computed from the live engine state, never a fixed number (and in experiments nothing is guaranteed)
      if (j === "A") { const w = u.want, rs = this.search(`قط${w.color ? " " + w.color : ""} ${w.ageMax && w.ageMax <= 6 ? "صغير" : ""} للتبني في ${u.city}`); return { n: rs.results.length, q: rs.results[0]?.s || 0 }; }
      if (j === "B") { const L = this.items.find(i => i.kind === "lost" && i.by === u.id) || (this.curated ? this.items.filter(i => i.kind === "lost" && i.city === u.city)[hs(u.id) % 3] : null); const m = L ? this.matchesFor(L)[0] : null; return { n: m ? 1 : 0, q: m ? m.score : 0 }; }
      if (j === "C") { const of = this.offersOf(u.want.product); if (of.length < 2) return { n: 0, q: 0 }; return { n: of.length, q: Math.round((1 - this.total(of[0]) / this.total(of[of.length - 1])) * 100) }; }
      if (j === "D") { const n = this.items.filter(i => this.t - i.at < 24 * HOUR && (i.city === u.city || i.comm === u.comm)).length; return { n, q: n }; }
      if (j === "R") { const c = this.personaCrit(u); let n = 0; if (c.cat === "deal") n = this.offers.filter(o => o.pid === c.pid && o.price < (o.hist[o.hist.length - 8] || o.price) * 0.93).length; else { const rd = { cat: c.cat, crit: c }; n = this.items.filter(i => !i.dupOf && this.t - i.at < 72 * HOUR && this.radarMatch(rd, i)).length; } return { n, q: n }; }
      if (j === "N") { // today's Najda: the user scans the same kind of list with NO search/filter/alerts; only items that really fit their need count (same criteria as the new features)
        const kind = { seeker: "adopt", missing: "found", volunteer: "rescue", admin: "rescue", owner: "adopt", casual: "adopt", shopper: null }[u.gp]; if (!kind) return { n: 0, q: 0 };
        const w = u.want, crit = u.gp === "seeker" ? { city: u.city, color: w.color, ageMax: w.ageMax } : { city: u.city }, rd = { cat: kind, crit }, n = this.items.filter(i => !i.dupOf && i.kind === kind && this.radarMatch(rd, i)).length; return { n, q: n }; }
      const n = this.items.filter(i => i.kind === "rescue" && i.city === u.city && !i.dupOf).length; return { n, q: n * 10 };
    }
    funnel() {
      const A = this.A, hour = new Date(this.t).getUTCHours(), circ = this.circ(hour);
      this.users.forEach(u => {
        const arm = this.armOf(u.id); if (this.onlyArm && arm !== this.onlyArm) return;
        const st = (this.fu[u.id] ||= { stage: "none", imp: 0, visits: 0, last: -1, first: -1, act: false, j: null, fat: 0, seen: {}, ign: 0 });
        if (st.rejected) return;                                   // the user rejected Najda completely: no cards, no alerts, nothing
        if (this.step % 24 === 0) st.fat *= 0.85;                  // fatigue fades slowly
        const ses = (NS.simLib?.PERSONAS?.[u.p]?.ses || 2) / 2;
        if (st.stage === "none" || st.stage === "seen") return this.impression(u, st, arm, ses, circ);
        // after a first visit: alerts bring the user back, unless they got what they needed, turned alerts off or lost interest
        if (st.stage !== "active" && st.stage !== "visited") return;
        if (st.done) return;
        const un = st.optout ? [] : (this.notes[u.id] || []).filter(n => !n.read), since = (this.t - st.last) / HOUR, T = this.tr(u);
        if (un.length && since >= 3 && this.ur(u, "ret") < A.notifVisit * ses * circ) { const n = un[0]; un.forEach(x => (x.read = true)); st.visits++; st.last = this.t; this.ev("return", { u: u.id, cause: n.kind, feature: n.feature, comm: u.comm, hrs: Math.round(since) }); this.maybeShare(u, st, n.feature); }
        else if (un.length >= 3 && this.ur(u, "oo") < A.optout * (1 + 0.3 * st.fat) * (1.3 - T.trust)) { st.optout = true; this.ev("optout", { u: u.id, feature: un[0].feature, comm: u.comm, why: "notification_fatigue" }); }
        else if (!un.length && st.act && this.ur(u, "org") < A.organic * ses * circ) { st.visits++; st.last = this.t; this.ev("return", { u: u.id, cause: "organic", feature: JOURNEYS[st.j]?.feature || "native", comm: u.comm }); }
        if (st.act && (this.t - st.last) / DAY >= A.abandonDays && !st.churn) { st.churn = true; this.ev("abandon", { u: u.id, j: st.j, feature: JOURNEYS[st.j]?.feature || "native", comm: u.comm, why: "no_alerts", stage: "return" }); }
      });
    }
    tr(u) { const c = (this.trt ||= {}), h = k => (hs(u.id + "|" + k) % 1000) / 1000; return (c[u.id] ||= { trust: 0.35 + 0.65 * h("t"), stay: 0.8 * h("s"), read: 0.7 + 0.8 * h("r"), net: 0.6 + 2.4 * h("n") ** 2, pat: 0.35 + 1.3 * h("p") }); }
    policy(arm) { const P = arm === "fi" || arm === "hybrid" ? { ...ARM_DESIGN[arm], ...this.design } : { ...(ARM_DESIGN[arm] || ARM_DESIGN.treatment) }; if (this.budget) P.cap = this.budget; return P; }   // budget: one exposure cap for every arm
    ctxAt(u, tag) { const w = CTXW[u.gp] || CTXW.casual, ks = Object.keys(w); let x = this.ur(u, "ctx" + tag) * ks.reduce((a, k) => a + w[k], 0), c = "chatter"; for (const k of ks) if ((x -= w[k]) < 0) { c = k; break; } return { c, int: c === "chatter" ? 0.1 : 0.25 + 0.75 * this.ur(u, "int" + tag) }; }
    // a card is only worth showing when the promised result really exists (no fake previews, no invented savings)
    worth(j, val) { return j === "A" ? val.n >= 1 : j === "B" ? val.q >= 60 : j === "C" ? val.q >= 8 : j === "D" ? val.n >= 3 : j === "R" ? true : val.n >= 1; }
    autoVar(j, val) { return val.n >= 2 && j !== "R" ? "preview" : "minimal"; }
    // the card-level decision model (pure): relevance to the conversation × intent × clarity × trust × stay-in-Telegram preference × fatigue × repeated-exposure blindness
    fiModel(u, st, P, j, v, cta, cx, val) {
      const A = this.A, T = this.tr(u), V = VAR[v], pers = !!V.priv; let relv = cx.c === "chatter" ? 0.3 : j === "N" ? 0.6 : CTX[cx.c]?.j === j ? 1 : 0.5, intent = cx.int;
      if (P.timing === "scheduled") { relv *= 0.6; intent *= 0.5; }
      const seen = st.seen?.[j + v] || 0, fat = st.fat || 0, tU = (V.read / V.clar) * T.read * (1 + (1 - relv) * 0.4);
      const trustF = (0.75 + 0.25 * T.trust) * (pers ? 1 - 0.3 * (1 - T.trust) + 0.08 : 1), stayF = 1 - 0.55 * T.stay, fatF = 1 / (1 + 0.3 * fat), repF = 0.82 ** seen;
      const p = clamp(A.ctr * A.card * 1.3 * V.attr * (cta === "specific" ? 1.08 : 1) * clamp(0.5 + Math.log1p(val.n) / 4, 0.3, 1.5) * (0.4 + 0.6 * relv) * (0.4 + 0.9 * intent) * trustF * stayF * fatF * repF, 0, 0.9);
      return { p, tU, relv, intent, fat, seen, trustF, stayF, fatF, repF };
    }
    // expected seconds for the first-3/10/30 timeline (no random draws): understand the card → page loads → promised result shown
    fiTimes(u, P, v) { const T = this.tr(u), L = { deep: [1.0, 0, 1], feature: [1.2, 2, 3], hub: [1.6, 3, 4] }[P.landing] || [1, 0, 1], load = (L[0] + VAR[v].load) * T.net, fr = P.friction === "register" ? [9, 2] : P.friction === "permission" ? [4, 1] : [0, 0]; return { load, value: load + fr[0] + L[1] * 2.2 * T.read + 0.4, clicks: L[2] + fr[1], patience: this.A.patience * T.pat }; }
    // 1) Najda decides whether this is a fitting moment for a card; 2) the user decides (ignore / click / reject Najda completely)
    impression(u, st, arm, ses, circ) {
      const A = this.A, P = this.policy(arm), on = P.ctx && P.timing === "moment"; if (P.hybrid) return this.impressionHybrid(u, st, arm, P, ses, circ);
      if (st.imp >= P.cap || this.step - (st.lastImp ?? -999) < P.cool || (P.ctx && st.ign >= 2)) return;     // frequency cap, cool-down, back-off after two ignored cards
      const opp = this.ur(u, "reach") < A.reach * circ * ses; let cx;
      if (!P.ctx || P.timing === "random") { if (!opp) return; cx = this.ctxAt(u, "o"); }
      else {
        if (opp && st.pend == null) st.pend = this.step;                                                     // an opportunity is queued; Najda waits for a fitting moment (max 48h)
        if (st.pend != null && this.step - st.pend > 48) st.pend = null;
        if (st.pend == null) return;
        if (P.timing === "scheduled") { if (new Date(this.t).getUTCHours() !== 20) return; cx = this.ctxAt(u, "s"); }   // evening digest, context-blind
        else {
          if (this.ur(u, "mom") >= A.moment * circ * ses) return;                                            // no conversation moment this hour
          cx = this.ctxAt(u, "m"); const rel = !!CTX[cx.c];
          if (rel ? this.ur(u, "det") >= A.detect : this.ur(u, "fp") >= A.fpos) { this.wh[arm] = (this.wh[arm] || 0) + 1; return; }   // detector missed it / correctly stayed silent
        }
      }
      this.showCard(u, st, arm, P, cx, arm === "control" ? "N" : on ? (CTX[cx.c] ? CTX[cx.c].j : this.pickJourney(u)) : st.j || this.pickJourney(u), on);
    }
    // hybrid: the broad stream is untouched (no opportunity is suppressed); a contextual stream may use the same slot with a genuinely relevant card, within the same budget
    impressionHybrid(u, st, arm, P, ses, circ) {
      const A = this.A; if (st.imp >= P.cap || this.step - (st.lastImp ?? -999) < P.cool) return;
      if (this.ur(u, "mom") < A.moment * circ * ses) { const cx = this.ctxAt(u, "m"); if (CTX[cx.c] && this.ur(u, "det") < A.detect && cx.int >= P.minInt) { this.showCard(u, st, arm, P, cx, CTX[cx.c].j, true); if (st.lastImp === this.step) return; } }
      if (this.ur(u, "reach") < A.reach * circ * ses) this.showCard(u, st, arm, { ...P, variant: "text", cta: "generic", ctx: false, timing: "random" }, this.ctxAt(u, "o"), st.j || this.pickJourney(u), false);
    }
    showCard(u, st, arm, P, cx, j, on) {
      const A = this.A, T = this.tr(u); let val = this.value(u, j);
      if (on && CTX[cx.c] && cx.int < (P.minInt || 0)) { this.wh[arm] = (this.wh[arm] || 0) + 1; return; }   // relevance threshold
      if (on && CTX[cx.c] && !this.worth(j, val)) {                                                         // nothing genuinely valuable from the new feature: fall back to today's Najda list (still available) or stay silent
        const vn = ["adopt", "rescue", "missing"].includes(cx.c) ? this.value(u, "N") : { n: 0 };
        if (vn.n >= 1) { j = "N"; val = vn; } else { this.wh[arm] = (this.wh[arm] || 0) + 1; return; }
      }
      let v = P.variant === "auto" ? this.autoVar(j, val) : P.variant; if (v === "preview" && !this.worth(j, val)) v = "text";
      const cta = P.cta === "specific" && val.n > 0 ? "specific" : "generic", V = VAR[v], pers = !!V.priv, f = JOURNEYS[j]?.feature || "native";
      const M = this.fiModel(u, st, P, j, v, cta, cx, val), { p, tU, relv, intent, fat, seen } = M;
      const base = { u: u.id, j, feature: f, comm: u.comm };
      st.imp++; st.lastImp = this.step; st.stage = "seen"; st.seen[j + v] = seen + 1; st.fat += relv >= 1 ? 0.6 : relv >= 0.5 ? 1 : 1.5; if (!P.ctx || !st.j) st.j = j; st.pend = null;
      this.ev("reach", { ...base, v, cta, ctx: cx.c, rel: relv, int: +intent.toFixed(2), p: +p.toFixed(3), tu: +tU.toFixed(2), fat: +fat.toFixed(2) });
      const rejP = A.reject * (relv < 0.5 ? 3 : 0.6) * (1 + 0.5 * fat) * (1.3 - T.trust) * (pers ? 1.4 : 1);
      if (this.ur(u, "rej") < rejP) { st.rejected = true; this.ev("reject", { ...base, v, why: "reject_all" }); this.ev("abandon", { ...base, v, why: "reject_all", stage: "card" }); return; }
      if (tU > A.t3 * 1.6) { st.ign++; return this.ev("abandon", { ...base, v, why: "confusing", stage: "card" }); }
      if (this.ur(u, "ctr") < p) { st.stage = "clicked"; st.ign = 0; st.j = j; this.ev("click", { ...base, v, tu: +tU.toFixed(2) }); return this.landing(u, st, P, j, v, val, T, f); }
      st.ign++; const why = relv < 0.5 ? "irrelevant" : pers && T.trust < 0.55 ? "distrust" : fat >= 2.5 ? "fatigue" : T.stay > 0.55 ? "stay_tg" : tU > A.t3 * 1.2 ? "confusing" : "ignore";
      this.ev("abandon", { ...base, v, why, stage: "card" });
    }
    // click → page load → value discovered → meaningful action: five separate events with their own timings (seconds since the tap)
    landing(u, st, P, j, v, val, T, f) {
      const A = this.A, L = { deep: [1.0, 0, 1], feature: [1.2, 2, 3], hub: [1.6, 3, 4] }[P.landing] || [1, 0, 1], pat = A.patience * T.pat, base = { u: u.id, j, feature: f, comm: u.comm, v };
      const tLoad = +((L[0] + VAR[v].load) * T.net).toFixed(2); let t = tLoad, clicks = L[2];
      if (tLoad > pat * 0.75) { this.ev("load", { ...base, s: tLoad, ok: false }); st.stage = "seen"; st.ign++; return this.ev("abandon", { ...base, why: "slow_load", stage: "load", s: tLoad }); }
      this.ev("load", { ...base, s: tLoad, ok: true }); st.stage = "visited"; st.visits = 1; st.first = st.last = this.t; this.ev("visit", { ...base, first: true, s: tLoad });
      if (P.friction === "register") { t += 9; clicks += 2; if (this.ur(u, "gate") < 0.35 || t > pat) return this.ev("abandon", { ...base, why: "gate", stage: "value", s: +t.toFixed(1) }); }
      if (P.friction === "permission") { t += 4; clicks += 1; if (this.ur(u, "perm") < 0.25 * (1.3 - T.trust)) return this.ev("abandon", { ...base, why: "permission", stage: "value", s: +t.toFixed(1) }); }
      const conf = L[1] && this.ur(u, "conf") < (P.landing === "hub" ? 0.3 : 0.15) ? 1 : 0; t += L[1] * 2.2 * T.read + conf * 5 + 0.4; const tV = +t.toFixed(1);
      if (!val.n) { this.ev("value", { ...base, ok: false, s: tV, clicks }); return this.ev("abandon", { ...base, why: j === "A" ? "no_results" : j === "B" ? "low_match" : j === "C" ? "no_saving" : j === "D" ? "boring" : j === "R" ? "no_results" : j === "N" ? "nothing_for_me" : "no_nearby", stage: "value", s: tV }); }
      if (tV > pat) return this.ev("abandon", { ...base, why: conf ? "confusing" : "left_before_value", stage: "value", s: tV });
      this.ev("value", { ...base, ok: true, s: tV, clicks, conf });
      if (this.ur(u, "done") < (NEED_MET[j] || 0)) { st.done = true; this.ev("done", { ...base, why: "need_met" }); }
      const lg = Math.log1p(val.n); let p = 0, why = "ignore";
      if (j === "A") { p = clamp(0.25 + lg / 3, 0, 1); why = "no_results"; } else if (j === "B") { p = val.q >= 60 ? clamp(val.q / 100, 0, 1) : val.q / 200; why = "low_match"; } else if (j === "C") { p = clamp(val.q / 22, 0, 1); why = "no_saving"; }
      else if (j === "D") { p = clamp(val.n / 18, 0.1, 0.95); why = "boring"; } else if (j === "R") { p = clamp(0.25 + lg / 4, 0, 1); why = "ignore"; } else if (j === "N") { p = clamp(0.25 + lg / 3, 0, 1); why = "ignore"; } else { p = clamp(0.3 + (u.gp === "volunteer" ? 0.5 : 0), 0, 1); why = "no_nearby"; }
      const tA = +(tV + 3 + 12 * this.ur(u, "dec")).toFixed(1);
      if (this.ur(u, "act") < clamp(p * A.activation, 0, 0.97) && tA <= A.giveup) {
        st.stage = "active"; st.act = true; let via, kind = "persist";
        if (j === "A") { this.addRadarFor(u, "adopt", { city: u.city, color: u.want.color, ageMax: u.want.ageMax }, "search"); via = "radar"; }
        else if (j === "B") { const L0 = this.items.find(i => i.kind === "lost" && i.by === u.id); this.addRadarFor(u, "found", { city: u.city, color: L0?.color }, "match"); via = "match_request"; }
        else if (j === "C") { this.trackProduct(u.id, u.want.product, true); via = "track_price"; }
        else if (j === "D") { this.followComm(u.id, u.comm, true); this.addRadarFor(u, "community", { comm: u.comm }, "live"); via = "follow"; }
        else if (j === "R") { const c = this.personaCrit(u); if (c.cat === "deal") this.trackProduct(u.id, c.pid, true); else this.addRadarFor(u, c.cat, c, "radar"); via = "radar_direct"; }
        else if (j === "N") { via = "native_save"; } else { via = "volunteer_apply"; kind = "contact"; }
        this.ev("activate", { ...base, via, kind, s: tA }); this.maybeShare(u, st, f);
      } else { st.ign++; this.ev("abandon", { ...base, why, stage: "action", s: tA }); }
    }
    addRadarFor(u, cat, crit, origin) { const r = { id: "r" + ++this.nid, owner: u.id, cat, name: this.radarName(cat, crit), crit, paused: false, at: this.t, hits: [], history: [{ t: this.t, what: "أنشئ من تيليجرام" }] }; (this.radars[u.id] ||= []).push(r); this.ev("radar_create", { u: u.id, cat, origin: origin || "radar", comm: u.comm }); return r; }
    maybeShare(u, st, feature) {
      const P = NS.simLib?.PERSONAS?.[u.p]?.sh ?? 0.1; if (this.ur(u, "share") >= clamp(P * this.A.share * 3, 0, 0.6)) return;
      this.ev("share", { u: u.id, feature, comm: u.comm });
      if (this.ur(u, "refer") < this.A.refer) { const peers = this.users.filter(x => x.comm === u.comm && this.fu[x.id]?.stage === "none" && x.id !== u.id).slice(0, 40); const peer = peers[hs(`${this.seed}|${u.id}|${this.step}|peer`) % (peers.length || 1)]; if (peer) { const ps = (this.fu[peer.id] ||= { stage: "none", imp: 0, visits: 0, last: -1, first: -1, act: false, j: null }); ps.stage = "seen"; ps.j = this.armOf(peer.id) === "control" ? "N" : st.j === "N" ? null : st.j; this.ev("referral", { u: u.id, to: peer.id, feature, comm: u.comm }); } }
    }
    startFunnel() { this.funnelOn = true; }
    journeyOf(uid) { return this.log.filter(e => e.u === uid || e.to === uid); }

    // ---------------- analytics ----------------
    // Retention is defined by explicit day windows measured from each user's FIRST visit f (a "visit" = opening Najda; the first one is not a return):
    //   Day-N retained   = at least one return in [f + N·24h, f + (N+1)·24h)   (cohort = users whose whole window has already elapsed by now)
    //   Within-N retained = at least one return in (f, f + N·24h]               (cohort = users with at least N·24h of observation)
    windows(visitsByUser, firstAt) {
      const day = n => { let k = 0, of = 0; Object.keys(firstAt).forEach(u => { const f = firstAt[u]; if (this.t < f + (n + 1) * DAY) return; of++; if ((visitsByUser[u] || []).some(t => t >= f + n * DAY && t < f + (n + 1) * DAY)) k++; }); return { n: k, of, rate: of ? k / of : null }; };
      const within = n => { let k = 0, of = 0; Object.keys(firstAt).forEach(u => { const f = firstAt[u]; if (this.t < f + n * DAY) return; of++; if ((visitsByUser[u] || []).some(t => t > f && t <= f + n * DAY)) k++; }); return { n: k, of, rate: of ? k / of : null }; };
      return { d1: day(1), d7: day(7), d30: day(30), w7: within(7) };
    }
    analytics({ arm = null } = {}) {
      const members = arm ? this.users.filter(u => this.armOf(u.id) === arm).length : this.users.length;
      const L = arm ? this.log.filter(e => e.u && this.armOf(e.u) === arm) : this.log;
      const by = (f, k) => { const m = {}; L.forEach(e => { if (f(e)) m[e[k]] = (m[e[k]] || 0) + 1; }); return m; };
      const firsts = {}, firstAt = {}, rets = {};
      L.forEach(e => { if (e.type === "visit" && e.first) { firsts[e.u] = e.feature; firstAt[e.u] = e.t; } else if (e.type === "return") (rets[e.u] ||= []).push(e.t); });
      const win = this.windows(rets, firstAt), FE = Object.keys(FEATURES);
      const reach = by(e => e.type === "reach", "feature"), click = by(e => e.type === "click", "feature"), visit = by(e => e.type === "visit", "feature"), act = by(e => e.type === "activate", "feature");
      const retCause = by(e => e.type === "return", "feature"), shares = by(e => e.type === "share", "feature"), refs = by(e => e.type === "referral", "feature"), radarOrigin = by(e => e.type === "radar_create", "origin");
      const table = FE.map(f => {
        const us = Object.keys(firsts).filter(u => firsts[u] === f), fa = {}; us.forEach(u => (fa[u] = firstAt[u])); const w = this.windows(rets, fa), repeated = us.filter(u => (rets[u] || []).length).length;
        return { feature: f, reach: reach[f] || 0, click: click[f] || 0, ctr: reach[f] ? (click[f] || 0) / reach[f] : 0, visit: visit[f] || 0, activate: act[f] || 0, actRate: visit[f] ? (act[f] || 0) / visit[f] : 0, returns: retCause[f] || 0, repeat: us.length ? repeated / us.length : 0, d1: w.d1, d7: w.d7, shares: shares[f] || 0, shareRate: visit[f] ? (shares[f] || 0) / visit[f] : 0, referrals: refs[f] || 0, cohort: us.length };
      }).filter(t => t.reach > 0 || t.returns > 0);
      const comms = this.comms.map(c => ({ id: c.id, name: c.name, reach: L.filter(e => e.type === "reach" && e.comm === c.id).length, visit: L.filter(e => e.type === "visit" && e.comm === c.id).length, act: L.filter(e => e.type === "activate" && e.comm === c.id).length, ret: L.filter(e => e.type === "return" && e.comm === c.id).length }));
      const reachUsers = new Set(L.filter(e => e.type === "reach").map(e => e.u)).size, visitUsers = Object.keys(firsts).length, repeatUsers = Object.keys(rets).filter(u => firsts[u]).length;
      const fi = this.fiStats(L, members, firstAt, rets, arm), ranked = this.rankFeatures(table), best = ranked.length ? ranked[0] : null;
      return { simulated: true, mode: this.mode, arm, hours: this.step, members, reachUsers, impressions: L.filter(e => e.type === "reach").length, clicks: L.filter(e => e.type === "click").length, firstVisits: visitUsers, activations: L.filter(e => e.type === "activate").length, radarSubs: L.filter(e => e.type === "radar_create").length, radarOrigin, repeatUsers, d1: win.d1, d7: win.d7, d30: win.d30, w7: win.w7, fi, shares: L.filter(e => e.type === "share").length, referrals: L.filter(e => e.type === "referral").length, table, ranked, comms, abandon: by(e => e.type === "abandon", "why"), returnCauses: by(e => e.type === "return", "cause"), returnFeatures: retCause, best, events: L.length };
    }
    // ---------------- first-impression metrics (impression ≠ click ≠ page load ≠ value ≠ meaningful activation) ----------------
    fiStats(L, members, firstAt, rets, arm) {
      const A = this.A, T = t => L.filter(e => e.type === t), med = a => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : null);
      const reach = T("reach"), click = T("click"), loads = T("load"), val = T("value"), act = T("activate"), ab = T("abandon"), vok = val.filter(e => e.ok), uniq = es => new Set(es.map(e => e.u));
      const actU = uniq(act), reachU = uniq(reach), users = arm ? this.users.filter(u => this.armOf(u.id) === arm) : this.users;
      const retN = n => [...actU].filter(u => firstAt[u] != null && this.t >= firstAt[u] + n * DAY && (rets[u] || []).some(t => t > firstAt[u] && t <= firstAt[u] + n * DAY)).length, eligN = n => [...actU].filter(u => firstAt[u] != null && this.t >= firstAt[u] + n * DAY).length;
      const stage = s => ab.filter(e => e.stage === s).length, rej = {}; ab.filter(e => e.stage === "card").forEach(e => (rej[e.why] = (rej[e.why] || 0) + 1));
      const cells = {}, key = e => `${e.feature}|${e.v || "text"}`, cell = e => (cells[key(e)] ||= { feature: e.feature, v: e.v || "text", imp: 0, clicks: 0, loads: 0, vok: 0, acts: 0, rej: 0, sRel: 0, sInt: 0, sFat: 0, sTu: 0, sP: 0 });
      reach.forEach(e => { const c = cell(e); c.imp++; c.sRel += e.rel ?? 0; c.sInt += e.int ?? 0; c.sFat += e.fat ?? 0; c.sTu += e.tu ?? 0; c.sP += e.p ?? 0; });
      click.forEach(e => cell(e).clicks++); loads.filter(e => e.ok).forEach(e => cell(e).loads++); vok.forEach(e => cell(e).vok++); act.forEach(e => cell(e).acts++); T("reject").forEach(e => cell(e).rej++);
      const m3 = reach.filter(e => e.tu != null && e.tu <= A.t3).length, m10 = vok.filter(e => e.s <= A.t10).length, m30 = act.filter(e => e.s <= A.t30).length;
      return { clickUsers: uniq(click).size, valueUsers: uniq(vok).size, activatedUsers: actU.size, act1000: (actU.size / members) * 1000, ret7: retN(7), ret30: retN(30), elig7: eligN(7), elig30: eligN(30), ret7_1000: (retN(7) / members) * 1000, ret30_1000: (retN(30) / members) * 1000,
        doneUsers: uniq(T("done")).size, optouts: T("optout").length, rejects: T("reject").length, fatigued: users.filter(u => reachU.has(u.id) && (this.fu[u.id]?.fat || 0) >= 2.5).length, withheld: this.wh[arm || "treatment"] || 0,
        frequency: reachU.size ? reach.length / reachU.size : 0, ttv: med(vok.map(e => e.s)), loadMs: med(loads.filter(e => e.ok).map(e => e.s)), clicksToValue: vok.length ? vok.reduce((a, e) => a + (e.clicks || 0), 0) / vok.length : null, confusion: vok.length ? vok.filter(e => e.conf).length / vok.length : null,
        landingAbandon: stage("load") + stage("value"), valueNoAction: stage("action"), rejReasons: rej, abandonStages: { card: stage("card"), load: stage("load"), value: stage("value"), action: stage("action") },
        milestones: { understood: m3, discovered: m10, activated: m30, t3: A.t3, t10: A.t10, t30: A.t30 }, cards: Object.values(cells), activationKinds: { persist: act.filter(e => e.kind === "persist").length, contact: act.filter(e => e.kind === "contact").length } };
    }
    // ---------------- Telegram cards: built from the live engine state, checked against Bot API limits ----------------
    facts(j, u) {
      const w = u.want, cl = (...a) => a.filter(Boolean).join("، "), K = JOURNEYS[j];
      if (j === "A") { const q = ["قط", w.color, w.ageMax && w.ageMax <= 6 ? "صغير" : "", "للتبني في", u.city].filter(Boolean).join(" "), rs = this.search(q).results, k = new Set(rs.flatMap(r => [r.it.comm, ...(r.also || [])])).size, top = rs.slice(0, 3).map(r => r.it);
        return { q, n: rs.length, photo: top[0]?.photo, top: top.map(t => `${t.title} · ${t.city}`), head: `${rs.length} قطط للتبني تناسب طلبك`, line: `${rs.length} قطط ${w.color || ""} للتبني في ${u.city} من ${k} مجتمعات، مرتبة بدون تكرار`, mine: `حسب طلبك (${cl(w.color, w.ageMax && w.ageMax <= 6 ? "صغير" : "", u.city)}): ${rs.length} نتيجة`, short: `${rs.length} قطط للتبني قربك`, cta: `اعرض الـ ${rs.length}`, why: "سألت عن قطة للتبني" }; }
      if (j === "B") { const L = this.items.find(i => i.kind === "lost" && i.by === u.id), m = L ? this.matchesFor(L)[0] : null, F = m && this.items.find(i => i.id === m.found);
        return { n: m ? 1 : 0, q: m ? m.score : 0, lost: L?.id, mid: m?.id, photo: F?.photo, top: F ? [`${F.title} · ${F.city}`, `تشابه ${m.score}٪ (محاكاة)`] : [], head: "قط يشبه قطك انذكر في مجتمع ثاني", line: m ? `قط يشبه قطك انذكر في ${this.comm(F.comm).name}، نسبة التشابه ${m.score}٪ (محاكاة)` : "ما فيه تطابق حالياً", mine: m ? `قطك المفقود (${L.color}) وقط معثور في ${F.city}: ${m.score}٪ تشابه` : "", short: m ? `تطابق محتمل ${m.score}٪ لقطك` : "", cta: "قارن الصورتين", why: "بلّغت عن قط مفقود" }; }
      if (j === "C") { const p = this.product(w.product), of = this.offersOf(w.product), sv = of.length > 1 ? Math.round((1 - this.total(of[0]) / this.total(of[of.length - 1])) * 100) : 0;
        return { n: of.length, q: sv, pid: w.product, top: of.slice(0, 3).map(o => `${o.merchant}: ${this.total(o)} ر.س`), head: `${p.name}: وفر ${sv}٪`, line: `${p.name} أرخص ${sv}٪ عند ${of[0]?.merchant} بعد الشحن (سعر محاكى)`, mine: `${p.name} اللي تدور عليه: ${of[0] ? this.total(of[0]) : 0} ر.س كأقل إجمالي`, short: `وفر ${sv}٪ على ${p.name}`, cta: "قارن الأسعار", why: "تسأل عن أكل وأسعار" }; }
      if (j === "D") { const c = this.comm(u.comm), it = this.items.filter(i => this.t - i.at < 24 * HOUR && i.comm === u.comm).sort((a, b) => b.at - a.at), n = it.length;
        return { n, q: n, photo: it[0]?.photo, top: it.slice(0, 3).map(i => i.title), head: `${n} جديد اليوم في ${c.name}`, line: `${n} منشورات جديدة اليوم في ${c.name}، مرتبة حسب اهتمامك`, mine: `حسب اهتمامك: ${n} جديد في ${c.name}`, short: `${n} جديد في ${c.name}`, cta: "افتح لايف", why: "تتابع نقاشات هذا المجتمع" }; }
      if (j === "R") { const c = this.personaCrit(u), n = this.value(u, "R").n, lab = c.cat === "deal" ? this.product(c.pid)?.name : cl(c.color, c.city || "");
        return { n, q: n, top: [`المعيار: ${lab}`, `${n} تطابق آخر ٣ أيام`], head: "رادار جاهز بمعاييرك", line: `فعّل رادار بنفس معايير بحثك (${lab}) وننبهك أول ما يجي شي جديد`, mine: `رادار جاهز: ${lab} — ${n} تطابق آخر ٣ أيام`, short: `فعّل رادار: ${lab}`, cta: "فعّل الرادار", why: "كررت نفس البحث" }; }
      if (j === "E") { const n = this.items.filter(i => i.kind === "rescue" && i.city === u.city && !i.dupOf).length; return { n, q: n, top: [`${n} حالات إنقاذ في ${u.city}`], head: `${n} حالات إنقاذ قريبة`, line: `${n} حالات إنقاذ مفتوحة في ${u.city} تحتاج متطوعين`, mine: `قربك ${n} حالات إنقاذ`, short: `${n} حالات إنقاذ قربك`, cta: "اعرض الحالات", why: "كتبت عن حالة إنقاذ" }; }
      const n = this.value(u, "N").n; return { n, q: n, top: [`${n} حالات في ${u.city}`], head: `${n} حالات في ${u.city}`, line: `في نجدة ${n} حالات للتبني والإنقاذ في ${u.city}`, mine: `${n} حالات قربك في نجدة`, short: `${n} حالات في ${u.city}`, cta: "افتح نجدة", why: "تتابع القطط في مدينتك" };
    }
    cardFor(j, v, u, cta = "specific") {
      const f = this.facts(j, u), specific = cta === "specific" && f.n > 0, why = f.why, t = { text: `${why}: ${f.line}`, visual: `${f.head}\n${why}: ${f.line}`, personal: `${f.mine}\n(${why})`, preview: `${f.head}\n${f.top.map(x => "• " + x).join("\n")}`, minimal: `${why} ← ${f.short}` }[v];
      const photo = (v === "visual" || v === "preview") && f.photo ? f.photo : null, feature = JOURNEYS[j]?.feature || "native";
      return { j, v, feature, photo, text: t, why, n: f.n, facts: f, buttons: [[{ t: specific ? f.cta : "افتح نجدة", a: "open", url: `t.me/NajdaBot?start=fi_${j}_${v}` }], [{ t: "لاحقاً", a: "later" }, { t: "⛔ لا أريد نجدة", a: "reject" }]] };
    }
    tgValid(c) {
      const bad = [], len = [...c.text].length; if (c.photo ? len > TG.caption : len > TG.text) bad.push("طول النص يتجاوز حد تيليجرام");
      if (!c.why || len < 20) bad.push("لا يجاوب لماذا الآن"); if (/(حمّل التطبيق|عرض خاص|لا تفوّت|اشترك الآن)/.test(c.text)) bad.push("رسالة ترويجية عامة");
      c.buttons.forEach(r => { if (r.length > TG.rowMax) bad.push("صف أزرار طويل"); r.forEach(b => { if ([...b.t].length > TG.btn) bad.push("نص زر طويل"); if (b.url && !/^t\.me\/\w+\?start=[A-Za-z0-9_-]{1,64}$/.test(b.url)) bad.push("رابط الزر غير صالح"); }); });
      return bad;
    }
    // ranking weights are configurable (this.rankW); every metric stays visible in the table, the score only orders it
    rankFeatures(table, w = this.rankW) {
      const rows = table.filter(t => t.reach >= 5 && t.visit > 0); if (!rows.length) return [];
      const val = { repeat: t => t.repeat, act: t => t.actRate, ctr: t => t.ctr, d1: t => (t.d1.rate == null ? 0 : t.d1.rate), d7: t => (t.d7.rate == null ? 0 : t.d7.rate), share: t => t.shareRate };
      const tot = Object.values(w).reduce((a, b) => a + b, 0) || 1, sc = rows.map(() => 0);
      Object.keys(val).forEach(k => { const xs = rows.map(val[k]), mn = Math.min(...xs), mx = Math.max(...xs); xs.forEach((x, i) => { sc[i] += ((w[k] || 0) / tot) * (mx > mn ? (x - mn) / (mx - mn) : 0.5); }); });
      return rows.map((t, i) => ({ ...t, score: +sc[i].toFixed(3) })).sort((a, b) => b.score - a.score).map((t, i) => ({ ...t, rank: i + 1 }));
    }
    stateHash() { return hs(JSON.stringify([this.step, this.counts, this.items.length, this.log.length, Object.keys(this.fu).length])); }
  }

  // ---------------- A/B experiment (unbiased: nothing guaranteed, same worlds and conditions for both arms) ----------------
  const simCache = new Map();
  const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
  const METRIC_DEFS = [["reach", "وصول (من الأعضاء)", a => a.reachUsers / a.members], ["ctr", "CTR", a => (a.impressions ? a.clicks / a.impressions : 0)], ["visit", "زيارة أولى (من الأعضاء)", a => a.firstVisits / a.members], ["act", "تفعيل (من الزائرين)", a => (a.firstVisits ? a.activations / a.firstVisits : 0)], ["repeat", "زيارة متكررة (من الزائرين)", a => (a.firstVisits ? a.repeatUsers / a.firstVisits : 0)], ["ret1000", "عائدون لكل ١٠٠٠ عضو", a => (a.repeatUsers / a.members) * 1000], ["d1", "احتفاظ اليوم ١", a => a.d1.rate], ["d7", "احتفاظ اليوم ٧", a => a.d7.rate], ["w7", "عودة خلال ٧ أيام", a => a.w7.rate], ["radar1000", "اشتراكات رادار لكل ١٠٠٠", a => (a.radarSubs / a.members) * 1000], ["share1000", "مشاركات لكل ١٠٠٠", a => (a.shares / a.members) * 1000], ["ref1000", "إحالات لكل ١٠٠٠", a => (a.referrals / a.members) * 1000]];
  const summarise = (xs) => { const v = xs.filter(x => x != null); return v.length ? { mean: mean(v), sd: sd(v), n: v.length } : { mean: null, sd: null, n: 0 }; };
  Growth.runOne = ({ seed, days = 7, preset = "base", A = {}, arms = 2, design, onlyArm, budget }) => {
    let sim = simCache.get(seed); if (!sim) { sim = new NS.Sim({ seed, users: 1000 }); sim.run(DAY); simCache.set(seed, sim); }
    const g = new Growth({ sim, seed, mode: "experiment", arms }); g.design = design || {}; g.onlyArm = onlyArm || null; g.budget = budget || null; Object.assign(g.A, PRESETS[preset] || PRESETS.base, A); g.startFunnel(); g.tick(days * 24);
    if (arms >= 3) { const o = { seed, days, g }; (onlyArm ? [onlyArm] : arms === 4 ? ["control", "features", "fi", "hybrid"] : ["control", "features", "fi"]).forEach(k => (o[k] = g.analytics({ arm: k }))); o.treatment = o.features; return o; }
    const c = g.analytics({ arm: "control" }), t = g.analytics({ arm: "treatment" });
    return { seed, days, control: c, treatment: t, g };
  };
  Growth.experiment = ({ seeds = [11, 22, 33], days = 7, preset = "base", A = {}, rankW } = {}) => {
    const runs = seeds.map(seed => { const r = Growth.runOne({ seed, days, preset, A }); delete r.g; return r; });
    return Growth.summarise({ runs, preset, days, A, rankW });
  };
  Growth.summarise = ({ runs, preset, days, A = {}, rankW }) => {
    const metrics = METRIC_DEFS.map(([k, label, f]) => { const c = runs.map(r => f(r.control)), t = runs.map(r => f(r.treatment)), up = runs.map((r, i) => (c[i] == null || t[i] == null ? null : t[i] - c[i])); const U = summarise(up), pos = up.filter(x => x != null && x > 0).length; return { key: k, label, control: summarise(c), treatment: summarise(t), uplift: U, seedsPositive: pos, seeds: up.filter(x => x != null).length }; });
    const feats = {}; runs.forEach(r => r.treatment.table.forEach(t => { (feats[t.feature] ||= { feature: t.feature, rows: [] }).rows.push(t); }));
    const featureMetrics = Object.values(feats).map(f => ({ feature: f.feature, seeds: f.rows.length, reach: summarise(f.rows.map(r => r.reach)), ctr: summarise(f.rows.map(r => r.ctr)), act: summarise(f.rows.map(r => r.actRate)), repeat: summarise(f.rows.map(r => r.repeat)), d1: summarise(f.rows.map(r => r.d1.rate)), d7: summarise(f.rows.map(r => r.d7.rate)), share: summarise(f.rows.map(r => r.shareRate)), returns: summarise(f.rows.map(r => r.returns)) }));
    return { kind: "najda-growth-experiment", simulated: true, note: "نتائج نموذج سلوكي محاكى بافتراضات معلنة؛ مو دليل على نمو حقيقي.", preset, days, assumptions: { ...(PRESETS[preset] || PRESETS.base), ...A }, seeds: runs.map(r => r.seed), runs: runs.map(r => ({ seed: r.seed, control: slim(r.control), treatment: slim(r.treatment) })), metrics, featureMetrics };
  };
  // re-rank features with any weights WITHOUT re-running the simulation (all individual metrics stay available)
  Growth.rank = (res, w = DEFAULT_RANK) => {
    const perSeed = res.runs.map(r => ({ seed: r.seed, ranked: Growth.prototype.rankFeatures.call({}, r.treatment.table, w).map(x => ({ feature: x.feature, score: x.score, rank: x.rank })) })), wins = {}, sc = {};
    perSeed.forEach(p => { if (p.ranked[0]) wins[p.ranked[0].feature] = (wins[p.ranked[0].feature] || 0) + 1; p.ranked.forEach(x => (sc[x.feature] ||= []).push(x.score)); });
    return { perSeed, wins, meanScore: Object.fromEntries(Object.entries(sc).map(([k, v]) => [k, mean(v)])) };
  };
  const slim = a => ({ members: a.members, reachUsers: a.reachUsers, impressions: a.impressions, clicks: a.clicks, firstVisits: a.firstVisits, activations: a.activations, repeatUsers: a.repeatUsers, radarSubs: a.radarSubs, shares: a.shares, referrals: a.referrals, d1: a.d1, d7: a.d7, w7: a.w7, table: a.table });
  // ---------------- First Impression experiments: current Najda vs + five features vs + five features + contextual first-impression optimisation ----------------
  const rate = (a, b) => (b ? a / b : null);
  const ARM_METRICS = [
    ["reach", "وصل لهم كرت (من الأعضاء)", a => rate(a.reachUsers, a.members)], ["imp1000", "ظهور البطاقات لكل ١٠٠٠ عضو", a => (a.impressions / a.members) * 1000], ["freq", "تكرار الظهور لكل مستخدم", a => a.fi.frequency || null], ["ctr", "CTR (نقرة / ظهور)", a => rate(a.clicks, a.impressions)],
    ["load", "تحميل الصفحة (من النقرات)", a => rate(a.firstVisits, a.clicks)], ["value", "وصل للنتيجة الموعودة (من النقرات)", a => rate(a.fi.cards.reduce((x, c) => x + c.vok, 0), a.clicks)], ["ttv", "الزمن لأول قيمة (ثانية، وسيط)", a => a.fi.ttv],
    ["landAb", "تسرّب بعد النقر قبل القيمة", a => rate(a.fi.landingAbandon, a.clicks)], ["act", "تفعيل ذو معنى (من النقرات)", a => rate(a.activations, a.clicks)],
    ["act1000", "مفعَّلون لكل ١٠٠٠ عضو", a => a.fi.act1000], ["ret7_1000", "مفعَّلون عادوا خلال ٧ أيام لكل ١٠٠٠", a => (a.fi.elig7 ? a.fi.ret7_1000 : null)], ["ret30_1000", "مفعَّلون عادوا خلال ٣٠ يوم لكل ١٠٠٠", a => (a.fi.elig30 ? a.fi.ret30_1000 : null)], ["cov30", "من المفعَّلين اكتملت نافذتهم ٣٠ يوم", a => rate(a.fi.elig30, a.fi.activatedUsers)], ["ret30rate", "عودة خلال ٣٠ يوم (من اكتملت نافذتهم)", a => rate(a.fi.ret30, a.fi.elig30)],
    ["d1", "احتفاظ اليوم ١", a => a.d1.rate], ["d7", "احتفاظ اليوم ٧", a => a.d7.rate], ["d30", "احتفاظ اليوم ٣٠", a => a.d30.rate],
    ["optout1000", "إيقاف الإشعارات لكل ١٠٠٠", a => (a.fi.optouts / a.members) * 1000], ["reject1000", "رفض نجدة بالكامل لكل ١٠٠٠", a => (a.fi.rejects / a.members) * 1000], ["fatigue", "مرهَقون بالبطاقات (من الأعضاء)", a => rate(a.fi.fatigued, a.members)],
    ["done1000", "حصلوا على حاجتهم لكل ١٠٠٠", a => (a.fi.doneUsers / a.members) * 1000], ["m3", `فهم القيمة خلال الهدف الأول (من الظهور)`, a => rate(a.fi.milestones.understood, a.impressions)], ["m10", "وصل للنتيجة خلال الهدف الثاني (من النقرات)", a => rate(a.fi.milestones.discovered, a.clicks)], ["m30", "إجراء ذو معنى خلال الهدف الثالث (من النقرات)", a => rate(a.fi.milestones.activated, a.clicks)],
  ];
  const armVals = a => ({ m: Object.fromEntries(ARM_METRICS.map(([k, , f]) => [k, f(a)])), cards: a.fi.cards, rej: a.fi.rejReasons, stages: a.fi.abandonStages, comms: a.comms.map(c => ({ id: c.id, name: c.name, act: c.act, reach: c.reach })), feats: a.table.map(t => ({ feature: t.feature, reach: t.reach, click: t.click, activate: t.activate, returns: t.returns })), members: a.members, withheld: a.fi.withheld, kinds: a.fi.activationKinds });
  Growth.runOne3 = ({ seed, days = 35, preset = "base", A = {}, design, onlyArm, arms = 3, budget }) => Growth.runOne({ seed, days, preset, A, arms, design, onlyArm, budget });
  Growth.fiRunSeed = ({ seed, days = 35, preset = "base", A = {}, arms = 3, budget }) => { const r = Growth.runOne3({ seed, days, preset, A, arms, budget }), o = {}; (arms === 4 ? ["control", "features", "fi", "hybrid"] : ["control", "features", "fi"]).forEach(n => (o[n] = armVals(r[n]))); return { seed, arms: o }; };
  // broad = + five features with today's untargeted distribution; precision = contextual only; hybrid = broad kept + contextual cards, all under ONE exposure budget (cap)
  Growth.hybridExperiment = ({ seeds = [11, 22, 33], days = 45, preset = "base", A = {}, budget = 4 } = {}) => Growth.fiSummarise({ preset, days, A, budget, runs: seeds.map(seed => Growth.fiRunSeed({ seed, days, preset, A, arms: 4, budget })) });
  Growth.fiExperiment = ({ seeds = [11, 22, 33], days = 35, preset = "base", A = {} } = {}) => Growth.fiSummarise({ preset, days, A, runs: seeds.map(seed => Growth.fiRunSeed({ seed, days, preset, A })) });
  Growth.fiSummarise = ({ runs, preset, days, A = {}, budget }) => {
    const names = Object.keys(runs[0].arms), sm = xs => summarise(xs), pairs = [["features", "control"], ["fi", "control"], ["fi", "features"], ...(names.includes("hybrid") ? [["hybrid", "control"], ["hybrid", "features"], ["hybrid", "fi"]] : [])];
    const arms = {}; names.forEach(n => (arms[n] = Object.fromEntries(ARM_METRICS.map(([k]) => [k, sm(runs.map(r => r.arms[n].m[k]))]))));
    const deltas = {}; pairs.forEach(([x, y]) => (deltas[`${x}-${y}`] = Object.fromEntries(ARM_METRICS.map(([k]) => { const d = runs.map(r => (r.arms[x].m[k] == null || r.arms[y].m[k] == null ? null : r.arms[x].m[k] - r.arms[y].m[k])), s = sm(d); return [k, { ...s, pos: d.filter(v => v != null && v > 0).length }]; }))));
    const pool = n => { const c = {}; runs.forEach(r => r.arms[n].cards.forEach(x => { const t = (c[`${x.feature}|${x.v}`] ||= { ...x, imp: 0, clicks: 0, loads: 0, vok: 0, acts: 0, rej: 0, sRel: 0, sInt: 0, sFat: 0, sTu: 0, sP: 0 }); ["imp", "clicks", "loads", "vok", "acts", "rej", "sRel", "sInt", "sFat", "sTu", "sP"].forEach(k => (t[k] += x[k])); })); return Object.values(c); };
    const sum = (n, f) => runs.reduce((a, r) => a + f(r.arms[n]), 0), merge = (n, f) => { const o = {}; runs.forEach(r => f(r.arms[n]).forEach(([k, v]) => (o[k] = (o[k] || 0) + v))); return o; };
    return { kind: "najda-first-impression-experiment", simulated: true, budget: budget || null, names, note: "نتائج نموذج سلوكي محاكى بافتراضات معلنة؛ مو دليل على عملاء حقيقيين.", preset, days, assumptions: { ...(PRESETS[preset] || PRESETS.base), ...A }, seeds: runs.map(r => r.seed), metrics: ARM_METRICS.map(([k, l]) => [k, l]), arms, deltas,
      cards: { features: Growth.cardStats(pool("features")), fi: Growth.cardStats(pool("fi")), ...(names.includes("hybrid") ? { hybrid: Growth.cardStats(pool("hybrid")) } : {}) }, rejections: Object.fromEntries(names.map(n => [n, merge(n, a => Object.entries(a.rej))])), stages: Object.fromEntries(names.map(n => [n, merge(n, a => Object.entries(a.stages))])),
      byFeature: Object.fromEntries(names.map(n => [n, merge(n, a => a.feats.map(f => [f.feature, f.activate]))])), byCommunity: Object.fromEntries(names.map(n => [n, merge(n, a => a.comms.map(c => [c.name, c.act]))])), members: Object.fromEntries(names.map(n => [n, sum(n, a => a.members)])), withheld: Object.fromEntries(names.map(n => [n, sum(n, a => a.withheld)])) };
  };
  // per-card rates + factor means; "perf" = meaningful activations per impression (the end-to-end value of a card)
  Growth.cardStats = rows => rows.filter(r => r.imp > 0).map(r => ({ feature: r.feature, v: r.v, imp: r.imp, clicks: r.clicks, acts: r.acts, rej: r.rej, ctr: r.clicks / r.imp, valRate: rate(r.vok, r.clicks), actRate: rate(r.acts, r.clicks), rejRate: r.rej / r.imp, perf: r.acts / r.imp, rel: r.sRel / r.imp, int: r.sInt / r.imp, fat: r.sFat / r.imp, tu: r.sTu / r.imp, p: r.sP / r.imp })).sort((a, b) => b.perf - a.perf);
  // design grid on the FI arm only: one axis changed at a time against the default design (variant, CTA, timing, landing, friction)
  // relevance-threshold and frequency-cap sweep for the precision and hybrid strategies (one parameter at a time, same seeds)
  Growth.SWEEP = { minInt: [0, 0.3, 0.5, 0.7], cap: [2, 3, 4, 6] };
  Growth.sweepJobs = ({ seeds = [11, 22, 33], arms = ["features", "fi", "hybrid"] } = {}) => { const j = []; seeds.forEach(seed => arms.forEach(arm => { Object.keys(Growth.SWEEP).forEach(k => { if (k === "minInt" && arm === "features") return; Growth.SWEEP[k].forEach(v => j.push({ seed, arm, param: k, value: v })); }); })); return j; };
  Growth.sweepRun = (job, { days = 21, preset = "base", A = {} } = {}) => { const r = Growth.runOne3({ seed: job.seed, days, preset, A, arms: 4, onlyArm: job.arm, budget: job.param === "cap" ? job.value : 4, design: job.param === "minInt" ? { minInt: job.value } : {} }), v = armVals(r[job.arm]).m; return { ...job, v: { reach: v.reach, act1000: v.act1000, ret7_1000: v.ret7_1000, reject1000: v.reject1000, imp1000: v.imp1000, ctr: v.ctr } }; };
  Growth.sweepSummarise = res => { const rows = []; [...new Set(res.map(r => r.arm))].forEach(arm => Object.keys(Growth.SWEEP).forEach(param => Growth.SWEEP[param].forEach(value => { const rs = res.filter(r => r.arm === arm && r.param === param && r.value === value); if (rs.length) rows.push({ arm, param, value, ...Object.fromEntries(["reach", "act1000", "ret7_1000", "reject1000", "imp1000", "ctr"].map(k => [k, summarise(rs.map(r => r.v[k]))])) }); }))); return { kind: "najda-hybrid-sweep", simulated: true, rows }; };
  Growth.sweepExperiment = (o = {}) => Growth.sweepSummarise(Growth.sweepJobs(o).map(j => Growth.sweepRun(j, o)));
  Growth.designJobs = ({ seeds = [11, 22, 33], axes = Object.keys(DESIGN_AXES) } = {}) => { const jobs = []; seeds.forEach(seed => { jobs.push({ seed, axis: "default", level: "default" }); axes.forEach(ax => DESIGN_AXES[ax].forEach(l => { if (l !== ARM_DESIGN.fi[ax]) jobs.push({ seed, axis: ax, level: l }); })); }); return jobs; };
  Growth.designRun = (job, { days = 21, preset = "base", A = {} } = {}) => { const r = Growth.runOne3({ seed: job.seed, days, preset, A, onlyArm: "fi", design: job.axis === "default" ? {} : { [job.axis]: job.level } }), v = armVals(r.fi).m; return { ...job, v: { act1000: v.act1000, ctr: v.ctr, ttv: v.ttv, landAb: v.landAb, reject1000: v.reject1000, optout1000: v.optout1000, ret7_1000: v.ret7_1000, reach: v.reach } }; };
  Growth.designSummarise = (res) => {
    const seeds = [...new Set(res.map(r => r.seed))], by = (ax, l) => res.filter(r => r.axis === ax && r.level === l), def = seeds.map(s => res.find(r => r.seed === s && r.axis === "default"));
    const rows = []; Object.keys(DESIGN_AXES).forEach(ax => { const lv = DESIGN_AXES[ax]; if (!by(ax, lv.find(l => l !== ARM_DESIGN.fi[ax])).length) return; lv.forEach(l => { const isDef = l === ARM_DESIGN.fi[ax], rs = isDef ? def : by(ax, l); if (!rs.length) return;
      const m = k => summarise(rs.map(r => r.v[k])), d = rs.map((r, i) => r.v.act1000 - def.find(x => x.seed === r.seed).v.act1000);
      rows.push({ axis: ax, level: l, isDefault: isDef, act1000: m("act1000"), ctr: m("ctr"), ttv: m("ttv"), landAb: m("landAb"), reject1000: m("reject1000"), optout1000: m("optout1000"), ret7_1000: m("ret7_1000"), dAct: summarise(d), pos: d.filter(x => x > 0).length, n: d.length }); }); });
    return { kind: "najda-design-experiment", simulated: true, rows };
  };
  Growth.designExperiment = (o = {}) => Growth.designSummarise(Growth.designJobs(o).map(j => Growth.designRun(j, o)));
  Growth.PRESETS = PRESETS; Growth.VAR = VAR; Growth.VAR_AR = Object.fromEntries(Object.entries(VAR).map(([k, v]) => [k, v.ad])); Growth.CTX_AR = CTX_AR; Growth.CTX_LINE = CTX_LINE; Growth.DESIGN_AXES = DESIGN_AXES; Growth.ARM_DESIGN = ARM_DESIGN; Growth.ARM_METRICS = ARM_METRICS.map(([k, l]) => [k, l]); Growth.TG = TG; Growth.METRIC_DEFS = METRIC_DEFS.map(([k, l]) => [k, l]); Growth.DEFAULT_RANK = DEFAULT_RANK;
  Growth.consts = { COLORS, KIND_AR, KIND_ICON, GP, JOURNEYS, FEATURES, REASONS, PRODUCTS, MERCH, CAT_AR, HOUR, DAY, DEFAULT_A };
  NS.Growth = Growth;
  NS.growth = null;
  NS.growthEnsure = (seed) => { const sb = NS.studio?.store?.sandbox; if (!NS.growth || (sb && NS.growth.sim !== sb)) { NS.growth = new Growth({ sim: sb || undefined, seed }); } return NS.growth; };
})();
