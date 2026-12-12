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
const hue = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const grad = id => `background:linear-gradient(135deg,hsl(${hue(id)} 55% 38%),hsl(${(hue(id) + 48) % 360} 60% 24%))`;
const AGE_TAG = ["صغير", "شاب", "بالغ", "كبير بالعمر"], SEX_TAG = ["ذكر", "أنثى"];
const imgOf = (it, cls = "") => it.media && it.media.thumb ? `<img class="${cls}" src="${esc(it.media.thumb)}" alt="" loading="lazy" decoding="async">` : `<span class="hb-ph" style="${grad(it.id)}" aria-hidden="true">${ICON[it.type] || "🐈"}</span>`;
const traitsOf = it => (it.tags || []).filter(t => !AGE_TAG.includes(t) && !SEX_TAG.includes(t));
const heart = (it, saved) => `<button class="hb-save${saved && saved.has(it.id) ? " on" : ""}" data-save="${esc(it.id)}" aria-pressed="${saved && saved.has(it.id) ? "true" : "false"}" aria-label="${saved && saved.has(it.id) ? "إلغاء الحفظ" : "حفظ"}">${saved && saved.has(it.id) ? "♥" : "♡"}</button>`;

// generic card (lost / community / search results / saved)
export function cardHtml(it, o = {}) {
  const now = o.now || Date.now(), found = it.status === "found";
  const why = (it.why || []).slice(0, 2).map(w => `<span class="hb-why">${esc(w)}</span>`).join(""), tags = (it.tags || []).slice(0, 3).map(t => `<span class="hb-tag">${esc(t)}</span>`).join("");
  return `<article class="hb-card hb-${it.type}${found ? " is-found" : ""}" data-id="${esc(it.id)}" tabindex="0" role="link" aria-label="${esc(it.title)}">
    <div class="hb-img">${imgOf(it)}<span class="hb-badge">${esc(found ? "رجعت لأهلها 🎉" : TYPE_AR[it.type] || "")}</span>${heart(it, o.saved)}</div>
    <div class="hb-body"><h3>${esc(it.title)}</h3><p class="hb-sub">${esc([it.city, it.at ? ago(it.at, now) : ""].filter(Boolean).join(" · "))}</p>
      ${tags ? `<div class="hb-tags">${tags}</div>` : ""}${why ? `<div class="hb-whys">${why}</div>` : ""}
      <p class="hb-src">المصدر: ${esc(it.source.name)}${it.also && it.also.length ? ` +${AR(it.also.length)}` : ""}</p></div></article>`;
}
// Petfinder-style adoption card: big photo, name, chips, traits, about, one clear action
export function adoptHtml(it, o = {}) {
  const f = it.facts || {}, chips = [it.city && "📍 " + it.city, ...(it.tags || []).filter(t => AGE_TAG.includes(t) || SEX_TAG.includes(t))].filter(Boolean), tr = traitsOf(it).slice(0, 4);
  return `<article class="hb-pet" data-id="${esc(it.id)}" tabindex="0" role="link" aria-label="${esc(it.title)}">
    <div class="hb-pet-img">${imgOf(it)}${o.match ? `<span class="hb-match">⭐ أنسب لك</span>` : ""}${heart(it, o.saved)}<span class="hb-pet-ago">${esc(it.at ? ago(it.at, o.now || Date.now()) : "")}</span></div>
    <div class="hb-pet-body"><h3>${esc(it.title)}</h3><div class="hb-chips">${chips.map(c => `<span>${esc(c)}</span>`).join("")}</div>
      ${tr.length ? `<div class="hb-tags">${tr.map(t => `<span class="hb-tag">${esc(t)}</span>`).join("")}</div>` : ""}${it.text ? `<p class="hb-about">${esc(it.text)}</p>` : ""}
      <div class="hb-pet-act"><span class="hb-btn go">اعرف أكثر ←</span><span class="hb-src">${esc(it.source.name)}</span></div></div></article>`;
}
const tileHtml = (it, i, o = {}) => `<figure class="hb-tile r${i % 4}" data-vis="${esc(it.id)}" tabindex="0" role="button" aria-label="${esc(it.title)}">${imgOf(it)}<figcaption><b>${esc(it.title)}</b><span>${esc([it.city, TYPE_AR[it.type]].filter(Boolean).join(" · "))}</span></figcaption>${heart(it, o.saved)}</figure>`;
const miniHtml = (it, o = {}) => `<article class="hb-mini" data-id="${esc(it.id)}" tabindex="0" role="link" aria-label="${esc(it.title)}"><div class="hb-mini-img">${imgOf(it)}</div><b>${esc(it.title)}</b><span>${esc([it.city, it.at ? ago(it.at, o.now || Date.now()) : ""].filter(Boolean).join(" · "))}</span></article>`;

