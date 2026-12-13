// Najda Hub: presentation layer. It only turns HubItems (hub-core.js) into markup and wires gestures; every platform capability
// (network, auth token, storage, sharing, navigation, analytics, notifications) comes in through ONE `deps` adapter,
// so the website and the iOS/Android shells reuse this file unchanged and only provide their own adapter.
//
//   deps = { api, fetchJson(url, opt), token(): Promise<string|null>, city(): string, store: { get(k), set(k, v) },
//            prefs: { load(): Promise<obj>, save(obj): Promise<void> } | null, openItem(item), share({title,text,url}),
//            track(name, props), alert(want): Promise<{ok,need}>, link(path), flags }
import { createSocial, SOC_TABS } from "./hub-social-ui.js?v=19";
import { ico, shellHtml2, pageOf, pathOfTab, tabOfPath, servicesHtml, subBack, profileHtml, interestOf } from "./hub-ux2.js?v=7";
import { hubSearch, hubParse, hubPath, hubRank, TYPE_AR } from "./hub-core.js?v=6";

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
const TABS = [["you", "🏡", "الرئيسية"], ["vis", "🖼", "مرئي"], ["adopt", "🏠", "تبني"], ["news", "📰", "أخبار تلقرام"], ["comm", "💬", "مجتمعات"], ["lost", "😿", "مفقودات"], ["mine", "♥", "محفوظاتي"]];
export function shellHtml(F, st) {
  if (F.ux2) return shellHtml2(F, st, QUICK);
  const tabs = [...SOC_TABS.filter(([k]) => k === "fy" ? F.foryou : F[{ clips: "clips", disc: "discussions", cat: "mycat" }[k]]), ...TABS].filter(([k]) => (k !== "comm" || F.community) && (k !== "news" || F.community) && (k !== "adopt" || F.adopt !== false));
  return `<div class="hb">
    <header class="hb-hero"><div class="hb-hero-t"><div><h1>اكتشف نجدة</h1><p>قطط للتبني، مفقودات، ومجتمعات، في مكان واحد</p></div>${F.slideshow ? `<button class="hb-btn hb-show" id="hbShow" aria-label="عرض سريع للقطط">▶ عرض سريع</button>` : ""}</div>
      ${F.search ? `<form class="hb-search" id="hbSearch" role="search"><span aria-hidden="true">🔎</span><input id="hbQ" type="search" enterkeyhint="search" autocomplete="off" maxlength="200" placeholder="ابحث: قطة بيضاء صغيرة في الرياض…" aria-label="بحث شامل" value="${esc(st.q || "")}"><button class="hb-go">بحث</button></form>
      <div class="hb-quick" aria-label="بحث سريع">${QUICK.map(q => `<button data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div><p class="hb-note" id="hbNote" role="status"></p>` : ""}</header>
    ${F.radar ? `<div id="hbRadar"></div>` : ""}${F.pulse ? `<div id="hbPulse"></div>` : ""}
    <nav class="hb-tabs" aria-label="أقسام" role="tablist">${tabs.map(([k, i, l]) => `<button role="tab" data-t="${k}" class="${st.t === k ? "on" : ""}"><i aria-hidden="true">${i}</i><span>${l}</span></button>`).join("")}</nav>
    <div id="hbMain" aria-live="polite"></div><div id="hbMore" class="hb-more"></div></div>`;
}
const radarHtml = (st, F) => F.radar ? `<section class="hb-radar"><div class="hb-radar-i" aria-hidden="true">${ico("radar")}</div><div class="hb-radar-t"><b>الرادار: نجدة تدوّر لك</b><p>${st.want ? "احفظ هذا الطلب ونبلغك أول ما تنزل قطة تناسبه." : "اكتب طلبك فوق (مثال: قطة بيضاء صغيرة في الرياض) ثم فعّل الرادار، ونبلغك لما تنزل قطة تناسبه."}</p></div>${F.ux2 ? `<input id="hbRq" class="hb2-rq" dir="auto" maxlength="120" placeholder="مثال: قطة بيضاء صغيرة في الرياض" value="${esc(st.want ? "" : "")}" aria-label="طلبك">` : ""}<button class="hb-btn go" id="hbAlert">${ico("bell")} فعّل الرادار</button><p class="hb2-rs" id="hbRs" role="status"></p></section>` : "";

export function mountHub(root, deps) {
  const F = deps.flags, st = { items: [], comms: [], comm: (deps.resume && deps.resume.comm) || null, t: (deps.resume && deps.resume.t) || (F.ux2 && tabOfPath(typeof location !== "undefined" ? location.pathname : "")) || (F.foryou ? "fy" : "you"), af: "all", nc: "all", nm: "all", ns: deps.store.get("hub:nsort") === "new" ? "new" : "smart", news: null, q: "", results: null, want: null, kinds: [], pulse: null, n: 12, saved: new Set(JSON.parse(deps.store.get("hub:saved") || "[]")), follows: new Set(JSON.parse(deps.store.get("hub:follows") || "[]")), seen: JSON.parse(deps.store.get("hub:seen") || "{}") };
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
  const bump = k => { try { const b = JSON.parse(deps.store.get("hub:bhv") || "{}"); b[k] = (+b[k] || 0) + 1; deps.store.set("hub:bhv", JSON.stringify(b)); } catch (e) {} };
  deps.bump = deps.bump || bump;
  const interest = () => { let b = {}; try { b = JSON.parse(deps.store.get("hub:bhv") || "{}"); } catch (e) {} return interestOf(deps.store.get("hub:interest") || "", b); };
  const main = () => { if (!F.ux2) return main0(); const t = st.t;
    if (!st.results) { if (t === "svc") return servicesHtml(F); if (t === "me2") return profileHtml({ name: deps.name ? deps.name() : "", avatar: deps.store.get("avatar") || "", ini: ((deps.name && deps.name()) || "").trim()[0], stories: SO.state.stories.filter(s => s.mine).reduce((a, s) => a + (s.n || 1), 0), follows: st.follows.size, saved: st.saved.size, hasCat: !!(SO.state.myCats && SO.state.myCats.length), interest: interest(), linked: !!(deps.linked && deps.linked()) });
      if (t === "radar") return subBack(t) + (F.radar ? radarHtml(st, F) : empty("📡", "الرادار غير متاح الحين.")); }
    return (st.results ? "" : subBack(t)) + main0(); };
  const main0 = () => {
    if (st.results) return st.results.length ? `<div class="hb-grid">${st.results.slice(0, st.n).map(i => cardHtml(i, ctx())).join("")}</div>` : empty("🔎", "ما لقينا شي يطابق طلبك الحين. فعّل الرادار ونخبرك لما ينزل.");
    if (st.t === "news") return newsHtml();
    if (SO.tabs().some(x => x[0] === st.t)) return SO.html(st.t);
    if (!st.items.length && st.t !== "comm") return empty("🐈", "ما فيه محتوى الحين، ارجع بعد شوي.");
    if (st.t === "you") return forYou() || empty("🐈", "ما فيه محتوى الحين، ارجع بعد شوي.");
    if (st.t === "vis") { const a = withImg(st.items); return a.length ? `<div class="hb-masonry">${a.slice(0, st.n * 2).map((i, k) => tileHtml(i, k, ctx())).join("")}</div>` : empty("🖼", "ما فيه صور الحين."); }
    if (st.t === "adopt") { const a = adoptList(); return `<div class="hb-afilters">${AFILT.map(([k, l]) => `<button data-af="${k}" class="${st.af === k ? "on" : ""}">${l}</button>`).join("")}</div>` + (a.length ? `<div class="hb-pets">${a.slice(0, st.n).map(i => adoptHtml(i, { ...ctx(), match: !!city() && i.city === city() })).join("")}</div>` : empty("🏠", "ما فيه قطط بهالتصفية الحين.", `<button class="hb-btn" data-af="all">أرني الكل</button>`)); }
    if (st.t === "comm") return commStripHtml(st.comms, st) + (st.comm ? (view().length ? `<div class="hb-grid">${view().slice(0, st.n).map(i => cardHtml(i, ctx())).join("")}</div>` : empty("📝", "ما فيه منشورات ظاهرة لهذا المجتمع بعد.")) : "");
    if (st.t === "lost") { const a = byType("lost"); return a.length ? `<div class="hb-grid">${a.slice(0, st.n).map(i => cardHtml(i, ctx())).join("")}</div>` : empty("😿", "ما فيه بلاغات مفقودات مفتوحة الحين."); }
    const m = st.items.filter(i => st.saved.has(i.id)); return m.length ? `<div class="hb-grid">${m.map(i => cardHtml(i, ctx())).join("")}</div>` : empty("♡", "اضغط ♡ على أي قطة وتلقاها هنا.");
  };
  // 📰 نجدة لايف: منشورات تلقرام العامة بأداة التضمين الرسمية (النص والكاتب والوسائط تبقى من تلقرام) + تعليقات وإعجابات نجدة الأصلية تحتها
  const NCAT = [["all", "الكل"], ["adopt", "تبني"], ["lost", "مفقودة"], ["found", "لقيت قطة"], ["rescue", "إنقاذ"], ["info", "تجارب"], ["resolved", "✅ تم حلها"], ["saved", "♥ محفوظة"]];
  // contextual action by post intent (reuses the Hub radar alert, the lost-and-found flow and the rescue report flow; never contacts authors)
  const INTENT = { adopt: [["radar", "🔔 نبّهني بمثلها"]], lost: [["sight", "👀 شفتها؟ بلّغ"]], found: [["sight", "🔎 تعرفها؟ بلّغ"]], rescue: [["rescue", "🆘 بلّغ إنقاذ"]], info: [["share", "✍️ شارك تجربتك"]] };
  const N = () => st.nw || (st.nw = { posts: [], pend: [], more: true, busy: false, comms: [], loaded: false, open: new Set(), cm: {}, notif: [], nseen: +deps.store.get("hub:nseen") || 0 });
  const nid = p => p.c + "/" + p.m, saveSet = () => new Set(JSON.parse(deps.store.get("hub:nsaved") || "[]"));
  const ago = t => { const m = Math.max(1, Math.round((Date.now() / 1000 - t) / 60)); return m < 60 ? `قبل ${AR(m)} د` : m < 1440 ? `قبل ${AR(Math.round(m / 60))} س` : `قبل ${AR(Math.round(m / 1440))} يوم`; };
  const cmAgo = t => ago(Math.floor(t / 1000)), clean = n => String(n || "").replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "").trim();
  const nUrl = extra => { const q = new URLSearchParams(extra || {}); if (st.nc !== "all" && st.nc !== "saved") q.set("cat", st.nc); if (st.nm !== "all") q.set("c", st.nm); if (st.ns === "new") q.set("sort", "new"); else { if (city()) q.set("city", city()); if (st.follows.size) q.set("follows", [...st.follows].slice(0, 30).join(",")); } return `${deps.api}/hub/tgnews?${q}`; };
  const nGet = async url => { const tok = await deps.token(); return deps.fetchJson(url, tok ? { headers: { "X-Najda-Token": tok } } : undefined); };
  const cmtHtml = (c, post, sub) => `<div class="hb-cm ${c.mine ? "me" : ""}" data-cid="${c.id}"><div class="hb-cm-h"><b>${esc(c.name)}</b><span>${cmAgo(c.at)}</span></div><p>${esc(c.text)}</p>
    <div class="hb-cm-a">${post.startsWith("najda/") && !c.mine ? `<button data-vote="${c.id}" class="${((N().vt || {})[c.id] || {}).mine ? "on" : ""}">👍 مفيدة <i>${AR(((N().vt || {})[c.id] || {}).n || 0)}</i></button>` : ""}<button data-creply="${c.id}" data-post="${esc(post)}">↩︎ رد</button>${c.mine ? `<button data-cdel="${c.id}">حذف</button>` : `<button data-crep="${c.id}">🚩 إبلاغ</button>`}</div>
    ${(c.replies || []).map(r => cmtHtml(r, post, true)).join("")}${sub ? "" : `<div class="hb-cm-f" data-form-for="${c.id}"></div>`}</div>`;
  const panelHtml = (id, cm) => `<div class="hb-cpanel" data-panel="${esc(id)}"><p class="hb-cnote">💬 تعليقات أعضاء نجدة، مو من تلقرام. المنشور الأصلي فوق من المجتمع.</p>
    <form class="hb-cform" data-cform="${esc(id)}"><textarea maxlength="600" rows="2" placeholder="اكتب تعليقك على نجدة…" aria-label="تعليق"></textarea><button class="hb-btn go">نشر</button></form><p class="hb-cerr" role="status"></p>
    <div class="hb-clist">${cm == null ? `<p class="hb-note">…جاري التحميل</p>` : cm.length ? cm.map(c => cmtHtml(c, id)).join("") : `<p class="hb-note">كن أول من يعلّق.</p>`}</div></div>`;
  const CST = { claimed: "⏳ بانتظار التوثيق", open: "📋 قضية مفتوحة", pending: "⏳ طلب الإغلاق قيد التأكيد", resolved: "✅ تم الحل" }, OUT = { adopted: "تم التبني", found: "رجعت لأهلها", rescued: "تم إنقاذها", closed: "أُغلقت" };
  const caseBadge = p => p.case ? `<span class="hb-cs ${p.case.st}" title="${p.case.st === "resolved" ? "أغلقها صاحب المنشور بدليل أو بتأكيد فريق نجدة" : ""}">${p.case.st === "resolved" ? `✅ ${OUT[p.case.out] || "تم الحل"} · موثّق` : CST[p.case.st] || ""}${p.case.n ? ` · #${AR(p.case.n)}` : ""}</span>` : "";
  const caseHtml = (id, c, err) => !c ? `<p class="hb-note">هذا منشورك؟ حوّله لقضية متابَعة في نجدة. نتأكد إنه منشورك أول (رمز يظهر في نص المنشور)، وما ننشئ شي ولا نتواصل مع أحد بدون موافقتك.</p><button class="hb-btn go" data-ccase="claim" data-id="${esc(id)}">🛠 أنا صاحب المنشور</button>`
    : c.st === "claimed" ? `<p class="hb-note">١) عدّل منشورك في تلقرام وأضف هذا الرمز في آخر النص: <b class="hb-code">${esc(c.code || "")}</b><br>٢) ارجع واضغط تحقّق. (نقرأ المنشور العام فقط.)</p><button class="hb-btn go" data-ccase="verify" data-id="${esc(id)}">تحقّق</button> <button class="hb-btn" data-ccase="cancel" data-id="${esc(id)}">إلغاء</button>`
    : c.st === "open" ? `<p class="hb-note ok">قضيتك مفتوحة${c.n ? ` برقم #${AR(c.n)}` : ""}. لما تنتهي، أغلقها بملاحظة (ورابط تحديث عام منك في نفس المجتمع كدليل، اختياري).</p>
      <form class="hb-cform hb-rform" data-case-form="${esc(id)}"><select name="o" aria-label="النتيجة"><option value="adopted">تم التبني</option><option value="found">رجعت لأهلها</option><option value="rescued">تم إنقاذها</option><option value="closed">إغلاق بدون حل</option></select><textarea name="n" maxlength="300" rows="2" placeholder="وش صار؟ (١٠ أحرف على الأقل)" aria-label="ملاحظة"></textarea><input name="e" placeholder="رابط تحديث عام (اختياري) t.me/…" aria-label="دليل" dir="ltr"><button class="hb-btn go" data-ccase="resolve" data-id="${esc(id)}" type="button">إغلاق القضية</button></form>`
    : c.st === "pending" ? `<p class="hb-note">وصلنا طلب الإغلاق وينتظر تأكيد فريق نجدة. ما يظهر «تم الحل» إلا بدليل أو تأكيد.</p>` : `<p class="hb-note ok">✅ القضية مغلقة (${esc(OUT[c.out] || "")}).</p>`;
  const cardN = (p, sv) => { const id = nid(p), open = N().open.has(id), liked = p.liked, also = p.also || [], N_ = N();
    const acts = (INTENT[p.k] || []).map(([a, l]) => `<button class="hb-btn hb-act" data-nact="${a}" data-id="${esc(id)}">${l}</button>`).join("");
    return `<article class="hb-ncard ${p.urg ? "urgent" : ""}" data-nid="${esc(id)}"><header><b class="hb-cn">${esc(clean(p.n))}</b><span>${ago(p.t)} · ${esc((NCAT.find(x => x[0] === p.k) || [])[1] || "")}${p.city ? " · " + esc(p.city) : ""}</span></header>
      ${p.urg || (p.why && p.why.length) || p.case ? `<div class="hb-tags">${p.urg ? `<span class="hb-cs urg">🚨 عاجل</span>` : ""}${caseBadge(p)}${(p.why || []).filter(w => w !== "عاجل").map(w => `<span class="hb-why">${esc(w)}</span>`).join("")}</div>` : ""}
      <div class="hb-embed" data-post="${esc(id)}"><div class="hb-skel" role="status"><i></i><i></i><i></i><a href="https://t.me/${esc(p.c)}/${p.m}" target="_blank" rel="noopener">يتحمّل المنشور… أو افتحه في تلقرام ↗</a></div></div>
      ${also.length ? `<p class="hb-also">نُشر أيضاً في: ${also.map(a => `<a href="https://t.me/${esc(a.c)}/${a.m}" target="_blank" rel="noopener">${esc(clean(a.n))}</a>`).join("، ")}</p>` : ""}
      ${acts ? `<div class="hb-acts">${acts}</div>` : ""}
      <footer><button class="hb-btn hb-lk ${liked ? "on" : ""}" data-nlike="${esc(id)}" aria-pressed="${!!liked}">${liked ? "♥" : "♡"} <i>${AR(p.likes || 0)}</i></button><button class="hb-btn" data-ncm="${esc(id)}">💬 <i>${AR(p.cm || 0)}</i></button><button class="hb-btn ${sv.has(id) ? "on" : ""}" data-nsave="${esc(id)}">${sv.has(id) ? "🔖 محفوظ" : "🔖 احفظ"}</button><button class="hb-btn ${st.follows.has(p.c) ? "" : "go"}" data-nfollow="${esc(p.c)}">${st.follows.has(p.c) ? "✓ تتابعه" : "＋ تابع"}</button><button class="hb-btn" data-nshare="${esc(id)}">📤</button><a class="hb-btn" href="https://t.me/${esc(p.c)}/${p.m}" target="_blank" rel="noopener">الأصل في تلقرام ↗</a>${p.k !== "info" && (!p.case || p.case.mine !== false) ? `<button class="hb-btn" data-ncase="${esc(id)}">🛠 منشوري</button>` : ""}</footer>
      ${N_.cs && N_.cs[id] !== undefined && N_.cs.open === id ? `<div class="hb-casebox" data-casebox="${esc(id)}">${caseHtml(id, N_.cs[id], "")}<p class="hb-cerr" role="status"></p></div>` : ""}
      ${open ? panelHtml(id, N().cm[id]) : ""}</article>`; };
  const newsList = () => { const n = N(), sv = saveSet(); return st.nc === "saved" ? n.posts.filter(p => sv.has(nid(p))) : n.posts; };
  const newsHtml = () => {
    const n = N(); if (!n.loaded) return empty("📰", "نجيب آخر منشورات المجتمعات…");
    const sv = saveSet(), l = newsList(), unread = n.notif.filter(r => r.at > n.nseen).length;
    return `<p class="hb-nintro">نجدة الذكية: منشورات القطط الأقرب لك فقط، والمكرر يندمج. الأصل يبقى عند أهله.</p>
      ${unread ? `<button class="hb-btn go hb-bell" id="hbBell">🔔 ${AR(unread)} رد جديد على تعليقاتك</button>` : ""}
      <button class="hb-newbar" id="hbNew" ${n.pend.length ? "" : "hidden"}>⬆ ${AR(n.pend.length)} منشور جديد</button>
      <div class="hb-nfilters"><div class="hb-afilters" aria-label="التصنيف">${NCAT.map(([k, t]) => `<button type="button" data-nc="${k}" class="${st.nc === k ? "on" : ""}">${t}</button>`).join("")}</div>
      <div class="hb-nrow"><div class="hb-afilters" aria-label="المجتمع"><button type="button" data-nm="all" class="${st.nm === "all" ? "on" : ""}">كل المجتمعات</button>${n.comms.map(c => `<button type="button" data-nm="${esc(c.c)}" title="${esc(clean(c.n))}" class="${st.nm === c.c ? "on" : ""}">${esc(clean(c.n))}</button>`).join("")}</div>
      <button type="button" class="hb-sort" data-nsort="${st.ns === "new" ? "smart" : "new"}" aria-label="ترتيب">${st.ns === "new" ? "🕒 الأحدث" : "✨ ذكي"}</button></div></div>
      <div class="hb-digest" id="hbDig">${n.dig ? (n.dig.on ? `📰 ملخصك اليومي لـ${esc(n.dig.city)} مفعّل · <button type="button" data-ndig="off">إيقاف</button>` : "") : ""}${n.dig && !n.dig.on && city() ? `<button type="button" data-ndig="on">📰 ملخص يومي لـ${esc(city())}</button>` : ""}</div>
      ${l.length ? `<div class="hb-news">${l.map(p => cardN(p, sv)).join("")}</div>` : empty("📰", st.nc === "saved" ? "ما حفظت منشورات بعد." : "ما فيه منشورات بهالتصفية الحين.")}
      <div id="hbSent" class="hb-sent">${n.more ? "…" : ""}</div>`;
  };
  let ioE = null, ioS = null, nTimer = 0;
  const embed = d => { if (d.dataset.done) return; d.dataset.done = "1"; d.innerHTML = ""; if (deps.embed) { deps.embed(d); return; } const sc = document.createElement("script"); sc.async = true; sc.src = "https://telegram.org/js/telegram-widget.js?22"; sc.dataset.telegramPost = d.dataset.post; sc.dataset.width = "100%"; sc.dataset.userpic = "false"; d.appendChild(sc); };
  const mountEmbeds = () => {   // embeds load only near the viewport; reaching the sentinel loads older posts
    if (ioE) ioE.disconnect(); if (ioS) ioS.disconnect();
    if (typeof IntersectionObserver === "undefined") { root.querySelectorAll(".hb-embed[data-post]").forEach(embed); return; }
    ioE = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { ioE.unobserve(e.target); embed(e.target); } }), { rootMargin: "700px 0px" });
    root.querySelectorAll(".hb-embed[data-post]:not([data-done])").forEach(d => ioE.observe(d));
    const sent = root.querySelector("#hbSent"); if (sent && N().more) { ioS = new IntersectionObserver(es => { if (es[0].isIntersecting) olderNews(); }, { rootMargin: "900px 0px" }); ioS.observe(sent); }
  };
  async function olderNews(first) {
    const n = N(); if (n.busy || (!n.more && !first)) return; n.busy = true;
    try { const last = n.posts[n.posts.length - 1], j = await nGet(nUrl(first || !last ? {} : st.ns === "new" ? { before: last.t + "|" + nid(last) } : { off: n.posts.length })), have = new Set(n.posts.map(nid));
      n.posts.push(...(j.posts || []).filter(p => !have.has(nid(p)))); n.more = !!j.more; if (j.comms) n.comms = j.comms; n.loaded = true; if (first && !n.dig) loadDig();
    } catch (e) { n.loaded = true; n.more = false; }
    n.busy = false; if (st.t === "news") draw();
  }
  async function loadDig() { const n = N(); try { const tok = await deps.token(); if (!tok) return; const j = await nGet(`${deps.api}/hub/tgnews/digest`); n.dig = { on: !!j.on, city: j.city || city() }; if (st.t === "news") draw(); } catch (e) {} }
  async function resetNews() { const n = N(); n.posts = []; n.pend = []; n.more = true; n.loaded = false; if (st.t === "news") draw(); await olderNews(true); }
  async function pollNews() {   // silent: new posts only raise the indicator, the feed never jumps under the reader
    const n = N(); if (!n.loaded || n.busy || document.hidden || st.t !== "news") return; const top = n.posts.reduce((m, p) => (!m || p.t > m.t ? p : m), null);
    try { const j = await nGet(nUrl(top ? { after: top.t + "|" + nid(top) } : {})), have = new Set([...n.posts, ...n.pend].map(nid)), fresh = (j.posts || []).filter(p => !have.has(nid(p)));
      if (fresh.length) { n.pend = [...fresh, ...n.pend]; const b = root.querySelector("#hbNew"); if (b) { b.hidden = false; b.textContent = `⬆ ${AR(n.pend.length)} منشور جديد`; } }
      const tok = await deps.token(); if (tok) { const r = await deps.fetchJson(`${deps.api}/hub/tgnews/notifs?since=${n.nseen}`, { headers: { "X-Najda-Token": tok } }).catch(() => null);
        if (r && r.replies) { const had = n.notif.filter(x => x.at > n.nseen).length; n.notif = r.replies; if (r.replies.filter(x => x.at > n.nseen).length !== had) { const bell = r.replies.filter(x => x.at > n.nseen).length; const el = root.querySelector("#hbBell"); if (el) el.textContent = `🔔 ${AR(bell)} رد جديد على تعليقاتك`; else if (bell) draw(); } } }
    } catch (e) {}
  }
  function startNews() { clearInterval(nTimer); const n = N(); if (!n.loaded && !n.busy) olderNews(true); nTimer = setInterval(pollNews, 40000); }
  const needTok = async el => { const tok = await deps.token(); if (!tok) { const e = el && el.closest && el.closest("article") && el.closest("article").querySelector(".hb-cerr"); if (e) e.textContent = "سجّل دخولك بحساب نجدة أول."; else note("سجّل دخولك بحساب نجدة أول."); } return tok; };
  const npost = (path, body) => deps.fetchJson(`${deps.api}/hub/tgnews/${path}`, { method: "POST", body: JSON.stringify(body) });
  const WHY = { links: "ممنوع الروابط وأرقام الجوال في التعليقات", long: "التعليق طويل (٦٠٠ حرف بالكثير)", empty: "اكتب شي أول", spam: "التعليق يشبه الإزعاج", fast: "شوي شوي، انتظر ثواني", dup: "نفس التعليق مرسل قبل شوي", daily: "وصلت حد التعليقات اليوم", banned: "حسابك موقوف عن التعليق" };
  async function loadCm(id) { const n = N(); try { const j = await nGet(`${deps.api}/hub/tgnews/comments?id=${encodeURIComponent(id)}`); n.cm[id] = j.comments || []; if (id.startsWith("najda/")) { const v = await nGet(`${deps.api}/hub/social/votes?id=${encodeURIComponent(id)}`).catch(() => null); n.vt = n.vt || {}; Object.assign(n.vt, (v && v.votes) || {}); n.cm[id].sort((a, b) => ((n.vt[b.id] || {}).n || 0) - ((n.vt[a.id] || {}).n || 0)); } } catch (e) { n.cm[id] = []; }
    const art = root.querySelector(`[data-nid="${CSS.escape(id)}"]`), old = art && art.querySelector(".hb-cpanel"); if (old) { const keep = (old.querySelector("textarea") || {}).value || ""; old.outerHTML = panelHtml(id, n.cm[id]); const ta = art.querySelector(".hb-cform textarea"); if (ta && keep) ta.value = keep; } }
  const bumpCm = (id, d) => { const p = N().posts.find(x => nid(x) === id); if (p) { p.cm = Math.max(0, (p.cm || 0) + d); const b = root.querySelector(`[data-ncm="${CSS.escape(id)}"] i`); if (b) b.textContent = AR(p.cm); } };
  async function sendCm(form, parent) {
    const id = form.dataset.cform || form.dataset.rform, ta = form.querySelector("textarea"), art = form.closest("article"), err = art && art.querySelector(".hb-cerr"), tok = await needTok(form); if (!tok) return;
    const r = await npost("comment", { idToken: tok, id, text: ta.value, parent: parent || undefined }).catch(() => null);
    if (!r || !r.ok) { if (err) err.textContent = (r && (WHY[r.why] || (r.limit && "كثّرت طلبات، جرّب بعدين"))) || "ما انرسل التعليق، جرّب مرة ثانية"; return; }
    if (err) err.textContent = ""; ta.value = ""; deps.track("hub_comment", { reply: !!parent }); bumpCm(id, 1); await loadCm(id);
  }
  function newsClick(e) {
    const t = e.target, q = sel => t.closest(sel); let x;
    if ((x = q("[data-nc]"))) { st.nc = x.dataset.nc; if (st.nc === "saved") draw(); else resetNews(); return true; }
    if ((x = q("[data-nm]"))) { st.nm = x.dataset.nm; resetNews(); return true; }
    if ((x = q("[data-nsort]"))) { st.ns = x.dataset.nsort; deps.store.set("hub:nsort", st.ns); resetNews(); return true; }
    if ((x = q("[data-ndig]"))) { (async () => { const tok = await needTok(x); if (!tok) return; const on = x.dataset.ndig === "on", r = await npost("digest", { idToken: tok, on, city: city() }).catch(() => null); if (r && r.ok) { N().dig = { on: !!r.on, city: r.city || city() }; draw(); } else note("اختر مدينتك أول من أعلى الصفحة"); })(); return true; }
    if ((x = q("[data-nact]"))) { const a = x.dataset.nact, id = x.dataset.id, p = N().posts.find(v => nid(v) === id); deps.track("hub_nact", { a });
      if (a === "radar") { (async () => { const r = await (deps.alert ? deps.alert({ city: (p && p.city) || city(), age: p && p.f && p.f.age, sex: p && p.f && p.f.sex }) : null).catch(() => null); note(r && r.ok ? "فعّلنا الرادار: نبلغك لما تنزل قطة مشابهة 🔔" : "اختر مدينتك أول عشان نفعّل الرادار"); })(); }
      else if (a === "share") { if (!N().open.has(id)) { N().open.add(id); draw(); loadCm(id); } const ta = root.querySelector(`[data-nid="${CSS.escape(id)}"] .hb-cform textarea`); if (ta) ta.focus(); }
      else if (deps.act) deps.act(a, p); return true; }
    if ((x = q("[data-ncase]"))) { (async () => { const id = x.dataset.ncase, n = N(), tok = await needTok(x); if (!tok) return; n.cs = n.cs || {}; if (n.cs.open === id) { n.cs.open = null; draw(); return; }
      const j = await nGet(`${deps.api}/hub/tgnews/case?id=${encodeURIComponent(id)}`).catch(() => null); n.cs[id] = j ? j.case : null; n.cs.open = id; draw(); })(); return true; }
    if ((x = q("[data-ccase]"))) { (async () => { const act = x.dataset.ccase, id = x.dataset.id, n = N(), tok = await needTok(x), box = x.closest(".hb-casebox"), err = box && box.querySelector(".hb-cerr"); if (!tok) return;
      const f = box.querySelector("form"), body = { idToken: tok, id }; if (act === "resolve" && f) { body.outcome = f.o.value; body.note = f.n.value; body.ev = f.e.value; }
      const r = await npost("case/" + act, body).catch(() => null), MSG = { code_missing: "ما لقينا الرمز في نص المنشور بعد. أضفه وجرّب بعد دقيقة.", note_short: "اكتب ملاحظة أوضح (١٠ أحرف على الأقل)", claimed: "هذا المنشور مطالَب به من حساب ثاني", state: "ما ينفع الإغلاق بهالحالة", links: "ممنوع الروابط وأرقام الجوال في الملاحظة" };
      if (!r || r.ok === false) { if (err) err.textContent = (r && (MSG[r.why] || (r.limit && "كثّرت طلبات"))) || "ما تمّت العملية، جرّب مرة ثانية"; return; }
      if (act === "cancel") n.cs[id] = null; else if (act === "claim") n.cs[id] = { st: "claimed", code: r.code }; else n.cs[id] = { st: r.st, n: r.n, out: body.outcome };
      const p = n.posts.find(v => nid(v) === id); if (p) p.case = n.cs[id] && n.cs[id].st !== "claimed" ? { st: r.st, n: r.n || (n.cs[id] || {}).n, out: body.outcome } : undefined; if (p && p.case) p.case.mine = true; deps.track("hub_case", { act }); draw(); })(); return true; }
    if (q("#hbNew")) { const n = N(); n.posts = [...n.pend, ...n.posts]; n.pend = []; draw(); window.scrollTo({ top: Math.max(0, root.getBoundingClientRect().top + window.scrollY - 60), behavior: "smooth" }); return true; }
    if (q("#hbBell")) { const n = N(), f = n.notif.find(r => r.at > n.nseen); n.nseen = Date.now(); deps.store.set("hub:nseen", String(n.nseen)); if (f) { n.open.add(f.post); loadCm(f.post); } draw(); return true; }
    if ((x = q("[data-nlike]"))) { (async () => { const id = x.dataset.nlike, p = N().posts.find(v => nid(v) === id) || (st.soc && st.soc.byId[id]), tok = await needTok(x); if (!tok || !p) return; const on = !p.liked; p.liked = on; p.likes = Math.max(0, (p.likes || 0) + (on ? 1 : -1));
        x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); x.innerHTML = `${on ? "♥" : "♡"} <i>${AR(p.likes)}</i>`; deps.track("hub_like", { on });
        const r = await npost("like", { idToken: tok, id, on }).catch(() => null); if (r && r.ok) { p.likes = r.likes; x.querySelector("i").textContent = AR(r.likes); } else { p.liked = !on; p.likes += on ? -1 : 1; x.classList.toggle("on", !on); x.innerHTML = `${!on ? "♥" : "♡"} <i>${AR(p.likes)}</i>`; } })(); return true; }
    if ((x = q("[data-ncm]"))) { const id = x.dataset.ncm, n = N(), art = x.closest("article"), cur = art.querySelector(".hb-cpanel"); if (cur) { n.open.delete(id); cur.remove(); } else { n.open.add(id); art.insertAdjacentHTML("beforeend", panelHtml(id, n.cm[id])); loadCm(id); } return true; }
    if ((x = q("[data-nsave]"))) { const id = x.dataset.nsave, sv = saveSet(), on = !sv.has(id); on ? sv.add(id) : sv.delete(id); deps.store.set("hub:nsaved", JSON.stringify([...sv])); x.classList.toggle("on", on); x.textContent = on ? "🔖 محفوظ" : "🔖 احفظ"; deps.track("hub_save", { on, type: "tgnews" }); return true; }
    if ((x = q("[data-nfollow]"))) { const id = x.dataset.nfollow; st.follows.has(id) ? st.follows.delete(id) : st.follows.add(id); persist(); deps.track("hub_follow", { comm: id, on: st.follows.has(id) });
      root.querySelectorAll(`[data-nfollow="${CSS.escape(id)}"]`).forEach(b => { const f = st.follows.has(id); b.textContent = f ? "✓ تتابعه" : "＋ تابع"; b.classList.toggle("go", !f); }); return true; }
    if ((x = q("[data-nshare]"))) { deps.track("hub_share", { type: "tgnews" }); shr({ title: "منشور من مجتمع تلقرام", text: "منشور من مجتمعات القطط على نجدة", url: "https://t.me/" + x.dataset.nshare }); return true; }
    if ((x = q("[data-creply]"))) { const id = x.dataset.post, slot = x.closest(".hb-clist > .hb-cm").querySelector(":scope > .hb-cm-f");
      if (slot) { slot.innerHTML = `<form class="hb-cform" data-rform="${esc(id)}" data-parent="${x.dataset.creply}"><textarea maxlength="600" rows="2" placeholder="اكتب ردك…" aria-label="رد"></textarea><button class="hb-btn go">رد</button></form>`; slot.querySelector("textarea").focus(); } return true; }
    if ((x = q("[data-cdel]"))) { (async () => { const tok = await needTok(x); if (!tok) return; const art = x.closest("article"), id = art.dataset.nid, r = await npost("delete", { idToken: tok, id: +x.dataset.cdel }).catch(() => null); if (r && r.ok) { await loadCm(id); const p = N().posts.find(v => nid(v) === id), c = N().cm[id] || []; if (p) { p.cm = c.reduce((a, k) => a + 1 + (k.replies || []).length, 0); const b = art.querySelector("[data-ncm] i"); if (b) b.textContent = AR(p.cm); } } })(); return true; }
    if ((x = q("[data-crep]"))) { (async () => { const tok = await needTok(x); if (!tok) return; const r = await npost("report", { idToken: tok, id: +x.dataset.crep }).catch(() => null); const err = x.closest("article").querySelector(".hb-cerr"); if (err) err.textContent = r && r.ok ? "وصلنا بلاغك، شكراً." : "ما انرسل البلاغ."; })(); return true; }
    return false;
  }
  const view = () => st.items.filter(i => i.source.comm === st.comm);
  const total = () => st.results ? st.results.length : st.t === "news" || SO.tabs().some(x => x[0] === st.t) ? 0 : st.t === "comm" ? (st.comm ? view().length : 0) : st.t === "vis" ? withImg(st.items).length * 2 : st.t === "adopt" ? adoptList().length : st.t === "lost" ? byType("lost").length : 0;
  const draw = () => {
    const m = root.querySelector("#hbMain"); if (!m) return; m.innerHTML = main();
    if (F.ux2) { const pg = pageOf(st.t), hb = root.querySelector(".hb2"); if (hb) hb.dataset.page = pg; root.querySelectorAll(".hb2-nav [data-pg]").forEach(b => { const on = b.dataset.pg === pg && !st.results; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
    root.querySelector("#hbMore").innerHTML = total() > st.n ? `<button class="hb-btn" id="hbMoreB">أرني أكثر</button>` : "";
    root.querySelectorAll(".hb-tabs [data-t]").forEach(b => { const on = b.dataset.t === st.t && !st.results; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    const pu = root.querySelector("#hbPulse"); if (pu) pu.innerHTML = !st.loaded ? "" : pulseHtml(st.pulse, [...st.items].sort((a, b) => b.at - a.at).filter(i => i.at), Date.now());
    const rd = root.querySelector("#hbRadar"); if (rd) rd.innerHTML = radarHtml(st, F);
    if (st.t === "news") mountEmbeds();
    SO.after(st.t);
  };
  const open = it => { if (F.ux2 && SO.openRef && /^(lost|adopt|rescue):/.test(it.id)) { SO.openRef(it.type === "lost" ? "lost" : it.id.split(":")[0], it.id).then(ok => { if (!ok) deps.openItem(it); }); st.seen[it.id] = 1; bump(it.type); return; } st.seen[it.id] = 1; bump(it.type); deps.track("hub_open", { type: it.type, src: it.source.kind }); persist(); deps.openItem(it); };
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
  const shareItem = it => { deps.track("hub_share", { type: it.type }); return shr({ title: it.title, text: `${it.title}${it.city ? " · " + it.city : ""} — نجدة`, url: deps.link(hubPath.item(it.id)) }); };
  const nav = () => deps.onNav && deps.onNav({ t: st.t, comm: st.comm });
  const shr = d => (F.ux2 && SO.shareSheet) ? SO.shareSheet(d) : deps.share(d);
  const setTab = (t, quiet) => { st.t = t; if (F.ux2 && deps.route) deps.route(pathOfTab(t), !!quiet); SO.enter(t); st.comm = null; st.results = null; st.n = 12; if (t !== "adopt") st.af = "all"; clearInterval(nTimer); if (t === "news") startNews(); const qi = root.querySelector("#hbQ"); if (qi && st.q) { qi.value = ""; st.q = ""; note(""); } nav(); draw(); };
  const SO = createSocial({ deps, root, F, st, city, esc, AR, note, draw: () => draw(), openNews: (comm, id, cm) => { const n = N(); st.nm = comm || "all"; st.nc = "all"; n.posts = []; n.pend = []; n.more = true; n.loaded = false; if (id) n.open.add(id); setTab("news"); if (id && cm) loadCm(id); }, cardHtml: i => cardHtml(i, ctx()), byId, open, panel: (id, cm) => panelHtml(id, cm), loadCm: id => loadCm(id), cmOf: id => N().cm[id] });
  root.innerHTML = shellHtml(F, st); draw(); if (SO.tabs().some(x => x[0] === st.t)) SO.enter(st.t);
  root.addEventListener("submit", e => { const f = e.target.closest("[data-cform],[data-rform]"); if (f) { e.preventDefault(); sendCm(f, f.dataset.rform ? +f.dataset.parent : 0); } });
  const proxy = (k, v) => { const b = root.ownerDocument.createElement("button"); b.dataset[k] = v; return b; };
  const svcGo = a => { const [k, v] = a.split(":"); if (k === "t") setTab(v); else if (k === "act") deps.act(v); else if (k === "skind") { SO.click({ target: proxy("skind", v), preventDefault() {} }); setTab("fy"); } };
  root.addEventListener("input", e => { const q = e.target.closest && e.target.closest("[data-svc-q]"); if (q) root.querySelectorAll(".hb2-grid [data-svc]").forEach(b => { b.hidden = !!q.value.trim() && !b.textContent.includes(q.value.trim()); }); });
  root.addEventListener("click", e => {
    if (F.ux2) { const t = e.target, g = t.closest && t.closest("[data-pg],[data-svc],[data-ux],[data-sos],[data-intr],[data-intr-skip],[data-pact],[data-pstory]");
      if (g) { if (g.dataset.pg) setTab(g.dataset.pg); else if (g.dataset.svc) svcGo(g.dataset.a); else if (g.hasAttribute("data-sos")) deps.act("rescue");
        else if (g.dataset.ux === "search") { const b = root.querySelector("#hb2Sbar"); if (b) { b.hidden = !b.hidden; if (!b.hidden) { const q = root.querySelector("#hbQ"); q && q.focus(); } } } else if (g.dataset.ux === "bell") deps.act("activity");
        else if (g.dataset.intr) { deps.store.set("hub:interest", g.dataset.intr); deps.store.set("hub:int-seen", "1"); deps.track("hub_interest", { k: g.dataset.intr }); draw(); } else if (g.hasAttribute("data-intr-skip")) { deps.store.set("hub:int-seen", "1"); draw(); }
        else if (g.dataset.pact === "invite") { deps.track("hub_share", { type: "invite" }); shr({ title: "نجدة", text: "انضم لنجدة: تبنّي وإنقاذ ومجتمع قطط", url: deps.link("/hub") + (deps.refCode && deps.refCode() ? (deps.link("/hub").includes("?") ? "&" : "?") + "ref=" + deps.refCode() : "") }); } else if (g.dataset.pact) deps.act(g.dataset.pact); else if (g.hasAttribute("data-pstory")) { const mine = SO.state.stories.find(s => s.mine); if (mine) SO.click({ target: proxy("story", mine.by), preventDefault() {} }); else note("ما عندك قصص نشطة، اضغط ＋ وانشر أول قصة."); }
        return; } }
    if (SO.click(e)) return;
    if (newsClick(e)) return;
    const t = e.target; const sv = t.closest("[data-save]"); if (sv) { e.stopPropagation(); const id = sv.dataset.save; st.saved.has(id) ? st.saved.delete(id) : st.saved.add(id); persist(); deps.track("hub_save", { on: st.saved.has(id) }); draw(); return; }
    const tb = t.closest("[data-t]"); if (tb) { setTab(tb.dataset.t); return; } const af = t.closest("[data-af]"); if (af) { st.af = af.dataset.af; st.n = 12; draw(); return; }
    const qk = t.closest("[data-q]"); if (qk) { search(qk.dataset.q); return; }
    const ac = t.closest("[data-act]"); if (ac) { const it = byId(ac.dataset.act); if (it) open(it); return; }
    const cf = t.closest("[data-comm-follow]"); if (cf) { e.stopPropagation(); const id = cf.dataset.commFollow; st.follows.has(id) ? st.follows.delete(id) : st.follows.add(id); persist(); deps.track("hub_follow", { comm: id, on: st.follows.has(id) }); st.items = hubRank(st.items, { city: deps.city(), follows: [...st.follows], seen: st.seen }); draw(); return; }
    const cb = t.closest("[data-comm]"); if (cb) { openComm(cb.dataset.comm); return; } if (t.closest("[data-comm-back]")) { st.comm = null; nav(); draw(); return; }
    const cs = t.closest("[data-comm-share]"); if (cs) { const c = st.comms.find(x => x.id === cs.dataset.commShare); deps.track("hub_share", { type: "community" }); shr({ title: c ? c.name : "مجتمع", text: `${c ? c.name : "مجتمع"} على نجدة`, url: deps.link(hubPath.community(cs.dataset.commShare)) }); return; }
    if (t.closest("#hbMoreB")) { st.n += 12; draw(); return; } if (t.closest("#hbRetry")) { load(); return; } if (t.closest("#hbShow")) { slideshow(); return; }
    const vi = t.closest("[data-vis]"); if (vi) { const l = withImg(st.items).slice(0, 40); slideshow(l, Math.max(0, l.findIndex(x => x.id === vi.dataset.vis))); return; }
    if (t.closest("#hbAlert")) { let w = st.want; if (!w) { const q = (root.querySelector("#hbRq") || root.querySelector("#hbQ") || {}).value; if (!q || q.trim().length < 3) { note("اكتب طلبك أول (مثال: قطة بيضاء صغيرة في الرياض) ثم فعّل الرادار"); const qi = root.querySelector("#hbRq") || root.querySelector("#hbQ"); qi && qi.focus(); return; } w = hubSearch(q, [], { city: city() }).want; if (!w.city && city()) w = { ...w, city: city() }; }
      deps.alert(w).then(r => note(r && r.ok ? "🔔 تمام، ننبهك أول ما تنزل قطة تناسبك" : r && r.need === "push" ? "فعّل الإشعارات أول عشان ننبهك" : "ما قدرنا نفعّل الرادار الحين")); return; }
    const c = t.closest(".hb-card,.hb-pet,.hb-mini,.hb-cover"); if (c) { const it = byId(c.dataset.id); if (it) open(it); }
  });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset && (e.target.dataset.id || e.target.dataset.vis || e.target.dataset.comm) && !e.target.closest("button")) { e.preventDefault(); e.target.click(); } });
  const fm = root.querySelector("#hbSearch"); if (fm) fm.onsubmit = e => { e.preventDefault(); search(root.querySelector("#hbQ").value); };
  const q0 = root.querySelector("#hbQ"); if (q0) { q0.addEventListener("input", () => { if (!q0.value && st.results) { st.results = null; st.want = null; note(""); draw(); } }); }
  if (st.t === "news") startNews();
  load().then(() => { const S = deps.start;
    if (S && S.route === "community") openComm(S.comm);
    else if (S && S.route === "item" && /^najda\/\d+$/.test(S.id)) { SO.openItem(S.id); }
    else if (S && S.route === "item") { const it = byId(S.id); if (it && it.type !== "adopt") { st.results = [it]; st.want = null; note("عنصر شاركه معك أحد. "); draw(); } }
    if (S && S.route === "search") { root.querySelector("#hbQ").value = deps.start.q; search(deps.start.q); } });
  if (deps.prefs) deps.prefs.load().then(p => { const h = p && p.hub; if (h) { (h.saved || []).forEach(x => st.saved.add(x)); (h.follows || []).forEach(x => st.follows.add(x)); draw(); } }).catch(() => {});
  if (F.ux2 && deps.route && !/^\/hub\/(i|c)\//.test(location.pathname)) deps.route(pathOfTab(st.t), true);
  root.addEventListener("hub-search", e => { const q = String((e.detail || "")).trim(); if (q.length >= 3) { const qi = root.querySelector("#hbQ"); const bar = root.querySelector("#hb2Sbar"); if (bar) bar.hidden = false; if (qi) qi.value = q; search(q); } });
  if (typeof window !== "undefined" && F.ux2) window.__hubGo = p => { const t = tabOfPath(p); if (t) { st.comm = null; st.results = null; setTab(t, true); } };
  return { search, reload: load, state: st, destroy() { root.innerHTML = ""; } };
}
export { hubSearch, hubParse };
