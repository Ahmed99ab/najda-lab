// Najda Hub: presentation layer. It only turns HubItems (hub-core.js) into markup and wires gestures; every platform capability
// (network, auth token, storage, sharing, navigation, analytics, notifications) comes in through ONE `deps` adapter,
// so the website and the iOS/Android shells reuse this file unchanged and only provide their own adapter.
//
//   deps = { api, fetchJson(url, opt), token(): Promise<string|null>, city(): string, store: { get(k), set(k, v) },
//            prefs: { load(): Promise<obj>, save(obj): Promise<void> } | null, openItem(item), share({title,text,url}),
//            track(name, props), alert(want): Promise<{ok,need}>, link(path), flags }
import { hubSearch, hubParse, hubPath, hubRank, TYPE_AR } from "./hub-core.js";

export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
export const ago = (t, now = Date.now()) => { const m = Math.max(1, Math.round((now - t) / 60000)); return m < 60 ? `قبل ${AR(m)} دقيقة` : m < 1440 ? `قبل ${AR(Math.round(m / 60))} ساعة` : `قبل ${AR(Math.round(m / 1440))} يوم`; };
const ICON = { adopt: "🏠", lost: "😿", community: "💬" };

export function cardHtml(it, o = {}) {
  const saved = o.saved && o.saved.has(it.id), now = o.now || Date.now(), found = it.status === "found";
  const img = it.media && it.media.thumb ? `<img src="${esc(it.media.thumb)}" alt="" loading="lazy" decoding="async">` : `<span class="hb-ph" aria-hidden="true">${ICON[it.type] || "🐈"}</span>`;
  const why = (it.why || []).slice(0, 2).map(w => `<span class="hb-why">${esc(w)}</span>`).join(""), tags = (it.tags || []).slice(0, 3).map(t => `<span class="hb-tag">${esc(t)}</span>`).join("");
  return `<article class="hb-card hb-${it.type}${found ? " is-found" : ""}" data-id="${esc(it.id)}" tabindex="0" role="link" aria-label="${esc(it.title)}">
    <div class="hb-img">${img}<span class="hb-badge">${esc(found ? "رجعت لأهلها 🎉" : TYPE_AR[it.type] || "")}</span>
      <button class="hb-save${saved ? " on" : ""}" data-save="${esc(it.id)}" aria-pressed="${saved ? "true" : "false"}" aria-label="${saved ? "إلغاء الحفظ" : "حفظ"}">${saved ? "♥" : "♡"}</button></div>
    <div class="hb-body"><h3>${esc(it.title)}</h3><p class="hb-sub">${esc([it.city, it.at ? ago(it.at, now) : ""].filter(Boolean).join(" · "))}</p>
      ${tags ? `<div class="hb-tags">${tags}</div>` : ""}${why ? `<div class="hb-whys">${why}</div>` : ""}
      <p class="hb-src">المصدر: ${esc(it.source.name)}${it.also && it.also.length ? ` +${AR(it.also.length)}` : ""}</p></div></article>`;
}

export function pulseHtml(p) {
  if (!p) return "";
  const cells = [["adoptNew", "🏠", "تبني جديد اليوم"], ["adoptOpen", "🐈", "قطط تدوّر بيت"], ["lostOpen", "😿", "مفقودات مفتوحة"], ["reunited", "🎉", "رجعت لأهلها"], ["communities", "💬", "مجتمعات"], ["communityWeek", "📝", "منشور بالأسبوع"]].filter(([k]) => p[k] > 0);
  return cells.length ? `<section class="hb-pulse" aria-label="نبض نجدة">${cells.map(([k, i, l]) => `<div><b>${i} ${AR(p[k])}</b><span>${l}</span></div>`).join("")}</section>` : "";
}

// swipeable slideshow: native scroll-snap (no gesture library), keyboard + RTL aware, one slide per listing
export function slidesHtml(items, o = {}) {
  return `<div class="hb-ss" role="dialog" aria-modal="true" aria-label="عرض القطط"><button class="hb-ss-x" data-ss="close" aria-label="إغلاق">✕</button>
    <div class="hb-ss-track" tabindex="0">${items.map((it, i) => `<section class="hb-slide" data-i="${i}" data-id="${esc(it.id)}" aria-label="${AR(i + 1)} من ${AR(items.length)}">
      <div class="hb-slide-img">${it.media && it.media.thumb ? `<img src="${esc(it.media.thumb)}" alt="" decoding="async" ${i < 2 ? "" : 'loading="lazy"'}>` : `<span class="hb-ph">${ICON[it.type] || "🐈"}</span>`}</div>
      <div class="hb-slide-cap"><h2>${esc(it.title)}</h2><p>${esc([it.city, ...(it.tags || []).slice(0, 3)].filter(Boolean).join(" · "))}</p>
        <div class="hb-slide-act"><button class="hb-btn go" data-open="${esc(it.id)}">افتح</button><button class="hb-btn" data-share="${esc(it.id)}">مشاركة</button></div></div></section>`).join("")}</div>
    <div class="hb-dots" aria-hidden="true">${items.slice(0, 12).map((_, i) => `<i data-d="${i}"></i>`).join("")}</div></div>`;
}

