// Live Social Sandbox: Studio integration (clock, persistence, onboarding, lab panel, user mode).
// All numbers shown here come from the agent model in sim.js. They are simulated, not real-world evidence.
(() => {
  const NS = (window.NajdaStudio = window.NajdaStudio || {});
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const fmt = n => ar(n >= 1e4 ? Math.round(n / 1e3) + "K" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : Math.round(n));
  const L = () => NS.simLib;
  const SPEEDS = [[0, "⏸"], [1, "١×"], [60, "٦٠×"], [600, "٦٠٠×"], [3600, "٣٦٠٠×"]];
  const DB = "najda-sandbox", OS = "kv", FLAG = "najda-sandbox:on";
  const SIM_BADGE = `<p class="simwarn">🧪 كل الأرقام هنا <b>نتيجة نموذج محاكاة</b> لـ١٠٠٠ مستخدم افتراضي. مو بيانات ناس حقيقيين ولا دليل واقعي.</p>`;

  // ---------- IndexedDB (local only, no network) ----------
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(OS); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function dbGet(k) { const d = await idb(); return new Promise(ok => { const r = d.transaction(OS).objectStore(OS).get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); }
  async function dbPut(k, v) { const d = await idb(); return new Promise(ok => { const tx = d.transaction(OS, "readwrite"); tx.objectStore(OS).put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); }); }
  async function dbDel(k) { const d = await idb(); return new Promise(ok => { const tx = d.transaction(OS, "readwrite"); tx.objectStore(OS).delete(k); tx.oncomplete = () => ok(true); }); }

  const SB = (NS.sandbox = {
    sim: null, speed: 60, timer: null, lastSave: 0, lastPush: 0, busy: false, exp: null,
    get store() { return NS.store; },
    async start({ fresh = false, seed } = {}) {
      const st = this.store;
      if (this.sim) return;
      SB.flash("⏳ نجهّز ١٠٠٠ مستخدم افتراضي…");
      await new Promise(r => setTimeout(r, 30));
      let saved = fresh ? null : await dbGet("world").catch(() => null);
      try { this.sim = saved ? NS.Sim.restore(saved) : new NS.Sim(seed ? { seed } : {}); }
      catch (e) { console.warn("sandbox restore", e); this.sim = new NS.Sim(seed ? { seed } : {}); }
      this.speed = saved?.speed ?? this.speed;
      this.sim.on("notify", n => this.onNotify(n));
      st.labState = st.labState || st.state;
      st.state = this.sim.world; st.sandbox = this.sim; st.persona = "me";
      NS.now = () => this.sim.t;
      localStorage.setItem(FLAG, "1");
      document.body.classList.add("sandbox");
      this.tick(); NS.studio.mount(); NS.studio.refreshPanel(); this.save(true);
      SB.flash(saved ? "رجعت للمجتمع المحاكى ✅" : "المجتمع المحاكى شغّال 🌐");
    },
    stop(silent) {
      const st = this.store; if (!this.sim) return;
      this.save(true); clearInterval(this.timer); this.timer = null;
      st.state = st.labState; st.labState = null; st.sandbox = null; this.sim = null; NS.now = null;
      localStorage.removeItem(FLAG); document.body.classList.remove("sandbox", "usermode");
      if (!silent) { NS.studio.mount(); NS.studio.refreshPanel(); SB.flash("رجعت لعالم الاستوديو الثابت"); }
    },
    async reset(seed) {
      const on = !!this.sim; if (on) this.stop(true);
      await dbDel("world"); if (on || seed) await this.start({ fresh: true, seed });
    },
    save(force) {
      if (!this.sim) return; const now = Date.now();
      if (!force && now - this.lastSave < 20000) return; this.lastSave = now;
      dbPut("world", { ...this.sim.serialize(), speed: this.speed }).catch(e => console.warn("sandbox save", e));
    },
    setSpeed(x) { this.speed = x; this.tick(); NS.studio.refreshPanel(true); this.save(true); },
    tick() {
      clearInterval(this.timer);
      this.timer = setInterval(() => {
        if (!this.sim || document.hidden || this.busy || !this.speed) return;
        const t0 = performance.now();
        this.sim.run(1000 * this.speed);
        this.ms = Math.round(performance.now() - t0);
        this.refreshLive(); this.save();
      }, 1000);
    },
    fastForward(ms) {
      if (!this.sim || this.busy) return;
      this.busy = true; SB.flash("⏩ نقدّم الوقت…");
      const end = this.sim.t + ms, step = () => {
        const until = Math.min(end, this.sim.t + 2 * L().HOUR); this.sim.runUntil(until);
        NS.studio.refreshPanel(true);
        if (this.sim.t < end) return setTimeout(step, 0);
        this.busy = false; this.save(true); this.refreshLive(true); SB.flash("⏩ خلصنا");
      };
      step();
    },
    onNotify(n) {
      // the agent engine already stored it in world.notifications; show at most one banner per 2.5 s
      const now = Date.now(); if (now - this.lastPush < 2500) return; this.lastPush = now;
      this.store.apps.forEach(a => a.push({ ...n, force: true }));
    },
    refreshLive(force) {
      const st = this.store;
      st.apps.forEach(a => {
        const r = a.route?.name, typing = a.el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
        if (typing || a.overlay) return;
        if (force || ["notifications", "inbox", "post", "profile", "community"].includes(r)) a.render(true);
        else a.syncLight();
        const bell = a.el.querySelector('[data-to="notifications"]'), unread = this.sim.world.notifications.filter(x => !x.read).length;
        if (bell) { let d = bell.querySelector(".dot"); if (unread && !d) { d = document.createElement("i"); d.className = "dot"; bell.appendChild(d); } if (d) { d.textContent = ar(unread); d.hidden = !unread; } }
      });
      if (st.ui.panel === "sandbox") NS.studio.refreshPanel(true);
    },
    flash(t) { NS.studio?.flash ? NS.studio.flash(t) : console.log(t); },
  });

  // ---------- in-app screens (rendered by App) ----------
  NS.sandboxOnboard = app => {
    const L2 = L(), cities = NS.CITIES.map(c => `<option>${esc(c.name)}</option>`).join("");
    return { html: `<div class="hdr"><b class="logo">نجدة<small>🐾</small></b></div><div class="scr"><form class="form onboard">
      <h3>أنشئ حسابك 🐾</h3><p class="mut">تبدأ من <b>صفر متابع</b>. اللي يتابعك أو يتفاعل معك هم مستخدمين افتراضيين يقررون بنفسهم حسب اهتماماتهم ونموذج سلوكهم.</p>
      <label>الاسم<input name="name" required maxlength="30" placeholder="مثلاً: أبو فهد"></label>
      <label>اسم المستخدم<input name="handle" maxlength="24" placeholder="abu_fahad (اختياري، أي حروف)" dir="auto" autocomplete="off" autocapitalize="off"></label>
      <label>المدينة<select name="city">${cities}</select></label>
      <fieldset class="chips"><legend>وش يهمك؟</legend>${L2.TOPICS.map((t, k) => `<label class="chip"><input type="checkbox" name="i" value="${t}" ${k < 2 ? "checked" : ""}> ${esc(L2.TOPIC_AR[t])}</label>`).join("")}</fieldset>
      <button type="button" class="btn pri block" data-act="sbaccount">ابدأ</button>
      <small class="mut">🧪 مجتمع محاكى بالكامل: لا حسابات حقيقية ولا Telegram حقيقي ولا إنترنت.</small></form></div>` };
  };
  // accept anything the owner types (Arabic, spaces, @…) and turn it into a handle instead of rejecting it
  const cleanHandle = (h, name) => {
    const x = String(h || "").trim().replace(/^@+/, "").replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_.]/gu, "").toLowerCase().slice(0, 24);
    return x || String(name || "").trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_.]/gu, "").slice(0, 24) || "you";
  };
  NS.sandboxCreate = (app, form) => {
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    SB.sim.act("account", { name: String(fd.get("name")).trim(), handle: cleanHandle(fd.get("handle"), fd.get("name")), city: fd.get("city"), interests: fd.getAll("i") });
    SB.save(true); app.feedCache = null; app.render(); app.toast("انشأ حسابك. عندك ٠ متابع، خلنا نشوف 👀", "🐾");
  };
  NS.sandboxMyStats = app => {
    const s = SB.sim.stats(), mine = SB.sim.world.posts.filter(p => p.by === "me"), likes = mine.reduce((a, p) => a + p.likes, 0), views = mine.reduce((a, p) => a + p.views, 0);
    return `<div class="dash"><h4>📈 نموك في المجتمع المحاكى</h4><div class="kpis"><div><b>${fmt(s.me.followers)}</b>متابع</div><div><b>${fmt(views)}</b>وصول</div><div><b>${fmt(likes)}</b>إعجاب</div></div>${spark(SB.sim.metrics.map(m => m.myF))}<small class="mut">🧪 نتيجة محاكاة، مو دليل واقعي</small></div>`;
  };

  function spark(vals, w = 260, h = 46) {
    const v = vals.filter(x => x != null).slice(-96); if (v.length < 2) return "";
    const max = Math.max(1, ...v), pts = v.map((y, i) => `${(i / (v.length - 1)) * w},${h - (y / max) * (h - 4) - 2}`).join(" ");
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
  }

  // ---------- lab panel ----------
  function clock(t) { const d = new Date(t + 3 * 3600000); return `${ar(String(d.getUTCHours()).padStart(2, "0"))}:${ar(String(d.getUTCMinutes()).padStart(2, "0"))}`; }
  function panel() {
    const sim = SB.sim;
    if (!sim) return `${SIM_BADGE}<p>مجتمع حي فيه <b>١٠٠٠ مستخدم افتراضي</b> بشخصيات واهتمامات وعادات مختلفة، <b>١٠٠ صانع محتوى</b>، و<b>٢٠ مجتمع Telegram محاكى</b>. كل واحد يقرر بنفسه: يتفاعل، يتابع، يتجاهل، يشارك، أو يشتري. ما فيه نتائج مكتوبة مسبقاً.</p>
      <button class="btn pri block" data-sb="start">🌐 شغّل المجتمع الحي</button>
      <label class="range">البذرة (seed) لتجربة قابلة للتكرار<input type="number" data-sb-seed value="20261208"></label>
      <button class="btn ghost block" data-sb="startSeed">ابدأ عالم جديد بهالبذرة</button>`;
    const s = sim.stats(), d = s.last24, w = sim.cfg.weights, A = L().DEFAULT_ALGOS;
    const arms = Object.entries(sim.arms).map(([k, v]) => `<tr><td>${k}</td><td>×${(sim.cfg.commerce.arms.find(a => a.id === k)?.mult ?? v.mult)}</td><td>${fmt(v.exposed)}</td><td>${fmt(v.bought)}</td><td>${v.exposed ? ar((100 * v.bought / v.exposed).toFixed(1)) + "٪" : "—"}</td><td>${fmt(v.revenue)}</td><td>${v.exposed ? ar((v.revenue / v.exposed).toFixed(1)) : "—"}</td></tr>`).join("");
    const exp = SB.exp;
    return `${SIM_BADGE}
      <div class="sbclock"><b>اليوم ${ar(s.day)} · ${clock(s.t)}</b><span>${ar(s.events.toLocaleString("en"))} حدث${SB.ms != null ? ` · ${ar(SB.ms)}ms/ثانية` : ""}</span></div>
      <div class="seg">${SPEEDS.map(([x, l]) => `<button class="${SB.speed === x ? "on" : ""}" data-sb="speed" data-v="${x}">${l}</button>`).join("")}</div>
      <div class="row2"><button class="btn ghost" data-sb="ff" data-v="3600000">⏩ +ساعة</button><button class="btn ghost" data-sb="ff" data-v="86400000">⏩ +يوم</button><button class="btn pri" data-sb="usermode">📱 وضع المستخدم</button></div>
      <h5>آخر ٢٤ ساعة محاكاة</h5>
      <div class="kpis small"><div><b>${fmt(d.sessions)}</b>جلسة</div><div><b>${fmt(d.views)}</b>مشاهدة</div><div><b>${fmt(d.likes)}</b>إعجاب</div><div><b>${fmt(d.comments)}</b>تعليق</div><div><b>${fmt(d.shares)}</b>مشاركة</div><div><b>${fmt(d.follows)}</b>متابعة</div><div><b>${fmt(d.adoptRequests)}</b>طلب تبني</div><div><b>${fmt(d.purchases)}</b>شراء</div></div>
      <h5>حسابك</h5>${sim.user("me").created ? `<div class="kpis small"><div><b>${fmt(s.me.followers)}</b>متابع</div><div><b>${fmt(s.me.following)}</b>تتابع</div><div><b>${fmt(s.me.posts)}</b>منشور</div><div><b>${fmt(s.me.reach24)}</b>وصول ٢٤س</div></div>${spark(sim.metrics.map(m => m.myF))}` : `<p class="hint">افتح التطبيق وأنشئ حسابك (تبدأ من صفر).</p>`}
      <h5>خوارزمية التوصية</h5>
      <select data-sb="algo">${Object.entries(A).map(([k, a]) => `<option value="${k}" ${sim.cfg.algo === k ? "selected" : ""}>${esc(a.label)}</option>`).join("")}<option value="custom" ${sim.cfg.algo === "custom" ? "selected" : ""}>مخصص</option></select>
      ${Object.keys(A.hybrid).filter(k => k !== "label").map(k => `<label class="range">${({ recency: "الحداثة", engagement: "التفاعل", interest: "الاهتمام", social: "المتابَعين", community: "المجتمع", local: "نفس المدينة", explore: "استكشاف عشوائي", fresh: "دفعة للجدد" })[k]}<input type="range" min="0" max="3" step="0.1" value="${w[k]}" data-sb="w" data-k="${k}"><span>${ar(w[k])}</span></label>`).join("")}
      <h5>تجربة السعر (الاستعداد للدفع)</h5>
      <p class="hint">كل مستخدم افتراضي يشوف سعر مجموعة وحدة (A/B/C) ثابتة له. يشتري لو قيمته المحسوبة ≥ السعر وعنده ميزانية.</p>
      <div class="row2">${sim.cfg.commerce.arms.map(a => `<label class="mini">${a.id} ×<input type="number" step="0.05" min="0.3" max="3" value="${a.mult}" data-sb="arm" data-k="${a.id}"></label>`).join("")}</div>
      <table class="tbl"><tr><th>مجموعة</th><th>سعر</th><th>عرض</th><th>شراء</th><th>تحويل</th><th>إيراد</th><th>إيراد/عرض</th></tr>${arms}</table>
      <h5>تجارب قابلة للتكرار</h5>
      <p class="hint">يقارن الخوارزميات على نفس البذور (عالمين × يوم واحد)، وحسابك ينشر منشورين يومياً. يشتغل على جهازك بدون إنترنت.</p>
      <button class="btn ghost block" data-sb="exp" ${SB.busy ? "disabled" : ""}>🧪 قارن الخوارزميات لنمو حساب جديد</button>
      ${exp ? expView(exp) : ""}
      <h5>الحفظ والإعادة</h5>
      <div class="row2"><button class="btn ghost" data-sb="replay">🔁 تحقق بالإعادة</button><button class="btn ghost" data-sb="export">⬇️ تصدير التجربة</button><label class="btn ghost">⬆️ استيراد<input type="file" accept="application/json" data-sb="import" hidden></label></div>
      <p class="hint">التجربة = البذرة + الإعدادات + سجل أفعالك (${ar(sim.log.length)} فعل). نفس المدخلات تعطي نفس العالم بالضبط. البصمة الحين: <code>${sim.hash()}</code></p>
      <div class="row2"><button class="btn ghost" data-sb="reset">♻️ صفّر العالم</button><button class="btn ghost" data-sb="stop">⏹ أوقف وارجع للاستوديو</button></div>`;
  }
  function expView(x) {
    if (x.running) return `<p class="hint">⏳ ${ar(x.done)}/${ar(x.total)}…</p>`;
    const rows = Object.entries(x.res).map(([k, runs]) => { const avg = f => runs.reduce((a, r) => a + f(r), 0) / runs.length; return `<tr><td>${esc(L().DEFAULT_ALGOS[k]?.label || k)}</td><td>${ar(avg(r => r.myFollowers).toFixed(1))}</td><td>${runs.map(r => ar(r.myFollowers)).join("، ")}</td><td>${ar(Math.round(avg(r => r.myReach)))}</td></tr>`; }).join("");
    return `<table class="tbl"><tr><th>الخوارزمية</th><th>متوسط المتابعين</th><th>لكل بذرة</th><th>الوصول</th></tr>${rows}</table><p class="simwarn small">🧪 ${esc(x.note)}. الفرق بين البذور يوضح قد إيش النتيجة حساسة للصدفة.</p>`;
  }

  async function runExperiment() {
    const algos = ["hybrid", "chrono", "fairness"], seeds = [11, 22], days = 1;
    SB.busy = true; SB.exp = { running: true, done: 0, total: algos.length * seeds.length, res: {}, note: "نتائج نموذج سلوكي محاكى، مو بيانات مستخدمين حقيقيين" };
    NS.studio.refreshPanel(true);
    for (const a of algos) for (const seed of seeds) {
      await new Promise(r => setTimeout(r, 0));
      const one = L().experiment({ arms: { [a]: { algo: a } }, seeds: [seed], days, myPlan: { perDay: 2, tp: "kittens", media: 2, text: "قطو الحارة اليوم 🐾 مين يعرفه؟" } });
      (SB.exp.res[a] ||= []).push(one.res[a][0]); SB.exp.done++; NS.studio.refreshPanel(true);
    }
    SB.exp.running = false; SB.busy = false; NS.studio.refreshPanel(true);
  }

  function download(name, obj) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

  function onPanel(e) {
    const t = e.target.closest("[data-sb]"); if (!t || !document.getElementById("panel").contains(t)) return;
    const k = t.dataset.sb, sim = SB.sim;
    if (e.type === "click" && ["algo", "w", "arm", "import"].includes(k)) return;
    if (e.type === "input" && k !== "w") return;
    switch (k) {
      case "start": return SB.start();
      case "startSeed": return SB.reset(+document.querySelector("[data-sb-seed]").value || 1);
      case "stop": return SB.stop();
      case "reset": if (confirm("تصفير العالم المحاكى؟ يبدأ من نفس البذرة وحسابك ينمسح.")) SB.reset(sim.cfg0.seed); return;
      case "speed": return SB.setSpeed(+t.dataset.v);
      case "ff": return SB.fastForward(+t.dataset.v);
      case "usermode": return userMode(true);
      case "algo": if (t.value !== "custom") { sim.act("algo", { algo: t.value }); SB.store.apps.forEach(a => (a.feedCache = null)); } NS.studio.refreshPanel(true); return;
      case "w": { const w = { ...sim.cfg.weights, [t.dataset.k]: +t.value }; t.nextElementSibling.textContent = ar(t.value); if (e.type === "change") { sim.act("algo", { algo: "custom", weights: w }); SB.store.apps.forEach(a => (a.feedCache = null)); } return; }
      case "arm": { const arms = sim.cfg.commerce.arms.map(a => (a.id === t.dataset.k ? { ...a, mult: Math.max(0.3, Math.min(3, +t.value || 1)) } : a)); sim.act("arms", { arms }); return; }
      case "exp": return runExperiment();
      case "replay": {
        SB.busy = true; SB.flash("🔁 نعيد بناء العالم من البذرة + سجل أفعالك…");
        setTimeout(() => { const t0 = performance.now(); const r = NS.Sim.replay(JSON.parse(JSON.stringify(sim.serialize()))); const ok = r.hash() === sim.hash(); SB.busy = false; alert(ok ? `✅ مطابق: نفس البصمة ${sim.hash()} (${Math.round(performance.now() - t0)}ms)` : `❌ مختلف: ${r.hash()} ≠ ${sim.hash()}`); }, 30);
        return;
      }
      case "export": { const o = sim.serialize(); return download(`najda-sandbox-${o.cfg0.seed}-${Date.now()}.json`, { kind: "najda-sandbox-experiment", schema: 1, simulated: true, note: "تجربة محاكاة: البذرة + الإعدادات + سجل أفعال المستخدم. مو بيانات حقيقية.", cfg0: o.cfg0, log: o.log, t: o.t, hash: sim.hash(), stats: sim.stats() }); }
      case "import": {
        const f = t.files?.[0]; if (!f) return;
        f.text().then(async txt => {
          try { const o = JSON.parse(txt); if (o.kind !== "najda-sandbox-experiment" || !o.cfg0 || !Array.isArray(o.log)) throw new Error("ملف غير معروف");
            SB.flash("🔁 نعيد التجربة…"); await new Promise(r => setTimeout(r, 30));
            const r = NS.Sim.replay(o, o.t); const ok = r.hash() === o.hash;
            if (SB.sim) SB.stop(true); await dbPut("world", { ...r.serialize(), speed: 0 }); await SB.start();
            SB.flash(ok ? "✅ رجعت التجربة بنفس البصمة" : "⚠️ رجعت التجربة لكن البصمة مختلفة (نسخة محرك مختلفة؟)");
          } catch (err) { alert("ما قدرنا نستورد: " + err.message); }
        });
        return;
      }
    }
  }

  // ---------- user mode: full screen, no lab controls ----------
  function userMode(on) {
    const st = SB.store;
    document.body.classList.toggle("usermode", on);
    st.ui.full = on || st.ui.full; st.ui.panel = null; st.ui.compare = false; st.save();
    NS.studio.mount(); NS.studio.refreshPanel();
    if (on) SB.flash("وضع المستخدم: اضغط مطوّلاً على شعار «نجدة» ترجع لأدوات المختبر");
  }
  let pressT = null;
  document.addEventListener("pointerdown", e => { if (!document.body.classList.contains("usermode") || !e.target.closest(".logo")) return; pressT = setTimeout(() => { document.body.classList.remove("usermode"); SB.flash("رجعت أدوات المختبر 🧪"); }, 1200); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => document.addEventListener(ev, () => clearTimeout(pressT)));
  addEventListener("visibilitychange", () => document.hidden && SB.save(true));
  addEventListener("pagehide", () => SB.save(true));

  (NS.readyHooks ||= []).push(() => {
    const st = NS.studio;
    st.PANELS.sandbox = panel; panel.title = "🌐 المجتمع الحي (محاكاة)";
    const body = document.getElementById("panelbody");
    ["click", "change", "input"].forEach(ev => body.addEventListener(ev, onPanel));
    const q = new URLSearchParams(location.search);
    const want = q.has("sandbox") ? q.get("sandbox") !== "0" : localStorage.getItem(FLAG) === "1";
    if (want) SB.start().then(() => { if (q.get("user") === "1") userMode(true); });
  });
})();
