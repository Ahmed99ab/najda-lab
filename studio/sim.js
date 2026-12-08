// Najda Live Social Sandbox: lightweight agent-based simulation of a social + commerce network.
// Deterministic: same seed + config + the same user actions (at the same event index) → the same world.
// Runs in the browser (Studio) and in Node (qa-lab/studio/sim-run.mjs). No network, no real users.
// Everything it produces is SIMULATED behaviour from a model, not real-world evidence.
(function (root) {
  const NS = (root.NajdaStudio = root.NajdaStudio || {});

  // ---------- deterministic helpers ----------
  function makeRng(state) { // mulberry32 with exposed state
    const r = { s: state >>> 0 };
    r.next = () => { r.s = (r.s + 0x6d2b79f5) >>> 0; let t = r.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return r;
  }
  const fnv = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const noise = (...k) => fnv(k.join("|")) / 4294967296;      // hash noise: never consumes the engine rng
  const mix = x => { x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const sig = x => 1 / (1 + Math.exp(-x));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const MIN = 60000, HOUR = 3600000, DAY = 86400000;

  // ---------- model vocabulary ----------
  const TOPICS = ["rescue", "adopt", "lost", "kittens", "funny", "care", "shop", "photo", "local"];
  const TOPIC_AR = { rescue: "إنقاذ", adopt: "تبني", lost: "مفقودات", kittens: "صغار القطط", funny: "مضحك", care: "عناية", shop: "تسوق", photo: "تصوير", local: "حيّي" };
  const T = TOPICS.length, TI = Object.fromEntries(TOPICS.map((t, k) => [t, k]));
  // persona: share, activity sessions/day, like/comment/share/follow propensities, wtp median (SAR), topic bias
  const PERSONAS = {
    lurker:   { w: 34, ses: 1.2, lk: 0.35, cm: 0.05, sh: 0.03, fl: 0.25, wtp: 35, buy: 0.15, bias: {} },
    casual:   { w: 24, ses: 2.2, lk: 0.7, cm: 0.25, sh: 0.1, fl: 0.45, wtp: 45, buy: 0.25, bias: { funny: 0.3, kittens: 0.3 } },
    rescuer:  { w: 12, ses: 3.0, lk: 0.8, cm: 0.45, sh: 0.45, fl: 0.5, wtp: 40, buy: 0.2, bias: { rescue: 0.8, lost: 0.5, local: 0.4 } },
    adopter:  { w: 8,  ses: 2.0, lk: 0.6, cm: 0.35, sh: 0.15, fl: 0.4, wtp: 55, buy: 0.3, bias: { adopt: 0.9, kittens: 0.4, care: 0.3 } },
    shopper:  { w: 8,  ses: 2.4, lk: 0.6, cm: 0.2, sh: 0.1, fl: 0.35, wtp: 85, buy: 0.5, bias: { shop: 0.9, care: 0.3 } },
    photo:    { w: 9,  ses: 2.8, lk: 0.95, cm: 0.3, sh: 0.15, fl: 0.6, wtp: 50, buy: 0.2, bias: { photo: 0.9, kittens: 0.4, funny: 0.2 } },
    critic:   { w: 5,  ses: 2.0, lk: 0.2, cm: 0.6, sh: 0.05, fl: 0.15, wtp: 40, buy: 0.15, bias: { care: 0.4 } },
  };
  const PERSONA_AR = { lurker: "متفرج", casual: "عادي", rescuer: "منقذ/متطوع", adopter: "يدور تبني", shopper: "متسوق", photo: "محب تصوير", critic: "ناقد" };
  const FIRST = ["نورة", "عبدالله", "سارة", "فهد", "ريم", "خالد", "لمى", "تركي", "هيا", "ماجد", "جود", "سلطان", "دانة", "فيصل", "العنود", "بندر", "شهد", "نواف", "أمل", "راكان", "مها", "سعود", "رهف", "عمر", "غادة", "يزيد", "منيرة", "عبدالرحمن", "لينا", "مشاري", "جواهر", "طلال", "روان", "حمد", "أسيل", "ناصر", "وعد", "زياد", "بشاير", "مساعد", "ديما", "سامي", "هند", "وليد", "رغد", "مازن", "أروى", "باسل"];
  const LAT = ["noura", "abdullah", "sara", "fahad", "reem", "khalid", "lama", "turki", "haya", "majed", "joud", "sultan", "dana", "faisal", "anoud", "bandar", "shahad", "nawaf", "amal", "rakan", "maha", "saud", "rahaf", "omar", "ghada", "yazeed", "munira", "abdulrahman", "lina", "mishari", "jawaher", "talal", "rawan", "hamad", "aseel", "nasser", "waad", "ziyad", "bashayer", "musaed", "dima", "sami", "hind", "waleed", "raghad", "mazen", "arwa", "basel"];
  const INITIALS = "أبتثجحخدرزسشصطعغفقكلمنهوي";
  const COMMS = [["قطط الرياض", "riyadh_cats"], ["إنقاذ جدة", "jeddah_rescue"], ["تبني الشرقية", "east_adopt"], ["مفقودات الرياض", "riyadh_lost"], ["قطط مكة", "makkah_cats"], ["مصوري القطط", "cat_lens"], ["صغار القطط", "kitten_club"], ["تغذية الشوارع", "street_feeders"], ["عيادات وعناية", "vet_care"], ["سوق مستلزمات القطط", "cat_market"], ["قطط المدينة", "madinah_cats"], ["قطط أبها", "abha_cats"], ["قطط الطائف", "taif_cats"], ["تبني الرياض", "riyadh_adopt"], ["ضحك القطط", "funny_cats"], ["القطط الكبار", "senior_cats"], ["الخبر والدمام", "khobar_cats"], ["متطوعين النقل", "transport_vols"], ["قطط القصيم", "qassim_cats"], ["قطط تبوك", "tabuk_cats"]];
  const COMM_TOPIC = ["local", "rescue", "adopt", "lost", "local", "photo", "kittens", "rescue", "care", "shop", "local", "local", "local", "adopt", "funny", "care", "local", "rescue", "local", "local"];
  const TPL = {
    rescue: ["قطو مصاب عند {place} في {area}، أحد قريب؟ 🚑", "لقيت صغار بدون أم جنب {place} 😿 محتاجين أحد يستضيفهم", "قطة تعبانة ما تاكل من يومين في {area}، نحتاج نقل للعيادة", "قطو رجله مكسورة في موقف {place}، الله يجزاكم خير ساعدونا"],
    adopt: ["{cat} يدور بيت 🏡 عمره {age} ومطعّم", "تبني مجاني لـ {cat}، هادي ويحب الحضن", "عندي ثلاث صغار للتبني في {area} 🐾", "{cat} تعوّد على الرمل وجاهز لعيلة تهتم فيه"],
    lost: ["ضاعت {cat} في حي {area}، طوقها {color} 🙏", "مفقود من أمس: {cat}، آخر مرة عند {place}", "أحد شاف قطو رمادي عيونه خضر في {area}؟"],
    kittens: ["أول يوم يفتح عيونه 🥹", "الصغار اليوم يلعبون بالكرتون", "مين يقاوم هالوجه؟ 😍", "نوم الصغار بعد الرضعة"],
    funny: ["{cat} قرر إن اللابتوب سريره 😂", "ردة فعله على الخيارة 🥒😂", "وجهه لما سمع صوت علبة التونة 😹", "يطارد ظله من ساعة"],
    care: ["نصيحة: لا تعطون القطط حليب بقر 🥛❌", "موعد التطعيم الثاني اليوم 💉", "كيف تعرف إن قطوك عطشان؟ 👇", "تعقيم القطط يقلل الشوارد، اسألوا عيادتكم"],
    shop: ["وصل رمل جديد بريحة اللافندر ✨", "تجربتي مع خدّاشة الكرتون، تستاهل؟", "أفضل أكل رطب جربته لقطوي", "عرض على أقفاص النقل لين الخميس"],
    photo: ["ضوء المغرب على فرو {cat} ✨", "بورتريه اليوم 📸", "{cat} بالأبيض والأسود", "لقطة من شباك الصالة"],
    local: ["قطط حي {area} اليوم 🐾", "تغذية الشارع في {area} خلصت ✔️", "مين من {city} يبي يشارك بالتغذية؟", "قطو الحارة صار يسلّم علينا كل صباح"],
  };
  const PLACES = ["البقالة", "المسجد", "المدرسة", "الحديقة", "محطة البنزين", "المستشفى", "السوق", "الجامعة"];
  const CMT = {
    support: ["الله يحفظه 🧡", "يا قلبي 😿", "الله يجزاك خير", "تسلم يدك", "ماشاءالله تبارك الله"],
    question: ["كم عمره؟", "وين بالضبط؟", "مطعّم؟", "متى صار؟", "فيه رقم تواصل؟"],
    offer: ["أقدر أوصله العيادة", "عندي رمل زايد", "أقدر أستضيفه يومين", "شاركته في قروب الحي"],
    humor: ["😂😂😂", "هذا أنا الصبح", "كمية الثقة 😹", "القطط تحكم البيت رسمياً"],
    critic: ["الصورة مو واضحة", "ليش ما وديتوه عيادة؟", "المعلومات ناقصة", "مكرر شفته قبل"],
  };
  const DM_REPLY = ["هلا والله 🌷", "أبشر، وش تحتاج؟", "شكراً على التواصل 🐾", "تمام، أشوف وأرد عليك", "الله يعطيك العافية", "متى يناسبك؟"];

  // ---------- engine ----------
  const DEFAULT_ALGOS = {
    hybrid:    { label: "هجين (افتراضي)", recency: 1.0, engagement: 0.8, interest: 1.4, social: 1.0, community: 0.4, local: 0.3, explore: 0.3, fresh: 0.2 },
    chrono:    { label: "زمني", recency: 3.0, engagement: 0, interest: 0, social: 1.5, community: 0.2, local: 0, explore: 0.05, fresh: 0 },
    engagement:{ label: "الأكثر تفاعل", recency: 0.6, engagement: 2.5, interest: 0.4, social: 0.4, community: 0.2, local: 0.1, explore: 0.1, fresh: 0 },
    interest:  { label: "حسب الاهتمام", recency: 0.8, engagement: 0.3, interest: 2.8, social: 0.6, community: 0.3, local: 0.3, explore: 0.2, fresh: 0.1 },
    fairness:  { label: "فرصة للجدد", recency: 1.0, engagement: 0.4, interest: 1.2, social: 0.7, community: 0.3, local: 0.3, explore: 0.5, fresh: 1.6 },
  };
  const DEFAULT_CFG = () => ({
    seed: 20261208, users: 1000, creators: 100, communities: 20,
    start: Date.UTC(2026, 11, 8, 6, 0, 0) - 3 * HOUR,   // 06:00 Riyadh
    algo: "hybrid", weights: { ...DEFAULT_ALGOS.hybrid },
    commerce: { arms: [{ id: "A", mult: 1.0 }, { id: "B", mult: 1.3 }, { id: "C", mult: 0.8 }], socialProof: true },
    caps: { posts: 900, cases: 120, comments: 24, seen: 60, following: 250 },
  });

  class Sim {
    constructor(cfg = {}, from = null) {
      this.cfg = { ...DEFAULT_CFG(), ...cfg, commerce: { ...DEFAULT_CFG().commerce, ...(cfg.commerce || {}) }, caps: { ...DEFAULT_CFG().caps, ...(cfg.caps || {}) } };
      if (cfg.algo && !cfg.weights) this.cfg.weights = { ...DEFAULT_ALGOS[cfg.algo] };
      this.listeners = { notify: [], change: [] };
      if (from) Object.assign(this, from), (this.rng = makeRng(from.rngState)), (this.cfg = from.cfg);
      else this.init();
    }
    on(ev, fn) { this.listeners[ev].push(fn); return this; }
    emit(ev, x) { this.listeners[ev].forEach(f => f(x)); }

    // ---- world generation ----
    init() {
      this.cfg0 = JSON.parse(JSON.stringify(this.cfg));
      const c = this.cfg, rng = (this.rng = makeRng(c.seed)), R = () => rng.next();
      const pick = a => a[Math.floor(R() * a.length)];
      const CITIES = NS.CITIES, CATS = NS.CATNAMES;
      this.t = c.start; this.events = 0; this.heap = []; this.log = []; this.metrics = []; this.nid = 0;
      this.arms = {}; c.commerce.arms.forEach(a => (this.arms[a.id] = { exposed: 0, bought: 0, revenue: 0, mult: a.mult }));
      const W = (this.world = {
        v: 1, sim: true, users: [], posts: [], comments: {}, clips: [], stories: [], communities: [], products: [], rescue: [], adopt: [], lost: [],
        notifications: [], me: "me", following: [], liked: {}, saved: {}, reacted: {}, cart: [], orders: [], wallet: 500, tips: [], applications: [], sightings: [],
        metrics: { A: {}, B: {} }, approvals: {}, votes: { A: 0, B: 0 }, requests: [], dms: {}, chat: [],
      });
      const personaKeys = Object.keys(PERSONAS), pw = personaKeys.map(k => PERSONAS[k].w), pwSum = pw.reduce((a, b) => a + b, 0);
      const pickPersona = () => { let x = R() * pwSum; for (let i = 0; i < pw.length; i++) if ((x -= pw[i]) < 0) return personaKeys[i]; return "casual"; };
      for (let i = 0; i < c.users; i++) {
        const fi = Math.floor(R() * FIRST.length), city = CITIES[Math.floor(Math.pow(R(), 1.6) * CITIES.length)];
        const p = pickPersona(), P = PERSONAS[p];
        const interests = TOPICS.map(tp => clamp(0.15 + R() * 0.35 + (P.bias[tp] || 0) * (0.6 + R() * 0.4), 0, 1.5));
        W.users.push({
          id: "a" + i, name: `${FIRST[fi]} ${INITIALS[Math.floor(R() * INITIALS.length)]}.`, handle: `${LAT[fi]}_${(i * 7919 % 9000) + 100}_sim`,
          role: "member", p, city: city.name, area: pick(city.areas), hue: Math.floor(R() * 360), followers: 0, sim: true,
          i: interests.map(x => +x.toFixed(2)), ses: +(P.ses * (0.5 + R())).toFixed(2), chrono: Math.floor(R() * 6) - 2,
          lk: +(P.lk * (0.6 + R() * 0.8)).toFixed(2), cm: +(P.cm * (0.5 + R())).toFixed(2), sh: +(P.sh * (0.5 + R())).toFixed(2), fl: +(P.fl * (0.5 + R())).toFixed(2),
          conf: +R().toFixed(2), wtp: Math.round(P.wtp * Math.exp((R() + R() + R() - 1.5) * 0.7)), buy: +(P.buy * (0.5 + R())).toFixed(2), budget: 300 + Math.round(R() * 900),
          following: [], seen: [], aff: {}, cms: [], bio: "", q: 0, rate: 0.04, niche: null,
        });
      }
      // creators (and 12 merchants among them)
      const creatorIdx = new Set(); while (creatorIdx.size < Math.min(c.creators, c.users)) creatorIdx.add(Math.floor(R() * c.users));
      let m = 0;
      [...creatorIdx].sort((a, b) => a - b).forEach(i => {
        const u = W.users[i], merchant = m < 12 && R() < 0.2; if (merchant) m++;
        u.role = merchant ? "merchant" : "creator"; u.niche = merchant ? "shop" : TOPICS[Math.floor(R() * T)];
        u.q = +clamp(0.35 + R() * 0.5, 0.2, 0.95).toFixed(2); u.rate = +(merchant ? 1 + R() * 1.5 : 0.8 + R() * 3).toFixed(2);
        u.i[TOPICS.indexOf(u.niche)] = 1.3; u.ses = Math.max(u.ses, 3);
        if (merchant) u.name = pick(["متجر ", "بيت ", "ركن ", "عالم "]) + pick(["خرخشة", "المواء", "مخلب", "الوبر", "الذيل", "الشنب"]) + " " + (m);
      });
      W.users.forEach(u => { if (u.role === "member" && u.p === "rescuer" && R() < 0.5) u.role = "volunteer"; u.bio = u.role === "merchant" ? "متجر محاكى 🛍 مستلزمات قطط" : u.role === "creator" ? `صانع محتوى محاكى ✦ ${TOPIC_AR[u.niche]}` : `${PERSONA_AR[u.p]} · مستخدم محاكى`; });
      // initial follow graph: preferential + interest similarity (seeded, emergent from here on)
      const creators = W.users.filter(u => u.role === "creator" || u.role === "merchant");
      W.users.forEach(u => {
        const n = Math.floor(R() * 12 * (u.fl + 0.2));
        for (let k = 0; k < n; k++) {
          const cand = R() < 0.6 ? creators[Math.floor(R() * creators.length)] : W.users[Math.floor(R() * W.users.length)];
          if (cand === u || u.following.includes(cand.id)) continue;
          if (R() < 0.3 + 0.5 * this.match(u.i, this.topicVec(cand.niche || this.topTopic(cand.i)))) { u.following.push(cand.id); cand.followers++; }
        }
      });
      // communities (simulated Telegram communities)
      COMMS.slice(0, c.communities).forEach(([name, h], k) => {
        const topic = COMM_TOPIC[k] || "local", cityName = /الرياض/.test(name) ? "الرياض" : /جدة/.test(name) ? "جدة" : null;
        const members = W.users.filter(u => (cityName ? u.city === cityName : true) && R() < 0.12 + 0.25 * (u.i[TOPICS.indexOf(topic)] / 1.5)).map(u => u.id);
        members.forEach(id => W.users[+id.slice(1)].cms.push("c" + k));
        W.communities.push({ id: "c" + k, name, handle: h + "_sim", tg: true, emoji: ["🐈", "🚑", "🏡", "🔎", "🕋", "📸", "🍼", "🥣", "🩺", "🛍", "🌴", "⛰", "🌹", "🏡", "😹", "🧓", "🌊", "🚗", "🌾", "🏔"][k], topic: TOPIC_AR[topic], tpc: topic, members: members.length, memberIds: members.slice(0, 400), desc: `مجتمع Telegram محاكى (${TOPIC_AR[topic]}). مو مجتمع حقيقي.`, joined: false, rate: +(3 + R() * 9).toFixed(1), msgNo: 1000 + Math.floor(R() * 8000) });
      });
      // products
      const PRODUCTS = [["رمل قطط ممتاز ١٠ لتر", 45, "🪣"], ["أكل رطب ١٢ علبة", 60, "🥫"], ["بيت كرتون", 35, "📦"], ["قفص نقل آمن", 120, "🧳"], ["لعبة ريشة", 15, "🪶"], ["مشط إزالة الوبر", 25, "🪮"], ["طوق عاكس بالاسم", 30, "🏷"], ["خدّاشة كرتون", 40, "🧱"], ["نافورة ماء", 95, "⛲"], ["فيتامينات", 55, "💊"]];
      const merchants = W.users.filter(u => u.role === "merchant"); if (!merchants.length) merchants.push(creators[0]);
      PRODUCTS.forEach(([title, price, icon], k) => W.products.push({ id: "p" + k, title, price, icon, merchant: merchants[k % merchants.length].id, stock: 999, sold: 0, rating: (3.8 + R() * 1.2).toFixed(1), art: "simprod" + k }));
      // me (starts at zero)
      W.users.push({ id: "me", name: "أنت", handle: "you_sim", role: "member", city: "الرياض", area: "النرجس", hue: 160, followers: 0, sim: true, bio: "حسابك داخل المجتمع المحاكى", i: TOPICS.map(() => 0.5), following: [], created: false, followerIds: [], cms: [], seen: [], aff: {} });
      this.idx = new Map(W.users.map((u, k) => [u.id, k]));
      W.following = W.users.at(-1).following;
      // warm-up content so the world isn't empty: 18 simulated hours of history
      W.users.forEach((u, k) => { if (u.id !== "me") this.schedule(this.t + this.nextGap(u, R), "s", k); });
      W.users.forEach((u, k) => { if (u.role === "creator" || u.role === "merchant") this.schedule(this.t + (R() * DAY) / u.rate, "p", k); });
      W.communities.forEach((cm, k) => this.schedule(this.t + (R() * DAY) / cm.rate, "c", k));
      this.schedule(this.t + HOUR, "h", 0);
      this.rngState = rng.s;
      this.metricsBucket();
      this.run(18 * HOUR);
      this.log = [];   // history is part of the seed world; the user's log starts now
      this.base = { events: this.events, t: this.t };
    }

    // ---- small utils ----
    user(id) { return this.world.users[this.idx.get(id)]; }
    topicVec(tp) { return TOPICS.map(x => (x === tp ? 1 : 0)); }
    topTopic(v) { let b = 0; for (let k = 1; k < T; k++) if (v[k] > v[b]) b = k; return TOPICS[b]; }
    interest(u, tp) { const k = TI[tp] ?? 3; let n = 0; for (let j = 0; j < T; j++) n += u.i[j] * u.i[j]; return n ? u.i[k] / Math.sqrt(n) : 0; }
    match(a, b) { let s = 0, na = 0, nb = 0; for (let k = 0; k < T; k++) { s += a[k] * b[k]; na += a[k] * a[k]; nb += b[k] * b[k]; } return na && nb ? s / Math.sqrt(na * nb) : 0; }
    hourOf(t) { return new Date(t + 3 * HOUR).getUTCHours(); }
    circadian(h, shift = 0) { const x = (h - shift + 24) % 24; return x < 2 ? 0.7 : x < 7 ? 0.12 : x < 10 ? 0.5 : x < 13 ? 0.6 : x < 16 ? 0.8 : x < 20 ? 0.75 : 1.0; }
    nextGap(u, R) { // thinning over a circadian rate
      let t = 0; for (let k = 0; k < 50; k++) { t += -Math.log(1 - R()) * (DAY / (u.ses * 1.2)); if (R() < this.circadian(this.hourOf(this.t + t), u.chrono)) return t; } return t;
    }
    schedule(t, k, a, x) { const h = this.heap; h.push({ t, k, a, x, n: this.nid++ }); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.lt(h[i], h[p])) { [h[i], h[p]] = [h[p], h[i]]; i = p; } else break; } }
    lt(a, b) { return a.t < b.t || (a.t === b.t && a.n < b.n); }
    pop() { const h = this.heap, top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && this.lt(h[l], h[m])) m = l; if (r < h.length && this.lt(h[r], h[m])) m = r; if (m === i) break; [h[i], h[m]] = [h[m], h[i]]; i = m; } } return top; }

    // ---- run loop ----
    run(ms) { return this.runUntil(this.t + ms); }
    runUntil(until) {
      const R = () => this.rng.next();
      while (this.heap.length && this.heap[0].t <= until) {
        const e = this.pop(); this.t = e.t; this.events++;
        if (e.k === "s") { this.session(e.a, R); const u = this.world.users[e.a]; this.schedule(this.t + this.nextGap(u, R), "s", e.a); }
        else if (e.k === "p") { const u = this.world.users[e.a]; this.creatorPost(u, R); this.schedule(this.t + (-Math.log(1 - R()) * DAY) / u.rate, "p", e.a); }
        else if (e.k === "c") { const cm = this.world.communities[e.a]; this.communityPost(cm, R); this.schedule(this.t + (-Math.log(1 - R()) * DAY) / cm.rate, "c", e.a); }
        else if (e.k === "h") { this.hourly(); this.schedule(this.t + HOUR, "h", 0); }
        else if (e.k === "r") this.replyEvent(e, R);
      }
      this.t = until; this.rngState = this.rng.s;
      return this;
    }

    // ---- content ----
    fill(s, R) { const c = NS.CITIES[Math.floor(R() * NS.CITIES.length)]; return s.replace("{cat}", NS.CATNAMES[Math.floor(R() * NS.CATNAMES.length)]).replace("{area}", c.areas[Math.floor(R() * c.areas.length)]).replace("{city}", c.name).replace("{place}", PLACES[Math.floor(R() * PLACES.length)]).replace("{age}", ["٣ شهور", "٦ شهور", "سنة", "سنتين"][Math.floor(R() * 4)]).replace("{color}", ["أحمر", "أزرق", "أسود"][Math.floor(R() * 3)]); }
    newPost(u, topic, R, extra = {}) {
      const W = this.world, id = "sp" + this.nid++;
      const kind = topic === "rescue" ? "rescue" : topic === "adopt" ? "adopt" : topic === "lost" ? "lost" : "photo";
      const nMedia = 1 + Math.floor(R() * (u.role === "creator" ? 5 : 3));
      const post = { id, kind, by: u.id, at: this.t, text: this.fill(TPL[topic][Math.floor(R() * TPL[topic].length)], R), media: Array.from({ length: nMedia }, (_, k) => id + "m" + k), likes: 0, shares: 0, saves: 0, views: 0, ncm: 0, tp: topic, q: +clamp((u.q || 0.35) + (R() - 0.5) * 0.3, 0.05, 1).toFixed(2), ...extra };
      if (kind === "rescue") { const c = NS.CITIES.find(x => x.name === u.city) || NS.CITIES[0]; const r = { id: "r" + id, by: u.id, cat: "قط", city: c.name, area: u.area, km: +(0.3 + R() * 9).toFixed(1), status: "جديد", urgent: R() < 0.5, need: ["نقل للعيادة", "استضافة مؤقتة", "أكل وماء"][Math.floor(R() * 3)], goal: 300, raised: 0, volunteers: [] }; W.rescue.unshift(r); post.ref = r.id; post.media = [r.id + "a", r.id + "b", r.id + "c"].slice(0, nMedia); }
      if (kind === "adopt") { const a = { id: "a" + id, by: u.id, cat: NS.CATNAMES[Math.floor(R() * NS.CATNAMES.length)], age: ["٣ شهور", "سنة", "سنتين"][Math.floor(R() * 3)], gender: R() < 0.5 ? "ذكر" : "أنثى", city: u.city, vaccinated: R() < 0.7, neutered: R() < 0.5, temper: "لطيف", apps: 0 }; W.adopt.unshift(a); post.ref = a.id; post.media = ["a", "b", "c", "d"].slice(0, Math.max(2, nMedia)).map(k => a.id + k); }
      if (kind === "lost") { const l = { id: "l" + id, by: u.id, kind: "lost", cat: NS.CATNAMES[Math.floor(R() * NS.CATNAMES.length)], city: u.city, area: u.area, when: "اليوم", mark: "طوق", sightings: 0 }; W.lost.unshift(l); post.ref = l.id; post.media = [l.id + "a", l.id + "b"].slice(0, Math.min(2, nMedia)); }
      W.posts.unshift(post);
      return post;
    }
    creatorPost(u, R) {
      const W = this.world, roll = R();
      if (u.role === "merchant") { const p = W.products.filter(x => x.merchant === u.id)[0] || W.products[Math.floor(R() * W.products.length)]; this.newPost(u, "shop", R, { kind: "market", ref: p.id, media: [p.art, p.art + "b"], text: `وصل ${p.title} ✨ ${R() < 0.5 ? "كمية محدودة" : "توصيل لكل المدن"}` }); return; }
      const topic = roll < 0.7 ? u.niche : TOPICS[Math.floor(R() * T)];
      if (roll > 0.82) { // clip or slideshow
        const slide = R() < 0.4, id = "sc" + this.nid++;
        W.clips.unshift({ id, by: u.id, art: id + "a", frames: slide ? [0, 1, 2, 3].map(k => id + "f" + k) : null, anim: ["bounce", "sway", "zoom", "pan"][Math.floor(R() * 4)], text: this.fill(TPL[topic][Math.floor(R() * TPL[topic].length)], R), sound: `صوت أصلي · ${u.name}`, likes: 0, comments: 0, shares: 0, views: 0, dur: 7 + Math.floor(R() * 8), tp: topic, q: +clamp(u.q + (R() - 0.5) * 0.3, 0.05, 1).toFixed(2), at: this.t, sim: true });
        if (W.clips.length > 80) W.clips.length = 80;
        return;
      }
      const post = this.newPost(u, topic, R);
      if (R() < 0.15) { const st = W.stories.find(s => s.user === u.id); const fr = { art: post.media[0], text: post.text.slice(0, 24) }; if (st) { st.frames = [...st.frames, fr].slice(-4); st.seen = false; } else { W.stories.unshift({ user: u.id, frames: [fr], seen: false }); W.stories.length = Math.min(W.stories.length, 14); } }
    }
    communityPost(cm, R) {
      const W = this.world, ids = cm.memberIds; if (!ids.length) return;
      const u = this.user(ids[Math.floor(R() * ids.length)]); if (!u) return;
      const topic = R() < 0.65 ? cm.tpc : this.topTopic(u.i);
      cm.msgNo += 1 + Math.floor(R() * 4);
      const post = this.newPost(u, topic, R, { src: { community: cm.id, handle: cm.handle, title: cm.name, msg: cm.msgNo } });
      post.kind = post.kind === "photo" ? "tg" : post.kind; post.community = cm.id; post.q = +clamp(post.q - 0.08, 0.05, 1).toFixed(2);
      if (post.kind === "tg" && R() < 0.35) post.media = [];
    }

    // ---- ranking (configurable; deterministic, no rng consumed) ----
    candidates(u) {
      const W = this.world, from = this.t - 72 * HOUR, out = [];
      const fset = new Set(u.following);
      const seen = new Set(u.seen || []);
      for (let k = 0; k < W.posts.length && out.length < (u.id === "me" ? 450 : 220); k++) { const p = W.posts[k]; if (p.at < from) break; if (p.by === u.id || seen.has(p.id)) continue; out.push(p); }
      return { out, fset };
    }
    score(u, p, fset, w, salt, inv = 1, uh = 0) {
      const ageH = (this.t - p.at) / HOUR;
      const eng = Math.log1p(p.likes + 2 * (p.ncm || 0) + 3 * p.shares) / 6;
      const author = this.user(p.by) || {};
      const inComm = p.community ? (u.id === "me" ? !!(this.world.communities[+p.community.slice(1)] || {}).joined : u.cms.includes(p.community)) : false;
      return w.recency * Math.exp(-ageH / 18) + w.engagement * eng + w.interest * u.i[TI[p.tp] ?? 3] * inv + w.social * (fset.has(p.by) ? 1 : 0)
        + w.community * (inComm ? 1 : 0) + w.local * (author.city === u.city ? 1 : 0)
        + (w.explore ? w.explore * mix(uh ^ (p.hn ??= fnv(p.id)) ^ salt) : 0) + w.fresh * ((author.followers || 0) < 40 ? 1 : 0);
    }
    feedFor(id, n = 30, salt = 0) {
      const u = this.user(id), w = this.cfg.weights, { out, fset } = this.candidates(u);
      let n2 = 0; for (let j = 0; j < T; j++) n2 += u.i[j] * u.i[j];
      const inv = n2 ? 1 / Math.sqrt(n2) : 0, uh = (u.uh ??= fnv(u.id));
      return out.map(p => [this.score(u, p, fset, w, salt, inv, uh), p]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
    }
    suggestFor(id, n = 8) {
      const u = this.user(id), f = new Set(u.following);
      return this.world.users.filter(x => x.id !== id && !f.has(x.id) && x.id !== "me").map(x => [this.match(u.i, x.niche ? this.topicVec(x.niche) : x.i) + Math.log1p(x.followers) / 8 + (x.city === u.city ? 0.2 : 0), x]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
    }

    // ---- agent session: autonomous decisions ----
    session(ai, R) {
      const W = this.world, u = W.users[ai], P = PERSONAS[u.p], M = this.cur;
      M.ses++;
      const attention = 4 + Math.floor(R() * (8 + 14 * u.ses / 3));
      const feed = this.feedFor(u.id, attention, Math.floor(this.t / HOUR));
      const fset = new Set(u.following);
      for (const p of feed) {
        p.views++; M.views++;
        u.seen.push(p.id); if (u.seen.length > this.cfg.caps.seen) u.seen.splice(0, u.seen.length - this.cfg.caps.seen);
        const mine = p.by === "me";
        if (mine) M.myReach++;
        const m = this.interest(u, p.tp), proof = Math.log1p(p.likes) / 5 * u.conf, follows = fset.has(p.by) ? 1 : 0;
        const x = -2.2 + 2.6 * m + 2.0 * (p.q || 0.4) + 0.8 * proof + 0.7 * follows + (p.kind === "rescue" && u.p === "rescuer" ? 0.8 : 0) - (P.bias[p.tp] ? 0 : 0.2);
        const pLike = sig(x) * u.lk;
        const liked = R() < pLike;
        if (liked) { p.likes++; M.lk++; u.aff[p.by] = (u.aff[p.by] || 0) + 1; if (mine) this.notifyLike(p, u); }
        if (R() < sig(x - 0.6) * u.cm * (liked ? 1.4 : 0.6)) this.agentComment(u, p, m, R);
        if (R() < sig(x - 1.2) * u.sh * (p.kind === "rescue" || p.kind === "lost" ? 2.2 : 1)) { p.shares++; M.sh++; if (mine) this.notifyMe({ icon: "↗️", text: `${u.name} شارك منشورك`, kind: "share" }); }
        if (!follows && p.by !== u.id) {
          const a = u.aff[p.by] || 0, author = this.user(p.by);
          const pf = sig(-3.2 + 1.8 * m + 1.6 * (p.q || 0.4) + 0.9 * Math.min(a, 3) + 0.4 * Math.log1p(author.followers || 0) / 3) * u.fl;
          if (R() < pf && u.following.length < this.cfg.caps.following) this.follow(u, author);
        }
        if (p.kind === "adopt" && (u.p === "adopter" || m > 0.75) && R() < 0.06 + 0.25 * m * (u.p === "adopter" ? 1 : 0.3)) {
          const a = W.adopt.find(x => x.id === p.ref); if (a) { a.apps++; M.adopt++; if (mine) this.notifyMe({ icon: "🏡", text: `${u.name} قدّم طلب تبني على ${a.cat}`, kind: "adopt" }); }
        }
        if (p.kind === "market") this.consider(u, W.products.find(x => x.id === p.ref), R, p);
      }
      // clips: a few per session, ranked by interest + recency (hash tie-break)
      if (W.clips.length && R() < 0.5) {
        const cl = W.clips.slice(0, 30).map(c => [this.interest(u, c.tp) * 1.5 + Math.exp(-(this.t - (c.at || 0)) / (24 * HOUR)) + noise(u.id, c.id), c]).sort((a, b) => b[0] - a[0]).slice(0, 1 + Math.floor(R() * 3));
        for (const [, c] of cl) { c.views++; const x = -1.8 + 2.4 * this.interest(u, c.tp) + 2 * (c.q || 0.4); if (R() < sig(x) * u.lk) { c.likes++; M.lk++; if (c.by === "me") this.notifyMe({ icon: "🎬", text: `${u.name} أعجبه مقطعك`, kind: "like" }); } if (R() < sig(x - 1.5) * u.sh) c.shares++; if (R() < sig(x - 1) * u.cm * 0.5) c.comments++; }
      }
      // reciprocity: follow back people who followed them (incl. you)
      if (u.pendingFb && u.pendingFb.length) { for (const id of u.pendingFb.splice(0)) { const who = this.user(id); if (who && !u.following.includes(id) && R() < u.fl * (id === "me" ? 0.45 : 0.3)) this.follow(u, who); } }
      // occasional browsing of the shop
      if (R() < 0.08 + 0.3 * (u.i[6] / 1.5)) this.consider(u, W.products[Math.floor(R() * W.products.length)], R);
      // ordinary members sometimes post
      if (u.role !== "creator" && u.role !== "merchant" && R() < 0.02) this.newPost(u, this.topTopic(u.i), R);
    }
    priceFor(agentId, product) { const arms = this.cfg.commerce.arms, arm = arms[fnv(agentId + "|" + product.id) % arms.length]; return { arm: arm.id, price: Math.round(product.price * arm.mult) }; }
    consider(u, prod, R, post) {
      if (!prod) return;
      const { arm, price } = this.priceFor(u.id, prod), A = this.arms[arm] || (this.arms[arm] = { exposed: 0, bought: 0, revenue: 0 });
      A.exposed++;
      const proof = this.cfg.commerce.socialProof ? 0.12 * Math.log1p(prod.sold) / 3 * u.conf : 0;
      const value = u.wtp * (0.6 + 0.8 * (u.i[6] / 1.5)) * (1 + proof) * (0.75 + R() * 0.5);
      if (value >= price && u.budget >= price && R() < u.buy) {
        u.budget -= price; prod.sold++; A.bought++; A.revenue += price; this.cur.buy++; this.cur.rev += price;
        if (prod.merchant === "me") this.notifyMe({ icon: "🛍", text: `${u.name} اشترى ${prod.title} (وهمي)`, kind: "buy" });
      }
    }
    follow(u, who) { u.following.push(who.id); who.followers++; this.cur.fo++; if (who.id === "me") { who.followerIds.push(u.id); this.notifyMe({ icon: "👥", text: `${u.name} صار يتابعك`, kind: "follow", from: u.id }); } }
    agentComment(u, p, m, R) {
      const W = this.world, kind = u.p === "critic" && R() < 0.6 ? "critic" : p.kind === "rescue" && R() < 0.5 ? "offer" : p.tp === "funny" ? "humor" : R() < 0.3 ? "question" : "support";
      const list = (W.comments[p.id] ||= []);
      list.push({ id: "sc" + this.nid++, by: u.id, text: CMT[kind][Math.floor(R() * CMT[kind].length)], at: this.t, likes: 0 });
      if (list.length > this.cfg.caps.comments) list.shift();
      p.ncm = (p.ncm || 0) + 1; this.cur.cm++;
      if (p.by === "me") this.notifyMe({ icon: "💬", text: `${u.name} علّق: «${list.at(-1).text}»`, kind: "comment" });
    }
    notifyLike(p, u) { const n = p.likes; if ([1, 3, 10, 25, 50, 100, 250, 500].includes(n)) this.notifyMe({ icon: "🧡", text: n === 1 ? `${u.name} أعجبه منشورك` : `${u.name} و${String(n - 1).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d])} غيره أعجبهم منشورك`, kind: "like" }); }
    notifyMe(n) {
      const W = this.world; const full = { id: "sn" + this.nid++, at: this.t, read: false, sim: true, ...n };
      W.notifications.push(full); if (W.notifications.length > 80) W.notifications.splice(0, W.notifications.length - 80);
      this.emit("notify", full);
    }
    replyEvent(e, R) {
      const W = this.world, u = W.users[e.a];
      if (e.x.type === "dm") { (W.dms[u.id] ||= []).push({ me: false, t: DM_REPLY[Math.floor(R() * DM_REPLY.length)], at: this.t }); this.notifyMe({ icon: "✉️", text: `رسالة من ${u.name}`, kind: "dm" }); }
      if (e.x.type === "reply") { const p = W.posts.find(x => x.id === e.x.post); if (p) { (W.comments[p.id] ||= []).push({ id: "sc" + this.nid++, by: u.id, text: ["شكراً 🧡", "حياك الله", "أبشر", "صح كلامك", "😂"][Math.floor(R() * 5)], at: this.t, likes: 0 }); p.ncm = (p.ncm || 0) + 1; this.notifyMe({ icon: "💬", text: `${u.name} رد على تعليقك`, kind: "comment" }); } }
    }

    // ---- bookkeeping ----
    metricsBucket() { this.cur = { h: this.t, ses: 0, views: 0, lk: 0, cm: 0, sh: 0, fo: 0, po: 0, buy: 0, rev: 0, adopt: 0, myF: 0, myReach: 0, online: 0 }; this.metrics.push(this.cur); if (this.metrics.length > 24 * 30) this.metrics.shift(); }
    hourly() {
      const W = this.world, c = this.cfg.caps, me = this.user("me");
      this.cur.myF = me.followers; this.cur.po = W.posts.filter(p => p.at >= this.cur.h).length;
      this.metricsBucket();
      if (W.posts.length > c.posts) { const keep = W.posts.slice(0, c.posts), mine = W.posts.slice(c.posts).filter(p => p.by === "me"); W.posts.slice(c.posts).forEach(p => { if (p.by !== "me") delete W.comments[p.id]; }); W.posts = keep.concat(mine); }
      for (const k of ["rescue", "adopt", "lost"]) if (W[k].length > c.cases) { const ref = new Set(W.posts.map(p => p.ref)); W[k] = W[k].filter((x, i) => i < c.cases || ref.has(x.id)); }
    }
    stats() {
      const last = this.metrics.slice(-25, -1), sum = k => last.reduce((a, m) => a + (m[k] || 0), 0), me = this.user("me");
      const hour = this.metrics.at(-1);
      return { t: this.t, events: this.events, day: Math.floor((this.t - this.cfg.start) / DAY) + 1, users: this.world.users.length - 1, posts: this.world.posts.length, last24: { sessions: sum("ses"), views: sum("views"), likes: sum("lk"), comments: sum("cm"), shares: sum("sh"), follows: sum("fo"), purchases: sum("buy"), revenue: sum("rev"), adoptRequests: sum("adopt") }, thisHour: hour, me: { followers: me.followers, following: me.following.length, posts: this.world.posts.filter(p => p.by === "me").length, reach24: sum("myReach") }, arms: this.arms };
    }
    hash() {
      const W = this.world;
      let h = fnv(this.events + "|" + this.t + "|" + this.rng.s);
      for (const u of W.users) h = fnv(h + ":" + u.followers + "," + (u.following ? u.following.length : 0));
      for (const p of W.posts) h = fnv(h + ":" + p.id + "," + p.likes + "," + (p.ncm || 0) + "," + p.shares);
      for (const c of W.clips) h = fnv(h + ":" + c.id + "," + c.likes + "," + c.views);
      return h.toString(36);
    }

    // ---- the human user (logged for replay) ----
    act(type, x = {}) {
      this.log.push({ e: this.events, t: this.t, type, x: JSON.parse(JSON.stringify(x)) });
      return this.applyAct(type, x);
    }
    applyAct(type, x) {
      const W = this.world, me = this.user("me"), R = () => this.rng.next();
      switch (type) {
        case "account": Object.assign(me, { name: x.name || me.name, handle: x.handle || me.handle, city: x.city || me.city, created: true, bio: x.bio || me.bio }); if (x.interests) me.i = TOPICS.map(t => (x.interests.includes(t) ? 1.2 : 0.2)); break;
        case "like": { const post = W.posts.find(q => q.id === x.id), p = post || W.clips.find(q => q.id === x.id); if (!p) break; if (!post) { const c = p; if (x.on) me.i = me.i.map((v, k) => +clamp(v + 0.05 * (TOPICS[k] === c.tp ? 1 : 0), 0.05, 1.5).toFixed(3)); break; } if (x.on) { p.likes++; const pv = this.topicVec(p.tp || "kittens"); me.i = me.i.map((v, k) => +clamp(v + 0.08 * pv[k] - 0.01, 0.05, 1.5).toFixed(3)); } else p.likes = Math.max(0, p.likes - 1); break; }
        case "follow": { const who = this.user(x.id); if (!who) break; const i = me.following.indexOf(x.id); if (x.on && i < 0) { me.following.push(x.id); who.followers++; (who.pendingFb ||= []).push("me"); } if (!x.on && i >= 0) { me.following.splice(i, 1); who.followers = Math.max(0, who.followers - 1); } break; }
        case "comment": { const p = W.posts.find(q => q.id === x.id); if (!p) break; p.ncm = (p.ncm || 0) + 1; const au = this.user(p.by); if (au && au.id !== "me" && R() < clamp(au.cm * 1.6 + (au.role === "creator" ? 0.3 : 0), 0, 0.9)) this.schedule(this.t + (5 + R() * 90) * MIN, "r", this.idx.get(au.id), { type: "reply", post: p.id }); break; }
        case "dm": { const u = this.user(x.to); if (!u || u.id === "me") break; const fm = u.following.includes("me") ? 0.35 : 0; if (R() < 0.3 + fm + (u.role === "merchant" ? 0.3 : 0)) this.schedule(this.t + (2 + R() * 120) * MIN, "r", this.idx.get(u.id), { type: "dm" }); break; }
        case "clip": { W.clips.unshift({ ...x.clip, tp: x.clip.tp || "kittens", q: 0.5, at: this.t }); break; }
        case "hide": { const i = W.posts.findIndex(q => q.id === x.id); if (i >= 0) W.posts.splice(i, 1); break; }
        case "post": { const tp = x.tp || ({ rescue: "rescue", adopt: "adopt", lost: "lost", found: "lost", market: "shop" }[x.post?.kind]) || "kittens"; const media = Math.max(0, Math.min(5, x.media ?? x.post?.media?.length ?? 1)); const len = (x.text ?? x.post?.text ?? "").length;
          const q = clamp(0.25 + 0.06 * media + (len >= 25 && len <= 240 ? 0.12 : 0) + (/[\u{1F300}-\u{1FAFF}]/u.test(x.text ?? x.post?.text ?? "") ? 0.04 : 0) + (["rescue", "adopt", "lost"].includes(tp) ? 0.08 : 0) + (noise("me", x.text ?? x.post?.text, this.events) - 0.5) * 0.16, 0.05, 0.95);
          const p = { kind: "photo", media: [], community: null, ref: null, ...(x.post || {}), id: x.post?.id || "my" + this.nid++, by: x.post?.by || "me", at: this.t, text: x.text ?? x.post?.text ?? "", likes: 0, shares: 0, saves: 0, views: 0, ncm: 0, tp, q: +q.toFixed(2) };
          if (x.entity && x.entKind) W[x.entKind].unshift(JSON.parse(JSON.stringify(x.entity)));
          W.posts.unshift(p); return p; }
        case "join": { const c = W.communities.find(q => q.id === x.id); if (c) { c.joined = !!x.on; c.members += x.on ? 1 : -1; } break; }
        case "buy": { const prod = W.products.find(q => q.id === x.id); if (prod) prod.sold += x.qty || 1; break; }
        case "share": { const p = W.posts.find(q => q.id === x.id); if (p) p.shares++; break; }
        case "algo": this.cfg.algo = x.algo; this.cfg.weights = { ...(x.weights || DEFAULT_ALGOS[x.algo]) }; break;
        case "arms": this.cfg.commerce.arms = x.arms; x.arms.forEach(a => (this.arms[a.id] ||= { exposed: 0, bought: 0, revenue: 0, mult: a.mult }, this.arms[a.id].mult = a.mult)); break;
      }
      return null;
    }

    // ---- persistence / replay ----
    serialize() { return { cfg: this.cfg, cfg0: this.cfg0, world: this.world, t: this.t, events: this.events, heap: this.heap, log: this.log, metrics: this.metrics, nid: this.nid, arms: this.arms, rngState: this.rng.s, base: this.base, idxList: null }; }
    static restore(o) { const s = new Sim(o.cfg, { ...o }); s.idx = new Map(s.world.users.map((u, k) => [u.id, k])); s.world.following = s.user("me").following; s.listeners = { notify: [], change: [] }; s.cur = s.metrics.at(-1); return s; }
    // Rebuild from seed and re-apply the user's actions at the same event index → must reproduce the same hash
    static replay(o, untilT = o.t) {
      const s = new Sim(JSON.parse(JSON.stringify(o.cfg0)));
      for (const a of o.log) { if (a.t > s.t) s.runUntil(a.t); s.applyAct(a.type, a.x); s.log.push(a); }
      if (untilT > s.t) s.runUntil(untilT);
      return s;
    }
  }

  // ---- headless experiments (reproducible) ----
  function experiment({ base = {}, arms, days = 3, seeds = [1, 2, 3], myPlan = null }) {
    const res = {};
    for (const [name, override] of Object.entries(arms)) {
      res[name] = seeds.map(seed => {
        const { myPlan: _p, ...ov } = override, w = ov.algo ? { ...DEFAULT_ALGOS[ov.algo] } : base.weights;
        const s = new Sim({ ...base, ...ov, seed, ...(w ? { weights: w } : {}) });
        const plan = override.myPlan || myPlan;
        if (plan) s.act("account", { name: "تجربة", interests: plan.interests || ["kittens", "rescue"] });
        for (let h = 0; h < days * 24; h++) {
          if (plan && h % Math.max(1, Math.round(24 / plan.perDay)) === 0) s.act("post", { text: plan.text || "قطو الحارة اليوم 🐾 مين يعرفه؟", tp: plan.tp || "kittens", media: plan.media ?? 2 });
          s.run(HOUR);
        }
        const st = s.stats();
        return { seed, myFollowers: st.me.followers, myReach: s.metrics.reduce((a, m) => a + m.myReach, 0), likes: st.last24.likes, purchases: Object.fromEntries(Object.entries(s.arms).map(([k, v]) => [k, { exposed: v.exposed, bought: v.bought, revenue: v.revenue, conv: v.exposed ? +(v.bought / v.exposed).toFixed(4) : 0 }])), hash: s.hash() };
      });
    }
    return { kind: "najda-sim-experiment", simulated: true, note: "نتائج نموذج سلوكي محاكى، مو بيانات مستخدمين حقيقيين", days, seeds, arms: Object.keys(arms), res };
  }

  NS.Sim = Sim;
  NS.simLib = { TOPICS, TOPIC_AR, PERSONAS, PERSONA_AR, DEFAULT_ALGOS, DEFAULT_CFG, experiment, HOUR, DAY, MIN };
})(typeof window !== "undefined" ? window : globalThis);
