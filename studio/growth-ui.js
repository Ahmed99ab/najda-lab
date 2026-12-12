// Najda Studio · Growth UI: the five acquisition features inside the phone frames + the Growth Analytics panel.
// Extends App (app.js) without touching it: extra routes (g*), one delegated click handler, a hub strip on Home.
// Pure client-side and simulated: every number comes from the Growth engine (growth.js) and its seeded event log.
(() => {
  const NS = window.NajdaStudio, esc = NS.esc, GR = () => NS.Growth.consts, H = 3600000;
  const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const pct = x => (x == null ? "—" : ar(Math.round(x * 100)) + "٪");
  const G = () => NS.growthEnsure();
  const ago = (g, t) => { const h = Math.max(0, Math.round((g.t - t) / H)); return h < 1 ? "الحين" : h < 24 ? `قبل ${ar(h)} س` : `قبل ${ar(Math.round(h / 24))} يوم`; };
  const SIM = '<em class="g-sim">محاكاة</em>';
  const cities = () => NS.CITIES.map(c => c.name);
  const sel = (name, opts, cur, withAll) => `<select name="${name}">${withAll ? `<option value="">${withAll}</option>` : ""}${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(cur ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
  const cname = (g, id) => g.comm(id).name;

  function card(app, g, it, o = {}) {
    const also = g.alsoIn(it), K = GR();
    return `<article class="g-card ${it.urgent ? "urg" : ""}" data-g="go" data-to="gItem" data-id="${esc(it.id)}"><div class="g-img"><img src="${NS.art(it.photo, { w: 300, h: 300 })}" alt="صورة اصطناعية" loading="lazy" draggable="false"><i class="g-k k-${it.kind}">${K.KIND_ICON[it.kind]} ${K.KIND_AR[it.kind]}</i></div>
      <div class="g-body"><b>${esc(it.title)}</b><small>${esc(it.city || "")}${it.area ? " · " + esc(it.area) : ""} · ${ago(g, it.at)}</small>
      <div class="g-src">📡 ${esc(cname(g, it.comm))}${also.length > 1 ? ` <span class="g-also">+${ar(also.length - 1)} مجتمع</span>` : ""} ${SIM}</div>${o.extra || ""}</div></article>`;
  }
  const head = (app, title) => app.header(title, { back: true, icons: false });
  const sectionTitle = (t, more) => `<div class="g-st"><h4>${t}</h4>${more || ""}</div>`;
  const empty = (icon, t, d, btn) => `<div class="g-empty"><b>${icon}</b><h4>${esc(t)}</h4><p>${esc(d)}</p>${btn || ""}</div>`;
  const skeleton = () => `<div class="g-skel"><i></i><i></i><i></i></div>`;
  const chips = (list, cur, act, k) => `<div class="chips">${list.map(([v, l]) => `<button class="chip ${cur === v ? "on" : ""}" data-g="${act}" data-k="${k}" data-v="${esc(v)}">${l}</button>`).join("")}</div>`;
  const unread = (g, u) => (g.notes[u] || []).filter(n => !n.read).length;
  const viewer = g => g.user(g.viewer);
  const bar = (v, max, cls = "") => `<span class="g-bar ${cls}"><i style="width:${Math.min(100, max ? (v / max) * 100 : 0)}%"></i></span>`;

  const S = {};
  // ---------------- Hub ----------------
  S.gHub = (app, r) => {
    const g = G(), u = viewer(g), J = GR().JOURNEYS, d = g.dealsToday()[0], mm = g.allMatches().filter(m => m.status === "new").length;
    const active = (g.radars[u.id] || []).filter(x => !x.paused).length, newHits = (g.radars[u.id] || []).reduce((a, x) => a + x.hits.filter(h => !h.seen).length, 0);
    const live = g.items.filter(i => g.t - i.at < 6 * H && !i.dupOf).length;
    const tile = (to, ic, t, sub, badge) => `<button class="g-tile" data-g="go" data-to="${to}"><span>${ic}</span><b>${t}</b><small>${sub}</small>${badge ? `<i>${badge}</i>` : ""}</button>`;
    return { html: head(app, "مركز نجدة", false).replace("</div>", `<button class="g-who" data-g="go" data-to="gWho">👤 ${esc(u.name)}</button><button class="ic" data-g="go" data-to="gNotes" aria-label="الإشعارات">🔔${unread(g, u.id) ? `<i class="badge">${ar(unread(g, u.id))}</i>` : ""}</button></div>`) + `<div class="scr g-scr"><div class="g-intro"><b>كل مجتمعات القطط في مكان واحد</b><small>${esc(GR().GP[u.gp])} · ${esc(u.city)} · بيانات اصطناعية ${SIM}</small></div>
      <div class="g-tiles">${tile("gSearch", "🔎", "بحث موحّد", `${ar(new Set(g.items.map(i => i.cluster)).size)} نتيجة بدون تكرار`)}${tile("gRadar", "📡", "الرادار", `${ar(active)} رادار نشط`, newHits ? ar(newHits) : "")}${tile("gDeals", "🏷", "العروض", d ? `وفّر ${ar(d.save)}٪ اليوم` : "قارن الأسعار")}${tile("gMatch", "🧩", "المطابقة", `${ar(mm)} تطابق محتمل`)}${tile("gLive", "✨", "نجدة لايف", `${ar(live)} تحديث آخر ٦ ساعات`)}${tile("gTg", "✈️", "من تيليجرام", "جرّب رحلات الدخول")}</div>
      ${sectionTitle("رحلات من تيليجرام إلى نجدة")}<div class="hs g-tgs">${Object.values(J).map(j => `<button class="g-tgcard" data-g="go" data-to="gTg" data-id="${j.id}"><b>${j.icon}</b><small>${esc(j.title)}</small></button>`).join("")}</div>
      ${sectionTitle("الأكثر تفاعلاً الآن", `<button class="btn sm ghost" data-g="adv" data-v="6">⏩ ٦ ساعات</button>`)}<div class="g-list">${g.trending().slice(0, 3).map(i => card(app, g, i)).join("")}</div>
      <p class="end">🧪 محاكاة: لا اتصال بتيليجرام ولا بالإنتاج</p></div>` };
  };
  // ---------------- Telegram entry ----------------
  S.gTg = (app, r) => {
    const J = GR().JOURNEYS, id = r.id || app.g.tg || "A", j = J[id], g = G(), u = viewer(g);
    app.g.tg = id;
    return { html: head(app, "من تيليجرام إلى نجدة") + `<div class="scr g-scr">${chips(Object.values(J).map(x => [x.id, x.icon]), id, "tgsel", "j")}
      <div class="g-tgwin"><div class="tgbar"><b>✈️ ${esc(j.from)}</b><small>مجتمع محاكى · ${ar(g.comms[0].members || 60)} عضو</small></div>
      <div class="tgmsg in"><small>${esc(u.name)}</small>${esc({ A: "ابغي قطة بيضاء صغيرة للتبني، أحد عنده؟", B: "قطي ضاع قبل يومين في الحي، أحد شافه؟", C: "وين ألقى أكل قطط بسعر معقول؟", D: "وش آخر أخبار القطط عندكم اليوم؟", E: "فيه قط مصاب عند البقالة، مين يقدر يساعد؟", R: "كل يوم أراجع القروب وما ألقى اللي أبيه" }[id])}</div>
      <div class="tgmsg bot"><small>🤖 بوت نجدة · يرد في المحادثة كالمعتاد</small><p>${esc(j.tg)}</p><div class="tgbtns"><button data-g="tgopen" data-id="${id}">${esc(j.cta)} ←</button><button class="ghost" data-g="tgskip" data-id="${id}">ما أحتاج الحين</button></div></div></div>
      <p class="g-note">المحادثة تبقى في تيليجرام؛ البطاقة تعرض قيمة إضافية فقط. كل ضغطة هنا تُسجَّل كحدث محاكى باسم ${esc(u.name)} وتظهر في «تحليلات النمو» 📈.</p>${sectionTitle("الرحلة")}<div class="g-steps">${j.title.split("←").map((s, i) => `<span><b>${ar(i + 1)}</b>${esc(s.trim())}</span>`).join("")}</div></div>` };
  };
  // ---------------- Persona ----------------
  S.gWho = (app) => {
    const g = G(), u = viewer(g), GP = GR().GP, ev = g.journeyOf(u.id).slice(-8).reverse();
    return { html: head(app, "تبديل المستخدم") + `<div class="scr g-scr"><div class="g-intro"><b>${esc(u.name)}</b><small>${esc(GP[u.gp])} · ${esc(u.city)} · ${esc(u.area || "")}</small></div>
      ${sectionTitle("اختر شخصية")}<div class="g-per">${Object.entries(GP).map(([k, l]) => `<button class="${u.gp === k ? "on" : ""}" data-g="who" data-v="${k}"><b>${esc(l)}</b><small>${ar(g.byPersona(k).length)} مستخدم</small></button>`).join("")}</div>
      <button class="btn ghost block" data-g="who" data-v="${u.gp}" data-next="1">🔀 مستخدم آخر من نفس الشخصية</button>
      ${sectionTitle("رحلة هذا المستخدم")}${ev.length ? `<ol class="g-ev">${ev.map(e => `<li><b>${esc(e.type)}</b>${e.feature ? ` · ${esc(GR().FEATURES[e.feature] || e.feature)}` : ""}${e.cause ? ` · سبب: ${esc(e.cause)}` : ""}${e.why ? ` · ${esc(GR().REASONS[e.why] || e.why)}` : ""} <small>${ago(g, e.t)}</small></li>`).join("")}</ol>` : `<p class="hint">ما فيه أحداث لهذا المستخدم بعد. شغّل المحاكاة من 📈 أو جرّب رحلة من تيليجرام.</p>`}</div>` };
  };
  // ---------------- Universal Search ----------------
  S.gSearch = (app) => {
    const g = G(), st = app.g, u = viewer(g), f = st.f || {};
    const form = `<form class="g-sf" data-gform="search"><input name="q" value="${esc(st.q || "")}" placeholder="مثال: أبحث عن قط أبيض صغير للتبني في الرياض" autocomplete="off" enterkeyhint="search"><button class="btn pri" aria-label="بحث">🔎</button></form>`;
    if (!st.q) return { html: head(app, "البحث الموحّد") + `<div class="scr g-scr">${form}<p class="g-note">يبحث في ${ar(g.comms.length)} مجتمع (محاكى): إنقاذ، تبني، مفقودات، نقاشات ومنتجات، ويدمج المكرر.</p>
      ${sectionTitle("اقتراحات")}<div class="chips wrap">${g.suggestions(u.id).map(s => `<button class="chip" data-g="q" data-v="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      ${(g.recent[u.id] || []).length ? `${sectionTitle("بحث سابق")}<div class="chips wrap">${g.recent[u.id].map(s => `<button class="chip" data-g="q" data-v="${esc(s)}">🕘 ${esc(s)}</button>`).join("")}</div>` : ""}</div>` };
    const R = g.search(st.q, f, u.id), p = R.parsed, K = GR().KIND_AR, tab = st.tab || "all";
    const shown = tab === "all" ? [...R.results, ...(R.groups.product || [])] : R.groups[tab] || [];
    const understood = [p.kinds.map(k => K[k]).join("/"), p.city, p.area, p.color, p.ageMax != null && p.ageMax <= 6 ? "صغير" : p.ageMin != null ? "أكبر عمراً" : ""].filter(Boolean);
    const filt = st.fOpen ? `<div class="g-filters"><label>المدينة${sel("city", cities(), f.city, "الكل")}</label><label>الفئة${sel("kind", Object.entries(K).filter(([k]) => k !== "story"), f.kind, "الكل")}</label><label>العمر${sel("age", [["6", "حتى ٦ شهور"], ["12", "حتى سنة"], ["24", "حتى سنتين"]], f.ageMax, "أي عمر")}</label><label>المسافة${sel("km", [["5", "٥ كم"], ["25", "٢٥ كم"], ["100", "١٠٠ كم"]], f.maxKm, "أي مسافة")}</label><label>التاريخ${sel("since", [["6", "آخر ٦ ساعات"], ["24", "آخر يوم"], ["72", "آخر ٣ أيام"]], f.sinceH, "أي وقت")}</label><button class="btn sm pri" data-g="applyf">طبّق</button><button class="btn sm ghost" data-g="clearf">مسح</button></div>` : "";
    const cards = shown.map(x => x.product ? productCard(app, g, x.product) : card(app, g, x.it, { extra: `<div class="g-meta">${x.km < 1000 ? `📍 ${ar(x.km)} كم` : ""} · تطابق ${ar(Math.round(Math.min(99, x.s)))}</div>` })).join("");
    return { html: head(app, "نتائج البحث") + `<div class="scr g-scr">${form}<div class="g-und">فهمت: ${understood.length ? understood.map(x => `<span>${esc(x)}</span>`).join("") : "بحث عام"}</div>
      <div class="g-sum"><b>${ar(R.total)} نتيجة</b>${R.dups ? ` · دمجنا ${ar(R.dups)} منشور مكرر` : ""}<button class="btn sm ghost" data-g="togf">⚙️ فلاتر</button></div>${filt}
      ${chips([["all", "الكل"], ...Object.keys(R.groups).map(k => [k, `${GR().KIND_ICON[k] || "🛍"} ${K[k] || "منتجات"} ${ar(R.groups[k].length)}`])], tab, "tab", "tab")}
      <div class="g-list">${cards || empty("🌙", "ما فيه نتيجة الحين", "جرّب توسّع الفلاتر، أو خلّ الرادار يراقب لك ويعلمك أول ما يجي شي.", `<button class="btn pri" data-g="toRadar">🔔 راقب هذا البحث</button>`)}</div></div>
      ${R.total || true ? `<button class="sticky btn pri g-sticky" data-g="toRadar">🔔 حوّل البحث إلى رادار</button>` : ""}`, noSticky: true };
  };
  function productCard(app, g, d) {
    return `<article class="g-card" data-g="go" data-to="gProduct" data-id="${d.pid}"><div class="g-img g-prod"><span>${{ food: "🥫", litter: "🪣", gear: "🧶" }[d.cat]}</span><i class="g-k">🛍 منتج</i></div><div class="g-body"><b>${esc(d.name)}</b><small>أفضل سعر ${ar(g.total(d.best))} ر.س شامل الشحن · ${esc(d.best.merchant)}</small><div class="g-src">${d.drop > 0 ? `<span class="g-drop">↓ ${ar(d.drop)}٪</span>` : ""} ${SIM}</div></div></article>`;
  }
  // ---------------- Item / Community ----------------
  S.gItem = (app, r) => {
    const g = G(), it = g.items.find(i => i.id === r.id), K = GR();
    if (!it) return { html: head(app, "غير موجود") + empty("🫥", "المنشور اختفى", "ممكن انحذف أو انتهى.") };
    const c = g.comm(it.comm), also = g.alsoIn(it).filter(x => x !== it.comm), u = viewer(g), saved = (g.saved[u.id] ||= new Set()).has(it.id), fol = (g.follow[u.id] ||= new Set()).has(it.comm);
    const hasMatch = (it.kind === "lost" || it.kind === "found") && g.matchesFor(it)[0], native = nativeRoute(app, it);
    return { html: head(app, "التفاصيل") + `<div class="scr g-scr"><div class="g-hero"><img src="${NS.art(it.photo, { w: 440, h: 440 })}" alt="صورة اصطناعية"><i class="g-k k-${it.kind}">${K.KIND_ICON[it.kind]} ${K.KIND_AR[it.kind]}</i></div>
      <div class="g-pad"><h3>${esc(it.title)}</h3><p class="g-meta">${esc(it.city || "")} ${it.area ? "· " + esc(it.area) : ""} · ${ago(g, it.at)} ${SIM}</p><div class="g-attrs"><span>اللون: ${esc(it.color)}</span>${it.kind !== "talk" ? `<span>العمر: ${esc(g.ageLabel(it.ageMo))}</span><span>${esc(it.gender)}</span>` : ""}${it.urgent ? '<span class="hot">عاجل</span>' : ""}</div><p>${esc(it.text)}</p>
      <button class="g-source" data-g="go" data-to="gComm" data-id="${c.id}"><span>📡</span><div><b>${esc(c.name)}</b><small>المصدر الأصلي · t.me/${esc(c.handle || "")} ${SIM}</small></div><em>←</em></button>
      ${also.length ? `<p class="g-also-l">نُشر أيضاً في: ${also.map(x => esc(cname(g, x))).join("، ")}</p>` : ""}
      <div class="g-acts"><button class="btn ${saved ? "pri" : ""}" data-g="save" data-id="${it.id}">${saved ? "🔖 محفوظ" : "🔖 احفظ"}</button><button class="btn" data-g="share" data-id="${it.id}">🔗 شارك</button><button class="btn ${fol ? "pri" : ""}" data-g="follow" data-id="${it.comm}">${fol ? "✓ تتابع المجتمع" : "➕ تابع المجتمع"}</button><button class="btn" data-g="radarLike" data-id="${it.id}">📡 راقب مثلها</button>
      ${hasMatch ? `<button class="btn" data-g="go" data-to="gMatchView" data-id="${hasMatch.id}">🧩 مطابقة ${ar(hasMatch.score)}٪</button>` : ""}${native ? `<button class="btn pri" data-g="native" data-id="${it.id}">افتح في نجدة ←</button>` : ""}</div></div></div>` };
  };
  function nativeRoute(app, it) { return { rescue: "rescueHub", adopt: "adoptHub", lost: "lostHub", found: "lostHub" }[it.kind]; }
  S.gComms = (app) => {
    const g = G(), u = viewer(g), fo = g.follow[u.id] || new Set();
    return { html: head(app, "اكتشف المجتمعات") + `<div class="scr g-scr"><p class="g-note">مجتمعات تيليجرام محاكاة؛ ما نقرأ أي محتوى خاص.</p>${g.discoverComms(u.id).map(c => `<div class="g-comm"><span class="g-ce">${esc(c.emoji || "🐈")}</span><div data-g="go" data-to="gComm" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(c.topic || "")} · ${ar((c.memberIds || []).length || c.members)} عضو</small></div><button class="btn sm ${fo.has(c.id) ? "pri" : "ghost"}" data-g="follow" data-id="${c.id}">${fo.has(c.id) ? "✓" : "تابع"}</button></div>`).join("")}</div>` };
  };
  S.gComm = (app, r) => {
    const g = G(), c = g.comm(r.id), u = viewer(g), fol = (g.follow[u.id] ||= new Set()).has(c.id), feed = g.feedFor(u.id, { comm: c.id }).slice(0, 12);
    return { html: head(app, c.name) + `<div class="scr g-scr"><div class="g-intro"><b>${esc(c.emoji || "🐈")} ${esc(c.name)}</b><small>${esc(c.topic || "")} · ${ar((c.memberIds || []).length || c.members)} عضو · t.me/${esc(c.handle || "")} ${SIM}</small></div><div class="g-acts"><button class="btn ${fol ? "pri" : ""}" data-g="follow" data-id="${c.id}">${fol ? "✓ تتابعه" : "➕ تابع"}</button><button class="btn" data-g="radarComm" data-id="${c.id}">📡 رادار للمجتمع</button></div>${sectionTitle("آخر المحتوى")}<div class="g-list">${feed.length ? feed.map(i => card(app, g, i)).join("") : empty("🌱", "هادي الحين", "ما فيه محتوى جديد.")}</div></div>` };
  };
  // ---------------- Live ----------------
  S.gLive = (app) => {
    const g = G(), st = app.g, u = viewer(g), K = GR().KIND_AR, cat = st.lcat || "all", scope = st.scope || "all";
    const catMap = { urgent: i => i.urgent, adopt: i => i.kind === "adopt", lostfound: i => i.kind === "lost" || i.kind === "found", talk: i => i.kind === "talk", story: i => i.kind === "story", rescue: i => i.kind === "rescue" };
    let feed = g.feedFor(u.id, { city: scope === "city" ? u.city : null, personal: scope === "me" }); if (catMap[cat]) feed = feed.filter(catMap[cat]);
    const hero = g.trending().find(i => i.urgent) || g.trending()[0], deal = g.dealsToday()[0];
    return { html: head(app, "نجدة لايف", false).replace("</div>", `<button class="g-who" data-g="go" data-to="gComms">🧭 مجتمعات</button></div>`) + `<div class="scr g-scr">
      ${hero ? `<div class="g-livehero" data-g="go" data-to="gItem" data-id="${hero.id}"><img src="${NS.art(hero.photo, { w: 400, h: 220 })}" alt=""><div><span class="pulse"></span><b>${hero.urgent ? "عاجل الآن" : "الأكثر تفاعلاً"}</b><p>${esc(hero.title)}</p><small>${esc(hero.city || "")} · ${esc(cname(g, hero.comm))}</small></div></div>` : ""}
      ${chips([["all", "الكل"], ["city", "📍 مدينتي"], ["me", "✨ لي"]], scope, "scope", "scope")}${chips([["all", "كل شي"], ["urgent", "🚨 عاجل"], ["adopt", "🏡 تبني"], ["lostfound", "🔎 مفقود/معثور"], ["rescue", "🚑 إنقاذ"], ["talk", "💬 نقاشات"], ["story", "🎉 قصص نجاح"]], cat, "lcat", "lcat")}
      ${deal && cat === "all" ? `<div class="g-deal" data-g="go" data-to="gProduct" data-id="${deal.pid}"><b>🏷 عرض مفيد</b><span>${esc(deal.name)}: وفّر ${ar(deal.save)}٪ ${SIM}</span></div>` : ""}
      <div class="g-list">${feed.slice(0, 14).map(i => card(app, g, i)).join("") || empty("🌙", "ما فيه محتوى مطابق", "غيّر الفلاتر أو تابع مجتمعات أكثر.", `<button class="btn pri" data-g="go" data-to="gComms">اكتشف المجتمعات</button>`)}</div></div>` };
  };
  // ---------------- Radar ----------------
  S.gRadar = (app) => {
    const g = G(), u = viewer(g), rs = g.radars[u.id] || [], hits = rs.flatMap(r => r.hits.map(h => ({ ...h, r }))).sort((a, b) => b.at - a.at).slice(0, 6);
    return { html: head(app, "الرادار", false).replace("</div>", `<button class="ic" data-g="go" data-to="gNotes" aria-label="الإشعارات">🔔${unread(g, u.id) ? `<i class="badge">${ar(unread(g, u.id))}</i>` : ""}</button></div>`) + `<div class="scr g-scr"><div class="g-intro"><b>ما تحتاج تتصفح مئات الرسائل</b><small>الرادار يراقب المجتمعات عنك ويعلمك لما يجي شي يناسبك</small></div><button class="btn pri block" data-g="go" data-to="gRadarNew">➕ رادار جديد</button>
      ${rs.length ? rs.map(r => `<div class="g-radar ${r.paused ? "off" : ""}" data-g="go" data-to="gRadarView" data-id="${r.id}"><span>${r.paused ? "⏸" : "📡"}</span><div><b>${esc(r.name)}</b><small>${ar(r.hits.length)} مطابقة${r.hits.some(h => !h.seen) ? ` · <u>${ar(r.hits.filter(h => !h.seen).length)} جديدة</u>` : ""}</small></div><em>←</em></div>`).join("") : empty("📡", "ما عندك رادار بعد", "أنشئ رادار أو حوّل أي بحث إلى رادار، وبنعلمك أول ما يجي شي مناسب.", `<button class="btn pri" data-g="go" data-to="gSearch">ابدأ ببحث</button>`)}
      ${hits.length ? `${sectionTitle("آخر المطابقات")}<div class="g-list">${hits.map(h => { const it = g.items.find(i => i.id === h.id); return it ? card(app, g, it, { extra: `<div class="g-why">${h.why.map(w => `<span>✓ ${esc(w)}</span>`).join("")}</div>` }) : ""; }).join("")}</div>` : ""}</div>` };
  };
  S.gRadarNew = (app, r) => {
    const g = G(), u = viewer(g), d = app.g.rn || { cat: "adopt", city: u.city, color: "", age: "" };
    return { html: head(app, "رادار جديد") + `<div class="scr g-scr"><form class="g-form" data-gform="radar">${chips([["adopt", "🏡 تبني"], ["lost", "🔎 مفقودة"], ["found", "📍 معثور عليها"], ["rescue", "🚑 إنقاذ قريب"], ["deal", "🏷 خصم منتج"], ["community", "💬 نقاش مجتمع"]], d.cat, "rncat", "cat")}
      <input type="hidden" name="cat" value="${esc(d.cat)}">
      ${d.cat === "deal" ? `<label>المنتج${sel("pid", GR().PRODUCTS.map(p => [p[0], p[1]]), d.pid)}</label>` : d.cat === "community" ? `<label>المجتمع${sel("comm", g.comms.map(c => [c.id, c.name]), d.comm)}</label>` : `<label>المدينة${sel("city", cities(), d.city, "أي مدينة")}</label><label>اللون${sel("color", GR().COLORS, d.color, "أي لون")}</label>${d.cat === "adopt" ? `<label>العمر${sel("age", [["6", "حتى ٦ شهور"], ["12", "حتى سنة"], ["24", "حتى سنتين"]], d.age, "أي عمر")}</label>` : ""}`}
      <label>اسم الرادار (اختياري)<input name="name" placeholder="مثال: قطة بيضاء للتبني"></label><button class="btn pri block">📡 فعّل الرادار</button></form><p class="g-note">الإشعارات داخل المحاكاة فقط، ما تنرسل لأي أحد.</p></div>` };
  };
  S.gRadarView = (app, r) => {
    const g = G(), u = viewer(g), rd = (g.radars[u.id] || []).find(x => x.id === r.id);
    if (!rd) return { html: head(app, "الرادار") + empty("🫥", "الرادار محذوف", "") };
    rd.hits.forEach(h => (h.seen = true));
    return { html: head(app, "تفاصيل الرادار") + `<div class="scr g-scr"><div class="g-intro"><b>${esc(rd.name)}</b><small>${rd.paused ? "متوقف مؤقتاً" : "نشط"} · أُنشئ ${ago(g, rd.at)}</small></div>
      <div class="g-acts"><button class="btn" data-g="rpause" data-id="${rd.id}">${rd.paused ? "▶ استئناف" : "⏸ إيقاف مؤقت"}</button><button class="btn" data-g="redit" data-id="${rd.id}">✏️ وسّع المدينة</button><button class="btn danger" data-g="rdel" data-id="${rd.id}">🗑 حذف</button></div>
      ${sectionTitle("المطابقات (" + ar(rd.hits.length) + ")")}<div class="g-list">${rd.hits.slice(0, 20).map(h => { const it = g.items.find(i => i.id === h.id); return it ? card(app, g, it, { extra: `<div class="g-why">لماذا ظهرت؟ ${h.why.map(w => `<span>✓ ${esc(w)}</span>`).join("")}</div>` }) : ""; }).join("") || empty("⏳", "بانتظار أول مطابقة", "نراقب المجتمعات لحظة بلحظة، وأول ما يجي شي يناسب راح يظهر هنا ويجيك إشعار.")}</div>
      ${sectionTitle("السجل")}<ol class="g-ev">${rd.history.slice().reverse().map(h => `<li>${esc(h.what)} <small>${ago(g, h.t)}</small></li>`).join("")}</ol></div>` };
  };
  S.gNotes = (app) => {
    const g = G(), u = viewer(g), ns = g.notes[u.id] || []; ns.forEach(n => (n.read = true));
    const ic = { radar: "📡", match: "🧩", deal: "🏷", live: "✨" };
    return { html: head(app, "مركز الإشعارات") + `<div class="scr g-scr">${ns.length ? ns.map(n => `<div class="g-note-i" data-g="${n.product ? "go" : n.match ? "go" : "go"}" data-to="${n.product ? "gProduct" : n.match ? "gMatchView" : "gItem"}" data-id="${esc(n.product || n.match || n.item || "")}"><span>${ic[n.kind] || "🔔"}</span><div><b>${esc(n.text)}</b><small>${(n.why || []).map(esc).join(" · ")} · ${ago(g, n.t)}</small></div></div>`).join("") : empty("🔔", "ما فيه إشعارات", "فعّل رادار أو تابع منتج، وشغّل المحاكاة من 📈 لتشوف الإشعارات تتوالد.")}</div>` };
  };
  // ---------------- Deals ----------------
  S.gDeals = (app) => {
    const g = G(), cat = app.g.dcat || "all", ds = g.dealsToday().filter(d => cat === "all" || d.cat === cat), u = viewer(g);
    return { html: head(app, "العروض", false).replace("</div>", `<button class="ic" data-g="go" data-to="gSaved" aria-label="المحفوظة">🔖</button></div>`) + `<div class="scr g-scr"><div class="g-banner">${SIM} أسعار وتجار محاكاة للمقارنة فقط، لا دفع ولا شراء حقيقي.</div>
      ${chips([["all", "الكل"], ["food", "🥫 أكل"], ["litter", "🪣 رمل"], ["gear", "🧶 مستلزمات"]], cat, "dcat", "dcat")}<button class="g-save-sum" data-g="go" data-to="gSavings"><b>💰 وفرك: ${ar(g.savings(u.id).total)} ر.س</b><small>من ${ar(Object.keys(g.track[u.id] || {}).length)} منتج تتابعه ←</small></button>
      ${sectionTitle("أفضل عروض اليوم")}<div class="g-list">${ds.map(d => productCard(app, g, d)).join("")}</div></div>` };
  };
  function chart(hist) { const w = 300, h = 90, mn = Math.min(...hist), mx = Math.max(...hist), x = i => (i / (hist.length - 1)) * w, y = v => h - 10 - ((v - mn) / (mx - mn || 1)) * (h - 20); return `<svg class="g-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="تاريخ السعر"><polyline fill="none" stroke="var(--acc)" stroke-width="2.4" points="${hist.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/><circle cx="${x(hist.length - 1)}" cy="${y(hist[hist.length - 1])}" r="4" fill="var(--acc2)"/><text x="2" y="12" font-size="10" fill="currentColor">${mx}</text><text x="2" y="${h - 2}" font-size="10" fill="currentColor">${mn}</text></svg>`; }
  S.gProduct = (app, r) => {
    const g = G(), p = g.product(r.id), u = viewer(g); if (!p) return { html: head(app, "منتج") + empty("🫥", "غير موجود", "") };
    const of = g.offersOf(p.id), best = of[0], tr = !!(g.track[u.id] || {})[p.id], sv = (g.saved[u.id] ||= new Set()).has("p:" + p.id);
    return { html: head(app, "مقارنة الأسعار") + `<div class="scr g-scr"><div class="g-pad"><h3>${esc(p.name)}</h3><p class="g-meta">${p.kg ? `الوزن ${ar(p.kg)} كجم` : "مستلزم"} · ${SIM}</p>
      <table class="g-tbl"><thead><tr><th>التاجر (محاكى)</th><th>السعر</th><th>الشحن</th><th>الإجمالي</th>${p.kg ? "<th>/كجم</th>" : ""}</tr></thead><tbody>${of.map((o, i) => `<tr class="${i === 0 ? "best" : ""}"><td>${esc(o.merchant)}${i === 0 ? " <b>أفضل إجمالي</b>" : ""}</td><td>${ar(o.price)}</td><td>${o.free && o.price >= o.free ? "مجاني" : ar(o.ship)}</td><td><b>${ar(g.total(o))}</b></td>${p.kg ? `<td>${ar(g.unit(o))}</td>` : ""}</tr>`).join("")}</tbody></table>
      ${sectionTitle("تاريخ السعر · آخر " + ar(best.hist.length) + " يوم")}${chart(best.hist)}<p class="g-meta">أفضل سعر الحين ${ar(g.total(best))} ر.س · أدنى سعر مسجّل ${ar(Math.min(...best.hist))}</p>
      <div class="g-acts"><button class="btn ${tr ? "pri" : ""}" data-g="track" data-id="${p.id}">${tr ? "🔔 أتابع السعر" : "🔔 نبّهني لما ينزل"}</button><button class="btn ${sv ? "pri" : ""}" data-g="savep" data-id="${p.id}">${sv ? "🔖 محفوظ" : "🔖 احفظ"}</button><button class="btn" data-g="adv" data-v="24" data-id="${p.id}">⏩ محاكاة يوم</button></div></div></div>` };
  };
  S.gSaved = (app) => {
    const g = G(), u = viewer(g), tr = Object.keys(g.track[u.id] || {}), sv = [...(g.saved[u.id] || [])].filter(x => x.startsWith("p:")).map(x => x.slice(2)), ids = [...new Set([...tr, ...sv])];
    return { html: head(app, "المحفوظات وتنبيهات الأسعار") + `<div class="scr g-scr">${ids.length ? `<div class="g-list">${ids.map(id => { const d = g.dealsToday().find(x => x.pid === id); return d ? productCard(app, g, d).replace("</div></article>", `${tr.includes(id) ? '<span class="g-tr">🔔 تنبيه سعر مفعّل</span>' : ""}</div></article>`) : ""; }).join("")}</div>` : empty("🔖", "ما حفظت شي", "احفظ منتجات أو فعّل تنبيه السعر عشان نعلمك لما ينزل.", `<button class="btn pri" data-g="go" data-to="gDeals">تصفح العروض</button>`)}</div>` };
  };
  S.gSavings = (app) => {
    const g = G(), u = viewer(g), s = g.savings(u.id);
    return { html: head(app, "وفرك") + `<div class="scr g-scr"><div class="g-kpi"><b>${ar(s.total)}</b><small>ر.س وفر محتمل مقارنة بأعلى سعر (محاكى)</small></div>${s.rows.length ? s.rows.map(x => `<div class="g-row"><span>${esc(g.product(x.pid).name)}</span><b>${ar(x.save)} ر.س</b></div>`).join("") : empty("💰", "ابدأ بتتبع منتج", "كل منتج تتابعه يعرض لك الفرق بين أرخص وأغلى متجر.", `<button class="btn pri" data-g="go" data-to="gDeals">العروض</button>`)}<p class="g-note">الأرقام تقديرية وتعتمد على أسعار محاكاة، مو وفر حقيقي.</p></div>` };
  };
  // ---------------- Match ----------------
  S.gMatch = (app) => {
    const g = G(), u = viewer(g), tab = app.g.mtab || "lf", K = GR();
    const list = tab === "lf" ? g.allMatches().slice(0, 10) : tab === "seek" ? g.seekerMatches(u.id).slice(0, 8) : g.items.filter(i => i.kind === "rescue" && !i.dupOf).slice(0, 5).flatMap(i => g.volunteersFor(i).slice(0, 1));
    const row = m => { if (m.type === "lost-found") { const L = g.items.find(i => i.id === m.lost), F = g.items.find(i => i.id === m.found); return `<div class="g-match" data-g="go" data-to="gMatchView" data-id="${esc(m.id)}"><div class="g-pair"><img src="${NS.art(L.photo, { w: 120, h: 120 })}" alt=""><b>↔</b><img src="${NS.art(F.photo, { w: 120, h: 120 })}" alt=""></div><div><b>${esc(L.title)} ↔ ${esc(F.title)}</b><small>${esc(cname(g, L.comm))} ↔ ${esc(cname(g, F.comm))}</small></div><span class="g-score s${m.score >= 75 ? "hi" : "mid"}">${ar(m.score)}٪</span>${m.status !== "new" ? `<em class="g-st-${m.status}">${m.status === "confirmed" ? "مؤكد" : "مرفوض"}</em>` : ""}</div>`; }
      const it = g.items.find(i => i.id === m.item); return `<div class="g-match" data-g="go" data-to="gMatchView" data-id="${esc(m.id)}"><div class="g-pair"><img src="${NS.art(it.photo, { w: 120, h: 120 })}" alt=""></div><div><b>${esc(it.title)}</b><small>${m.type === "rescue-vol" ? "متطوع: " + esc(g.user(m.vol).name) : esc(m.reasons[0])}</small></div><span class="g-score ${m.score >= 75 ? "shi" : "smid"}">${ar(m.score)}٪</span></div>`; };
    return { html: head(app, "المطابقة", false).replace("</div>", `<button class="ic" data-g="go" data-to="gMatchNew" aria-label="طلب جديد">➕</button></div>`) + `<div class="scr g-scr"><div class="g-banner">${SIM} درجات المطابقة تقديرية من نموذج بسيط، مو تعرّف مؤكد بالذكاء الاصطناعي.</div>${chips([["lf", "🔎↔📍 مفقود ومعثور"], ["seek", "🏡 تبني لي"], ["vol", "🚑 متطوعين"]], tab, "mtab", "mtab")}
      <div class="g-list">${list.map(row).join("") || empty("🧩", "ما فيه مطابقة الحين", "أنشئ طلب مطابقة جديد أو خلّ الرادار يعلمك.", `<button class="btn pri" data-g="go" data-to="gMatchNew">طلب جديد</button>`)}</div></div>` };
  };
  S.gMatchNew = (app) => {
    const g = G(), u = viewer(g);
    return { html: head(app, "طلب مطابقة جديد") + `<div class="scr g-scr"><form class="g-form" data-gform="lost"><h4>🔎 ضاع قطي</h4><label>اللون${sel("color", GR().COLORS, "أبيض")}</label><label>الحي${sel("area", (NS.CITIES.find(c => c.name === u.city) || NS.CITIES[0]).areas, u.area)}</label><label>اسم القط<input name="name" placeholder="مثال: لولو"></label><button class="btn pri block">ابحث عن مطابقة</button></form>
      <div class="g-or">أو</div><button class="btn block" data-g="seekmatch">🏡 أبحث عن قط للتبني يناسبني</button></div>` };
  };
  S.gMatchView = (app, r) => {
    const g = G(), id = r.id, K = GR(); let A, B, m, titleA = "المفقود", titleB = "المعثور عليه";
    if (id.startsWith("m:")) { const [l, f] = id.slice(2).split("|"); A = g.items.find(i => i.id === l); B = g.items.find(i => i.id === f); m = g.matchesFor(A).find(x => x.id === id) || { ...g.scorePair(A, B), id, status: g.mstat[id]?.s || "new" }; }
    else if (id.startsWith("s:")) { const [, it] = id.split("|"); B = g.items.find(i => i.id === it); m = g.seekerMatches(g.viewer).find(x => x.id === id) || { score: 0, reasons: [], status: "new", id }; A = null; titleB = "قط للتبني"; }
    else { const [, rest] = id.split(":"), [iid, vid] = rest.split("|"); B = g.items.find(i => i.id === iid); const vol = g.user(vid); m = g.volunteersFor(B).find(x => x.id === id) || { score: 0, reasons: [], status: "new", id }; A = null; titleB = "حالة إنقاذ"; m.volName = vol.name; }
    const fac = (it, t) => it ? `<div class="g-side"><img src="${NS.art(it.photo, { w: 300, h: 300 })}" alt="صورة اصطناعية"><small>${t}</small><b>${esc(it.title)}</b><ul><li class="${A && B && A.color === B.color ? "ok" : ""}">اللون: ${esc(it.color)}</li><li class="${A && B && A.area === B.area ? "ok" : ""}">${esc(it.city || "")} · ${esc(it.area || "")}</li><li>${ago(g, it.at)}</li><li>${esc(g.ageLabel(it.ageMo))}</li></ul><small>📡 ${esc(cname(g, it.comm))}</small></div>` : "";
    return { html: head(app, "تفاصيل المطابقة") + `<div class="scr g-scr"><div class="g-banner">${SIM} نسبة تقديرية، لا تعتمد عليها وحدها: تأكد مع صاحب البلاغ.</div><div class="g-vs">${fac(A, titleA)}${fac(B, titleB)}${!A ? `<div class="g-side"><b>${esc(m.volName || viewer(g).name)}</b><small>${m.volName ? "متطوع قريب" : "طلبك"}</small></div>` : ""}</div>
      <div class="g-scorebox"><b>${ar(m.score)}٪</b><span>درجة التطابق (محاكاة)</span>${bar(m.score, 100, m.score >= 75 ? "hi" : "")}</div><ul class="g-why2">${(m.reasons || []).map(x => `<li>✓ ${esc(x)}</li>`).join("")}</ul>
      ${m.status === "new" ? `<div class="g-acts two"><button class="btn pri" data-g="mfb" data-id="${esc(id)}" data-v="1">✅ نفس القط</button><button class="btn" data-g="mfb" data-id="${esc(id)}" data-v="0">❌ مو هو</button></div>` : `<p class="g-done">${m.status === "confirmed" ? "✅ أكّدت التطابق، وانرسل إشعار للمجتمعين (محاكى)" : "❌ رفضت التطابق، وحدّثنا ترتيب الاقتراحات"}</p>`}</div>` };
  };

  // ---------------- wiring into App ----------------
  const A = NS.App.prototype, origScreen = A.screen, origClick = A.onClick, origInput = A.onInput, origSubmit = A.onSubmit, origHome = A.sHome;
  A.screen = function () { const r = this.route; this.g ||= { f: {} }; if (S[r.name]) return S[r.name](this, r); return origScreen.call(this); };
  A.sHome = function () {
    const sc = origHome.call(this); if (this.sb && !this.user("me").created) return sc; this.g ||= { f: {} };
    const g = G(), n = unread(g, g.viewer), strip = `<div class="g-strip" data-g="go" data-to="gHub"><span>✨</span><div><b>مركز نجدة: بحث، رادار، عروض، مطابقة ولايف</b><small>كل مجتمعات القطط بدون تكرار${n ? ` · ${ar(n)} إشعار جديد` : ""}</small></div><em>←</em></div>`;
    sc.html = sc.html.replace('<div class="scr">', '<div class="scr">' + strip); return sc;
  };
  A.onClick = function (e) {
    const t = e.target.closest("[data-g]"); if (!t || !this.el.contains(t)) return origClick.call(this, e);
    e.preventDefault(); e.stopPropagation(); this.g ||= { f: {} }; NS.growthAct(this, t.dataset.g, t.dataset);
  };
  A.onSubmit = function (form) { if (form.dataset.gform) { this.g ||= { f: {} }; return NS.growthForm(this, form.dataset.gform, Object.fromEntries(new FormData(form))); } return origSubmit.call(this, form); };
  A.onInput = function (e) { if (e.target.closest("[data-gform]")) return; return origInput.call(this, e); };

  const refresh = app => app.render(true);
  NS.growthAct = (app, a, d) => {
    const g = G(), u = g.viewer, st = app.g, id = d.id, v = d.v;
    switch (a) {
      case "go": return app.go(d.to, { id });
      case "q": st.q = v; st.f = {}; st.tab = "all"; g.addRecent(u, v); g.ev("search", { u, manual: true }); return refresh(app);
      case "tab": st[d.k] = v; return refresh(app);
      case "togf": st.fOpen = !st.fOpen; return refresh(app);
      case "applyf": { const q = k => app.el.querySelector(`[name=${k}]`)?.value; st.f = { city: q("city") || undefined, kind: q("kind") || undefined, ageMax: q("age") ? +q("age") : undefined, maxKm: q("km") ? +q("km") : undefined, sinceH: q("since") ? +q("since") : undefined }; st.fOpen = false; return refresh(app); }
      case "clearf": st.f = {}; st.fOpen = false; return refresh(app);
      case "toRadar": { const rd = g.radarFromSearch(st.q || "", st.f, u); app.toast("تحوّل البحث إلى رادار نشط", "📡"); return app.go("gRadarView", { id: rd.id }); }
      case "save": { const s = (g.saved[u] ||= new Set()); s.has(id) ? s.delete(id) : (s.add(id), g.ev("save", { u, manual: true })); return refresh(app); }
      case "savep": { const s = (g.saved[u] ||= new Set()); s.has("p:" + id) ? s.delete("p:" + id) : s.add("p:" + id); return refresh(app); }
      case "share": g.ev("share", { u, feature: "live", manual: true }); return app.toast("نُسخ رابط المشاركة (محاكاة)", "🔗");
      case "follow": { const s = (g.follow[u] ||= new Set()); g.followComm(u, id, !s.has(id)); app.toast(s.has(id) ? "صرت تتابع المجتمع" : "أُلغيت المتابعة", "✨"); return refresh(app); }
      case "radarLike": { const it = g.items.find(i => i.id === id), cat = ["adopt", "lost", "found", "rescue"].includes(it.kind) ? it.kind : "adopt"; const rd = g.addRadar(u, { cat, crit: { city: it.city, color: it.kind === "talk" ? null : it.color } }); app.toast("رادار جديد لأمثالها", "📡"); return app.go("gRadarView", { id: rd.id }); }
      case "radarComm": { g.followComm(u, id, true); const rd = g.addRadar(u, { cat: "community", name: "نقاش " + g.comm(id).name, crit: { comm: id } }); return app.go("gRadarView", { id: rd.id }); }
      case "rncat": st.rn = { ...(st.rn || {}), cat: v }; return refresh(app);
      case "rpause": { const r = (g.radars[u] || []).find(x => x.id === id); g.editRadar(u, id, { paused: !r.paused }); return refresh(app); }
      case "redit": { const r = (g.radars[u] || []).find(x => x.id === id); g.editRadar(u, id, { crit: { ...r.crit, color: null, ageMax: null } }); app.toast("وسّعنا المعايير", "✏️"); return refresh(app); }
      case "rdel": g.delRadar(u, id); app.back(); return app.toast("انحذف الرادار", "🗑");
      case "track": { const on = !(g.track[u] || {})[id]; g.trackProduct(u, id, on); app.toast(on ? "نتابع السعر ونعلمك لما ينزل" : "أوقفنا التنبيه", "🔔"); return refresh(app); }
      case "adv": { g.tick(+v || 6); app.toast(`تقدّم الوقت ${ar(+v || 6)} ساعة`, "⏩"); NS.growthPush?.(); return refresh(app); }
      case "mfb": g.feedback(id, v === "1"); app.toast(v === "1" ? "أكّدنا التطابق" : "حدّثنا الاقتراحات", v === "1" ? "✅" : "❌"); return refresh(app);
      case "seekmatch": { app.g.mtab = "seek"; g.ev("match_request", { u, manual: true }); app.stack.pop(); return app.go("gMatch"); }
      case "who": { const list = g.byPersona(v), i = list.findIndex(x => x.id === g.viewer); g.viewer = (d.next || i >= 0 ? list[(i + 1) % list.length] : list[0]).id; store().apps.forEach(x => { x.g = { f: {} }; x.render(true); }); return; }
      case "tgsel": st.tg = v; app.stack[app.stack.length - 1].id = v; return refresh(app);
      case "tgopen": return tgOpen(app, id);
      case "tgskip": g.ev("reach", { u, j: id, feature: GR().JOURNEYS[id].feature, comm: g.user(u).comm, manual: true }); g.ev("abandon", { u, j: id, feature: GR().JOURNEYS[id].feature, comm: g.user(u).comm, why: "stay_tg", manual: true }); app.toast("بقيت في تيليجرام: نسجّلها كتخطّي", "✈️"); return refresh(app);
      case "native": { const it = g.items.find(i => i.id === id); const to = nativeRoute(app, it), list = { rescue: app.s.rescue, adopt: app.s.adopt, lost: app.s.lost, found: app.s.lost }[it.kind] || [], rt = { rescue: "case", adopt: "adopt", lost: "lostcase", found: "lostcase" }[it.kind]; g.ev("native_open", { u, manual: true }); return list.find(x => x.id === it.ref) ? app.go(rt, { id: it.ref }) : app.go(to); }
    }
  };
  const store = () => NS.studio.store;
  function tgOpen(app, id) {
    const g = G(), u = g.viewer, j = GR().JOURNEYS[id], us = g.user(u), f = j.feature, base = { u, j: id, feature: f, comm: us.comm, manual: true };
    g.ev("reach", base); g.ev("click", base); g.ev("visit", { ...base, first: true });
    if (id === "A") { const w = us.want; app.g.q = `قط ${w.color || "أبيض"} ${w.ageMax && w.ageMax <= 6 ? "صغير" : "صغير"} للتبني في ${us.city}`; app.g.f = {}; app.g.tab = "all"; g.addRecent(u, app.g.q); return app.go("gSearch"); }
    if (id === "R") { const c = g.personaCrit(us); app.g.rn = { cat: c.cat, city: c.city || us.city, color: c.color || "", age: c.ageMax ? String(c.ageMax) : "", pid: c.pid, comm: c.comm }; return app.go("gRadarNew"); }
    if (id === "B" || id === "C" || id === "D") return fiLand(app, id);
    const r = g.items.find(i => i.kind === "rescue" && i.city === us.city && !i.dupOf) || g.items.find(i => i.kind === "rescue"); return app.go("gMatchView", { id: g.volunteersFor(r)[0]?.id || "v:" + r.id + "|" + us.id });
  }
  NS.growthForm = (app, name, d) => {
    const g = G(), u = g.viewer;
    if (name === "search") { const q = (d.q || "").trim(); if (!q) return; app.g.q = q; app.g.tab = "all"; g.addRecent(u, q); g.ev("search", { u, manual: true }); return app.render(true); }
    if (name === "radar") {
      if (d.cat === "deal") { g.trackProduct(u, d.pid, true); g.addRadar(u, { cat: "deal", name: d.name || `خصم ${g.product(d.pid).name}`, crit: { pid: d.pid } }); app.toast("رادار الخصم يتابع السعر", "🏷"); app.stack.pop(); return app.go("gRadar"); }
      const crit = d.cat === "community" ? { comm: d.comm } : { city: d.city || null, color: d.color || null, ageMax: d.age ? +d.age : null }; if (d.cat === "community") g.followComm(u, d.comm, true);
      const rd = g.addRadar(u, { cat: d.cat, name: d.name || undefined, crit }); app.toast("الرادار شغّال", "📡"); app.stack.pop(); return app.go("gRadarView", { id: rd.id });
    }
    if (name === "lost") { const it = g.newLostRequest(u, { color: d.color, area: d.area, name: d.name }), m = g.matchesFor(it)[0]; app.stack.pop(); app.toast(m ? "لقينا تطابق محتمل" : "ما فيه تطابق الحين، الرادار يراقب", m ? "🧩" : "📡"); return m ? app.go("gMatchView", { id: m.id }) : app.go("gMatch"); }
  };

  // ---------------- First Impression Lab: Telegram conversation simulator + instant-value landing + first 3/10/30 seconds ----------------
  const NG = () => NS.Growth, CTXJ = { adopt: "A", missing: "B", product: "C", repeat: "R", talk: "D", rescue: "E" }, PCTX = { seeker: "adopt", missing: "missing", shopper: "product", volunteer: "rescue", owner: "talk", admin: "talk", casual: "adopt" };
  const CTX_SHORT = { adopt: "🏡 تبني", missing: "🧩 مفقود", product: "🏷 منتج", repeat: "🔁 بحث متكرر", talk: "📡 مجتمع", rescue: "🚑 إنقاذ", chatter: "💬 سوالف" };
  const VAR_ICON = { text: "📝", visual: "🖼", personal: "🎯", preview: "👀", minimal: "⚡" };
  const PERSIST = new Set(["toRadar", "radarLike", "radarComm", "track", "follow", "seekmatch", "mfb", "save"]);
  const sec1 = x => ar(Math.round(x * 10) / 10) + "ث";
  function tgCard(card, g) {
    const ph = card.photo ? `<img class="fi-ph" src="${NS.art(card.photo, { w: 360, h: 200 })}" alt="صورة اصطناعية" draggable="false">` : "";
    return `<div class="fi-bot"><small>🤖 بوت نجدة · يرد في المحادثة</small>${ph}<p>${esc(card.text).replace(/\n/g, "<br>")}</p></div><div class="fi-kb">${card.buttons.map(r => `<div class="fi-row">${r.map(b => `<button class="fi-b ${b.a}" data-g="fi${b.a}" ${b.url ? `title="${esc(b.url)}"` : ""}>${esc(b.t)}${b.a === "open" ? " ↗" : ""}</button>`).join("")}</div>`).join("")}</div>`;
  }
  // landing: the exact promised result, in the user's context (never a generic homepage)
  function fiLand(app, j) {
    const g = G(), us = viewer(g), w = us.want;
    if (j === "A") { app.g.q = ["قط", w.color, w.ageMax && w.ageMax <= 6 ? "صغير" : "", "للتبني في", us.city].filter(Boolean).join(" "); app.g.f = {}; app.g.tab = "all"; g.addRecent(us.id, app.g.q); return app.go("gSearch"); }
    if (j === "B") { let L = g.items.find(i => i.kind === "lost" && i.by === us.id); if (!L) L = g.newLostRequest(us.id, { color: w.color || "أبيض" }); const m = g.matchesFor(L)[0]; return m ? app.go("gMatchView", { id: m.id }) : app.go("gMatch"); }
    if (j === "C") return app.go("gProduct", { id: w.product });
    if (j === "D") return app.go("gComm", { id: us.comm });
    if (j === "R") { const c = g.personaCrit(us); app.g.rn = { cat: c.cat, city: c.city || us.city, color: c.color || "", age: c.ageMax ? String(c.ageMax) : "", pid: c.pid, comm: c.comm }; return app.go("gRadarNew"); }
    if (j === "E") { const r = g.items.find(i => i.kind === "rescue" && i.city === us.city && !i.dupOf) || g.items.find(i => i.kind === "rescue"); return app.go("gMatchView", { id: g.volunteersFor(r)[0]?.id || "v:" + r.id + "|" + us.id }); }
    app.g.q = `للتبني في ${us.city}`; app.g.f = {}; app.g.tab = "all"; return app.go("gSearch");
  }
  const narr = (e, g) => { const K = GR(), F = x => K.FEATURES[x] || x, V = NG().VAR_AR, C = NG().CTX_AR; return ({
    reach: () => `💬 كان في «${C[e.ctx] || "محادثة"}» (نية ${pct(e.int)}). ظهرت له بطاقة «${V[e.v] || "نص"}» لـ${F(e.feature)}: صلتها بالسياق ${pct(e.rel)}، يقرأها في ${sec1(e.tu || 0)}، احتمال النقر ${pct(e.p)}.`,
    click: () => "👆 ضغط على البطاقة (قرر أن القيمة تستاهل).", load: () => (e.ok ? `⏳ الصفحة حمّلت خلال ${sec1(e.s)}.` : `🐢 الصفحة تأخرت (${sec1(e.s)}).`), visit: () => "📱 وصل لشاشة الوصول مباشرة (نفس موضوع المحادثة).",
    value: () => (e.ok ? `✅ وصل للنتيجة الموعودة بعد ${sec1(e.s)} و${ar(e.clicks || 1)} نقرات${e.conf ? " (ارتبك قليلاً)" : ""}.` : `🫥 فتح الصفحة وما لقى النتيجة الموعودة.`),
    activate: () => `⭐ نفّذ إجراءً ذو معنى (${e.via || "حفظ"}) بعد ${sec1(e.s || 0)}.`, done: () => "🎯 حصل على حاجته: ما يحتاج يرجع.", return: () => `🔁 رجع (${K.REASONS[e.cause] || e.cause}) بعد ${ar(e.hrs || 0)} ساعة.`, notify: () => `🔔 وصله إشعار (${e.kind}).`,
    optout: () => "🔕 أوقف الإشعارات (تعب من التنبيهات).", reject: () => "⛔ ضغط «لا أريد نجدة»: ما راح تظهر له بطاقات ولا إشعارات.", share: () => "🔗 شارك نجدة مع مجتمعه.", radar_create: () => "📡 رادار جديد باسمه.",
    abandon: () => (e.stage === "card" ? `🙈 ما ضغط: ${K.REASONS[e.why] || e.why}.` : e.stage === "action" ? `🤷 وصل للقيمة بس ما سوّى شي (${sec1(e.s || 0)}).` : e.why === "no_alerts" ? "😴 فقد الاهتمام: ما وصله شي مفيد." : `🚪 ضغط وخرج قبل القيمة: ${K.REASONS[e.why] || e.why}.`) })[e.type]?.() || ""; };
  const storyHtml = (g, uid, lim = 14) => { const ev = g.journeyOf(uid).filter(e => e.type !== "notify" || true).slice(-lim); return ev.length ? `<ol class="fi-story">${ev.map((e, i) => `<li style="animation-delay:${i * 0.45}s"><span class="fi-t">${ago(g, e.t)}</span>${esc(narr(e, g))}</li>`).join("")}</ol>` : '<p class="hint">ما فيه أحداث لهذا المستخدم بعد. شغّل المحاكاة (⏩) أو اضغط «مستخدم يتفاعل».</p>'; };
  function nextActive(g, from) { for (let k = 0; k < 8; k++) { const cl = g.log.filter(e => e.type === "click" && e.u && e.u !== g.viewer).map(e => e.u), pool = [...new Set(cl)]; if (pool.length) return pool[(pool.indexOf(from) + 1) % pool.length] || pool[0]; g.funnelOn = true; g.tick(72); } return g.viewer; }
  const tlRow = (lab, tgt, val, ok) => `<div class="fi-tr ${ok ? "ok" : "no"}"><span>${lab}</span><div class="fi-bar"><i style="width:${Math.min(100, (val / Math.max(tgt * 1.6, 1)) * 100)}%"></i><u style="left:${(tgt / (tgt * 1.6)) * 100}%"></u></div><b>${sec1(val)} / هدف ${ar(tgt)}ث ${ok ? "✓" : "✗"}</b></div>`;
  S.gFI = (app) => {
    const g = G(), u = viewer(g), K = NG(), f = (app.g.fi ||= { ctx: PCTX[u.gp] || "adopt", v: "preview", cta: "specific" }); f.live = false;
    const cx = { c: f.ctx, int: f.ctx === "chatter" ? 0.1 : 0.7 }, j = CTXJ[f.ctx] || g.pickJourney(u), val = g.value(u, j), worth = g.worth(j, val), rej = g.fu[u.id]?.rejected, P = { ...K.ARM_DESIGN.fi, cta: f.cta, variant: f.v };
    const silent = !f.force && (f.ctx === "chatter" || !worth) && !rej, card = g.cardFor(j, worth || f.force ? f.v : "text", u, f.cta), bad = g.tgValid(card), why = f.ctx === "chatter" ? "المحادثة خارج مجال القطط: نجدة ما تتدخل." : "ما فيه نتيجة حقيقية تستاهل العرض الحين (لا معاينة وهمية ولا وفر مخترع).";
    const M = g.fiModel(u, g.fu[u.id] || { fat: 0, seen: {} }, P, j, card.v, card.buttons[0][0].t === "افتح نجدة" ? "generic" : f.cta, cx, val), tm = g.fiTimes(u, P, card.v), A = g.A, t3 = M.tU <= A.t3, t10 = tm.value <= A.t10, act = tm.value + 3 + 6;
    const body = rej ? `<div class="fi-silent">⛔ هذا المستخدم رفض نجدة بالكامل: لا بطاقات ولا إشعارات.<button class="btn sm" data-g="fiundo">↩ تراجع عن الرفض</button></div>` : silent ? `<div class="fi-silent">🤫 ${esc(why)}<small>نجدة تنتظر لحظة مناسبة بدل الإقحام.</small><button class="btn sm ghost" data-g="fiforce">اختبر الإقحام رغم ذلك</button></div>` : tgCard(card, g);
    return { html: head(app, "مختبر الانطباع الأول") + `<div class="scr g-scr fi-scr">
      <div class="g-intro"><b>${esc(u.name)}</b><small>${esc(GR().GP[u.gp])} · ${esc(u.city)} · ثقة ${pct(g.tr(u).trust)} · يفضّل البقاء في تيليجرام ${pct(g.tr(u).stay)}</small></div>
      ${sectionTitle("السياق الحالي للمحادثة")}${chips(Object.keys(K.CTX_AR).map(k => [k, CTX_SHORT[k]]), f.ctx, "fiset", "ctx")}${sectionTitle("تصميم البطاقة")}${chips(Object.keys(K.VAR_AR).map(k => [k, VAR_ICON[k] + " " + K.VAR_AR[k].split(" ")[0]]), f.v, "fiset", "v")}${chips([["specific", "دعوة محددة"], ["generic", "دعوة عامة"]], f.cta, "fiset", "cta")}
      <div class="g-tgwin"><div class="tgbar"><b>✈️ ${esc(g.comm(u.comm).name)}</b><small>مجتمع محاكى · ${ar(g.comm(u.comm).members || 60)} عضو</small></div>
        <div class="tgmsg in"><small>عضو آخر</small>${esc(f.ctx === "chatter" ? "وش رايكم بالدوري؟" : "الله يعينك، ما أدري وين أسأل")}</div>
        <div class="tgmsg in me"><small>${esc(u.name)}</small>${esc(K.CTX_LINE[f.ctx])}</div>${body}</div>
      ${!silent && !rej ? `<p class="fi-why">❓ لماذا الآن؟ <b>${esc(card.why)}</b> · ${bad.length ? `⚠️ ${esc(bad.join("، "))}` : "✅ مطابقة لحدود Telegram Bot API (نص، زر رابط t.me، بدون تسجيل)"}</p>` : ""}
      ${sectionTitle("أول ٣ / ١٠ / ٣٠ ثانية (أهداف قابلة للتعديل)")}${tlRow("فهم القيمة", A.t3, M.tU, t3)}${tlRow("النتيجة الموعودة", A.t10, tm.value, t10)}${tlRow("إجراء ذو معنى", A.t30, act, act <= A.t30)}
      <p class="g-note">احتمال النقر لهذا المستخدم والبطاقة: <b>${pct(M.p)}</b> · الصلة ${pct(M.relv)} · النية ${pct(M.intent)} · الصبر ${sec1(tm.patience)} · عدد النقرات حتى النتيجة ${ar(tm.clicks)}. أهداف الزمن فرضيات، مو سلوك مضمون.</p>
      ${sectionTitle("شاهد مستخدماً افتراضياً")}<div class="g-acts two"><button class="btn pri" data-g="fiwatch">👁 مستخدم يتفاعل</button><button class="btn" data-g="fiadv">⏩ ٧٢ ساعة</button></div>${chips([["control", "نجدة الحالية"], ["treatment", "+ الميزات"], ["fi", "+ الانطباع الأول"]], g.demoPolicy || "treatment", "fipol", "p")}${storyHtml(g, u.id)}
      <p class="end">🧪 محاكاة: لا اتصال بتيليجرام ولا بالإنتاج</p></div>` };
  };
  // actions: tap on the card = the real journey with a stopwatch; every step is logged as its own event (impression, click, load, value, activation)
  const FIACT = {
    fiset: (app, d) => { app.g.fi[d.k] = d.v; app.g.fi.force = false; return refresh(app); },
    fiforce: (app) => { app.g.fi.force = true; return refresh(app); },
    fipol: (app, d) => { G().demoPolicy = d.v === "treatment" ? null : d.v; app.toast("الخبرة في العالم الحي تغيّرت", "🧪"); return refresh(app); },
    fiadv: (app) => { const g = G(); g.funnelOn = true; g.tick(72); NS.growthPush?.(); return refresh(app); },
    fiwatch: (app) => { const g = G(); g.viewer = nextActive(g, g.viewer); store().apps.forEach(x => { x.g = { f: {} }; x.render(true); }); },
    fiundo: (app) => { const g = G(), s = g.fu[g.viewer]; if (s) s.rejected = false; return refresh(app); },
    filater: (app) => { const g = G(), u = viewer(g), f = app.g.fi, j = CTXJ[f.ctx] || "A", b = { u: u.id, j, feature: GR().JOURNEYS[j].feature, comm: u.comm, v: f.v, manual: true }; g.ev("reach", { ...b, cta: f.cta, ctx: f.ctx, rel: 1, int: 0.7, p: 0, tu: 0, fat: 0 }); g.ev("abandon", { ...b, why: "ignore", stage: "card" }); app.toast("سجّلنا: ما ضغط (لاحقاً)", "🙈"); },
    fireject: (app) => { const g = G(), u = viewer(g), f = app.g.fi, j = CTXJ[f.ctx] || "A", b = { u: u.id, j, feature: GR().JOURNEYS[j].feature, comm: u.comm, v: f.v, manual: true }; g.ev("reach", { ...b, cta: f.cta, ctx: f.ctx, rel: 1, int: 0.7, p: 0, tu: 0, fat: 0 }); (g.fu[u.id] ||= { stage: "none", imp: 0, visits: 0, last: -1, first: -1, act: false, j: null, fat: 0, seen: {}, ign: 0 }).rejected = true; g.ev("reject", { ...b, why: "reject_all" }); g.ev("abandon", { ...b, why: "reject_all", stage: "card" }); app.toast("نجدة ما راح تظهر لك مرة ثانية", "⛔"); return refresh(app); },
    fiopen: (app) => {
      const g = G(), u = viewer(g), f = app.g.fi, j = CTXJ[f.ctx] || "A", b = { u: u.id, j, feature: GR().JOURNEYS[j].feature, comm: u.comm, v: f.v, manual: true }, M = g.fiModel(u, { fat: 0, seen: {} }, NG().ARM_DESIGN.fi, j, f.v, f.cta, { c: f.ctx, int: 0.7 }, g.value(u, j));
      g.ev("reach", { ...b, cta: f.cta, ctx: f.ctx, rel: M.relv, int: 0.7, p: +M.p.toFixed(3), tu: +M.tU.toFixed(2), fat: 0 }); g.ev("click", { ...b, tu: +M.tU.toFixed(2) });
      app.g.fi = { ...f, live: true, t0: performance.now(), clicks: 1, valued: false, act: false, j, b }; return fiLand(app, j);
    },
    fiback: (app) => { const f = app.g.fi; f.live = false; while (app.stack.length && app.route.name !== "gFI") app.stack.pop(); return app.go("gFI"); },
  };
  // ---------------- Adoption pilot (production adoption card): the REAL reply before vs pilot, the website landing and what is measured ----------------
  S.gPilot = (app) => {
    const D = NS.pilotData, f = (app.g.pilot ||= { v: "after", empty: false, land: "" }), c = f.empty ? null : D[f.v];
    const bubble = !f.empty ? `<div class="fi-bot"><small>🤖 بوت نجدة · رسالة مؤقتة: تظهر لصاحب الطلب فقط</small><p>${esc(c.text).replace(/\n/g, "<br>")}</p></div><div class="fi-kb">${c.rows.map(r => `<div class="fi-row">${r.map(b => `<button class="fi-b" ${b.url ? `data-g="pilotland" data-url="${esc(b.url)}"` : ""}>${esc(b.t)}</button>`).join("")}</div>`).join("")}</div>`
      : f.v === "before" ? `<div class="fi-bot"><small>🤖 بوت نجدة · رسالة مؤقتة</small><p>${esc(D.beforeEmpty.text).replace(/\n/g, "<br>")}</p></div><div class="fi-silent">الرد الحالي يُرسل حتى بدون أي قطة مناسبة.</div>` : `<div class="fi-silent">🤫 ${esc(D.afterEmpty)}: ما فيه نتيجة مرتبة = ما نزعج أحداً.</div>`;
    const m = f.land.match(/\/(a\/([\w-]+)|adopt)\?([^#]*)/), q = m ? new URLSearchParams(m[3]) : null;
    const land = m ? `<div class="pl-land"><code dir="ltr">${esc(f.land)}</code>${m[2] ? `<p>📄 صفحة القط نفسه (${esc((D.cases.find(x => x.id === m[2]) || {}).name || "")}) مباشرة، بدون صفحة رئيسية.</p>` : `<p>📋 قائمة التبني مفلترة على طلبه: <b>${esc(q.get("ct") || "")}</b>${q.get("ag") ? " · صغير" : ""}، مرتبة حسب المطابقة:</p><ol>${D.cases.map(x => `<li>${esc(x.line)}</li>`).join("")}</ol>`}
      <button class="fi-b" data-g="pilotalert">🔔 نبهني لو نزلت قطة جديدة في ${esc(q ? q.get("ct") || "الرياض" : "الرياض")}</button><small>ضغطة وحدة: لو الإشعارات شغالة يتفعّل مباشرة، وإلا يطلب الإذن مرة وحدة ثم يكمل. بدون تسجيل بوت.</small>${f.alert ? `<div class="fi-why">✅ تفعيل حقيقي: «تنبيه تبني محفوظ». يُحسب مرة وحدة لهذا الشخص.</div>` : ""}</div>` : "";
    return { html: head(app, "تجربة بطاقة التبني") + `<div class="scr g-scr fi-scr">
      ${sectionTitle("الرد داخل القروب")}${chips([["after", "🎯 بطاقة التجربة"], ["before", "🕘 الرد الحالي (قبل)"]], f.v, "pilotset", "v")}${chips([[0, "فيه قطط مناسبة"], [1, "ما فيه قطط مناسبة"]].map(([v, l]) => [String(v), l]), f.empty ? "1" : "0", "pilotset", "empty")}
      <div class="g-tgwin"><div class="tgbar"><b>✈️ مجتمع تجريبي</b><small>التجربة تشتغل بس في قروب وافق مشرفوه وفعّله صاحب نجدة</small></div>
        <div class="tgmsg">${esc(D.request)}<small>عضو لم يبدأ البوت من قبل</small></div>${bubble}</div>
      ${land}${sectionTitle("وش يُقاس (حقيقي، من الموقع)")}
      <ol class="fi-story"><li><b>زائر فريد</b>: أول لمسة من معرّف المجتمع <code>${esc(D.sid)}</code> (٦ خانات عشوائية، فريد لكل مجتمع). أول مجتمع يغلب، لا يُستبدل.</li>
        <li><b>تفعيل ذو معنى</b>: تنبيه تبني محفوظ، أو طلب تبني مرسل (يتأكد منه السيرفر في قاعدة البيانات). فتح صفحة أو مشاهدة قطة <b>لا</b> يُحسب.</li>
        <li><b>احتفاظ ٧ أيام</b>: زيارة في يوم تقويمي من ١ إلى ٧ بعد يوم أول لمسة، تُحسب فقط للدفعات التي مرّ عليها ٨ أيام.</li>
        <li><b>سلامة</b>: رد خاص فقط، مفتاح إيقاف عام، سقف يومي للمجتمع، سقف أسبوعي (٢) للشخص، وزر «لا ترد علي».</li></ol>
      <p class="g-note">هذي الشاشة تعرض نص الرد الحقيقي من الكود. الأرقام الحقيقية تظهر بعد التجربة من <code>/assist stats</code>، ولا فيها أي أرقام محاكاة.</p></div>`, title: "تجربة بطاقة التبني" };
  };
  FIACT.pilotset = (app, d) => { const p = (app.g.pilot ||= { v: "after", empty: false, land: "" }); if (d.k === "empty") p.empty = d.v === "1"; else p[d.k] = d.v; p.land = ""; p.alert = false; return refresh(app); };
  FIACT.pilotland = (app, d) => { const p = app.g.pilot; p.land = d.url; p.alert = false; return refresh(app); };
  FIACT.pilotalert = (app) => { app.g.pilot.alert = true; return refresh(app); };
  const _act = NS.growthAct;
  NS.growthAct = (app, a, d) => { if (FIACT[a]) return FIACT[a](app, d); const f = app.g?.fi; if (f?.live) f.clicks++; const r = _act(app, a, d); if (f?.live && !f.act && PERSIST.has(a) && !(a === "mfb" && d.v !== "1")) { f.act = true; const s = (f.vs || 0) + (performance.now() - (f.valuedAt || performance.now())) / 1000; G().ev("activate", { ...f.b, via: a, kind: "persist", s: +s.toFixed(1) }); app.toast(`⭐ إجراء ذو معنى خلال ${ar(Math.round(s * 10) / 10)} ثانية`, "⭐"); } return r; };
  const _scr = A.screen;
  A.screen = function () {
    const r = _scr.call(this), f = this.g?.fi; if (!f?.live || this.route.name === "gFI" || !/^g/.test(this.route.name) || !r.html) return r;
    const g = G(); let s = f.vs || 0;
    if (!f.valued) { // the result is shown instantly after the tap; its simulated load time comes from this user's network/landing model, the action time after it is the user's own real time
      const us = g.user(f.b.u), tm = g.fiTimes(us, { ...NG().ARM_DESIGN.fi }, f.v); s = tm.value; f.valued = true; f.valuedAt = performance.now(); f.vs = s; g.ev("load", { ...f.b, s: +tm.load.toFixed(1), ok: true }); g.ev("visit", { ...f.b, first: true, s: +tm.load.toFixed(1) }); g.ev("value", { ...f.b, ok: g.value(us, f.j).n > 0, s: +s.toFixed(1), clicks: f.clicks });
    }
    const hud = `<div class="fi-hud"><b>⏱ ${sec1(f.vs ?? s)}</b> حتى النتيجة (محاكاة شبكتك) · ${ar(f.clicks)} نقرات · ${f.act ? "⭐ نفّذت إجراء ذو معنى" : "نفّذ إجراءً (فعّل/تابع/احفظ) لتسجيل التفعيل"}<small>من المحادثة: «${esc(NG().CTX_LINE[f.ctx])}»</small><span><button data-g="fiback">↩ للمحادثة</button></span></div>`;
    r.html = r.html.replace('<div class="scr g-scr">', '<div class="scr g-scr">' + hud); return r;
  };
  const _hub2 = S.gHub; S.gHub = (app, r) => { const o = _hub2(app, r); o.html = o.html.replace('<div class="g-tiles">', '<div class="g-tiles"><button class="g-tile" data-g="go" data-to="gPilot"><span>🏠</span><b>تجربة بطاقة التبني</b><small>الرد الحقيقي في القروب ← الموقع</small></button>'); return o; };
  const _hub = S.gHub; S.gHub = (app, r) => { const o = _hub(app, r); o.html = o.html.replace('<div class="g-tiles">', '<div class="g-tiles"><button class="g-tile" data-g="go" data-to="gFI"><span>🎬</span><b>مختبر الانطباع الأول</b><small>بطاقات تيليجرام وأول ٣٠ ثانية</small></button>'); return o; };

  // ---------------- Growth analytics + sandbox panel ----------------
  const ctl = { timer: null, speed: 3, running: false };
  NS.growthPush = () => { const g = NS.growth; if (!g) return; const n = (g.notes[g.viewer] || [])[0]; if (n && !n.pushed && g.t - n.t < 2 * H) { n.pushed = true; store().apps.forEach(a => a.push({ icon: "🔔", text: n.text, force: true })); } };
  function loop() { const g = G(); g.funnelOn = true; g.tick(ctl.speed); NS.growthPush(); store().apps.forEach(a => { if (/^g(Hub|Radar|Live|Notes|Deals)$/.test(a.route.name) && !a.overlay && !a.el.contains(document.activeElement)) a.render(true); }); if (store().ui.panel === "growth") NS.studio.refreshPanel(true); }
  function start() { if (ctl.timer) return; ctl.running = true; ctl.timer = setInterval(loop, 900); }
  function pause() { clearInterval(ctl.timer); ctl.timer = null; ctl.running = false; }
  function reset(seed) { pause(); NS.growth = null; NS.growthEnsure(seed); store().apps.forEach(a => { a.g = { f: {} }; a.render(true); }); }
  const KPI = (l, v, s = "") => `<div class="gp-k"><b>${v}</b><span>${l}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  const exp = { preset: "base", seeds: 3, days: 14, running: false, progress: "", results: {}, rankW: null };
  const SEEDS = [11, 22, 33, 44, 55];
  function runExperiment(presets) {
    if (exp.running) return; exp.running = true; exp.results = {}; const jobs = [], runs = {};
    presets.forEach(p => SEEDS.slice(0, exp.seeds).forEach(s => jobs.push([p, s]))); let i = 0;
    const step = () => {
      if (i >= jobs.length) { presets.forEach(p => (exp.results[p] = NS.Growth.summarise({ runs: runs[p], preset: p, days: exp.days }))); exp.running = false; exp.progress = ""; return NS.studio.refreshPanel(); }
      const [p, s] = jobs[i++], r = NS.Growth.runOne({ seed: s, days: exp.days, preset: p }); delete r.g; (runs[p] ||= []).push(r);
      exp.progress = `${ar(i)}/${ar(jobs.length)}`; NS.studio.refreshPanel(true); setTimeout(step, 20);
    }; setTimeout(step, 20);
  }
  const PRESET_AR = { pessimistic: "متشائم", base: "أساسي", optimistic: "متفائل" }, COUNT_KEYS = new Set(["ret1000", "radar1000", "share1000", "ref1000"]);
  const RANK_AR = { repeat: "زيارة متكررة", act: "تفعيل", ctr: "CTR", d1: "احتفاظ D1", d7: "احتفاظ D7", share: "مشاركة" };
  const fmtS = (s, k) => (s && s.n ? (COUNT_KEYS.has(k) ? ar(Math.round(s.mean * 10) / 10) : pct(s.mean)) + (s.n > 1 ? ` ±${COUNT_KEYS.has(k) ? ar(Math.round(s.sd * 10) / 10) : ar(Math.round(s.sd * 100))}` : "") : "—");
  const fmtU = (m) => (m.uplift.n ? `${m.uplift.mean >= 0 ? "+" : "−"}${COUNT_KEYS.has(m.key) ? ar(Math.abs(Math.round(m.uplift.mean * 10) / 10)) : ar(Math.abs(Math.round(m.uplift.mean * 1000) / 10)) + "٪"}` : "—");
  function expHtml(g) {
    const F = GR().FEATURES, W = exp.rankW || g.rankW, done = Object.keys(exp.results);
    const ctl = `<div class="gp-ctl"><label>الإعداد${sel("expset", Object.keys(NS.Growth.PRESETS).map(k => [k, PRESET_AR[k]]), exp.preset).replace("<select ", '<select data-gp="expset" data-k="preset" ')}</label><label>عدد البذور${sel("expset", [["3", "٣"], ["5", "٥"]], String(exp.seeds)).replace("<select ", '<select data-gp="expset" data-k="seeds" ')}</label><label>الأيام${sel("expset", [["10", "١٠"], ["14", "١٤"], ["21", "٢١"]], String(exp.days)).replace("<select ", '<select data-gp="expset" data-k="days" ')}</label></div><div class="gp-ctl"><button class="btn pri" data-gp="exprun" ${exp.running ? "disabled" : ""}>▶ شغّل التجربة</button><button class="btn" data-gp="expall" ${exp.running ? "disabled" : ""}>قارن الإعدادات الثلاثة</button>${exp.running ? `<span class="hint">جارٍ التشغيل ${exp.progress}…</span>` : ""}</div>`;
    const wts = `<h5>أوزان ترتيب الميزات (قابلة للتعديل)</h5><div class="gp-as">${Object.keys(RANK_AR).map(k => `<label>${RANK_AR[k]}: <b>${ar(Math.round((W[k] || 0) * 100))}٪</b><input type="range" min="0" max="1" step="0.05" value="${W[k] || 0}" data-gp="rw" data-k="${k}"></label>`).join("")}</div><p class="hint">الأوزان تُرتّب فقط؛ كل المقاييس الفردية تبقى ظاهرة، وإعادة الترتيب لا تعيد تشغيل المحاكاة.</p>`;
    const res = done.map(p => {
      const r = exp.results[p], rk = NS.Growth.rank(r, W), top = Object.entries(rk.wins).sort((a, b) => b[1] - a[1]);
      return `<h5>نتيجة «${PRESET_AR[p]}» · ${ar(r.seeds.length)} بذور · ${ar(r.days)} يوم</h5><table class="gp-tbl"><thead><tr><th>المقياس</th><th>نجدة الحالية (٥٠٠)</th><th>+ الميزات الخمس (٥٠٠)</th><th>الفرق</th></tr></thead><tbody>${r.metrics.map(m => `<tr><td>${esc(m.label)}</td><td>${fmtS(m.control, m.key)}</td><td>${fmtS(m.treatment, m.key)}</td><td class="${m.uplift.n && m.uplift.mean > 0 ? "up" : "dn"}">${fmtU(m)} <small>(${ar(m.seedsPositive)}/${ar(m.seeds)})</small></td></tr>`).join("")}</tbody></table>
        <p class="hint">القيم: متوسط ± انحراف معياري عبر البذور. «الفرق» = (+الميزات) − الحالية، والقوسان عدد البذور اللي كان فيها الفرق موجباً. فرق ثابت الإشارة في كل البذور أقوى من فرق متوسط فقط.</p>
        <h5>مقاييس كل ميزة (المجموعة التجريبية)</h5><table class="gp-tbl"><thead><tr><th>الميزة</th><th>وصول</th><th>CTR</th><th>تفعيل</th><th>متكرر</th><th>D1</th><th>D7</th><th>مشاركة</th><th>الأولى</th></tr></thead><tbody>${r.featureMetrics.map(f => `<tr><td>${esc(F[f.feature])}</td><td>${ar(Math.round(f.reach.mean))}</td><td>${fmtS(f.ctr)}</td><td>${fmtS(f.act)}</td><td>${fmtS(f.repeat)}</td><td>${fmtS(f.d1)}</td><td>${fmtS(f.d7)}</td><td>${fmtS(f.share)}</td><td>${ar(rk.wins[f.feature] || 0)}/${ar(r.seeds.length)}</td></tr>`).join("")}</tbody></table><p class="hint">آخر عمود: كم مرة جاءت الميزة الأولى حسب الأوزان الحالية. ${top.length ? `الأعلى تكراراً: ${esc(F[top[0][0]])}` : ""}${top.length > 1 && top[0][1] === top[1][1] ? " (تعادل: لا فائز واضح)" : ""}.</p>`;
    }).join("");
    const cmp = done.length > 1 ? `<h5>مقارنة الإعدادات: فرق «لكل ١٠٠٠ عائد»</h5>${done.map(p => { const m = exp.results[p].metrics.find(x => x.key === "ret1000"); return `<div class="gp-row"><span>${PRESET_AR[p]}</span><span>${fmtU(m)}</span><b>${ar(m.seedsPositive)}/${ar(m.seeds)}</b></div>`; }).join("")}` : "";
    return `<h5>🧪 تجربة A/B غير منحازة (١٠٠٠ مستخدم: ٥٠٠ / ٥٠٠)</h5><p class="hint">نفس المستخدمين الافتراضيين، توزيع متوازن بالشخصية والمدينة، نفس فرصة الظهور والعالم والوقت. المجموعة الأولى ترى نجدة الحالية فقط، والثانية ترى نجدة + الميزات الخمس. العالم هنا بدون إجابات مضمونة: ما نضمن نتائج بحث ولا مطابقات.</p>${ctl}${exp.running && !done.length ? skeleton() : ""}${res}${cmp}${wts}`;
  }
  // ---------------- First Impression Lab: Growth panel (cards, context rules, 3-arm experiment, design grid) ----------------
  const fx = { preset: "base", seeds: 3, days: 35, running: false, progress: "", res: null, dres: null, dprog: "", drun: false, gf: "A", open: "" };
  const LOWER = new Set(["ttv", "landAb", "optout1000", "reject1000", "fatigue", "freq"]), CNT = new Set(["freq", "act1000", "ret7_1000", "ret30_1000", "optout1000", "reject1000", "done1000"]);
  const pch = (list, cur, act, k) => `<div class="chips">${list.map(([v, l]) => `<button class="chip ${cur === v ? "on" : ""}" data-gp="${act}" data-k="${k}" data-v="${esc(v)}">${l}</button>`).join("")}</div>`;
  const fv = (k, s) => (s && s.n && s.mean != null ? (k === "ttv" ? sec1(s.mean) : CNT.has(k) ? ar(Math.round(s.mean * 10) / 10) : pct(s.mean)) + (s.n > 1 ? ` <small>±${k === "ttv" || CNT.has(k) ? ar(Math.round(s.sd * 10) / 10) : ar(Math.round(s.sd * 100))}</small>` : "") : "—");
  const fd = (k, d) => (d && d.n ? `<span class="${(d.mean > 0) !== LOWER.has(k) ? "up" : "dn"}">${d.mean >= 0 ? "+" : "−"}${k === "ttv" ? sec1(Math.abs(d.mean)) : CNT.has(k) ? ar(Math.abs(Math.round(d.mean * 10) / 10)) : ar(Math.abs(Math.round(d.mean * 1000) / 10)) + "٪"}</span> <small>(${ar(d.pos)}/${ar(d.n)})</small>` : "—");
  const GROUPS = [["١) الانطباع والنقر", ["reach", "freq", "ctr", "m3"]], ["٢) تحميل الصفحة والقيمة", ["load", "value", "ttv", "m10", "landAb"]], ["٣) التفعيل ذو المعنى (نفس التعريف للجميع)", ["act", "m30", "act1000"]], ["٤) الاحتفاظ", ["ret7_1000", "ret30_1000", "d1", "d7", "d30"]], ["٥) النفور والاكتفاء", ["optout1000", "reject1000", "fatigue", "done1000"]]];
  const AX_AR = { variant: "تصميم البطاقة", cta: "الدعوة للإجراء", timing: "التوقيت", landing: "شاشة الوصول", friction: "الاحتكاك" };
  const LV_AR = { auto: "تلقائي (معاينة/مصغّرة)", specific: "محددة", generic: "عامة", moment: "لحظة المحادثة", random: "عشوائي (بدون سياق)", scheduled: "ملخص مسائي", deep: "النتيجة الموعودة مباشرة", feature: "شاشة الميزة (إعادة إدخال)", hub: "صفحة رئيسية عامة", none: "بدون", permission: "طلب إذن قبل القيمة", register: "تسجيل قبل القيمة" };
  const LV = l => LV_AR[l] || NG().VAR_AR[l] || l;
  function fxRun(all) {
    if (fx.running) return; fx.running = true; fx.res = null; const presets = all ? ["pessimistic", "base", "optimistic"] : [fx.preset], jobs = [], runs = {}, g0 = G().A, A = { t3: g0.t3, t10: g0.t10, t30: g0.t30, patience: g0.patience }; presets.forEach(p => SEEDS.slice(0, fx.seeds).forEach(s => jobs.push([p, s]))); let i = 0;
    const step = () => { if (i >= jobs.length) { fx.res = {}; presets.forEach(p => (fx.res[p] = NG().fiSummarise({ runs: runs[p], preset: p, days: fx.days, A }))); fx.running = false; fx.progress = ""; return NS.studio.refreshPanel(); }
      const [p, s] = jobs[i++]; (runs[p] ||= []).push(NG().fiRunSeed({ seed: s, days: fx.days, preset: p, A })); fx.progress = `${ar(i)}/${ar(jobs.length)}`; NS.studio.refreshPanel(true); setTimeout(step, 20); };
    setTimeout(step, 20);
  }
  function dgRun() {
    if (fx.drun) return; fx.drun = true; fx.dres = null; const jobs = NG().designJobs({ seeds: SEEDS.slice(0, fx.seeds) }), out = [], g0 = G().A, A = { t3: g0.t3, t10: g0.t10, t30: g0.t30, patience: g0.patience }; let i = 0;
    const step = () => { if (i >= jobs.length) { fx.dres = NG().designSummarise(out); fx.drun = false; fx.dprog = ""; return NS.studio.refreshPanel(); } out.push(NG().designRun(jobs[i++], { days: Math.min(fx.days, 21), preset: fx.preset, A })); fx.dprog = `${ar(i)}/${ar(jobs.length)}`; NS.studio.refreshPanel(true); setTimeout(step, 20); };
    setTimeout(step, 20);
  }
  const PCT_ = x => (x == null ? "—" : pct(x));
  function explain(c, all) {
    const o = [`CTR ${pct(c.ctr)} (المتوسط ${pct(all.ctr)})`]; if (c.rel - all.rel > 0.1) o.push(`صلة عالية بسياق المحادثة (${pct(c.rel)})`); else if (all.rel - c.rel > 0.1) o.push(`صلة ضعيفة بالسياق (${pct(c.rel)}): كثير يتجاهلها أو يرفضها`);
    if (all.tu - c.tu > 0.4) o.push(`تُفهم أسرع (${sec1(c.tu)})`); else if (c.tu - all.tu > 0.4) o.push(`تحتاج قراءة أطول (${sec1(c.tu)})`);
    if (c.valRate != null && all.valRate != null && c.valRate < all.valRate - 0.1) o.push(`كثيرون ينقرون ثم يخرجون قبل القيمة (${pct(c.valRate)} يصلون)`); if (c.actRate != null && all.actRate != null && c.actRate < all.actRate - 0.1) o.push(`القيمة تصل لكن التفعيل أقل (${pct(c.actRate)})`);
    if (c.rejRate > Math.max(0.01, all.rejRate * 1.5)) o.push(`رفض كامل أعلى (${pct(c.rejRate)} من الظهور)`); return o.join(" · ");
  }
  const cardsHtml = (title, rows) => { const R = rows.filter(r => r.imp >= 8); if (R.length < 2) return `<h5>${title}</h5><p class="hint">بيانات غير كافية.</p>`; const T = k => R.reduce((a, r) => a + r[k], 0), all = { ctr: T("clicks") / T("imp"), rel: R.reduce((a, r) => a + r.rel * r.imp, 0) / T("imp"), tu: R.reduce((a, r) => a + r.tu * r.imp, 0) / T("imp"), valRate: null, actRate: T("acts") / Math.max(1, T("clicks")), rejRate: T("rej") / T("imp") };
    const vr = R.filter(r => r.valRate != null); all.valRate = vr.length ? vr.reduce((a, r) => a + r.valRate * r.clicks, 0) / Math.max(1, vr.reduce((a, r) => a + r.clicks, 0)) : null; const best = R.slice(0, 3), worst = R.slice(-3).reverse(), F = GR().FEATURES;
    const row = (c, cls) => `<div class="fi-cardrow ${cls}"><b>${esc(F[c.feature] || c.feature)} · ${esc(NG().VAR_AR[c.v] || c.v)}</b><span>ظهور ${ar(c.imp)} · نقر ${pct(c.ctr)} · تفعيل/ظهور ${pct(c.perf)}</span><small>${esc(explain(c, all))}</small></div>`;
    return `<h5>${title}</h5><div class="fi-cards">${best.map(c => row(c, "best")).join("")}${worst.map(c => row(c, "worst")).join("")}</div>`; };
  function fiResults(r) {
    const M = Object.fromEntries(r.metrics), D = r.deltas, nm = { control: "نجدة الحالية", features: "+ الميزات الخمس", fi: "+ الميزات + الانطباع الأول" }, per = n => (k) => (r.members[n] ? (k / r.members[n]) * 1000 : 0);
    const head = `<tr><th>المقياس</th><th>${nm.control}</th><th>${nm.features}</th><th>${nm.fi}</th><th>ميزات − حالية</th><th>انطباع − حالية</th><th>انطباع − ميزات</th></tr>`;
    const rows = GROUPS.map(([t, ks]) => `<tr class="grp"><td colspan="7">${t}</td></tr>` + ks.map(k => `<tr><td>${esc(M[k])}</td><td>${fv(k, r.arms.control[k])}</td><td>${fv(k, r.arms.features[k])}</td><td>${fv(k, r.arms.fi[k])}</td><td>${fd(k, D["features-control"][k])}</td><td>${fd(k, D["fi-control"][k])}</td><td>${fd(k, D["fi-features"][k])}</td></tr>`).join("")).join("");
    const inc = ["act1000", "ret7_1000", "ret30_1000"].map(k => `<div class="gp-row"><span>${esc(M[k])}</span><span>انطباع − حالية: ${fd(k, D["fi-control"][k])}</span><span>ميزات − حالية: ${fd(k, D["features-control"][k])}</span></div>`).join("");
    const reasons = [...new Set(["control", "features", "fi"].flatMap(n => Object.keys(r.rejections[n])))].sort((a, b) => (r.rejections.fi[b] || 0) - (r.rejections.fi[a] || 0) || (r.rejections.control[b] || 0) - (r.rejections.control[a] || 0)).map(w => `<tr><td>${esc(GR().REASONS[w] || w)}</td>${["control", "features", "fi"].map(n => `<td>${ar(Math.round(per(n)(r.rejections[n][w] || 0)))}</td>`).join("")}</tr>`).join("");
    const stg = ["card", "load", "value", "action"].map((s, i) => `<tr><td>${["لم يضغط على البطاقة", "الصفحة لم تحمّل", "ضغط وخرج قبل القيمة", "وصل للقيمة بدون إجراء"][i]}</td>${["control", "features", "fi"].map(n => `<td>${ar(Math.round(per(n)(r.stages[n][s] || 0)))}</td>`).join("")}</tr>`).join("");
    const feats = [...new Set(["control", "features", "fi"].flatMap(n => Object.keys(r.byFeature[n])))].map(f => `<tr><td>${esc(GR().FEATURES[f] || f)}</td>${["control", "features", "fi"].map(n => `<td>${ar(Math.round(per(n)(r.byFeature[n][f] || 0) * 10) / 10)}</td>`).join("")}</tr>`).join("");
    const comm = Object.keys(r.byCommunity.fi).sort((a, b) => (r.byCommunity.fi[b] || 0) - (r.byCommunity.fi[a] || 0)).slice(0, 6).map(c => `<tr><td>${esc(c)}</td>${["control", "features", "fi"].map(n => `<td>${ar(r.byCommunity[n][c] || 0)}</td>`).join("")}</tr>`).join("");
    return `<h5>نتيجة «${PRESET_AR[r.preset]}» · ${ar(r.seeds.length)} بذور · ${ar(r.days)} يوم · ${ar(r.members.fi / r.seeds.length)} مستخدم لكل مجموعة تقريباً</h5>
      <div class="gp-warn alt">🧪 محاكاة: ${esc(r.note)} الأقواس = في كم بذرة كان الفرق موجباً. القيم: متوسط ± انحراف معياري عبر البذور.</div>
      <h5>الإضافة الصافية لكل ١٠٠٠ عضو (مقارنة بنجدة الحالية)</h5><div class="gp-box">${inc}</div><p class="hint">المفعَّل = أنهى إجراءً ذو معنى واحداً على الأقل (خدمة مستمرة كرادار/تتبع/متابعة، أو تواصل) بنفس التعريف في المجموعات الثلاث. المحتفَظ به = مفعَّل وعاد خلال النافذة المذكورة؛ لا يُحسب إلا من اكتملت نافذته. أرقام مجموعات التجربة: المجموعة الثانية والثالثة تحتفظ بكل خدمات نجدة الحالية.</p>
      <table class="gp-tbl fi-main"><thead>${head}</thead><tbody>${rows}</tbody></table>
      <h5>أين يتسرّب المستخدمون؟ (لكل ١٠٠٠ عضو)</h5><table class="gp-tbl"><thead><tr><th>المرحلة</th><th>الحالية</th><th>ميزات</th><th>ميزات+انطباع</th></tr></thead><tbody>${stg}</tbody></table>
      <h5>أسباب رفض البطاقة (لكل ١٠٠٠ عضو)</h5><table class="gp-tbl"><thead><tr><th>السبب</th><th>الحالية</th><th>ميزات</th><th>ميزات+انطباع</th></tr></thead><tbody>${reasons}</tbody></table><p class="hint">نجدة أمسكت عن العرض (لحظة غير مناسبة أو بدون قيمة حقيقية) ${ar(Math.round(per("fi")(r.withheld.fi)))} مرة لكل ١٠٠٠ عضو في المجموعة الثالثة.</p>
      <h5>مفعَّلون حسب الميزة (لكل ١٠٠٠)</h5><table class="gp-tbl"><thead><tr><th>الميزة</th><th>الحالية</th><th>ميزات</th><th>ميزات+انطباع</th></tr></thead><tbody>${feats}</tbody></table>
      <h5>مفعَّلون حسب المجتمع (أعلى ٦، أعداد مطلقة)</h5><table class="gp-tbl"><thead><tr><th>المجتمع</th><th>الحالية</th><th>ميزات</th><th>ميزات+انطباع</th></tr></thead><tbody>${comm}</tbody></table>
      ${cardsHtml("أفضل وأسوأ البطاقات (المجموعة الثالثة)", r.cards.fi)}${cardsHtml("أفضل وأسوأ البطاقات (المجموعة الثانية)", r.cards.features)}`;
  }
  function designHtml() {
    if (!fx.dres) return fx.drun ? skeleton() : ""; const rows = fx.dres.rows;
    return `<table class="gp-tbl"><thead><tr><th>المحور</th><th>الخيار</th><th>مفعَّلون/١٠٠٠</th><th>الفرق عن الافتراضي</th><th>CTR</th><th>زمن القيمة</th><th>تسرّب بعد النقر</th><th>رفض/١٠٠٠</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.isDefault ? "best" : ""}"><td>${AX_AR[r.axis]}</td><td>${esc(LV(r.level))}${r.isDefault ? " (الافتراضي)" : ""}</td><td>${fv("act1000", r.act1000)}</td><td>${r.isDefault ? "—" : fd("act1000", { ...r.dAct, pos: r.pos, n: r.n })}</td><td>${fv("ctr", r.ctr)}</td><td>${fv("ttv", r.ttv)}</td><td>${fv("landAb", r.landAb)}</td><td>${fv("reject1000", r.reject1000)}</td></tr>`).join("")}</tbody></table><p class="hint">كل صف يغيّر محوراً واحداً في مجموعة «ميزات + انطباع أول» ويبقي الباقي كما هو، على نفس البذور. لا تفترض أن الافتراضي هو الأفضل: اقرأ الفرق وعدد البذور.</p>`;
  }
  function fiLab(g) {
    const K = NG(), u = viewer(g), A = g.A, J = ["A", "R", "C", "B", "D"], jj = fx.gf, f0 = GR().JOURNEYS[jj].feature, F = GR().FEATURES;
    const gallery = K && ["text", "visual", "personal", "preview", "minimal"].map(v => { const c = g.cardFor(jj, v, u, "specific"), ok = g.worth(jj, g.value(u, jj)), bad = g.tgValid(c); return `<div class="fi-gcard"><h6>${VAR_ICON[v]} ${esc(K.VAR_AR[v])}${ok ? "" : ' <i class="fi-na">لن تُعرض الحين: لا قيمة حقيقية</i>'}</h6><div class="g-tgwin fi-mini">${tgCard(c, g)}</div><small>${bad.length ? "⚠️ " + esc(bad.join("، ")) : "✅ مطابقة لحدود Bot API"} · لماذا الآن: ${esc(c.why)}</small></div>`; }).join("");
    const ctxRows = Object.keys(K.CTX_AR).map(c => `<tr><td>${esc(K.CTX_AR[c])}</td><td>${CTXJ[c] ? esc(F[GR().JOURNEYS[CTXJ[c]].feature]) : "—"}</td><td>${CTXJ[c] ? "تُعرض فقط لو فيه نتيجة حقيقية" + (["adopt", "rescue", "missing"].includes(c) ? " (وإلا قائمة نجدة الحالية)" : "") : "نجدة تسكت"}</td></tr>`).join("");
    const w = g.wh || {};
    return `<h5>🎬 مختبر الانطباع الأول</h5><div class="gp-warn">🧪 كل ما هنا محاكاة: بطاقات تيليجرام مبنية من حالة المحرك الحية (بدون إرسال حقيقي)، وكل رقم فرضية قابلة للتعديل، مو دليل على عملاء حقيقيين.</div>
      <h5>بطاقات الميزات الخمس × خمسة تصاميم</h5>${pch(J.map(j => [j, GR().JOURNEYS[j].icon + " " + F[GR().JOURNEYS[j].feature]]), jj, "fig", "gf")}<p class="hint">المستخدم: ${esc(u.name)} (${esc(GR().GP[u.gp])}، ${esc(u.city)}). كل بطاقة تجاوب «ليش أضغط الحين؟» وتحمل زر «لا أريد نجدة».</p><div class="fi-gal">${gallery}</div>
      <h5>التقاط اللحظة المناسبة</h5><table class="gp-tbl"><thead><tr><th>سياق المحادثة</th><th>الميزة</th><th>الشرط</th></tr></thead><tbody>${ctxRows}</tbody></table><p class="hint">الكاشف يلتقط اللحظة بنسبة ${pct(A.detect)} ويخطئ في ${pct(A.fpos)} من السوالف (افتراضات الإعداد). حدود التكرار: ٣ بطاقات كحد أقصى، ٢٤ ساعة بين بطاقة وبطاقة، والتوقف بعد تجاهلين متتاليين.</p>
      <h5>أهداف الزمن (فرضيات قابلة للتعديل)</h5><div class="gp-ctl"><label>فهم القيمة (ث)<input type="number" min="1" max="10" value="${A.t3}" data-gp="tt" data-k="t3"></label><label>النتيجة (ث)<input type="number" min="3" max="30" value="${A.t10}" data-gp="tt" data-k="t10"></label><label>إجراء ذو معنى (ث)<input type="number" min="10" max="120" value="${A.t30}" data-gp="tt" data-k="t30"></label><label>الصبر الأساسي (ث)<input type="number" min="4" max="40" value="${A.patience}" data-gp="tt" data-k="patience"></label></div>
      <h5>شاهد مستخدماً افتراضياً في العالم الحي</h5><div class="gp-ctl"><button class="btn pri" data-gp="watch">👁 مستخدم يتفاعل</button><button class="btn" data-gp="adv72">⏩ ٧٢ ساعة</button></div>${pch([["control", "نجدة الحالية"], ["treatment", "+ الميزات"], ["fi", "+ الانطباع الأول"]], g.demoPolicy || "treatment", "pol", "p")}<p class="hint">الجوالات تعرض نفس المستخدم؛ افتح «مختبر الانطباع الأول» 🎬 من مركز نجدة لتجرّب الرحلة بنفسك بالضغط على البطاقة.</p>${storyHtml(g, g.viewer)}
      <h5>🧪 تجربة ثلاث مجموعات (١٠٠٠ مستخدم افتراضي)</h5><p class="hint">نفس المستخدمين والعالم والفرص، مقسومين بالتساوي (توازن بالشخصية والمدينة): ١) نجدة الحالية ٢) + الميزات الخمس مع بقاء كل الخدمات الحالية ٣) + الميزات + تحسين الانطباع الأول (سياق، توقيت، سقف تكرار، معاينة حقيقية). لا شيء مضمون: المجموعة الثالثة قد تفوز أو تخسر حسب الافتراضات.</p>
      <div class="gp-ctl"><label>الإعداد${sel("fxset", Object.keys(K.PRESETS).map(k => [k, PRESET_AR[k]]), fx.preset).replace("<select ", '<select data-gp="fxset" data-k="preset" ')}</label><label>البذور${sel("fxset", [["3", "٣"], ["5", "٥"]], String(fx.seeds)).replace("<select ", '<select data-gp="fxset" data-k="seeds" ')}</label><label>الأيام${sel("fxset", [["14", "١٤"], ["21", "٢١"], ["35", "٣٥"]], String(fx.days)).replace("<select ", '<select data-gp="fxset" data-k="days" ')}</label></div>
      <div class="gp-ctl"><button class="btn pri" data-gp="fxrun" ${fx.running ? "disabled" : ""}>▶ شغّل التجربة</button><button class="btn" data-gp="fxall" ${fx.running ? "disabled" : ""}>قارن الإعدادات الثلاثة</button>${fx.running ? `<span class="hint">جارٍ التشغيل ${fx.progress}…</span>` : ""}</div><p class="hint">احتفاظ اليوم ٣٠ والمفعَّلون المحتفَظ بهم خلال ٣٠ يوم يحتاجون ٣٥ يوماً.</p>
      ${fx.running && !fx.res ? skeleton() : ""}${fx.res ? Object.keys(fx.res).map(p => fiResults(fx.res[p])).join("") : ""}
      <h5>تجربة تصميم البطاقة (٥ محاور، على المجموعة الثالثة)</h5><p class="hint">تصميم البطاقة، الرسالة والدعوة، التوقيت، شاشة الوصول، والاحتكاك (طلب إذن/تسجيل قبل القيمة).</p><div class="gp-ctl"><button class="btn" data-gp="dgrun" ${fx.drun ? "disabled" : ""}>▶ شغّل تجربة التصميم</button>${fx.drun ? `<span class="hint">جارٍ التشغيل ${fx.dprog}…</span>` : ""}</div>${designHtml()}${hybridLab(g)}`;
  }

  // ---------------- Hybrid distribution: broad vs precision vs hybrid under one exposure budget ----------------
  Object.assign(fx, { budget: 4, hy: null, hrun: false, hprog: "", sw: null, srun: false, sprog: "" });
  function hyRun() {
    if (fx.hrun) return; fx.hrun = true; fx.hy = null; const runs = [], g0 = G().A, A = { t3: g0.t3, t10: g0.t10, t30: g0.t30, patience: g0.patience }, seeds = SEEDS.slice(0, fx.seeds); let i = 0;
    const step = () => { if (i >= seeds.length) { fx.hy = NG().fiSummarise({ runs, preset: fx.preset, days: Math.max(fx.days, 45), A, budget: fx.budget }); fx.hrun = false; fx.hprog = ""; return NS.studio.refreshPanel(); } runs.push(NG().fiRunSeed({ seed: seeds[i++], days: Math.max(fx.days, 45), preset: fx.preset, A, arms: 4, budget: fx.budget })); fx.hprog = `${ar(i)}/${ar(seeds.length)}`; NS.studio.refreshPanel(true); setTimeout(step, 20); };
    setTimeout(step, 20);
  }
  function swRun() {
    if (fx.srun) return; fx.srun = true; fx.sw = null; const jobs = NG().sweepJobs({ seeds: SEEDS.slice(0, fx.seeds) }), out = [], g0 = G().A, A = { t3: g0.t3, t10: g0.t10, t30: g0.t30, patience: g0.patience }; let i = 0;
    const step = () => { if (i >= jobs.length) { fx.sw = NG().sweepSummarise(out); fx.srun = false; fx.sprog = ""; return NS.studio.refreshPanel(); } out.push(NG().sweepRun(jobs[i++], { days: 21, preset: fx.preset, A })); fx.sprog = `${ar(i)}/${ar(jobs.length)}`; NS.studio.refreshPanel(true); setTimeout(step, 20); };
    setTimeout(step, 20);
  }
  const STRAT = { control: ["نجدة الحالية", "#8a9a94"], features: ["عريضة (+الميزات)", "#e8b26a"], fi: ["دقيقة (سياقية فقط)", "#5aa9e6"], hybrid: ["هجينة", "#58b894"] };
  // bubble chart: x = reach, y = meaningful activations per 1,000, bubble = retained (7d) per 1,000, label carries the full-rejection rate
  function tradeSvg(r) {
    const W = 330, H = 190, pad = 34, ns = r.names, pt = n => ({ n, x: r.arms[n].reach.mean || 0, y: r.arms[n].act1000.mean || 0, z: r.arms[n].ret7_1000.mean || 0, j: r.arms[n].reject1000.mean || 0 }), P = ns.map(pt), mx = Math.max(...P.map(p => p.x), 0.01) * 1.1, my = Math.max(...P.map(p => p.y), 1) * 1.2, mz = Math.max(...P.map(p => p.z), 1);
    return `<svg viewBox="0 0 ${W} ${H}" class="fi-svg" role="img" aria-label="رسم العلاقة بين الوصول والتفعيل والاحتفاظ والرفض"><line x1="${pad}" y1="${H - pad}" x2="${W - 8}" y2="${H - pad}" stroke="#486"/><line x1="${pad}" y1="8" x2="${pad}" y2="${H - pad}" stroke="#486"/><text x="${W / 2}" y="${H - 8}" fill="#9cc1b2" font-size="9" text-anchor="middle">الوصول (٪ من الأعضاء)</text><text x="10" y="${H / 2}" fill="#9cc1b2" font-size="9" transform="rotate(-90 10 ${H / 2})" text-anchor="middle">مفعَّلون لكل ١٠٠٠</text>${P.map(p => { const cx = pad + (p.x / mx) * (W - pad - 14), cy = H - pad - (p.y / my) * (H - pad - 14), rr = 5 + 13 * Math.sqrt(p.z / mz); return `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${STRAT[p.n][1]}" fill-opacity=".55" stroke="${STRAT[p.n][1]}"/><text x="${cx}" y="${cy - rr - 3}" fill="#e8f4ed" font-size="8.5" text-anchor="middle">${STRAT[p.n][0].split(" ")[0]} · رفض ${ar(Math.round(p.j * 10) / 10)}</text>`; }).join("")}</svg>`;
  }
  function hybridHtml(r) {
    const M = Object.fromEntries(r.metrics), ks = ["reach", "imp1000", "ctr", "act1000", "ret7_1000", "ret30_1000", "cov30", "ret30rate", "reject1000", "optout1000", "d7", "ttv"], ns = r.names;
    const rows = ks.map(k => `<tr><td>${esc(M[k])}</td>${ns.map(n => `<td>${fv(k === "cov30" || k === "ret30rate" ? "d1" : k, r.arms[n][k])}</td>`).join("")}<td>${fd(k, r.deltas["hybrid-control"][k])}</td><td>${fd(k, r.deltas["hybrid-features"][k])}</td><td>${fd(k, r.deltas["hybrid-fi"][k])}</td></tr>`).join("");
    return `<h5>الاستراتيجيات الثلاث بميزانية ظهور واحدة (${ar(r.budget)} بطاقات كحد أقصى لكل مستخدم) · «${PRESET_AR[r.preset]}» · ${ar(r.seeds.length)} بذور · ${ar(r.days)} يوم</h5>
      <div class="gp-warn alt">🧪 ${esc(r.note)} <b>العريضة</b> = توزيع نجدة الحالي كما هو + الميزات. <b>الدقيقة</b> = بطاقات سياقية فقط. <b>الهجينة</b> = العريضة كما هي بدون إلغاء أي فرصة + بطاقات سياقية حين تكون ذات صلة فعلاً. الظهور لكل ١٠٠٠ يوضّح تكافؤ الميزانية.</div>
      ${tradeSvg(r)}<p class="hint">الحجم = المحتفَظ بهم خلال ٧ أيام لكل ١٠٠٠، والتسمية تحمل معدل الرفض الكامل لكل ١٠٠٠.</p>
      <table class="gp-tbl fi-main"><thead><tr><th>المقياس (مطلق لكل ١٠٠٠ عضو)</th>${ns.map(n => `<th>${STRAT[n][0]}</th>`).join("")}<th>هجينة − حالية</th><th>هجينة − عريضة</th><th>هجينة − دقيقة</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="hint">اقرأ الاحتفاظ خلال ٣٠ يوم مع «اكتملت نافذتهم»: الاستراتيجية الأسرع في التفعيل يكتمل لها عدد أكبر من النوافذ، فقارن أيضاً «العودة من اكتملت نافذتهم». زيادة التنبيهات تعني أيضاً إيقاف إشعارات أعلى. لا شيء مضبوط ليفوز الهجين؛ إن خسر في مقياس يظهر هنا.</p>`;
  }
  const PAR_AR = { minInt: "عتبة الصلة (نية المحادثة ≥)", cap: "سقف التكرار (بطاقات/مستخدم)" };
  function sweepHtml() {
    if (!fx.sw) return fx.srun ? skeleton() : ""; const nm = { features: "عريضة", fi: "دقيقة", hybrid: "هجينة" };
    return `<table class="gp-tbl"><thead><tr><th>الاستراتيجية</th><th>المعامل</th><th>القيمة</th><th>وصول</th><th>ظهور/١٠٠٠</th><th>مفعَّلون/١٠٠٠</th><th>محتفَظ ٧ أيام/١٠٠٠</th><th>رفض كامل/١٠٠٠</th></tr></thead><tbody>${fx.sw.rows.map(r => `<tr><td>${nm[r.arm]}</td><td>${PAR_AR[r.param]}</td><td>${ar(r.value)}</td><td>${fv("reach", r.reach)}</td><td>${fv("act1000", r.imp1000)}</td><td>${fv("act1000", r.act1000)}</td><td>${fv("act1000", r.ret7_1000)}</td><td>${fv("reject1000", r.reject1000)}</td></tr>`).join("")}</tbody></table><p class="hint">معامل واحد يتغير في كل صف والباقي افتراضي (العتبة ٠٫٣ والسقف ٤). التغيير في العتبة لا ينطبق على العريضة.</p>`;
  }
  function hybridLab(g) {
    return `<h5>🔀 استراتيجية التوزيع الهجينة: عريضة × دقيقة × هجينة</h5><p class="hint">نفس المستخدمين (٢٥٠ لكل مجموعة)، نفس فرص الظهور وسقف الظهور لكل مستخدم. الهجينة لا تستبدل ولا تكتم أي فرصة توزيع حالية.</p>
      <div class="gp-ctl"><label>سقف البطاقات${sel("fxset", [["2", "٢"], ["3", "٣"], ["4", "٤"], ["6", "٦"]], String(fx.budget)).replace("<select ", '<select data-gp="fxset" data-k="budget" ')}</label><button class="btn pri" data-gp="hyrun" ${fx.hrun ? "disabled" : ""}>▶ قارن الاستراتيجيات</button><button class="btn" data-gp="swrun" ${fx.srun ? "disabled" : ""}>▶ عتبات الصلة وسقوف التكرار</button>${fx.hrun ? `<span class="hint">جارٍ ${fx.hprog}…</span>` : ""}${fx.srun ? `<span class="hint">جارٍ ${fx.sprog}…</span>` : ""}</div>
      ${fx.hrun && !fx.hy ? skeleton() : ""}${fx.hy ? hybridHtml(fx.hy) : ""}${sweepHtml()}`;
  }

  function panel() {
    const g = G(), a = g.analytics(), F = GR().FEATURES, GP = GR().GP, u = g.user(g.viewer), fmt = x => (x == null ? "—" : pct(x)), maxR = Math.max(1, ...a.table.map(t => t.reach));
    const ev = g.log.slice(-10).reverse(), uj = g.journeyOf(g.viewer).slice(-6).reverse(), rk = {}; a.ranked.forEach(t => (rk[t.feature] = t));
    const win = w => (w.of ? `${ar(w.n)}/${ar(w.of)}` : "نافذة لم تكتمل بعد");
    return `<div class="gp"><div class="gp-warn">🧪 محاكاة سلوكية بافتراضات قابلة للتعديل. الأرقام ناتجة عن أحداث المحاكاة، <b>مو نتائج نمو حقيقية</b> ولا دليل على سلوك مستخدمين فعليين.</div>
      ${fiLab(g)}
      ${expHtml(g)}
      <h5>العرض الحي (سيناريو توضيحي مُنسّق، مو قياس)</h5><div class="gp-warn alt">هذا العالم فيه أمثلة مضمونة للعرض (قطط بيضاء بالرياض، أزواج مفقود/معثور). لا تقارن به نتائج: استخدم التجربة أعلاه.</div>
      <div class="gp-ctl"><button class="btn ${ctl.running ? "" : "pri"}" data-gp="${ctl.running ? "pause" : "start"}">${ctl.running ? "⏸ إيقاف" : "▶ تشغيل"}</button><button class="btn" data-gp="step">⏩ يوم</button><button class="btn danger" data-gp="reset">↺ تصفير</button><label>السرعة ×${ar(ctl.speed)}<input type="range" min="1" max="24" value="${ctl.speed}" data-gp="speed"></label></div>
      <div class="gp-ctl"><span class="hint">افتراضات:</span>${Object.keys(NS.Growth.PRESETS).map(k => `<button class="btn sm ghost" data-gp="preset" data-v="${k}">${PRESET_AR[k]}</button>`).join("")}</div>
      <p class="gp-time">اليوم ${ar(Math.floor(a.hours / 24) + 1)} · ${ar(a.hours)} ساعة محاكاة · ${ar(a.members)} مستخدم افتراضي · ${ar(g.comms.length)} مجتمع · ${ar(a.events)} حدث</p>
      <h5>قمع الاكتساب (من تيليجرام)</h5><div class="gp-kpis">${KPI("وصلتهم بطاقة نجدة", ar(a.reachUsers), `${ar(a.impressions)} ظهور`)}${KPI("ضغطوا (CTR)", pct(a.impressions ? a.clicks / a.impressions : null), ar(a.clicks) + " نقرة")}${KPI("زيارة أولى", ar(a.firstVisits))}${KPI("تفعيل", pct(a.firstVisits ? a.activations / a.firstVisits : null), ar(a.activations))}${KPI("اشتراكات رادار", ar(a.radarSubs))}${KPI("زيارة متكررة", ar(a.repeatUsers))}${KPI("احتفاظ D1", fmt(a.d1.rate), win(a.d1))}${KPI("احتفاظ D7", fmt(a.d7.rate), win(a.d7))}${KPI("عودة خلال ٧ أيام", fmt(a.w7.rate), win(a.w7))}${KPI("احتفاظ D30", fmt(a.d30.rate), win(a.d30))}${KPI("زمن أول قيمة", a.fi.ttv == null ? "—" : sec1(a.fi.ttv), a.fi.clicksToValue ? ar(Math.round(a.fi.clicksToValue * 10) / 10) + " نقرات" : "")}${KPI("تسرّب بعد النقر", pct(a.clicks ? a.fi.landingAbandon / a.clicks : null), ar(a.fi.landingAbandon))}${KPI("إيقاف إشعارات", ar(a.fi.optouts))}${KPI("رفض نجدة", ar(a.fi.rejects))}${KPI("مرهَقون", ar(a.fi.fatigued))}${KPI("تكرار الظهور", a.fi.frequency ? ar(Math.round(a.fi.frequency * 10) / 10) : "—")}</div>
      <p class="hint">التعريف (من أول زيارة f): <b>D1</b> = عودة داخل [f+٢٤س، f+٤٨س) · <b>D7</b> = عودة داخل [f+٧×٢٤س، f+٨×٢٤س) · <b>خلال ٧ أيام</b> = أي عودة في (f، f+٧×٢٤س]. تُحسب فقط لمن اكتملت نافذته. الزيارة الأولى ليست عودة.</p>
      <h5>مقارنة الميزات (كل المقاييس)</h5><table class="gp-tbl"><thead><tr><th>الميزة</th><th>وصول</th><th>CTR</th><th>تفعيل</th><th>متكرر</th><th>D1</th><th>D7</th><th>نقاط</th></tr></thead><tbody>${a.table.map(t => `<tr class="${rk[t.feature]?.rank === 1 ? "best" : ""}"><td>${esc(F[t.feature])}</td><td>${ar(t.reach)}${bar(t.reach, maxR)}</td><td>${pct(t.ctr)}</td><td>${fmt(t.visit ? t.actRate : null)}</td><td>${fmt(t.cohort ? t.repeat : null)}</td><td>${fmt(t.d1.rate)}</td><td>${fmt(t.d7.rate)}</td><td>${rk[t.feature] ? ar(rk[t.feature].score) + (rk[t.feature].rank === 1 ? " 🏆" : "") : "—"}</td></tr>`).join("")}</tbody></table><p class="hint">الترتيب يعتمد على الأوزان أدناه فقط؛ جولة واحدة وبذرة واحدة ما تكفي لإعلان فائز.</p>
      <h5>سبب العودة (حسب الميزة المسبّبة)</h5>${Object.keys(a.returnFeatures).length ? Object.entries(a.returnFeatures).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<div class="gp-row"><span>${esc(F[k] || k)}</span>${bar(n, Math.max(...Object.values(a.returnFeatures)))}<b>${ar(n)}</b></div>`).join("") : '<p class="hint">شغّل المحاكاة لتظهر العودة.</p>'}
      <h5>أسباب التسرّب</h5>${Object.keys(a.abandon).length ? Object.entries(a.abandon).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<div class="gp-row"><span>${esc(GR().REASONS[k] || k)}</span>${bar(n, Math.max(...Object.values(a.abandon)), "warn")}<b>${ar(n)}</b></div>`).join("") : '<p class="hint">لا تسرّب بعد.</p>'}
      <h5>حسب المجتمع (الأعلى وصولاً)</h5>${a.comms.slice().sort((x, y) => y.reach - x.reach).slice(0, 6).map(c => `<div class="gp-row"><span>${esc(c.name)}</span>${bar(c.reach, Math.max(1, ...a.comms.map(z => z.reach)))}<b>${ar(c.reach)}→${ar(c.visit)}→${ar(c.act)}</b></div>`).join("")}
      <h5>افتراضات سلوكية (قابلة للتعديل)</h5><div class="gp-as">${[["reach", "وصول البطاقة/ساعة", 0.002, 0.03, 0.002], ["ctr", "جاذبية البطاقة (CTR)", 0.1, 0.8, 0.02], ["activation", "ميل التفعيل", 0.2, 1, 0.02], ["notifVisit", "العودة بعد إشعار", 0.1, 0.9, 0.02], ["share", "ميل المشاركة", 0.02, 0.5, 0.02], ["refer", "تحويل الإحالة", 0.05, 0.8, 0.05]].map(([k, l, mn, mx, s]) => `<label>${l}: <b>${ar(g.A[k])}</b><input type="range" min="${mn}" max="${mx}" step="${s}" value="${g.A[k]}" data-gp="as" data-k="${k}"></label>`).join("")}</div><p class="hint">التعديل يؤثر على الساعات القادمة؛ «تصفير» يعيد التشغيل بنفس البذرة. التجارب تستخدم الإعداد المختار أعلاه وليس هذه الأشرطة.</p>
      <h5>المستخدمون الافتراضيون</h5><div class="gp-who"><select data-gp="persona">${Object.entries(GP).map(([k, l]) => `<option value="${k}" ${u.gp === k ? "selected" : ""}>${esc(l)} (${ar(g.byPersona(k).length)})</option>`).join("")}</select><select data-gp="user">${g.byPersona(u.gp).slice(0, 60).map(x => `<option value="${x.id}" ${x.id === u.id ? "selected" : ""}>${esc(x.name)} · ${esc(x.city)}</option>`).join("")}</select></div><p class="hint">المستخدم الحالي في الجوالات: <b>${esc(u.name)}</b> (${esc(GP[u.gp])}). رحلته:</p>${uj.length ? `<ol class="g-ev">${uj.map(e => `<li><b>${esc(e.type)}</b>${e.feature ? " · " + esc(F[e.feature] || e.feature) : ""}${e.cause ? " · " + esc(e.cause) : ""}${e.why ? " · " + esc(GR().REASONS[e.why] || e.why) : ""}</li>`).join("")}</ol>` : '<p class="hint">لا أحداث بعد.</p>'}
      <h5>الأحداث مباشرة</h5><ol class="g-ev live">${ev.map(e => `<li><b>${esc(e.type)}</b> ${e.feature ? esc(F[e.feature] || e.feature) : ""} ${e.comm ? "· " + esc(cname(g, e.comm)) : ""}</li>`).join("") || "<li>—</li>"}</ol>
      <p class="hint">كل البيانات اصطناعية ومعزولة عن الإنتاج وتيليجرام.</p></div>`;
  }
  panel.title = "📈 تحليلات النمو (محاكاة)";
  function onPanel(e) {
    const t = e.target.closest("[data-gp]"); if (!t) return; const d = t.dataset.gp, g = G(), sliders = ["speed", "as", "rw"], selects = ["persona", "user", "expset", "fxset", "tt"];
    if (e.type === "input" && !sliders.includes(d)) return; if (e.type === "change" && ![...sliders, ...selects].includes(d)) return; if (e.type === "click" && [...sliders, ...selects].includes(d)) return;
    if (d === "start") start(); else if (d === "pause") pause(); else if (d === "step") { g.funnelOn = true; g.tick(24); NS.growthPush(); }
    else if (d === "reset") reset(); else if (d === "speed") ctl.speed = +t.value; else if (d === "as") g.A[t.dataset.k] = +t.value;
    else if (d === "rw") { exp.rankW = { ...(exp.rankW || g.rankW), [t.dataset.k]: +t.value }; g.rankW = exp.rankW; }
    else if (d === "preset") Object.assign(g.A, NS.Growth.PRESETS[t.dataset.v]);
    else if (d === "expset") { exp[t.dataset.k] = t.dataset.k === "preset" ? t.value : +t.value; }
    else if (d === "fig") fx.gf = t.dataset.v; else if (d === "fxset") fx[t.dataset.k] = t.dataset.k === "preset" ? t.value : +t.value; else if (d === "tt") g.A[t.dataset.k] = Math.max(1, +t.value || g.A[t.dataset.k]);
    else if (d === "fxrun") fxRun(false); else if (d === "fxall") fxRun(true); else if (d === "dgrun") dgRun(); else if (d === "hyrun") hyRun(); else if (d === "swrun") swRun(); else if (d === "pol") g.demoPolicy = t.dataset.v === "treatment" ? null : t.dataset.v;
    else if (d === "watch") { g.viewer = nextActive(g, g.viewer); store().apps.forEach(x => { x.g = { f: {} }; x.render(true); }); } else if (d === "adv72") { g.funnelOn = true; g.tick(72); NS.growthPush?.(); }
    else if (d === "exprun") runExperiment([exp.preset]); else if (d === "expall") runExperiment(["pessimistic", "base", "optimistic"]);
    else if (d === "persona") { const l = g.byPersona(t.value); g.viewer = l[0].id; } else if (d === "user") g.viewer = t.value;
    if (e.type === "input") return;
    if (["persona", "user", "reset", "preset"].includes(d)) store().apps.forEach(x => { x.g = { f: {} }; x.render(true); });
    NS.studio.refreshPanel();
  }
  (() => { // studio.js already ran its ready hooks: wire in directly
    NS.studio.PANELS.growth = panel;
    const body = document.getElementById("panelbody"); ["click", "change", "input"].forEach(ev => body.addEventListener(ev, onPanel));
    const q = new URLSearchParams(location.search);
    if (q.get("panel") === "growth") { store().ui.panel = "growth"; NS.studio.refreshPanel(); document.querySelectorAll("[data-panel]").forEach(b => b.classList.toggle("on", b.dataset.panel === "growth")); }
    if (q.get("growth") === "run") { const g = G(); g.funnelOn = true; g.tick(24 * 3); start(); }
    store().apps.forEach(x => x.render(true));
  })();
})();
