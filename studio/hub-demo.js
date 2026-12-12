// Najda Hub inside Najda Studio: the real hub-core/hub-ui code (copied by sync-hub.mjs) running on SYNTHETIC data, with a no-network adapter.
// The same screen renders in the iPhone, Android and Mini App frames; the adapter is the only platform-specific part (this is the contract a native shell implements).
(function () {
  const NS = window.NajdaStudio; let mods = null;
  const load = () => mods || (mods = Promise.all([import("./hub/hub-ui.js?v=8"), import("./hub/hub-core.js")]));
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
      const [UI, core] = await load(); if (!host.isConnected) return;
      const all = items(app.s), flags = core.hubFlags({ all: true }), mem = NS.__hubMem || (NS.__hubMem = {}), comms = app.s.communities.slice(0, 6).map((c, i) => ({ id: c.id, name: c.name + " (تجربة)", url: "#", desc: DESC[c.topic] || "مجتمع تجريبي للقطط. (وصف تجريبي)", members: c.members, cover: NS.art("cover" + c.id), posts: 3, week: 3 + i, last: NOW() }));
      const deps = { resume: NS.__hubNav || null, onNav: n => { NS.__hubNav = n; }, api: "", layer: () => { const a = host.closest(".app") || host, p = a.parentElement || a; let L = p.querySelector(":scope > .hb-layer"); if (!L) { L = document.createElement("div"); L.className = "hb-layer"; L.style.cssText = "position:absolute;inset:0;transform:translateZ(0);pointer-events:none;z-index:50"; p.appendChild(L); } return L; },   /* outside .app: the Studio re-renders .app on live events and would remove the viewer */ flags, start: null, city: () => "الرياض", store: { get: k => mem[k] || null, set: (k, v) => { mem[k] = v; } }, prefs: null, token: async () => "studio",
        fetchJson: async (u, o) => { if (/\/hub\/search/.test(u)) { const q = JSON.parse(o.body).q, r = core.hubSearch(q, all, { city: "الرياض", max: 30 }); return { ok: true, want: r.want, kinds: r.kinds, total: r.total, results: r.results }; }
          return { items: all, pulse: core.hubPulse(all, { supply: comms.length }, NOW()), communities: comms }; },
        openItem: it => app.toast(it.type === "adopt" ? "في الموقع الحقيقي يفتح تفاصيل القط وطلب التبني" : "في الموقع الحقيقي يفتح المنشور الأصلي على تلقرام", "🔗"), share: d => app.toast("مشاركة: " + d.title, "📤"), track: ev => app.track && app.track("hub_" + ev),
        link: p => "najda-demo:" + p, alert: async () => { app.toast("🔔 تم تفعيل التنبيه (تجربة)", "🔔"); return { ok: true }; } };
      UI.mountHub(host, deps);
    }
  };
})();
