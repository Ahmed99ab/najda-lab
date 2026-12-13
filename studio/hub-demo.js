// Najda Hub inside Najda Studio: the real hub-core/hub-ui code (copied by sync-hub.mjs) running on SYNTHETIC data, with a no-network adapter.
// The same screen renders in the iPhone, Android and Mini App frames; the adapter is the only platform-specific part (this is the contract a native shell implements).
(function () {
  const NS = window.NajdaStudio; let mods = null;
  const load = () => mods || (mods = Promise.all([import("./hub/hub-ui.js?v=28"), import("./hub/hub-core.js")]));
  const NOW = () => (NS.now ? NS.now() : Date.now());
  const DESC = { "إنقاذ": "فريق متطوعين ينقذون القطط المصابة ويوصلونها للعيادات. (وصف تجريبي)", "تبني": "قطط تدوّر بيت دافي، وقصص تبني ناجحة من الأعضاء. (وصف تجريبي)", "مفقود": "نساعد بعض نلاقي القطط الضايعة بسرعة. (وصف تجريبي)", "صور": "أحلى لقطات القطط من عدسات الأعضاء. (وصف تجريبي)", "عناية": "نصائح عناية وتغذية وصحة من أصحاب الخبرة. (وصف تجريبي)", "سوق": "سوق خيري لمستلزمات القطط، ريعه للإنقاذ. (وصف تجريبي)" };
  const POSTS = ["صور جديدة من اللقاء الأسبوعي، شكراً لكل من حضر", "نحتاج متطوع للنقل صباح الجمعة", "نتيجة الفحص طلعت سليمة والحمد لله", "نصيحة اليوم: ماء نظيف وطعام بعيد عن الرمل", "قصة نجاح: قطة الشارع صارت ملكة البيت"];
  const AGE = a => /شهور/.test(a) ? "صغير" : /سنة$/.test(a) ? "شاب" : /سنتين/.test(a) ? "شاب" : "بالغ";
  function items(s) {
    const t = NOW(), H = 3600000, out = [], SRC = { kind: "najda", name: "نجدة (تجربة)", url: "#" };
    s.adopt.forEach((a, i) => out.push({ id: "adopt:" + a.id, type: "adopt", title: a.cat, text: a.temper + ". يدور على أسرة تهتم فيه وتوفر له بيت هادي. (محتوى تجريبي)", city: a.city, at: t - (i * 2 + 1) * H, status: "open", media: { thumb: NS.art(a.art) }, source: SRC, tags: [AGE(a.age), a.gender, a.vaccinated && "مطعّم", a.neutered && "معقّم", a.temper.includes("يحب") && "يحب الحضن", a.temper.includes("لعّيب") && "يحب اللعب"].filter(Boolean), href: "#", facts: {} }));
    s.lost.forEach((l, i) => out.push({ id: "lost:" + l.id, type: "lost", title: `${l.kind === "lost" ? "مفقود" : "معثور عليه"}: ${l.cat}`, text: l.mark, city: l.city, at: t - (i * 3 + 2) * H, status: i === 2 ? "found" : "open", media: { thumb: NS.art(l.art) }, source: SRC, tags: i === 2 ? ["رجعت لأهلها"] : [l.mark], href: "#", facts: {} }));
    s.communities.slice(0, 6).forEach((c, ci) => POSTS.slice(0, 3).forEach((p, i) => out.push({ id: `tg:${c.id}:${i + 1}`, type: "community", title: `${p} (تجربة)`, text: `${p} في ${c.name}`, city: "", at: t - (ci * 2 + i + 1) * 4 * H, status: "open", media: i < 2 ? { thumb: NS.art(`post${c.id}${i}`) } : null, source: { kind: "telegram", name: c.name + " (تجربة)", url: "#", comm: c.id }, tags: [], href: "#", facts: {} })));
    return out;
  }
  NS.StudioHub = {
    async mount(host, app) {
      const [UI, core] = await load(); if (!host.isConnected) return; const TG = await import("./hub/hub-news.js");
      const all = items(app.s), flags = core.hubFlags({ all: true, ux2: true }), mem = NS.__hubMem || (NS.__hubMem = {}), comms = app.s.communities.slice(0, 6).map((c, i) => ({ id: c.id, name: c.name + " (تجربة)", url: "#", desc: DESC[c.topic] || "مجتمع تجريبي للقطط. (وصف تجريبي)", members: c.members, cover: NS.art("cover" + c.id), posts: 3, week: 3 + i, last: NOW() }));
      const deps = { resume: NS.__hubNav || null, onNav: n => { NS.__hubNav = n; }, api: "", layer: () => { const a = host.closest(".app") || host, p = a.parentElement || a; let L = p.querySelector(":scope > .hb-layer"); if (!L) { L = document.createElement("div"); L.className = "hb-layer"; L.style.cssText = "position:absolute;inset:0;transform:translateZ(0);pointer-events:none;z-index:50"; p.appendChild(L); } return L; },   /* outside .app: the Studio re-renders .app on live events and would remove the viewer */ flags, start: null, city: () => "الرياض", store: { get: k => mem[k] || null, set: (k, v) => { mem[k] = v; } }, prefs: null, token: async () => "studio",
        fetchJson: async (u, o) => { if (/\/hub\/social/.test(u)) return socDemo(TG, u, o, app); if (/\/hub\/tgnews/.test(u)) return tgnDemo(TG, u, o, app); if (/\/hub\/search/.test(u)) { const q = JSON.parse(o.body).q, r = core.hubSearch(q, all, { city: "الرياض", max: 30 }); return { ok: true, want: r.want, kinds: r.kinds, total: r.total, results: r.results }; }
          return { items: all, pulse: core.hubPulse(all, { supply: comms.length }, NOW()), communities: comms }; },
        openItem: it => app.toast(it.type === "adopt" ? "في الموقع الحقيقي يفتح تفاصيل القط وطلب التبني" : "في الموقع الحقيقي يفتح المنشور الأصلي على تلقرام", "🔗"), share: d => app.toast("مشاركة: " + d.title, "📤"), track: ev => app.track && app.track("hub_" + ev),
        token: async () => "demo", name: () => "أنا",
        act: (a) => { const t = document.createElement("div"); t.setAttribute("role", "status"); t.style.cssText = "position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:#0B7A5C;color:#fff;padding:10px 14px;border-radius:12px;z-index:99;font:600 13px system-ui;max-width:88%;text-align:center"; t.textContent = "في التطبيق الحقيقي: " + ({ rescue: "يفتح بلاغ الإنقاذ بخطوة واحدة", map: "يفتح الخريطة", vets: "يفتح العيادات", found: "يفتح نموذج «معثور عليها»", mine: "يفتح حالاتك", activity: "يفتح نشاطك وتنبيهاتك", settings: "يفتح الإعدادات" }[a] || a) + " (محاكاة)"; document.body.appendChild(t); setTimeout(() => t.remove(), 3500); },
        compose: (kind, d) => { const SO = NS.__soc; const n = 9000 + Math.floor(Math.random() * 900), c = { n, id: "ncase/" + n, ref: kind + ":composer" + n, col: kind === "found" ? "found" : kind, title: ((d.text || "حالة جديدة") + "").slice(0, 60) + " (تجربة)", sub: [d.city, "من مؤلف القصة"].filter(Boolean).join(" · "), city: d.city || "الرياض", at: Date.now(), img: d.photo || "" }; if (SO && SO.cases) SO.cases.unshift(c); window.dispatchEvent(new CustomEvent("najda-demo-case", { detail: c })); const t = document.createElement("div"); t.setAttribute("role", "status"); t.style.cssText = "position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:#0B7A5C;color:#fff;padding:10px 14px;border-radius:12px;z-index:99;font:600 13px system-ui;max-width:88%;text-align:center"; t.textContent = "في التطبيق الحقيقي يفتح نموذج نجدة الرسمي (" + kind + ") وصورتك ووصفك جاهزين فيه. هنا أنشأنا حالة تجريبية وحدة بدون تكرار."; document.body.appendChild(t); setTimeout(() => t.remove(), 4500);},
        embed: d => { d.innerHTML = `<div style="padding:14px;background:#eef6f2;border-radius:12px;direction:rtl">📨 منشور تلقرام (تجربة)<br><small>${d.dataset.post}</small></div>`; },
        act: (a) => app.toast(a === "rescue" ? "في الموقع الحقيقي يفتح بلاغ إنقاذ جديد" : "في الموقع الحقيقي يفتح بلاغ المفقودات/الملقوطات", "🐈"), link: p => "najda-demo:" + p, alert: async () => { app.toast("🔔 تم تفعيل التنبيه (تجربة)", "🔔"); return { ok: true }; } };
      UI.mountHub(host, deps);
    }
  };
})();