const PULSE = [["adoptNew", "🏠", "تبني جديد اليوم"], ["adoptOpen", "🐈", "قطط تدوّر بيت"], ["lostOpen", "😿", "مفقودات مفتوحة"], ["reunited", "🎉", "رجعت لأهلها"], ["communities", "💬", "مجتمعات"], ["communityWeek", "📝", "منشور بالأسبوع"]];
// Pulse: real counters + the real latest items; nothing invented, honest empty state
export function pulseHtml(p, latest = [], now = Date.now()) {
  const cells = PULSE.filter(([k]) => p && p[k] > 0), last = (latest || []).slice(0, 3);
  if (!cells.length && !last.length) return `<section class="hb-pulse hb-pulse-empty" aria-label="نبض نجدة"><div class="hb-pulse-h"><b><i class="hb-live off"></i> نبض نجدة</b></div><p>لسا ما فيه نشاط نعرضه. أول ما ينزل تبني أو بلاغ يظهر هنا مباشرة.</p></section>`;
  return `<section class="hb-pulse" aria-label="نبض نجدة"><div class="hb-pulse-h"><b><i class="hb-live"></i> نبض نجدة</b><span>أرقام حقيقية من نجدة الآن</span></div>
    <div class="hb-pulse-n">${cells.map(([k, i, l]) => `<div><b>${i} ${AR(p[k])}</b><span>${l}</span></div>`).join("")}</div>
    ${last.length ? `<ul class="hb-pulse-l" aria-label="آخر النشاط">${last.map(it => `<li><button data-act="${esc(it.id)}"><span class="hb-pulse-i">${ICON[it.type] || "🐈"}</span><span class="hb-pulse-t"><b>${esc(it.title)}</b><i>${esc([TYPE_AR[it.type], it.city].filter(Boolean).join(" · "))}</i></span><time>${esc(ago(it.at, now))}</time></button></li>`).join("")}</ul>` : ""}</section>`;
}

// immersive viewer: story-style progress segments, full-bleed image, tap zones + native scroll-snap swipe, RTL aware
export function slidesHtml(items, o = {}) {
  const seg = Math.min(items.length, 12);
  return `<div class="hb-ss" dir="rtl" role="dialog" aria-modal="true" aria-label="عرض القطط"><div class="hb-segs" aria-hidden="true">${Array.from({ length: seg }, (_, i) => `<i data-d="${i}"></i>`).join("")}</div>
    <button class="hb-ss-x" data-ss="close" aria-label="إغلاق">✕</button><span class="hb-ss-n" aria-hidden="true"></span>
    <div class="hb-ss-track" tabindex="0">${items.map((it, i) => `<section class="hb-slide" data-i="${i}" data-id="${esc(it.id)}" aria-label="${AR(i + 1)} من ${AR(items.length)}">
      <div class="hb-slide-img">${imgOf(it).replace(' loading="lazy"', i < 3 ? "" : ' loading="lazy"')}</div>
      <div class="hb-slide-cap"><span class="hb-slide-k">${esc(TYPE_AR[it.type] || "")}</span><h2>${esc(it.title)}</h2><p>${esc([it.city, ...(it.tags || []).slice(0, 3)].filter(Boolean).join(" · "))}</p>
        <div class="hb-slide-act"><button class="hb-btn go" data-open="${esc(it.id)}">افتح</button><button class="hb-btn" data-share="${esc(it.id)}">مشاركة</button><button class="hb-btn" data-ssave="${esc(it.id)}" aria-label="حفظ">${o.saved && o.saved.has(it.id) ? "♥" : "♡"}</button></div></div></section>`).join("")}</div>
    <button class="hb-zone z-next" data-ss="next" aria-label="التالي"></button><button class="hb-zone z-prev" data-ss="prev" aria-label="السابق"></button></div>`;
}