const FILTERS = [["all", "الكل"], ["adopt", "🏠 تبني"], ["lost", "😿 مفقودات"], ["community", "💬 مجتمعات"]];
export function commStripHtml(comms, st) {
  if (st.comm) { const c = comms.find(x => x.id === st.comm) || { id: st.comm, name: st.comm, url: "https://t.me/" + st.comm };
    return `<section class="hb-comm hb-comm-page"><div><b>💬 ${esc(c.name)}</b><span>${c.posts != null ? AR(c.posts) + " منشور ظاهر · " : ""}مجتمع تلقرام مصرّح بنشره</span></div><div class="hb-comm-act"><button class="hb-btn" data-comm-follow="${esc(c.id)}">${st.follows.has(c.id) ? "✓ تتابعه" : "＋ تابع"}</button><button class="hb-btn" data-comm-share="${esc(c.id)}">مشاركة</button><a class="hb-btn go" href="${esc(c.url)}" target="_blank" rel="noopener">افتح في تلقرام</a><button class="hb-btn" data-comm-back="1">كل المجتمعات</button></div></section>`; }
  if (!comms.length) return "";
  return `<section class="hb-comms" aria-label="مجتمعات">${comms.map(c => `<button class="hb-comm" data-comm="${esc(c.id)}"><b>💬 ${esc(c.name)}</b><span>${AR(c.week)} هالأسبوع · ${AR(c.posts)} منشور</span>${st.follows.has(c.id) ? "<i>✓ تتابعه</i>" : ""}</button>`).join("")}</section>`;
}

export function shellHtml(F, st) {
  return `<div class="hb">
    <header class="hb-head"><h1>اكتشف</h1>${F.slideshow ? `<button class="hb-btn" id="hbShow" aria-label="عرض سريع للقطط">▶ عرض سريع</button>` : ""}</header>
    ${F.search ? `<form class="hb-search" id="hbSearch" role="search"><input id="hbQ" type="search" enterkeyhint="search" autocomplete="off" maxlength="200" placeholder="ابحث: قطة بيضاء صغيرة في الرياض، قطط مفقودة…" aria-label="بحث شامل" value="${esc(st.q || "")}"><button aria-label="بحث">🔎</button></form><p class="hb-note" id="hbNote" role="status"></p>` : ""}
    ${F.pulse ? `<div id="hbPulse"></div>` : ""}
    <nav class="hb-filters" aria-label="تصفية">${FILTERS.filter(([k]) => k === "all" || k !== "community" || F.community).map(([k, l]) => `<button data-f="${k}" class="${st.f === k ? "on" : ""}">${l}</button>`).join("")}${F.adopt ? `<button data-f="mine" class="${st.f === "mine" ? "on" : ""}">♥ محفوظاتي</button>` : ""}</nav>
    <div id="hbComms"></div><div id="hbRadar"></div><div class="hb-grid" id="hbGrid" aria-live="polite"></div><div id="hbMore" class="hb-more"></div></div>`;
}