// Live Social Feed in the Studio: same hub-news.js rules as the Worker, in-memory data, no network. The Studio never loads the real Telegram widget.
function tgnDemo(TG, u, o, app) {
  const NS = window.NajdaStudio || window, S = NS.__tgn || (NS.__tgn = { seq: 0, cm: [], likes: new Set(), me: "me", last: 0,
    posts: Array.from({ length: 36 }, (_, i) => ({ c: ["catsksa", "catsjed", "ryd_cats"][i % 3], n: ["مجتمع تجربة ١", "مجتمع تجربة ٢", "مجتمع تجربة ٣"][i % 3], m: 1000 + i, t: Math.floor(Date.now() / 1000) - i * 1800, k: ["adopt", "lost", "rescue", "info", "found"][i % 5], urg: i % 5 === 2 && i < 8 ? 1 : 0, city: ["الرياض", "جدة", "الدمام"][i % 3], also: i % 4 === 0 ? [{ c: "ryd_cats", n: "مجتمع تجربة ٣", m: 3000 + i, t: Math.floor(Date.now() / 1000) - i * 1800 - 600 }] : [] })), cs: {}, dig: null });
  const sub = u.split("?")[0].replace(/^.*\/hub\/tgnews\/?/, ""), q = new URLSearchParams(u.split("?")[1] || ""), body = o && o.body ? JSON.parse(o.body) : {}, now = Date.now();
  const cnt = p => ({ ...p, likes: [...S.likes].filter(x => x.startsWith(p.c + "/" + p.m)).length + (p.m % 3), cm: S.cm.filter(c => c.post === p.c + "/" + p.m && !c.hidden).length, liked: S.likes.has(p.c + "/" + p.m + "|me") });
  const caseOf = p => { const c = S.cs[p.c + "/" + p.m]; return c && c.st !== "claimed" ? { case: { st: c.st, n: c.n, out: c.out } } : {}; };
  if (sub === "" && !(o && o.body)) {   // a GET may carry auth headers (o.headers) — only a body makes it a write
    const smart = q.get("sort") !== "new" && !q.get("after") && !q.get("before"); let l = [...S.posts].sort((a, b) => b.t - a.t || (a.c + a.m < b.c + b.m ? 1 : -1));
    const cat = q.get("cat"); if (cat === "resolved") l = l.filter(p => (S.cs[p.c + "/" + p.m] || {}).st === "resolved"); else if (cat) l = l.filter(p => p.k === cat); if (q.get("c")) l = l.filter(p => p.c === q.get("c") || p.also.some(x => x.c === q.get("c")));
    const b = (q.get("before") || "").split("|"), a = (q.get("after") || "").split("|"); if (b[0]) l = l.filter(p => p.t < +b[0] || (p.t === +b[0] && p.c + "/" + p.m < b[1])); if (a[0]) l = l.filter(p => p.t > +a[0]);
    if (smart) { const city = q.get("city") || "", sc = p => (p.urg ? 100 : 0) + (city && p.city === city ? 20 : 0) - (Date.now() / 1000 - p.t) / 3600; l.sort((x, y) => sc(y) - sc(x)); const off = +q.get("off") || 0; l = l.slice(off); }
    const more = l.length > 10; l = l.slice(0, 10); const r = { posts: l.map(p => ({ ...cnt(p), ...caseOf(p), ...(smart ? { why: [p.urg ? "عاجل" : "", q.get("city") && p.city === q.get("city") ? "في مدينتك" : ""].filter(Boolean) } : {}) })), more, order: smart ? "smart" : "new" }; if (!b[0] && !a[0] && !q.get("off")) r.comms = [...new Map(S.posts.map(p => [p.c, { c: p.c, n: p.n, posts: 12 }])).values()]; return r; }
  if (sub === "case") return { case: S.cs[q.get("id")] || null };
  if (sub === "digest" && !o) return S.dig ? { on: true, city: S.dig } : { on: false };
  if (sub === "digest") { if (body.on === false) { S.dig = null; return { ok: true, on: false }; } if (!body.city) return { ok: false, why: "city" }; S.dig = body.city; return { ok: true, on: true, city: body.city }; }
  if (sub.startsWith("case/")) { const act = sub.slice(5), id = body.id, c = S.cs[id];   // simulated: the code check passes on the second try, like editing the post then verifying
    if (act === "claim") { S.cs[id] = c || { st: "claimed", code: "NJ7K3QX", tries: 0 }; return { ok: true, st: S.cs[id].st, code: S.cs[id].code }; }
    if (!c) return { error: "forbidden" };
    if (act === "cancel") { delete S.cs[id]; return { ok: true }; }
    if (act === "verify") { if (c.st !== "claimed") return { ok: true, st: c.st, n: c.n }; if (++c.tries < 2) return { ok: false, why: "code_missing" }; c.st = "open"; c.n = 1200 + Object.keys(S.cs).length; return { ok: true, st: "open", n: c.n }; }
    if (act === "resolve") { const nt = TG.tgnClean(body.note); if (!nt.ok || nt.text.length < 10) return { ok: false, why: nt.ok ? "note_short" : nt.why }; Object.assign(c, { st: body.ev ? "resolved" : "pending", out: body.outcome }); return { ok: true, st: c.st }; } }
  if (sub === "comments") return { comments: TG.tgnThread(S.cm.filter(c => c.post === q.get("id")).map(c => ({ ...c, mine: c.uid === S.me }))) };
  if (sub === "notifs") return { replies: S.cm.filter(r => r.parent && S.cm.find(p => p.id === r.parent && p.uid === S.me) && r.uid !== S.me && r.at > (+q.get("since") || 0)).map(r => ({ id: r.id, post: r.post, name: r.name, text: r.text, at: r.at })) };
  if (sub === "like") { const k = body.id + "|me"; body.on === false ? S.likes.delete(k) : S.likes.add(k); return { ok: true, likes: [...S.likes].filter(x => x.startsWith(body.id + "|")).length + (+body.id.split("/")[1] % 3) }; }
  if (sub === "comment") { const cl = TG.tgnClean(body.text); if (!cl.ok) return { ok: false, why: cl.why }; const mine = S.cm.filter(c => c.uid === S.me), last = mine[mine.length - 1];
    const bad = TG.tgnSpam(cl.text, { today: mine.length, lastAt: last && last.at, lastText: last && last.text, lastTextAt: last && last.at }, now); if (bad) return { ok: false, why: bad };
    let parent = null; if (body.parent) { const pr = S.cm.find(c => c.id === body.parent); if (!pr) return { error: "bad parent" }; parent = pr.parent || pr.id; }
    const c = { id: ++S.seq, post: body.id, parent, uid: S.me, name: "أنت (تجربة)", text: cl.text, at: now }; S.cm.push(c);
    if (parent) { const pr = S.cm.find(x => x.id === parent); if (pr && pr.uid !== S.me) app.toast && app.toast("🔔 ردّ أحد على تعليقك", "↩️"); }
    return { ok: true, comment: c }; }
  if (sub === "delete") { S.cm = S.cm.filter(c => c.id !== body.id && c.parent !== body.id); return { ok: true }; }
  if (sub === "report") { return { ok: true }; }
  return { error: "not found" };
}