const gradCover = c => c.cover ? `<img src="${esc(c.cover)}" alt="" loading="lazy" decoding="async">` : "";
const initial = c => esc([...String(c.name || "?").replace(/[^\p{L}\p{N}]/gu, "")][0] || "💬");
// Meet2Vibe-style community card: cover, avatar, name, real description, real counters, follow
export function commCardHtml(c, followed) {
  return `<article class="hb-cc" data-comm="${esc(c.id)}" tabindex="0" role="link" aria-label="${esc(c.name)}"><div class="hb-cc-cover" style="${grad(c.id)}">${gradCover(c)}</div>
    <div class="hb-cc-av" style="${grad(c.id + "a")}">${initial(c)}</div><div class="hb-cc-b"><h3>${esc(c.name)}</h3>${c.desc ? `<p class="hb-cc-d">${esc(c.desc)}</p>` : ""}
      <p class="hb-cc-s">${c.members ? `👥 ${AR(c.members)} عضو · ` : ""}📝 ${AR(c.week || 0)} هالأسبوع · ${AR(c.posts || 0)} منشور</p>
      <button class="hb-btn ${followed ? "" : "go"}" data-comm-follow="${esc(c.id)}" aria-pressed="${followed ? "true" : "false"}">${followed ? "✓ تتابعه" : "＋ تابع"}</button></div></article>`;
}
export function commEmptyHtml() {
  return `<div class="hb-cempty"><div class="hb-cempty-i">💬</div><h3>المجتمعات تبدأ من هنا</h3><p>مجتمعات تلقرام اللي توافق على النشر تظهر كبطاقات: غلاف، وصف، عدد الأعضاء، وآخر منشوراتها مع رابط المنشور الأصلي. ما نعرض شي إلا بموافقة مشرف القروب.</p>
    <ol><li>أضف بوت نجدة لقروبك العام (له اسم مستخدم t.me/…)</li><li>اكتب <code>/hub on</code> كمشرف في القروب</li><li>يظهر مجتمعك هنا بصورته ووصفه وعدد أعضائه، و<code>/hub off</code> يحذف كل شي</li></ol></div>`;
}
export function commStripHtml(comms, st) {
  if (st.comm) { const c = comms.find(x => x.id === st.comm) || { id: st.comm, name: st.comm, url: "https://t.me/" + st.comm }, fl = st.follows.has(c.id);
    return `<section class="hb-cpage"><button class="hb-btn hb-cback" data-comm-back="1">→ كل المجتمعات</button><div class="hb-cp-cover" style="${grad(c.id)}">${gradCover(c)}</div>
      <div class="hb-cp-h"><div class="hb-cc-av big" style="${grad(c.id + "a")}">${initial(c)}</div><div><h2>${esc(c.name)}</h2><p class="hb-cc-s">${c.members ? `👥 ${AR(c.members)} عضو · ` : ""}📝 ${c.posts != null ? AR(c.posts) + " منشور ظاهر" : ""}${c.week != null ? " · " + AR(c.week) + " هالأسبوع" : ""}</p></div></div>
      ${c.desc ? `<p class="hb-cc-d full">${esc(c.desc)}</p>` : ""}<p class="hb-note ok">مجتمع تلقرام مصرّح بنشره: نعرض مؤشراً للمنشور فقط، والأصل يبقى عند أهله.</p>
      <div class="hb-comm-act"><button class="hb-btn ${fl ? "" : "go"}" data-comm-follow="${esc(c.id)}">${fl ? "✓ تتابعه" : "＋ تابع"}</button><button class="hb-btn" data-comm-share="${esc(c.id)}">📤 مشاركة</button><a class="hb-btn" href="${esc(c.url)}" target="_blank" rel="noopener">افتح في تلقرام ↗</a></div></section>`; }
  return comms.length ? `<section class="hb-ccs" aria-label="مجتمعات">${comms.map(c => commCardHtml(c, st.follows.has(c.id))).join("")}</section>` : commEmptyHtml();
}