export function mountHub(root, deps) {
  const F = deps.flags, st = { items: [], comms: [], comm: null, f: "all", q: "", results: null, pulse: null, n: 12, saved: new Set(JSON.parse(deps.store.get("hub:saved") || "[]")), follows: new Set(JSON.parse(deps.store.get("hub:follows") || "[]")), seen: JSON.parse(deps.store.get("hub:seen") || "{}") };
  const persist = async () => { deps.store.set("hub:saved", JSON.stringify([...st.saved])); deps.store.set("hub:follows", JSON.stringify([...st.follows])); deps.store.set("hub:seen", JSON.stringify(st.seen)); if (deps.prefs) { try { const p = await deps.prefs.load(); await deps.prefs.save({ ...p, hub: { saved: [...st.saved].slice(-200), follows: [...st.follows], searches: (p.hub && p.hub.searches) || [] } }); } catch (e) {} } };
  const view = () => { let a = st.results || st.items; if (st.f === "mine") a = st.items.filter(i => st.saved.has(i.id)); else if (st.f === "community") a = a.filter(i => i.source.comm); else if (st.f !== "all") a = a.filter(i => i.type === st.f); if (st.comm) a = a.filter(i => i.source.comm === st.comm); return a; };
  const draw = () => {
    const g = root.querySelector("#hbGrid"), a = view(), more = root.querySelector("#hbMore"); if (!g) return;
    g.innerHTML = a.length ? a.slice(0, st.n).map(i => cardHtml(i, { saved: st.saved })).join("") : `<div class="hb-empty"><div>${st.results ? "🔎" : "🐈"}</div><p>${st.results ? "ما لقينا شي يطابق طلبك الحين." : st.f === "mine" ? "اضغط ♡ على أي بطاقة وتلقاها هنا." : "ما فيه محتوى الحين، ارجع بعد شوي."}</p></div>`;
    more.innerHTML = a.length > st.n ? `<button class="hb-btn" id="hbMoreB">أرني أكثر</button>` : "";
    root.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", b.dataset.f === st.f));
    const cm = root.querySelector("#hbComms"); if (cm) cm.innerHTML = F.community && (st.f === "community" || st.comm) ? commStripHtml(st.comms, st) : "";
    const pu = root.querySelector("#hbPulse"); if (pu) pu.innerHTML = pulseHtml(st.pulse);
    const rd = root.querySelector("#hbRadar"); if (rd) rd.innerHTML = st.results && F.radar && st.want && st.kinds.includes("adopt") ? `<button class="hb-btn go block" id="hbAlert">🔔 نبهني لو نزلت قطة تناسب هذا الطلب</button>` : "";
  };
  const byId = id => st.items.find(i => i.id === id) || (st.results || []).find(i => i.id === id);
  const open = it => { st.seen[it.id] = 1; deps.track("hub_open", { type: it.type, src: it.source.kind }); persist(); deps.openItem(it); };
  const note = t => { const n = root.querySelector("#hbNote"); if (n) n.textContent = t || ""; };
  async function load() {
    const key = "hub:feed", c = JSON.parse(deps.store.get(key) || "null"); let data = c && Date.now() - c.at < 45000 ? c.data : null;
    if (!data) { try { data = await deps.fetchJson(`${deps.api}/hub/feed${deps.city() ? "?city=" + encodeURIComponent(deps.city()) : ""}`); deps.store.set(key, JSON.stringify({ at: Date.now(), data })); } catch (e) { if (c) data = c.data; } }
    if (!data) { root.querySelector("#hbGrid").innerHTML = `<div class="hb-empty"><div>📡</div><p>ما قدرنا نحمّل المحتوى الحين.</p><button class="hb-btn" id="hbRetry">جرّب مرة ثانية</button></div>`; return; }
    st.items = hubRank(data.items || [], { city: deps.city(), follows: [...st.follows], seen: st.seen }); st.pulse = data.pulse || null; st.comms = data.communities || []; draw();
  }
  async function search(q) {
    q = String(q || "").trim(); if (q.length < 3) { note("اكتب طلبك بجملة قصيرة"); return; }
    st.q = q; note("…جاري البحث"); const tok = await deps.token(); if (!tok) { note("سجّل دخولك عشان تبحث"); return; }
    try { const j = await deps.fetchJson(`${deps.api}/hub/search`, { method: "POST", body: JSON.stringify({ idToken: tok, q, city: deps.city() || undefined }) });
      if (!j || !j.ok) { note(j && j.limit ? "وصلت حد البحث اليوم، جرّب بكرة" : "ما قدرنا نبحث الحين"); return; }
      st.results = j.results; st.want = j.want; st.kinds = j.kinds || []; st.f = "all"; st.n = 12; note(j.results.length ? `${AR(j.results.length)} ${j.results.length === 1 ? "نتيجة" : "نتائج"} مرتبة لطلبك` : "ما لقينا شي يطابق طلبك. فعّل التنبيه ونخبرك لما ينزل."); deps.track("hub_search", { n: j.results.length, kinds: (j.kinds || []).join(",") }); draw();
    } catch (e) { note("ما قدرنا نبحث الحين"); }
  }
  function slideshow() {
    const items = (st.results || st.items).filter(i => i.media && i.media.thumb && i.type === "adopt").slice(0, 30); if (!items.length) { note("ما فيه قطط بصور للعرض الحين"); return; }
    const wrap = document.createElement("div"); wrap.innerHTML = slidesHtml(items); const ss = wrap.firstElementChild; (deps.layer ? deps.layer() : root.ownerDocument.body).appendChild(ss);   // top layer: above the shell's own tab bar (a native shell can supply its own layer) document.documentElement.style.overflow = "hidden";
    const tr = ss.querySelector(".hb-ss-track"), dots = [...ss.querySelectorAll("[data-d]")], close = () => { ss.remove(); document.documentElement.style.overflow = ""; document.removeEventListener("keydown", key); };
    const idx = () => Math.round(Math.abs(tr.scrollLeft) / tr.clientWidth), mark = () => { const i = idx(); dots.forEach((d, k) => d.classList.toggle("on", k === i)); const it = items[i]; if (it) { st.seen[it.id] = 1; } };
    const go = d => tr.scrollBy({ left: -d * tr.clientWidth, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });   // RTL: scrollLeft is negative, "next" moves left
    const key = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(1); else if (e.key === "ArrowRight") go(-1); };
    tr.addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true }); document.addEventListener("keydown", key); mark(); tr.focus({ preventScroll: true });
    ss.addEventListener("click", e => { const t = e.target.closest("[data-ss],[data-open],[data-share]"); if (!t) return; if (t.dataset.ss === "close") return close(); const it = items.find(x => x.id === (t.dataset.open || t.dataset.share)); if (!it) return;
      if (t.dataset.open) { close(); open(it); } else shareItem(it); });
    deps.track("hub_slideshow", { n: items.length });
  }
  const openComm = id => { st.comm = id; st.f = "community"; st.n = 12; deps.track("hub_community", { comm: id }); draw(); root.scrollIntoView && root.scrollIntoView({ block: "start" }); };
  const shareItem = it => { deps.track("hub_share", { type: it.type }); return deps.share({ title: it.title, text: `${it.title}${it.city ? " · " + it.city : ""} — نجدة`, url: deps.link(hubPath.item(it.id)) }); };
  root.innerHTML = shellHtml(F, st); draw();
  root.addEventListener("click", e => {
    const t = e.target; const sv = t.closest("[data-save]"); if (sv) { e.stopPropagation(); const id = sv.dataset.save; st.saved.has(id) ? st.saved.delete(id) : st.saved.add(id); persist(); deps.track("hub_save", { on: st.saved.has(id) }); draw(); return; }
    const f = t.closest("[data-f]"); if (f) { st.f = f.dataset.f; st.comm = null; st.n = 12; draw(); return; }
    const cb = t.closest("[data-comm]"); if (cb) { openComm(cb.dataset.comm); return; } if (t.closest("[data-comm-back]")) { st.comm = null; st.f = "community"; draw(); return; }
    const cf = t.closest("[data-comm-follow]"); if (cf) { const id = cf.dataset.commFollow; st.follows.has(id) ? st.follows.delete(id) : st.follows.add(id); persist(); deps.track("hub_follow", { comm: id, on: st.follows.has(id) }); st.items = hubRank(st.items, { city: deps.city(), follows: [...st.follows], seen: st.seen }); draw(); return; }
    const cs = t.closest("[data-comm-share]"); if (cs) { const c = st.comms.find(x => x.id === cs.dataset.commShare); deps.track("hub_share", { type: "community" }); deps.share({ title: c ? c.name : "مجتمع", text: `${c ? c.name : "مجتمع"} على نجدة`, url: deps.link(hubPath.community(cs.dataset.commShare)) }); return; }
    if (t.closest("#hbMoreB")) { st.n += 12; draw(); return; } if (t.closest("#hbRetry")) { load(); return; } if (t.closest("#hbShow")) { slideshow(); return; }
    if (t.closest("#hbAlert")) { deps.alert(st.want).then(r => note(r && r.ok ? "🔔 تمام، ننبهك أول ما تنزل قطة تناسبك" : r && r.need === "push" ? "فعّل الإشعارات أول عشان ننبهك" : "ما قدرنا نفعّل التنبيه")); return; }
    const c = t.closest(".hb-card"); if (c) { const it = byId(c.dataset.id); if (it) open(it); }
  });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("hb-card")) { e.preventDefault(); const it = byId(e.target.dataset.id); if (it) open(it); } });
  const fm = root.querySelector("#hbSearch"); if (fm) fm.onsubmit = e => { e.preventDefault(); search(root.querySelector("#hbQ").value); };
  const q0 = root.querySelector("#hbQ"); if (q0) { q0.addEventListener("input", () => { if (!q0.value && st.results) { st.results = null; st.want = null; note(""); draw(); } }); q0.addEventListener("focus", () => setTimeout(() => q0.scrollIntoView({ block: "center", behavior: "smooth" }), 250)); }
  load().then(() => { const S = deps.start;
    if (S && S.route === "community") openComm(S.comm);
    else if (S && S.route === "item") { const it = byId(S.id); if (it && it.type !== "adopt") { st.results = [it]; st.want = null; note("عنصر شاركه معك أحد. "); draw(); } }
    if (S && S.route === "search") { root.querySelector("#hbQ").value = deps.start.q; search(deps.start.q); } });
  if (deps.prefs) deps.prefs.load().then(p => { const h = p && p.hub; if (h) { (h.saved || []).forEach(x => st.saved.add(x)); (h.follows || []).forEach(x => st.follows.add(x)); draw(); } }).catch(() => {});
  return { search, reload: load, state: st, destroy() { root.innerHTML = ""; } };
}
export { hubSearch, hubParse };