// Najda Social in the Studio: in-memory, SYNTHETIC (clearly labelled), no network. Same routes/shapes as the Worker so the real hub-social-ui.js runs unchanged.
function socDemo(TG, u, o, app) {
  const NS = window.NajdaStudio || window, now = Date.now(), H = 3600000;
  const pic = (a, b, t) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><text x="200" y="270" font-size="120" text-anchor="middle">${t}</text></svg>`);
  const S = NS.__soc || (NS.__soc = { seq: 100, me: "me", fol: new Set(), views: {}, log: {}, votes: {}, items: [
    { m: 1, kind: "story", by: "u1", name: "نورة (تجربة)", at: now - 2 * H, aud: "pub", imgs: [pic("#6D4AFF", "#E1306C", "🐈")], story: { ov: "صباح الخير", st: "🐾" }, body: "قطتي الجديدة (محتوى تجريبي)" },
    { m: 2, kind: "story", by: "u2", name: "سعد (تجربة)", at: now - 5 * H, aud: "pub", imgs: [pic("#0B7A5C", "#16382A", "😻")], story: { ov: "وصل البيت", st: "🏠" }, body: "" },
    { m: 3, kind: "disc", by: "u1", name: "نورة (تجربة)", at: now - 3 * H, aud: "pub", topic: "training", title: "كيف أعوّد قطتي على الرمل؟", body: "عمرها شهرين (سؤال تجريبي)", imgs: [] },
    { m: 4, kind: "disc", by: "u2", name: "سعد (تجربة)", at: now - 9 * H, aud: "pub", topic: "food", title: "كم مرة أطعم القطة الصغيرة باليوم؟", body: "", imgs: [] },
    { m: 5, kind: "photo", by: "u2", name: "سعد (تجربة)", at: now - 4 * H, aud: "pub", city: "الرياض", title: "نومة هادية", body: "صور تجريبية", imgs: [pic("#F7B733", "#E4572E", "😺"), pic("#1F6FEB", "#6D4AFF", "😸")] },
    { m: 6, kind: "clip", by: "u1", name: "نورة (تجربة)", at: now - 6 * H, aud: "pub", title: "قطة تلعب (مقطع تجريبي)", body: "", imgs: [], clip: { p: "yt", id: "demo", url: "#", embed: "about:blank", author: "قناة تجربة", own: true } },
    { m: 8, kind: "clip", by: "curated:yt", name: "اختيار نجدة", at: now - 8 * H, aud: "pub", title: "قطة صغيرة تلعب (اختيار تجريبي)", body: "", imgs: [], clip: { p: "yt", id: "demo2", url: "#", embed: "about:blank", author: "قناة تجربة", curated: true } },
    { m: 7, kind: "cat", by: "u2", name: "سعد (تجربة)", at: now - 20 * H, aud: "pub", title: "لولو", body: "مدلّلة وتحب الصوف", imgs: [pic("#C2185B", "#6D4AFF", "🐱")], cat: { breed: "شيرازي", personality: "مدلّلة وتحب الصوف", born: "2025-06", sex: "f" } } ] });
  const sub = u.split("?")[0].replace(/^.*\/hub\/social\/?/, ""), q = new URLSearchParams(u.split("?")[1] || ""), body = o && o.body ? JSON.parse(o.body) : {};
  const mine = it => it.by === S.me, vis = it => it.aud === "pub" || mine(it) || (it.aud === "fol" && S.fol.has(it.by)), live = it => it.kind !== "story" || now - it.at < 24 * H;
  const out = it => ({ id: "najda/" + it.m, c: "najda", likes: 0, cm: 0, liked: false, ...it, mine: mine(it), following: S.fol.has(it.by), views: (S.views[it.m] || []).length, myE: ((S.views[it.m] || []).find(v => v.me) || {}).e || "" });
  if (sub === "feed") { let l = S.items.filter(i => vis(i) && live(i)); const k = (q.get("kinds") || "").split(",").filter(x => ["disc", "cat", "story", "clip", "photo"].includes(x)); if (k.length) l = l.filter(i => k.includes(i.kind)); if (q.get("topic")) l = l.filter(i => i.topic === q.get("topic")); if (q.get("by") === "me") l = l.filter(mine);
    const tab = q.get("tab"); if (tab === "following") l = l.filter(i => S.fol.has(i.by) || mine(i)); if (tab === "nearby") l = l.filter(i => i.city === q.get("city")); l.sort((a, b) => b.at - a.at);
    const r = { items: l.filter(i => i.kind !== "story").map(out), more: false }; if (!q.get("before")) { const g = {}; S.items.filter(i => i.kind === "story" && vis(i) && live(i)).forEach(i => { (g[i.by] ||= { by: i.by, name: i.name, n: 0, at: 0, mine: mine(i), following: S.fol.has(i.by) }).n++; g[i.by].at = Math.max(g[i.by].at, i.at); }); r.stories = Object.values(g).sort((a, b) => b.mine - a.mine || b.at - a.at); } return r; }
  if (sub === "stories") return { items: S.items.filter(i => i.kind === "story" && i.by === q.get("by") && vis(i) && live(i)).map(out) };
  if (sub === "youtube/status") return { ok: true, configured: false, connected: false };
  if (sub === "media/cfg") return { ok: true, store: "d1", r2: false, kill: 0, maxMs: 8000, maxB: 1.9e6, px: 540, kbps: 420, q: "auto" };   // simulator: inline storage, same limits as staging without R2
  if (sub === "item") { const it = S.items.find(i => i.m === +q.get("m")); return it && vis(it) ? { item: out(it) } : { error: "none" }; }
  if (sub === "votes") return { votes: Object.fromEntries(Object.entries(S.votes).map(([c, v]) => [c, { n: v.size, mine: v.has("me") }])) };
  if (sub === "cat/log") return { log: (S.log[q.get("cat")] || []).map(x => ({ ...x })) };
  if (sub === "products") return { products: [{ id: 1, name: "رمل مكتّل (منتج تجريبي)", cat: "litter", aff: true, recs: 2, posts: 3, go: "#" }, { id: 2, name: "ريشة لعب (منتج تجريبي)", cat: "toys", aff: false, recs: 0, posts: 1, go: "#" }], cats: [["food", "أكل"], ["litter", "رمل وتنظيف"], ["toys", "ألعاب"], ["health", "عناية"], ["gear", "مستلزمات"], ["carrier", "نقل وسفر"]] };
  const demoPic = n => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><rect width="400" height="600" fill="hsl(${(n * 47) % 360},35%,32%)"/><text x="200" y="300" font-size="26" fill="#fff" text-anchor="middle" font-family="sans-serif">صورة تجريبية ${n}</text></svg>`);   // labelled placeholder, never a stock or fake cat photo
  if (sub === "cases" || sub === "cases/summary" || sub === "cases/pos") {   // synthetic demo cases (labelled): same cursor contract as the real /hub/social/cases
    if (!S.cases) { const cols = [["adopt", 120, "قطة للتبني", "الرياض"], ["rescue", 90, "قط يحتاج مساعدة", "جدة"], ["lost", 70, "قطة مفقودة", "الرياض"], ["found", 40, "قطة انلقت", "الدمام"]]; let n = 0; S.cases = []; for (const [col, cnt, t, c] of cols) for (let i = 0; i < cnt; i++) { n++; S.cases.push({ n, id: "ncase/" + n, ref: col + ":demo" + n, col, title: `${t} ${i + 1} (حالة تجريبية)`, sub: [c, col === "rescue" ? "تحتاج متطوع" : col === "found" ? "رجعت لأهلها 🎉" : ""].filter(Boolean).join(" · "), city: c, at: now - (i * 11 + n % 7) * 60000, img: n % 5 === 0 ? "" : n % 11 === 0 ? "/__demo-missing__.jpg" : demoPic(n), imgs: n % 9 === 0 ? [demoPic(n + 1)] : [], href: "#", st: "open", likes: 0, cm: 0, liked: false }); } S.cases.sort((x, y) => y.at - x.at || y.n - x.n); }
    if (sub === "cases/pos") return { ok: true }; const cy = q.get("city") || "", base = S.cases.filter(c => (!cy || c.city === cy) && (q.get("photo") !== "1" || c.img));
    if (sub === "cases/summary") { const res = {}; for (const c of ["adopt", "rescue", "lost", "found"]) { const l = base.filter(x => x.col === c), w = Math.max(+q.get("w_" + c) || 0, now - 3 * 864e5); const lp = l.filter(x => x.img); res[c] = { total: l.length, fresh: l.filter(x => x.at > w).length, pic: lp.length, fpic: lp.filter(x => x.at > w).length }; } return { cols: res }; }
    if (q.get("one")) { const c = S.cases.find(x => x.ref === q.get("one")); return c ? { item: c, gone: false, cur: `${c.at}_${c.n}` } : { error: "none" }; }
    const col = q.get("col"), l = base.filter(c => !col || col === "all" || c.col === col), lim = Math.min(+q.get("limit") || 20, 40), cur = v => { const m = /^(\d+)_(\d+)$/.exec(v || ""); return m ? [+m[1], +m[2]] : null; }, lt = (c, k, eq) => c.at < k[0] || (c.at === k[0] && (eq ? c.n <= k[1] : c.n < k[1])), gt = (c, k) => c.at > k[0] || (c.at === k[0] && c.n > k[1]);
    const from = cur(q.get("from")), before = cur(q.get("before")), after = cur(q.get("after")); let rows; if (after) rows = l.filter(c => gt(c, after)).slice(-lim); else if (from) rows = l.filter(c => lt(c, from, true)).slice(0, lim + 1); else if (before) rows = l.filter(c => lt(c, before)).slice(0, lim + 1); else rows = l.slice(0, lim + 1);
    const items = after ? rows : rows.slice(0, lim), head = items[0], rank = head ? l.filter(c => gt(c, [head.at, head.n])).length : 0, cc = r => `${r.at}_${r.n}`; return { items, total: l.length, rank, next: !after && rows.length > lim ? cc(rows[lim - 1]) : null, prev: rank > 0 && head ? cc(head) : null, resumed: false };
  }
  if (sub === "ev") return { ok: true };
  if (sub === "post") { const a = TG.tgnClean; const kind = body.kind, ok = t => (t == null || t === "" || a(t).ok); if (!ok(body.title) || !ok(body.body) || !ok(body.ov)) return { ok: false, why: "links" }; if (kind === "disc" && (!body.topic || String(body.title || "").length < 8)) return { ok: false, why: !body.topic ? "topic" : "short" };
    if (kind === "clip" && !body.video) { const m = /^https:\/\/(www\.)?(youtube\.com|youtu\.be|tiktok\.com|instagram\.com)\//.exec(String(body.url || "")); if (!m) return { ok: false, why: "clip_url" }; }
    if ((kind === "story" || kind === "photo") && !(body.photos || []).length && !body.video) return { ok: false, why: "photo" };
    const it = { prods: (body.prods || []).length ? [{ id: 1, name: "رمل مكتّل (منتج تجريبي)", cat: "litter", aff: true, rec: !!body.rec, go: "#" }] : undefined, m: ++S.seq, kind, by: S.me, name: "أنت (تجربة)", at: Date.now(), aud: body.aud || (kind === "cat" ? "me" : "pub"), topic: body.topic || "", city: body.city || "", title: body.title || body.name || "", body: body.body || body.personality || "", imgs: (body.photos || []).map(d => "data:image/jpeg;base64," + d),
      ...(kind === "story" ? { story: { ov: body.ov || "", st: body.st || "", ...(body.studio ? { studio: body.studio } : {}), ...(body.cat ? { cat: +body.cat, catName: "قطتي" } : {}) } } : {}), ...(kind === "clip" ? (body.video ? { title: body.title || "كليب (تجربة)", clip: { p: "nv", own: true, author: "أنت (تجربة)", url: "", embed: "", src: "data:" + body.video.mime + ";base64," + body.video.chunks.join("") } } : { title: "مقطع (تجربة)", clip: { p: "yt", id: "x" + S.seq, url: body.url, embed: "about:blank", author: "تجربة", own: !!body.own } }) : {}), ...(kind === "cat" ? { cat: { breed: body.breed || "", personality: body.personality || "", born: body.born || "", sex: body.sex || "" } } : {}) };
    S.items.unshift(it); if (kind === "clip" && body.also === "story" && body.video) { const st = { ...it, m: ++S.seq, kind: "story", title: "", clip: undefined, story: { ov: body.ov || "", vid: body.video.mime, video: it.clip.src, vm: it.m, ...(body.studio ? { studio: body.studio } : {}) } }; S.items.unshift(st); } return { ok: true, item: out(it) }; }
  if (sub === "delete") { S.items = S.items.filter(i => !(i.m === body.m && mine(i))); return { ok: true }; }
  if (sub === "follow") { body.on === false ? S.fol.delete(body.uid) : S.fol.add(body.uid); return { ok: true, on: body.on !== false }; }
  if (sub === "vote") { const v = S.votes[body.cid] || (S.votes[body.cid] = new Set()); body.on === false ? v.delete("me") : v.add("me"); return { ok: true, n: v.size }; }
  if (sub === "report") return { ok: true };
  if (sub === "block" || sub === "unblock" || sub === "account/delete") return { ok: true };
  if (sub === "mine/hidden") return { ok: true, items: [] };
  if (sub === "story/view") { const v = S.views[body.m] || (S.views[body.m] = []); if (!v.some(x => x.me)) v.push({ me: 1, name: "أنت (تجربة)", e: "", at: Date.now() }); return { ok: true }; }
  if (sub === "story/poll") { const P = S.polls || (S.polls = {}), p = P[body.m] || (P[body.m] = { a: 0, b: 0, mine: 0 }); if (body.o === 1 || body.o === 2) { if (p.mine === 1) p.a--; if (p.mine === 2) p.b--; p.mine = body.o; body.o === 1 ? p.a++ : p.b++; } return { ok: true, a: p.a, b: p.b, mine: p.mine }; }
  if (sub === "story/react") { const v = S.views[body.m] || (S.views[body.m] = []); let r = v.find(x => x.me); if (!r) v.push(r = { me: 1, name: "أنت (تجربة)", at: Date.now() }); r.e = body.e; return { ok: true, e: body.e }; }
  if (sub === "story/viewers") return { viewers: [{ name: "نورة (تجربة)", e: "😻", at: now - H }, { name: "سعد (تجربة)", e: "", at: now - 2 * H }] };
  if (sub === "story/highlight") { const st = S.items.find(i => i.m === body.m); (S.log[body.cat] ||= []).unshift({ id: ++S.seq, kind: "highlight", text: (st && st.body) || "لحظة مميزة", day: new Date().toISOString().slice(0, 10), img: st && st.imgs[0], done: false }); return { ok: true }; }
  if (sub === "cat/update") { const c = S.items.find(i => i.m === body.m); if (c) c.aud = body.aud; return { ok: true, aud: body.aud }; }
  if (sub === "cat/log") { if (!TG.tgnClean(body.text).ok) return { ok: false, why: "links" }; (S.log[body.cat] ||= []).unshift({ id: ++S.seq, kind: body.kind, text: body.text, day: body.day || new Date().toISOString().slice(0, 10), remind: body.remind, done: false, img: body.photo ? "data:image/jpeg;base64," + body.photo : null }); return { ok: true }; }
  if (sub === "cat/log/delete") { for (const k in S.log) S.log[k] = S.log[k].filter(x => x.id !== body.id); return { ok: true }; }
  return { error: "not found" };
}