const QUICK = ["قطة بيضاء صغيرة", "قطط هادئة للأطفال", "تبني في جدة", "مفقودة قريبة مني"];
const TABS = [["you", "✨", "لك"], ["vis", "🖼", "مرئي"], ["adopt", "🏠", "تبني"], ["comm", "💬", "مجتمعات"], ["lost", "😿", "مفقودات"], ["mine", "♥", "محفوظاتي"]];
export function shellHtml(F, st) {
  const tabs = TABS.filter(([k]) => (k !== "comm" || F.community) && (k !== "adopt" || F.adopt !== false));
  return `<div class="hb">
    <header class="hb-hero"><div class="hb-hero-t"><div><h1>اكتشف نجدة</h1><p>قطط للتبني، مفقودات، ومجتمعات، في مكان واحد</p></div>${F.slideshow ? `<button class="hb-btn hb-show" id="hbShow" aria-label="عرض سريع للقطط">▶ عرض سريع</button>` : ""}</div>
      ${F.search ? `<form class="hb-search" id="hbSearch" role="search"><span aria-hidden="true">🔎</span><input id="hbQ" type="search" enterkeyhint="search" autocomplete="off" maxlength="200" placeholder="ابحث: قطة بيضاء صغيرة في الرياض…" aria-label="بحث شامل" value="${esc(st.q || "")}"><button class="hb-go">بحث</button></form>
      <div class="hb-quick" aria-label="بحث سريع">${QUICK.map(q => `<button data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div><p class="hb-note" id="hbNote" role="status"></p>` : ""}</header>
    ${F.radar ? `<div id="hbRadar"></div>` : ""}${F.pulse ? `<div id="hbPulse"></div>` : ""}
    <nav class="hb-tabs" aria-label="أقسام" role="tablist">${tabs.map(([k, i, l]) => `<button role="tab" data-t="${k}" class="${st.t === k ? "on" : ""}"><i aria-hidden="true">${i}</i><span>${l}</span></button>`).join("")}</nav>
    <div id="hbMain" aria-live="polite"></div><div id="hbMore" class="hb-more"></div></div>`;
}
const radarHtml = (st, F) => F.radar ? `<section class="hb-radar"><div class="hb-radar-i" aria-hidden="true">📡</div><div class="hb-radar-t"><b>الرادار: نجدة تدوّر لك</b><p>${st.want ? "احفظ هذا الطلب ونبلغك أول ما تنزل قطة تناسبه." : "اكتب طلبك فوق (مثال: قطة بيضاء صغيرة في الرياض) ثم فعّل الرادار، ونبلغك لما تنزل قطة تناسبه."}</p></div><button class="hb-btn go" id="hbAlert">🔔 فعّل الرادار</button></section>` : "";

export function mountHub(root, deps) {
  const F = deps.flags, st = { items: [], comms: [], comm: (deps.resume && deps.resume.comm) || null, t: (deps.resume && deps.resume.t) || "you", af: "all", q: "", results: null, want: null, kinds: [], pulse: null, n: 12, saved: new Set(JSON.parse(deps.store.get("hub:saved") || "[]")), follows: new Set(JSON.parse(deps.store.get("hub:follows") || "[]")), seen: JSON.parse(deps.store.get("hub:seen") || "{}") };
  const persist = async () => { deps.store.set("hub:saved", JSON.stringify([...st.saved])); deps.store.set("hub:follows", JSON.stringify([...st.follows])); deps.store.set("hub:seen", JSON.stringify(st.seen)); if (deps.prefs) { try { const p = await deps.prefs.load(); await deps.prefs.save({ ...p, hub: { saved: [...st.saved].slice(-200), follows: [...st.follows], searches: (p.hub && p.hub.searches) || [] } }); } catch (e) {} } };
  const city = () => deps.city() || "", byType = t => st.items.filter(i => i.type === t), withImg = a => a.filter(i => i.media && i.media.thumb);
  const byId = id => st.items.find(i => i.id === id) || (st.results || []).find(i => i.id === id);
  const head = (t, more) => `<div class="hb-sec-h"><h2>${t}</h2>${more ? `<button class="hb-link" data-t="${more}">عرض الكل ←</button>` : ""}</div>`;
  const empty = (e, p, b) => `<div class="hb-empty"><div>${e}</div><p>${p}</p>${b || ""}</div>`;
  const ctx = () => ({ saved: st.saved, now: Date.now() });
  const AFILT = [["all", "الكل"], ["kitten", "صغار"], ["f", "إناث"], ["m", "ذكور"], ["vac", "مطعّمة"], ["city", "قريبة مني"]];
  const adoptList = () => byType("adopt").filter(i => st.af === "kitten" ? (i.tags || []).includes("صغير") : st.af === "f" ? (i.tags || []).includes("أنثى") : st.af === "m" ? (i.tags || []).includes("ذكر") : st.af === "vac" ? (i.tags || []).includes("مطعّم") : st.af === "city" ? i.city && i.city === city() : true);
  const forYou = () => {
    const a = byType("adopt"), pick = a.find(i => i.media && i.media.thumb) || withImg(st.items)[0]; if (!pick) return st.items.length ? "" : "";
    const fresh = st.items.filter(i => Date.now() - i.at < 864e5 && i.id !== pick.id).slice(0, 6), near = a.filter(i => city() && i.city === city() && i.id !== pick.id).slice(0, 6), cm = st.items.filter(i => i.source.comm).slice(0, 6), lost = byType("lost").filter(i => i.status === "open").slice(0, 6);
    return `<article class="hb-cover" data-id="${esc(pick.id)}" tabindex="0" role="link" aria-label="${esc(pick.title)}">${imgOf(pick)}<div class="hb-cover-c"><span class="hb-slide-k">${pick.type === "adopt" ? "قصة اليوم · تبني" : esc(TYPE_AR[pick.type] || "")}</span><h2>${esc(pick.title)}</h2><p>${esc([pick.city, ...(pick.tags || []).slice(0, 3)].filter(Boolean).join(" · "))}</p></div>${heart(pick, st.saved)}</article>`
      + [[fresh, "جديد اليوم", "vis"], [near, "تبني قريب منك", "adopt"], [cm, "من المجتمعات", "comm"], [lost, "مفقودات تحتاج مساعدتك", "lost"]].filter(([l]) => l.length).map(([l, t, m]) => `<section class="hb-sec">${head(t, m === "comm" && !F.community ? "" : m)}<div class="hb-rail">${l.map(i => miniHtml(i, ctx())).join("")}</div></section>`).join("");
  };
  const main = () => {
    if (st.results) return st.results.length ? `<div class="hb-grid">${st.results.slice(0, st.n).map(i => cardHtml(i, ctx())).join("")}</div>` : empty("🔎", "ما لقينا شي يطابق طلبك الحين. فعّل الرادار ونخبرك لما ينزل.");
    if (!st.items.length && st.t !== "comm") return empty("🐈", "ما فيه محتوى الحين، ارجع بعد شوي.");
    if (st.t === "you") return forYou() || empty("🐈", "ما فيه محتوى الحين، ارجع بعد شوي.");
    if (st.t === "vis") { const a = withImg(st.items); return a.length ? `<div class="hb-masonry">${a.slice(0, st.n * 2).map((i, k) => tileHtml(i, k, ctx())).join("")}</div>` : empty("🖼", "ما فيه صور الحين."); }
    if (st.t === "adopt") { const a = adoptList(); return `<div class="hb-afilters">${AFILT.map(([k, l]) => `<button data-af="${k}" class="${st.af === k ? "on" : ""}">${l}</button>`).join("")}</div>` + (a.length ? `<div class="hb-pets">${a.slice(0, st.n).map(i => adoptHtml(i, { ...ctx(), match: !!city() && i.city === city() })).join("")}</div>` : empty("🏠", "ما فيه قطط بهالتصفية الحين.", `<button class="hb-btn" data-af="all">أرني الكل</button>`)); }
    if (st.t === "comm") return commStripHtml(st.comms, st) + (st.comm ? (view().length ? `<div class="hb-grid">${view().slice(0, st.n).map(i => cardHtml(i, ctx())).join("")}</div>` : empty("📝", "ما فيه منشورات ظاهرة لهذا المجتمع بعد.")) : "");
    if (st.t === "lost") { const a = byType("lost"); return a.length ? `<div class="hb-grid">${a.slice(0, st.n).map(i => cardHtml(i, ctx())).join("")}</div>` : empty("😿", "ما فيه بلاغات مفقودات مفتوحة الحين."); }
    const m = st.items.filter(i => st.saved.has(i.id)); return m.length ? `<div class="hb-grid">${m.map(i => cardHtml(i, ctx())).join("")}</div>` : empty("♡", "اضغط ♡ على أي قطة وتلقاها هنا.");
  };
  const view = () => st.items.filter(i => i.source.comm === st.comm);
  const total = () => st.results ? st.results.length : st.t === "comm" ? (st.comm ? view().length : 0) : st.t === "vis" ? withImg(st.items).length * 2 : st.t === "adopt" ? adoptList().length : st.t === "lost" ? byType("lost").length : 0;
  const draw = () => {
    const m = root.querySelector("#hbMain"); if (!m) return; m.innerHTML = main();
    root.querySelector("#hbMore").innerHTML = total() > st.n ? `<button class="hb-btn" id="hbMoreB">أرني أكثر</button>` : "";
    root.querySelectorAll(".hb-tabs [data-t]").forEach(b => { const on = b.dataset.t === st.t && !st.results; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    const pu = root.querySelector("#hbPulse"); if (pu) pu.innerHTML = !st.loaded ? "" : pulseHtml(st.pulse, [...st.items].sort((a, b) => b.at - a.at).filter(i => i.at), Date.now());
    const rd = root.querySelector("#hbRadar"); if (rd) rd.innerHTML = radarHtml(st, F);
  };
  const open = it => { st.seen[it.id] = 1; deps.track("hub_open", { type: it.type, src: it.source.kind }); persist(); deps.openItem(it); };
  const note = t => { const n = root.querySelector("#hbNote"); if (n) n.textContent = t || ""; };
  async function load() {
    const key = "hub:feed", c = JSON.parse(deps.store.get(key) || "null"); let data = c && Date.now() - c.at < 45000 ? c.data : null;
    if (!data) { try { data = await deps.fetchJson(`${deps.api}/hub/feed${deps.city() ? "?city=" + encodeURIComponent(deps.city()) : ""}`); deps.store.set(key, JSON.stringify({ at: Date.now(), data })); } catch (e) { if (c) data = c.data; } }
    if (!data) { root.querySelector("#hbMain").innerHTML = empty("📡", "ما قدرنا نحمّل المحتوى الحين.", `<button class="hb-btn" id="hbRetry">جرّب مرة ثانية</button>`); return; }
    st.items = hubRank(data.items || [], { city: deps.city(), follows: [...st.follows], seen: st.seen }); st.pulse = data.pulse || null; st.comms = data.communities || []; st.loaded = true; draw();
  }
  async function search(q) {
    q = String(q || "").trim(); if (q.length < 3) { note("اكتب طلبك بجملة قصيرة"); return; }
    st.q = q; const qi = root.querySelector("#hbQ"); if (qi) qi.value = q; note("…جاري البحث"); const tok = await deps.token(); if (!tok) { note("سجّل دخولك عشان تبحث"); return; }
    try { const j = await deps.fetchJson(`${deps.api}/hub/search`, { method: "POST", body: JSON.stringify({ idToken: tok, q, city: deps.city() || undefined }) });
      if (!j || !j.ok) { note(j && j.limit ? "وصلت حد البحث اليوم، جرّب بكرة" : "ما قدرنا نبحث الحين"); return; }
      st.results = j.results; st.want = j.want; st.kinds = j.kinds || []; st.n = 12; note(j.results.length ? `${AR(j.results.length)} ${j.results.length === 1 ? "نتيجة" : "نتائج"} مرتبة لطلبك` : "ما لقينا شي يطابق طلبك. فعّل الرادار ونخبرك لما ينزل."); deps.track("hub_search", { n: j.results.length, kinds: (j.kinds || []).join(",") }); draw();
    } catch (e) { note("ما قدرنا نبحث الحين"); }
  }
  function slideshow(list, at = 0) {
    const items = (list || (st.results || st.items)).filter(i => i.media && i.media.thumb).slice(0, 40); if (!items.length) { note("ما فيه صور للعرض الحين"); return; }
    const wrap = document.createElement("div"); wrap.innerHTML = slidesHtml(items, { saved: st.saved }); const ss = wrap.firstElementChild; (deps.layer ? deps.layer() : root.ownerDocument.body).appendChild(ss);   // top layer: above the shell's own tab bar (a native shell can supply its own layer)
    document.documentElement.style.overflow = "hidden";
    const tr = ss.querySelector(".hb-ss-track"), segs = [...ss.querySelectorAll("[data-d]")], num = ss.querySelector(".hb-ss-n"), close = () => { ss.remove(); document.documentElement.style.overflow = ""; document.removeEventListener("keydown", key); };
    const idx = () => Math.min(items.length - 1, Math.round(Math.abs(tr.scrollLeft) / tr.clientWidth)), mark = () => { const i = idx(), s = Math.round(i * (segs.length - 1) / Math.max(1, items.length - 1)); segs.forEach((d, k) => d.classList.toggle("on", k <= s)); num.textContent = `${AR(i + 1)} / ${AR(items.length)}`; const it = items[i]; if (it) st.seen[it.id] = 1; };
    const go = d => tr.scrollBy({ left: -d * tr.clientWidth, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });   // RTL: scrollLeft is negative, "next" moves left
    const key = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(1); else if (e.key === "ArrowRight") go(-1); };
    tr.addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true }); document.addEventListener("keydown", key);
    if (at > 0) tr.scrollLeft = -at * (tr.clientWidth || ss.clientWidth || 0); mark(); tr.focus({ preventScroll: true });
    ss.addEventListener("click", e => { const t = e.target.closest("[data-ss],[data-open],[data-share],[data-ssave]"); if (!t) return; if (t.dataset.ss === "close") return close(); if (t.dataset.ss === "next") return go(1); if (t.dataset.ss === "prev") return go(-1);
      if (t.dataset.ssave) { const id = t.dataset.ssave; st.saved.has(id) ? st.saved.delete(id) : st.saved.add(id); t.textContent = st.saved.has(id) ? "♥" : "♡"; persist(); deps.track("hub_save", { on: st.saved.has(id) }); return; }
      const it = items.find(x => x.id === (t.dataset.open || t.dataset.share)); if (!it) return; if (t.dataset.open) { close(); open(it); } else shareItem(it); });
    deps.track("hub_slideshow", { n: items.length });
  }
  const openComm = id => { st.comm = id; st.t = "comm"; st.results = null; st.n = 12; deps.track("hub_community", { comm: id }); nav(); draw(); root.scrollIntoView && root.scrollIntoView({ block: "start" }); };
  const shareItem = it => { deps.track("hub_share", { type: it.type }); return deps.share({ title: it.title, text: `${it.title}${it.city ? " · " + it.city : ""} — نجدة`, url: deps.link(hubPath.item(it.id)) }); };
  const nav = () => deps.onNav && deps.onNav({ t: st.t, comm: st.comm });
  const setTab = t => { st.t = t; st.comm = null; st.results = null; st.n = 12; if (t !== "adopt") st.af = "all"; const qi = root.querySelector("#hbQ"); if (qi && st.q) { qi.value = ""; st.q = ""; note(""); } nav(); draw(); };
  root.innerHTML = shellHtml(F, st); draw();
  root.addEventListener("click", e => {
    const t = e.target; const sv = t.closest("[data-save]"); if (sv) { e.stopPropagation(); const id = sv.dataset.save; st.saved.has(id) ? st.saved.delete(id) : st.saved.add(id); persist(); deps.track("hub_save", { on: st.saved.has(id) }); draw(); return; }
    const tb = t.closest("[data-t]"); if (tb) { setTab(tb.dataset.t); return; } const af = t.closest("[data-af]"); if (af) { st.af = af.dataset.af; st.n = 12; draw(); return; }
    const qk = t.closest("[data-q]"); if (qk) { search(qk.dataset.q); return; }
    const ac = t.closest("[data-act]"); if (ac) { const it = byId(ac.dataset.act); if (it) open(it); return; }
    const cf = t.closest("[data-comm-follow]"); if (cf) { e.stopPropagation(); const id = cf.dataset.commFollow; st.follows.has(id) ? st.follows.delete(id) : st.follows.add(id); persist(); deps.track("hub_follow", { comm: id, on: st.follows.has(id) }); st.items = hubRank(st.items, { city: deps.city(), follows: [...st.follows], seen: st.seen }); draw(); return; }
    const cb = t.closest("[data-comm]"); if (cb) { openComm(cb.dataset.comm); return; } if (t.closest("[data-comm-back]")) { st.comm = null; nav(); draw(); return; }
    const cs = t.closest("[data-comm-share]"); if (cs) { const c = st.comms.find(x => x.id === cs.dataset.commShare); deps.track("hub_share", { type: "community" }); deps.share({ title: c ? c.name : "مجتمع", text: `${c ? c.name : "مجتمع"} على نجدة`, url: deps.link(hubPath.community(cs.dataset.commShare)) }); return; }
    if (t.closest("#hbMoreB")) { st.n += 12; draw(); return; } if (t.closest("#hbRetry")) { load(); return; } if (t.closest("#hbShow")) { slideshow(); return; }
    const vi = t.closest("[data-vis]"); if (vi) { const l = withImg(st.items).slice(0, 40); slideshow(l, Math.max(0, l.findIndex(x => x.id === vi.dataset.vis))); return; }
    if (t.closest("#hbAlert")) { let w = st.want; if (!w) { const q = (root.querySelector("#hbQ") || {}).value; if (!q || q.trim().length < 3) { note("اكتب طلبك أول (مثال: قطة بيضاء صغيرة في الرياض) ثم فعّل الرادار"); const qi = root.querySelector("#hbQ"); qi && qi.focus(); return; } w = hubSearch(q, [], { city: city() }).want; if (!w.city && city()) w = { ...w, city: city() }; }
      deps.alert(w).then(r => note(r && r.ok ? "🔔 تمام، ننبهك أول ما تنزل قطة تناسبك" : r && r.need === "push" ? "فعّل الإشعارات أول عشان ننبهك" : "ما قدرنا نفعّل الرادار الحين")); return; }
    const c = t.closest(".hb-card,.hb-pet,.hb-mini,.hb-cover"); if (c) { const it = byId(c.dataset.id); if (it) open(it); }
  });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset && (e.target.dataset.id || e.target.dataset.vis || e.target.dataset.comm) && !e.target.closest("button")) { e.preventDefault(); e.target.click(); } });
  const fm = root.querySelector("#hbSearch"); if (fm) fm.onsubmit = e => { e.preventDefault(); search(root.querySelector("#hbQ").value); };
  const q0 = root.querySelector("#hbQ"); if (q0) { q0.addEventListener("input", () => { if (!q0.value && st.results) { st.results = null; st.want = null; note(""); draw(); } }); }
  load().then(() => { const S = deps.start;
    if (S && S.route === "community") openComm(S.comm);
    else if (S && S.route === "item") { const it = byId(S.id); if (it && it.type !== "adopt") { st.results = [it]; st.want = null; note("عنصر شاركه معك أحد. "); draw(); } }
    if (S && S.route === "search") { root.querySelector("#hbQ").value = deps.start.q; search(deps.start.q); } });
  if (deps.prefs) deps.prefs.load().then(p => { const h = p && p.hub; if (h) { (h.saved || []).forEach(x => st.saved.add(x)); (h.follows || []).forEach(x => st.follows.add(x)); draw(); } }).catch(() => {});
  return { search, reload: load, state: st, destroy() { root.innerHTML = ""; } };
}
export { hubSearch, hubParse };
