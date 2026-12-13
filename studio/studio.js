// Najda App Studio shell: device frames, A/B compare, feature toggles, versions, live simulation, approvals.
// Isolation: no network APIs anywhere (CSP connect-src 'none'); state lives in this browser's localStorage only.
(() => {
  const NS = window.NajdaStudio;
  const esc = NS.esc;
  const KEY = "najda-studio:v1", SNAPS = "najda-studio:snapshots:v1";
  const $ = (s, r = document) => r.querySelector(s);

  // ---- Experimental features (toggle per side A/B) ----
  const FEATURES = [
    ["hub", "نجدة هب", "شاشة اكتشف: تبني ومفقودات ومجتمعات وبحث وعرض سريع (نفس كود الموقع)"],
    ["stories", "القصص", "دوائر القصص أعلى الرئيسية مع عارض بملء الشاشة"],
    ["clips", "المقاطع", "مقاطع عمودية بملء الشاشة مع تمرير عمودي"],
    ["autoplay", "تشغيل تلقائي للمقاطع", "المقطع يشتغل أول ما يظهر"],
    ["communities", "المجتمعات", "مجتمعات بالاستكشاف والنشر داخلها"],
    ["marketplace", "السوق", "منتجات التجار، سلة، دفع وهمي"],
    ["doubleTapLike", "ضغطتين = إعجاب", "ضغطتين على الصورة أو المقطع"],
    ["reactions", "تفاعلات متعددة", "ضغطة طويلة على الإعجاب: 🧡😿🙏💪😂"],
    ["urgencyBanner", "شريط الإنقاذ العاجل", "أقرب حالة عاجلة أعلى الرئيسية"],
    ["nearbyFirst", "الإنقاذ والمفقود أولاً", "ترتيب الرئيسية حسب الأولوية بدل الوقت"],
    ["suggestions", "اقتراحات المتابعة", "بطاقات أشخاص داخل الرئيسية"],
    ["fundraise", "صندوق الحالة", "تبرع وهمي وشريط تقدّم لكل حالة"],
    ["tips", "دعم صنّاع المحتوى", "هدية وهمية لصانع المحتوى"],
    ["charityCut", "نسبة للإنقاذ من السوق", "١٠٪ من كل منتج لصندوق الإنقاذ"],
    ["smartMatch", "مطابقة المفقودات الذكية", "يقترح تطابق بين مفقود ومعثور عليه"],
    ["quickReplies", "ردود سريعة", "أزرار تعليق جاهزة"],
    ["viewCounts", "عدد المشاهدات", "إظهار المشاهدات تحت كل منشور"],
    ["compactCards", "بطاقات مضغوطة", "منشورات أصغر لعرض أكثر"],
    ["liveSim", "المحاكاة الحية", "تنبيهات ونشاط اصطناعي تلقائي"],
  ];
  const VARIANTS = { sand: "رمل (فاتح دافئ)", night: "ليل الواحة (داكن)", palm: "نخلة (بطاقات عريضة)" };
  const base = { hub: 1, stories: 1, clips: 1, autoplay: 1, communities: 1, marketplace: 1, doubleTapLike: 1, reactions: 0, urgencyBanner: 0, nearbyFirst: 0, suggestions: 1, fundraise: 0, tips: 0, charityCut: 0, smartMatch: 0, quickReplies: 0, viewCounts: 0, compactCards: 0, liveSim: 1 };
  const defaultConfigs = () => ({
    A: { variant: "sand", toggles: { ...base } },
    B: { variant: "palm", toggles: { ...base, reactions: 1, urgencyBanner: 1, nearbyFirst: 1, fundraise: 1, tips: 1, smartMatch: 1, quickReplies: 1, charityCut: 1 } },
  });

  // ---- Device registry: web frames now; real simulators plug in later (see studio/README.md) ----
  const DEVICES = [
    { id: "iphone", label: "آيفون", kind: "web-frame", w: 390, h: 844 },
    { id: "android", label: "أندرويد", kind: "web-frame", w: 384, h: 832 },
    { id: "tg", label: "Telegram Mini App", kind: "web-frame", w: 390, h: 820 },
    { id: "ios-sim", label: "محاكي iOS حقيقي", kind: "simulator-stream", enabled: false, note: "لاحقاً: بث Simulator من macOS runner سحابي" },
    { id: "android-emu", label: "محاكي Android حقيقي", kind: "simulator-stream", enabled: false, note: "لاحقاً: Emulator سحابي (AVD) مع بث الشاشة" },
  ];
  NS.DEVICES = DEVICES;

  // ---- Store ----
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const saved = load();
  const store = {
    state: saved?.state?.v === 1 ? saved.state : NS.buildSeed(),
    configs: saved?.configs || defaultConfigs(),
    persona: saved?.persona || "me",
    ui: { device: "iphone", compare: false, full: false, panel: null, simSpeed: 9, ...(saved?.ui || {}) },
    apps: [], timers: [],
    config(side) { return this.configs[side] || this.configs.A; },
    save() { try { localStorage.setItem(KEY, JSON.stringify({ state: this.labState || this.state, configs: this.configs, persona: this.persona, ui: { ...this.ui, panel: null } })); } catch (e) { console.warn("studio save", e); } },
    commit({ light = false } = {}) { this.save(); this.apps.forEach(a => (light ? a.syncLight() : a.render(true))); refreshPanel(true); },
    track(side, ev) { const m = (this.state.metrics[side] ||= {}); m[ev] = (m[ev] || 0) + 1; this.save(); if (this.ui.panel === "compare") refreshPanel(true); },
    notify(n, sim = false) { const full = { id: "n" + Date.now() + Math.random(), at: Date.now(), read: false, ...n }; this.state.notifications.push(full); if (this.state.notifications.length > 60) this.state.notifications.shift(); this.apps.forEach(a => a.push({ ...full, force: !sim })); },
    later(fn, ms) { const t = setTimeout(() => { this.timers = this.timers.filter(x => x !== t); fn(); }, ms); this.timers.push(t); },
    setPersona(id) { this.persona = id; },
    emitNav(app) { chrome(app); },
    emitChrome(app) { chrome(app); NS.themeColor?.(); },
  };
  NS.store = store;

  // ---- Frames ----
  const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  function frameHTML(dev, side, label) {
    const status = `<div class="status"><b data-clock>${clock()}</b><span>📶 5G 🔋</span></div>`;
    if (dev.id === "iphone") return `<div class="device dev-iphone" data-side="${side}" style="--w:${dev.w}px;--h:${dev.h}px"><div class="bezel">${status}<div class="island"></div><div class="appwrap"><div class="appmount"></div></div><div class="homebar" data-chrome="home" title="الرئيسية"></div></div></div>`;
    if (dev.id === "android") return `<div class="device dev-android" data-side="${side}" style="--w:${dev.w}px;--h:${dev.h}px"><div class="bezel">${status}<div class="punch"></div><div class="appwrap"><div class="appmount"></div></div><div class="andnav"><button data-chrome="recent" aria-label="التطبيقات">▢</button><button data-chrome="home" aria-label="الرئيسية">○</button><button data-chrome="back" aria-label="رجوع">◁</button></div></div></div>`;
    return `<div class="device dev-tg" data-side="${side}" style="--w:${dev.w}px;--h:${dev.h}px"><div class="bezel">${status}<div class="tghead"><button data-chrome="tgback" class="tgb">✕ إغلاق</button><div class="tgt"><b>نجدة</b><small>تطبيق مصغّر · محاكاة</small></div><button data-chrome="tgmenu" class="tgb">⋯</button></div><div class="appwrap"><div class="appmount"></div></div><button class="mainbtn" data-chrome="main" hidden></button></div></div>`;
  }
  function chrome(app) {
    const dev = app.el.closest(".device"); if (!dev) return;
    if (dev.classList.contains("dev-tg")) {
      const back = $('[data-chrome="tgback"]', dev), main = $('[data-chrome="main"]', dev);
      const sub = app.stack.length > 1 || app.overlay;
      back.textContent = sub ? "→ رجوع" : "✕ إغلاق";
      main.hidden = !app.main; if (app.main) main.textContent = app.main.label;
      dev.classList.toggle("has-main", !!app.main);
    }
    dev.classList.toggle("dark-chrome", app.el.classList.contains("dark-screen") || app.cfg.variant === "night");
  }
  function onChrome(e) {
    const b = e.target.closest("[data-chrome]"); if (!b) return;
    const dev = b.closest(".device"), app = store.apps.find(a => dev.contains(a.el)); if (!app) return;
    const c = b.dataset.chrome;
    if (c === "back") { if (!app.back()) app.toast("هذي أول شاشة", "◁"); }
    if (c === "home") app.setTab("home");
    if (c === "recent") app.toast("التطبيقات الأخيرة (محاكاة)", "▢");
    if (c === "tgback") { if (!app.back()) { app.toast("بالتطبيق الحقيقي هنا يتسكّر الـ Mini App ويرجع للمحادثة", "✈️"); } }
    if (c === "tgmenu") app.toast("قائمة البوت: إعادة تحميل · الإعدادات (محاكاة)", "⋯");
    if (c === "main") app.runMain();
  }

  function mount() {
    const stage = $("#stage");
    store.apps.forEach(a => a.io?.disconnect());
    store.apps = [];
    const dev = DEVICES.find(d => d.id === store.ui.device) || DEVICES[0];
    const sides = store.ui.compare ? ["A", "B"] : ["A"];
    stage.className = `stage${store.ui.compare ? " compare" : ""}`;
    stage.innerHTML = sides.map(side => `<div class="slot" data-slot="${side}">${store.ui.compare ? `<div class="slotlbl"><b>${side}</b> ${esc(VARIANTS[store.configs[side].variant])}<button class="vote" data-vote="${side}">👍 أفضّل ${side}</button></div>` : ""}<div class="scaler">${frameHTML(dev, side)}</div></div>`).join("");
    sides.forEach(side => {
      const el = $(`.device[data-side="${side}"] .appmount`, stage);
      store.apps.push(new NS.App({ el, side, frame: dev.id, store }));
    });
    fit();
    document.body.classList.toggle("full", !!store.ui.full);
    syncBar();
  }
  function fit() {
    const stage = $("#stage"); if (!stage) return;
    if (store.ui.full) { stage.querySelectorAll(".scaler").forEach(s => (s.style.cssText = "")); return; }
    document.body.style.setProperty("--top", $(".topbar").offsetHeight + "px");
    const slots = [...stage.querySelectorAll(".slot")];
    const narrow = innerWidth < 760;
    const availW = narrow ? Math.min(innerWidth - 16, 520) : (stage.clientWidth - 24 * slots.length) / slots.length;
    const availH = (innerHeight - $(".topbar").offsetHeight - 24 - (store.ui.compare ? 34 : 0));
    slots.forEach(slot => {
      const d = slot.querySelector(".device"), sc = slot.querySelector(".scaler");
      const w = d.offsetWidth, h = d.offsetHeight;
      const k = Math.min(1, availW / w, Math.max(0.45, availH / h));
      sc.style.width = w * k + "px"; sc.style.height = h * k + "px";
      d.style.transform = `scale(${k})`;
    });
  }
  addEventListener("resize", () => { clearTimeout(fit.t); fit.t = setTimeout(fit, 80); });

  // ---- Top bar ----
  function syncBar() {
    document.querySelectorAll("[data-dev]").forEach(b => b.classList.toggle("on", !store.ui.compare && b.dataset.dev === store.ui.device || (b.dataset.dev === "ab" && store.ui.compare)));
    document.querySelectorAll("[data-panel]").forEach(b => b.classList.toggle("on", b.dataset.panel === store.ui.panel));
    const devSel = $("#abdev"); if (devSel) devSel.value = store.ui.device;
    $("#abdev").hidden = !store.ui.compare;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-dev],[data-panel],[data-vote],#fullbtn,#exitfull,#panelclose,#phonebtn,#chatfab");
    if (e.target.closest("[data-chrome]")) return onChrome(e);
    if (!b) return;
    if (b.dataset.dev) { if (b.dataset.dev === "ab") store.ui.compare = !store.ui.compare; else { store.ui.device = b.dataset.dev; store.ui.compare = false; } store.save(); mount(); }
    if (b.dataset.panel) { store.ui.panel = store.ui.panel === b.dataset.panel ? null : b.dataset.panel; refreshPanel(); syncBar(); }
    if (b.dataset.vote) { store.state.votes[b.dataset.vote]++; store.save(); b.textContent = `✔ صوّت لـ ${b.dataset.vote}`; refreshPanel(true); }
    if (b.id === "fullbtn") { store.ui.full = true; store.ui.phoneStudio = false; store.ui.compare = false; store.save(); mount(); }
    if (b.id === "exitfull") { store.ui.full = false; store.ui.phoneStudio = !!NS.realPhone; store.save(); mount(); if (NS.realPhone) flash("رجعت للاستوديو. اضغط ⛶ ترجع للتطبيق"); }
    if (b.id === "chatfab") { store.ui.panel = store.ui.panel === "chat" ? null : "chat"; refreshPanel(); syncBar(); if (store.ui.panel) setTimeout(() => document.querySelector("#chatin")?.focus({ preventScroll: true }), 60); }
    if (b.id === "phonebtn") { store.ui.panel = store.ui.panel === "phone" ? null : "phone"; refreshPanel(); syncBar(); }
    if (b.id === "panelclose") { store.ui.panel = null; refreshPanel(); syncBar(); }
  });
  $("#abdev")?.addEventListener("change", e => { store.ui.device = e.target.value; store.save(); mount(); });

  // ---- Side panel ----
  let editSide = "A";
  function refreshPanel(soft) {
    const p = $("#panel"); const kind = store.ui.panel;
    p.hidden = !kind; document.body.classList.toggle("panel-open", !!kind); p.classList.toggle("chat-mode", kind === "chat");
    if (!kind) return;
    if (soft && p.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const body = $("#panelbody"), top = body.scrollTop;
    body.innerHTML = PANELS[kind]();
    body.scrollTop = top;
    $("#paneltitle").textContent = { features: "⚙️ الميزات والتصاميم", compare: "🆚 مقارنة A/B", approve: "✅ الاعتماد", chat: "💬 مساعد التصميم", phone: "📲 جرّبه على جوالك", versions: "💾 النسخ التجريبية", sim: "🎭 المحاكاة", devices: "🔌 الأجهزة" }[kind] || PANELS[kind].title || "";
  }
  const sideSeg = () => `<div class="seg big"><button class="${editSide === "A" ? "on" : ""}" data-pact="side" data-v="A">إعدادات A</button><button class="${editSide === "B" ? "on" : ""}" data-pact="side" data-v="B">إعدادات B</button></div>${store.ui.compare ? "" : `<p class="hint">الجهاز الواحد يعرض A. شغّل «مقارنة A/B» تشوف الاثنين جنب بعض.</p>`}`;
  const PANELS = {
    features() {
      const c = store.configs[editSide];
      return `${sideSeg()}<h5>التصميم</h5><div class="vlist">${Object.entries(VARIANTS).map(([k, l]) => `<button class="vopt v-${k} ${c.variant === k ? "on" : ""}" data-pact="variant" data-v="${k}"><i></i>${esc(l)}</button>`).join("")}</div>
        <h5>الميزات التجريبية</h5>${FEATURES.map(([k, l, d]) => `<label class="tog"><input type="checkbox" data-pact="toggle" data-v="${k}" ${c.toggles[k] ? "checked" : ""}><span class="sw"></span><div><b>${esc(l)}</b><small>${esc(d)}</small></div>${store.configs.A.toggles[k] !== store.configs.B.toggles[k] ? '<em title="مختلف بين A و B">A≠B</em>' : ""}</label>`).join("")}
        <div class="row2"><button class="btn ghost" data-pact="copy">انسخ ${editSide} ← ${editSide === "A" ? "B" : "A"}</button><button class="btn ghost" data-pact="defaults">الافتراضي</button></div>`;
    },
    compare() {
      const m = store.state.metrics, keys = [...new Set([...Object.keys(m.A || {}), ...Object.keys(m.B || {})])];
      const L = { like: "إعجاب", comment: "تعليق", share: "مشاركة", shareOpen: "فتح المشاركة", save: "حفظ", follow: "متابعة", swipe: "تمرير صور", clipView: "مشاهدة مقطع", storyOpen: "فتح قصة", storyFrame: "إطار قصة", storyReply: "رد قصة", reaction: "تفاعل", join: "انضمام مجتمع", post: "نشر", adoptApply: "طلب تبني", volunteer: "تطوع", donate: "تبرع وهمي", tip: "دعم وهمي", addCart: "إضافة للسلة", checkout: "شراء وهمي", sighting: "بلاغ مشاهدة", report: "إبلاغ" };
      const diff = FEATURES.filter(([k]) => store.configs.A.toggles[k] !== store.configs.B.toggles[k]);
      const v = store.state.votes;
      return `<p class="hint">جرّب نفس المهمة على A وعلى B. نعدّ كل تفاعل لكل جانب هنا (محلياً فقط).</p>
        <div class="vs"><div><b>A</b>${esc(VARIANTS[store.configs.A.variant])}</div><div><b>B</b>${esc(VARIANTS[store.configs.B.variant])}</div></div>
        <h5>الفروقات بين A و B</h5>${diff.length ? `<ul class="diff">${diff.map(([k, l]) => `<li>${esc(l)}: A ${store.configs.A.toggles[k] ? "✅" : "—"} · B ${store.configs.B.toggles[k] ? "✅" : "—"}</li>`).join("")}</ul>` : '<p class="hint">نفس الميزات. الفرق بالتصميم بس.</p>'}
        <h5>التفاعل</h5><table class="mt"><tr><th></th><th>A</th><th>B</th></tr>${keys.map(k => `<tr><td>${esc(L[k] || k)}</td><td>${m.A?.[k] || 0}</td><td>${m.B?.[k] || 0}</td></tr>`).join("") || '<tr><td colspan="3">لسا ما فيه تفاعل</td></tr>'}</table>
        <h5>تفضيلك</h5><div class="vs"><div><b>${v.A}</b>صوت لـ A</div><div><b>${v.B}</b>صوت لـ B</div></div>
        <div class="row2">${store.ui.compare ? "" : '<button class="btn pri" data-dev="ab">افتح المقارنة جنب بعض</button>'}<button class="btn ghost" data-pact="resetMetrics">صفّر العدّاد</button></div>`;
    },
    approve() {
      const ap = store.state.approvals;
      const items = [...Object.entries(VARIANTS).map(([k, l]) => ["variant:" + k, "تصميم " + l]), ...FEATURES.filter(f => f[0] !== "liveSim").map(([k, l]) => ["feature:" + k, l])];
      const st = k => ap[k]?.s;
      const n = { yes: items.filter(([k]) => st(k) === "yes").length, no: items.filter(([k]) => st(k) === "no").length };
      return `<p class="hint">قرارك هنا يصير «تذكرة» للتطوير: المعتمد بس ينبني في نجدة الحقيقية، وبعد كلمتك.</p><div class="vs"><div><b>${n.yes}</b>معتمد</div><div><b>${n.no}</b>مرفوض</div><div><b>${items.length - n.yes - n.no}</b>بانتظارك</div></div>
        ${items.map(([k, l]) => `<div class="aprow ${st(k) || ""}"><b>${esc(l)}</b><div class="abtn"><button data-pact="ap" data-k="${k}" data-v="yes" class="${st(k) === "yes" ? "on" : ""}">✅</button><button data-pact="ap" data-k="${k}" data-v="later" class="${st(k) === "later" ? "on" : ""}">⏳</button><button data-pact="ap" data-k="${k}" data-v="no" class="${st(k) === "no" ? "on" : ""}">❌</button></div><input data-pact="apnote" data-k="${k}" placeholder="ملاحظة…" value="${esc(ap[k]?.note || "")}"></div>`).join("")}
        <h5>📝 طلبات التصميم من المساعد</h5>${(store.state.requests || []).length ? `<ul class="diff">${store.state.requests.map(r => `<li>[${esc(r.side)}] ${esc(r.text)}</li>`).join("")}</ul>` : '<p class="hint">اللي ما يقدر المساعد يسويه مباشرة ينحفظ هنا كطلب للمطوّر.</p>'}
        <div class="row2"><button class="btn pri" data-pact="exportApprovals">⬇️ تنزيل تقرير الاعتماد</button></div>`;
    },
    versions() {
      const snaps = loadSnaps();
      return `<form class="snapform" data-pform="snap"><input name="name" placeholder="اسم النسخة (مثلاً: B مع السوق)" required maxlength="60"><button class="btn pri">💾 احفظ النسخة الحالية</button></form>
        <p class="hint">النسخة = التصاميم + الميزات + كل البيانات التجريبية + قراراتك. محفوظة بجهازك بس.</p>
        <div class="snaps">${snaps.length ? snaps.map(s => `<div class="snap"><div><b>${esc(s.name)}</b><small>${new Date(s.at).toLocaleString("ar-SA")} · A: ${esc(s.configs.A.variant)} · B: ${esc(s.configs.B.variant)}</small></div><div class="abtn"><button data-pact="restore" data-id="${s.id}" title="استرجاع">↩️</button><button data-pact="exportSnap" data-id="${s.id}" title="تنزيل JSON">⬇️</button><button data-pact="delSnap" data-id="${s.id}" title="حذف">🗑</button></div></div>`).join("") : '<p class="hint">ما فيه نسخ محفوظة.</p>'}</div>
        <h5>نقل بين الأجهزة</h5><div class="row2"><button class="btn ghost" data-pact="exportNow">⬇️ صدّر الحالية JSON</button><label class="btn ghost file">⬆️ استورد JSON<input type="file" accept="application/json,.json" data-pact="import" hidden></label></div>
        <h5>بداية جديدة</h5><button class="btn danger" data-pact="reset">↺ صفّر الاستوديو للبيانات الأصلية</button>`;
    },
    sim() {
      const s = store.state;
      return `<p class="hint">كل المستخدمين والتجار والمتطوعين هنا اصطناعيين. ما فيه اتصال بالإنتاج ولا Telegram ولا دفع.</p>
        <h5>جرّب كـ</h5><div class="vlist">${[["me", "👤 مستخدم عادي"], ["u1", "✦ صانع محتوى"], ["u2", "🦺 متطوع"], ["m0", "🛍 تاجر"]].map(([id, l]) => `<button class="vopt ${store.persona === id ? "on" : ""}" data-pact="persona" data-v="${id}">${l}</button>`).join("")}</div>
        <h5>أحداث فورية</h5><div class="evgrid">${[["rescue", "🚑 بلاغ إنقاذ قريب"], ["comment", "💬 تعليقات متتالية"], ["follower", "👥 متابع جديد"], ["order", "🛍 طلب جديد للتاجر"], ["adopt", "🏡 تحديث طلب تبني"], ["found", "📍 أحد لقى قطة مفقودة"], ["viral", "🔥 منشورك انتشر"]].map(([k, l]) => `<button class="btn ghost" data-pact="event" data-v="${k}">${l}</button>`).join("")}</div>
        <h5>سرعة المحاكاة الحية</h5><label class="range"><input type="range" min="3" max="30" value="${store.ui.simSpeed}" data-pact="speed"><span>حدث كل ${store.ui.simSpeed} ثانية</span></label>
        <h5>المحتوى الاصطناعي</h5><ul class="diff"><li>${s.users.length} مستخدم (${s.users.filter(u => u.role === "creator").length} صانع، ${s.users.filter(u => u.role === "volunteer").length} متطوع، ${s.users.filter(u => u.role === "merchant").length} تاجر)</li><li>${s.posts.length} منشور · ${s.clips.length} مقطع · ${s.stories.length} قصص</li><li>${s.rescue.length} حالة إنقاذ · ${s.adopt.length} تبني · ${s.lost.length} مفقود/معثور</li><li>${s.products.length} منتج · ${s.orders.length} طلب وهمي · رصيد ${s.wallet} ر.س وهمي</li></ul>`;
    },
    phone() {
      const url = new URL("./?full=1", location.href).href;
      return `<p>افتح هذا الرابط من جوالك، ويفتح لك التطبيق التجريبي بملء الشاشة تلقائياً وبشكل نظام جوالك (آيفون أو أندرويد):</p>
        <p class="urlbox" dir="ltr">${esc(url)}</p>
        <h5>عشان يصير مثل التطبيق الحقيقي</h5>
        <ul class="diff"><li><b>آيفون (Safari):</b> زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية». يطلع لك أيقونة «نجدة تجربة» ويفتح بدون شريط المتصفح.</li><li><b>أندرويد (Chrome):</b> ⋮ ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>زر الرجوع بالجوال يرجعك داخل التطبيق، والاهتزاز يشتغل مع الإعجاب والمتابعة (أندرويد).</li><li>زر 🧪 الصغير يفتح لك أدوات الاستوديو (الميزات، A/B، النسخ).</li></ul>
        <p class="hint">كل شي يبقى بجوالك بس، وبيانات اصطناعية. النسخ اللي تحفظها في الماك ما تنتقل للجوال إلا بالتصدير والاستيراد (💾).</p>`;
    },
    devices() {
      return `${NS.deviceLab ? `<section class="dl">${NS.deviceLab.html()}</section><hr class="dl-hr">` : ""}<p class="hint">الإطارات الحالية تشغّل نفس كود الاستوديو داخل المتصفح. المحاكيات الحقيقية تنضاف لاحقاً بنفس الواجهة (شوف studio/README.md).</p>${DEVICES.map(d => `<div class="snap ${d.enabled === false ? "off" : ""}"><div><b>${esc(d.label)}</b><small>${d.kind === "web-frame" ? `إطار ويب · ${d.w}×${d.h}` : esc(d.note)}</small></div>${d.enabled === false ? '<em>لاحقاً</em>' : `<button class="btn sm ${store.ui.device === d.id && !store.ui.compare ? "pri" : "ghost"}" data-dev="${d.id}">افتح</button>`}</div>`).join("")}
        <h5>روابط سريعة للجوال</h5><ul class="diff"><li><a href="?device=iphone&full=1">التطبيق بملء الشاشة</a></li><li><a href="?device=tg">Telegram Mini App</a></li><li><a href="?device=android&ab=1">مقارنة A/B على أندرويد</a></li><li><a href="tg/index.html">📡 تجربة منشورات Telegram المضمّنة</a></li></ul>`;
    },
  };
  function onPanel(e) {
    const t = e.target.closest("[data-pact]"); if (!t) return;
    const a = t.dataset.pact, v = t.dataset.v;
    if (e.type === "click" && /toggle|import|speed|apnote/.test(a)) return;
    if (a.startsWith("dl")) { // Device Lab (devicelab.js): offline import of real-device runs
      if (e.type === "change" && a === "dlswap") return;
      if (e.type === "click" && a === "dlside") return;
      const r = NS.deviceLab?.act(a, t); if (r) Promise.resolve(r).then(() => refreshPanel()); return;
    }
    const c = store.configs[editSide];
    switch (a) {
      case "side": editSide = v; break;
      case "variant": c.variant = v; break;
      case "toggle": c.toggles[v] = t.checked ? 1 : 0; break;
      case "copy": store.configs[editSide === "A" ? "B" : "A"] = JSON.parse(JSON.stringify(c)); break;
      case "defaults": store.configs[editSide] = defaultConfigs()[editSide]; break;
      case "resetMetrics": store.state.metrics = { A: {}, B: {} }; store.state.votes = { A: 0, B: 0 }; break;
      case "ap": { const ap = (store.state.approvals[t.dataset.k] ||= {}); ap.s = ap.s === v ? null : v; ap.at = Date.now(); break; }
      case "apnote": (store.state.approvals[t.dataset.k] ||= {}).note = t.value.slice(0, 300); store.save(); return;
      case "exportApprovals": return download(`najda-studio-approvals-${stamp()}.json`, { kind: "najda-studio-approvals", at: new Date().toISOString(), configs: store.configs, approvals: store.state.approvals, requests: store.state.requests || [], votes: store.state.votes, metrics: store.state.metrics });
      case "restore": { const s = loadSnaps().find(x => x.id === t.dataset.id); if (s && confirm(`ترجع لنسخة «${s.name}»؟ الحالية تنمسح إذا ما حفظتها.`)) apply(s); return; }
      case "exportSnap": { const s = loadSnaps().find(x => x.id === t.dataset.id); if (s) download(`najda-studio-${slug(s.name)}.json`, s); return; }
      case "delSnap": { if (!confirm("تحذف النسخة من هذا الجهاز؟")) return; saveSnaps(loadSnaps().filter(x => x.id !== t.dataset.id)); break; }
      case "exportNow": return download(`najda-studio-${stamp()}.json`, snapshot("تصدير " + stamp()));
      case "import": { const f = t.files?.[0]; if (!f) return; f.text().then(txt => { try { const s = JSON.parse(txt); validate(s); s.id = "s" + Date.now(); s.name = (s.name || "مستوردة") + " (مستوردة)"; saveSnaps([s, ...loadSnaps()]); apply(s); } catch (err) { alert("الملف مو نسخة استوديو صالحة: " + err.message); } }); return; }
      case "reset": if (!confirm("تصفير كامل للبيانات والإعدادات؟ (النسخ المحفوظة تبقى)")) return; NS.sandbox?.stop(true); store.timers.forEach(clearTimeout); store.state = NS.buildSeed(); store.configs = defaultConfigs(); store.persona = "me"; store.save(); mount(); break;
      case "persona": store.persona = v; break;
      case "event": simEvent(v, true); break;
      case "speed": store.ui.simSpeed = +t.value; store.save(); t.nextElementSibling.textContent = `حدث كل ${t.value} ثانية`; restartSim(); return;
      default: return;
    }
    store.save(); store.apps.forEach(x => x.render(true)); refreshPanel(); syncBar();
  }
  $("#panel").addEventListener("click", onPanel);
  $("#panel").addEventListener("change", onPanel);
  $("#panel").addEventListener("input", e => { if (e.target.dataset.pact === "apnote" || e.target.dataset.pact === "speed") onPanel(e); });
  $("#panel").addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.dataset.pform === "snap") { const name = new FormData(e.target).get("name"); saveSnaps([snapshot(String(name)), ...loadSnaps()].slice(0, 40)); refreshPanel(); flash("انحفظت النسخة 💾"); }
  });

  // ---- Versions ----
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const slug = s => String(s).replace(/[^\w؀-ۿ-]+/g, "-").slice(0, 40) || "version";
  function loadSnaps() { try { return JSON.parse(localStorage.getItem(SNAPS)) || []; } catch { return []; } }
  function saveSnaps(list) { try { localStorage.setItem(SNAPS, JSON.stringify(list)); } catch { alert("مساحة التخزين امتلت. احذف نسخ قديمة أو صدّرها."); } }
  function snapshot(name) { return { kind: "najda-studio-version", schema: 1, id: "s" + Date.now(), name, at: Date.now(), configs: JSON.parse(JSON.stringify(store.configs)), persona: store.persona, state: JSON.parse(JSON.stringify(store.labState || store.state)) }; }
  function validate(s) {
    if (s?.kind !== "najda-studio-version" || s.schema !== 1) throw new Error("نوع الملف غير معروف");
    if (!s.state || !Array.isArray(s.state.users) || !Array.isArray(s.state.posts) || !s.configs?.A || !s.configs?.B) throw new Error("البيانات ناقصة");
    if (!VARIANTS[s.configs.A.variant] || !VARIANTS[s.configs.B.variant]) throw new Error("تصميم غير معروف");
  }
  function apply(s) { NS.sandbox?.stop(true); store.timers.forEach(clearTimeout); store.state = JSON.parse(JSON.stringify(s.state)); store.configs = JSON.parse(JSON.stringify(s.configs)); store.persona = s.persona || "me"; store.save(); mount(); refreshPanel(); flash(`رجعت لنسخة «${s.name}» ↩️`); }
  function download(name, obj) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  function flash(t) { const f = $("#flash"); f.textContent = t; f.classList.add("on"); clearTimeout(flash.t); flash.t = setTimeout(() => f.classList.remove("on"), 2200); }

  // ---- Live simulation (synthetic only) ----
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function simEvent(kind, manual = false) {
    if (store.sandbox) return; // the Live Social Sandbox runs its own agents
    const s = store.state, others = s.users.filter(u => u.id !== "me"), u = pick(others);
    const mine = s.posts.filter(p => p.by === "me");
    switch (kind) {
      case "like": { const p = pick(mine.length ? mine : s.posts); p.likes++; store.notify({ icon: "🧡", text: `${u.name} أعجبه منشورك` }, !manual); break; }
      case "comment": { const p = pick(mine.length ? mine : s.posts.slice(0, 5)); for (let i = 0; i < (manual ? 3 : 1); i++) (s.comments[p.id] ||= []).push({ id: "sim" + Date.now() + i, by: pick(others).id, text: pick(NS.COMMENTS), at: Date.now(), likes: 0 }); store.notify({ icon: "💬", text: `${u.name} علّق: «${pick(NS.COMMENTS)}»` }, !manual); break; }
      case "follower": { const me = s.users.find(x => x.id === "me"); me.followers++; store.notify({ icon: "👥", text: `${u.name} صار يتابعك` }, !manual); break; }
      case "rescue": {
        const city = NS.CITIES[0], id = "rs" + Date.now(), cat = pick(NS.CATNAMES);
        s.rescue.unshift({ id, by: u.id, cat, city: city.name, area: pick(city.areas), km: +(0.3 + Math.random() * 3).toFixed(1), status: "جديد", urgent: true, need: pick(["نقل للعيادة", "استضافة مؤقتة", "أكل وماء"]), goal: 300, raised: 0, volunteers: [] });
        s.posts.unshift({ id: "po_" + id, kind: "rescue", ref: id, by: u.id, at: Date.now(), text: "بلاغ جديد: قطة تحتاج مساعدة قريب منك 🚑", media: [id + "a", id + "b"], likes: 0, shares: 0, saves: 0, views: 0 });
        store.notify({ icon: "🚑", text: `بلاغ إنقاذ جديد على بعد ${s.rescue[0].km} كم` }, !manual); break;
      }
      case "order": { const p = pick(s.products); p.sold++; store.notify({ icon: "🛍", text: `طلب جديد على «${p.title}» (وهمي)` }, !manual); break; }
      case "adopt": { const ap = s.applications[0]; if (ap && ap.step < 3) { ap.step++; ap.status = ["مستلم", "قيد المراجعة", "مقابلة", "مقبول 🎉"][ap.step]; store.notify({ icon: "🏡", text: `طلب التبني: ${ap.status}` }, !manual); } else { const a = pick(s.adopt); a.apps++; store.notify({ icon: "🏡", text: `طلب تبني جديد على ${a.cat}` }, !manual); } break; }
      case "found": { const l = pick(s.lost.filter(x => x.kind === "lost")); if (l) { l.sightings++; store.notify({ icon: "📍", text: `أحد شاف ${l.cat} في ${l.area}!` }, !manual); } break; }
      case "viral": { const p = pick(mine.length ? mine : s.posts); p.likes += 250; p.views += 4000; store.notify({ icon: "🔥", text: "منشورك ينتشر: +٢٥٠ إعجاب" }, !manual); break; }
    }
    store.commit();
  }
  let simT;
  function restartSim() {
    clearInterval(simT);
    simT = setInterval(() => {
      if (document.hidden) return;
      if (!store.apps.some(a => a.on("liveSim"))) return;
      if (document.querySelector(".hs-sv")) return; // a story viewer is open: a simulated event would re-render the screen and close it
      if (store.apps.some(a => a.overlay || a.el.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) return; // don't disrupt typing/sheets
      simEvent(pick(["like", "like", "comment", "follower", "rescue", "order", "found", "adopt"]));
    }, store.ui.simSpeed * 1000);
  }
  setInterval(() => document.querySelectorAll("[data-clock]").forEach(c => (c.textContent = clock())), 30000);

  // ---- Real-phone niceties ----
  // Hardware/gesture back goes back inside the prototype instead of leaving the page.
  NS.onGo = () => { if (store.ui.full) history.pushState({ studio: 1 }, ""); };
  addEventListener("popstate", () => { const a = store.apps[0]; if (store.ui.full && a) a.back(); });
  function themeColor() {
    const a = store.apps[0], m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    m.content = !store.ui.full ? "#0b1512" : a?.el.classList.contains("dark-screen") ? "#000000" : ({ sand: "#fffdf8", night: "#0b1512", palm: "#fff6e8" }[a?.cfg.variant] || "#fffdf8");
  }
  NS.themeColor = themeColor;
  let deferredInstall = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; installHint(false); });
  function installHint(standalone) {
    const box = $("#install");
    if (standalone || !NS.realPhone || !store.ui.full || localStorage.getItem("najda-studio:install-dismissed")) { box.hidden = true; return; }
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!ios && !deferredInstall) { box.hidden = true; return; }
    box.innerHTML = `<b>📲 خلّها مثل التطبيق</b><span>${ios ? "اضغط زر المشاركة ⬆️ تحت، ثم «إضافة إلى الشاشة الرئيسية»" : "ثبّتها على شاشتك وتفتح بدون المتصفح"}</span>${ios ? "" : '<button data-install="go">ثبّت</button>'}<button data-install="no" aria-label="إغلاق">✕</button>`;
    box.hidden = false;
  }
  $("#install").addEventListener("click", async e => {
    const b = e.target.closest("[data-install]"); if (!b) return;
    if (b.dataset.install === "go" && deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice.catch(() => {}); deferredInstall = null; }
    localStorage.setItem("najda-studio:install-dismissed", "1"); $("#install").hidden = true;
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("../sw.js", { scope: "../" }).catch(() => {});

  // ---- Boot ----
  const q = new URLSearchParams(location.search);
  if (q.get("device") && DEVICES.some(d => d.id === q.get("device") && d.enabled !== false)) store.ui.device = q.get("device");
  if (q.has("ab")) store.ui.compare = q.get("ab") !== "0";
  if (q.has("full")) store.ui.full = q.get("full") !== "0";
  // Real phone: open straight into the app, full screen, matching the phone's own OS.
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const phone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, innerWidth) < 600;
  NS.realPhone = phone || standalone;
  if (NS.realPhone) {
    if (!q.has("device")) store.ui.device = /Android/i.test(navigator.userAgent) ? "android" : "iphone";
    if (standalone || (!q.has("full") && !store.ui.phoneStudio)) store.ui.full = true;
    store.ui.compare = store.ui.full ? false : store.ui.compare;
  }
  document.body.classList.toggle("real-phone", NS.realPhone);
  document.body.classList.toggle("standalone", standalone);
  mount();
  installHint(standalone);
  refreshPanel();
  restartSim();
  NS.debug = NS.studio = { store, simEvent, mount, snapshot, validate, FEATURES, VARIANTS, PANELS, refreshPanel, syncBar, loadSnaps, saveSnaps, flash, defaultConfigs };
  NS.onStudioReady?.();
  (NS.readyHooks || []).forEach(f => f());
})();
