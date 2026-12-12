// Najda Hub inside Najda Studio: the real hub-core/hub-ui code (copied by sync-hub.mjs) running on SYNTHETIC data, with a no-network adapter.
// The same screen renders in the iPhone, Android and Mini App frames; the adapter is the only platform-specific part (this is the contract a native shell implements).
(function () {
  const NS = window.NajdaStudio; let mods = null;
  const load = () => mods || (mods = Promise.all([import("./hub/hub-ui.js"), import("./hub/hub-core.js")]));
  const NOW = () => (NS.now ? NS.now() : Date.now());
  function items(s) {
    const t = NOW(), H = 3600000, out = [];
    s.adopt.forEach((a, i) => out.push({ id: "adopt:" + a.id, type: "adopt", title: `${a.cat} للتبني`, text: a.temper, city: a.city, at: t - (i * 2 + 1) * H, status: "open", media: { thumb: NS.art(a.art) }, source: { kind: "najda", name: "نجدة (تجربة)", url: "#" }, tags: [a.age, a.gender], href: "#", facts: {} }));
    s.lost.forEach((l, i) => out.push({ id: "lost:" + l.id, type: "lost", title: `${l.kind === "lost" ? "مفقود" : "معثور عليه"}: ${l.cat}`, text: l.mark, city: l.city, at: t - (i * 3 + 2) * H, status: "open", media: { thumb: NS.art(l.art) }, source: { kind: "najda", name: "نجدة (تجربة)", url: "#" }, tags: [l.mark], href: "#", facts: {} }));
    s.communities.slice(0, 4).forEach((c, i) => out.push({ id: `tg:${c.id}:${i + 1}`, type: "community", title: `منشور تجريبي من ${c.name}`, text: `نص تجريبي: نقاش عن ${c.topic} في ${c.name}`, city: "", at: t - (i + 1) * 5 * H, status: "open", media: null, source: { kind: "telegram", name: c.name + " (تجربة)", url: "#", comm: c.id }, tags: [], href: "#", facts: {} }));
    return out;
  }
  NS.StudioHub = {
    async mount(host, app) {
      const [UI, core] = await load(); if (!host.isConnected) return;
      const all = items(app.s), flags = core.hubFlags({ all: true }), mem = {}, comms = app.s.communities.slice(0, 4).map(c => ({ id: c.id, name: c.name + " (تجربة)", url: "#", posts: 1, week: 1, last: NOW() }));
      const deps = { api: "", layer: () => host.closest(".app") || host, flags, start: null, city: () => "الرياض", store: { get: k => mem[k] || null, set: (k, v) => { mem[k] = v; } }, prefs: null, token: async () => "studio",
        fetchJson: async (u, o) => { if (/\/hub\/search/.test(u)) { const q = JSON.parse(o.body).q, r = core.hubSearch(q, all, { city: "الرياض", max: 30 }); return { ok: true, want: r.want, kinds: r.kinds, total: r.total, results: r.results }; }
          return { items: all, pulse: core.hubPulse(all, { supply: comms.length }, NOW()), communities: comms }; },
        openItem: it => app.toast(it.type === "adopt" ? "في الموقع الحقيقي يفتح تفاصيل القط وطلب التبني" : "في الموقع الحقيقي يفتح المنشور الأصلي على تلقرام", "🔗"), share: d => app.toast("مشاركة: " + d.title, "📤"), track: ev => app.track && app.track("hub_" + ev),
        link: p => "najda-demo:" + p, alert: async () => { app.toast("🔔 تم تفعيل التنبيه (تجربة)", "🔔"); return { ok: true }; } };
      UI.mountHub(host, deps);
    }
  };
})();
