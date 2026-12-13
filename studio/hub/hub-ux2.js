// Najda 2.0 "D+" (Adaptive Hybrid) shell: pure rendering helpers. No DOM, no fetch: only strings + small decisions.
// Everything it shows comes from existing Najda systems (hub feed, Najda Social, cases, products, composer, official flows);
// nothing here creates content or rebuilds an engine. Behind the staging-only `ux2` flag (see hub-core.js).
const IC = { home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>', play: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m10 8 6 4-6 4z"/>', plus: '<path d="M12 4v16M4 12h16"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>', bell: '<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 20h4"/>' };
export const ico = n => `<svg class="hb2-ico" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.grid}</svg>`;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// five persistent destinations, nothing else
export const NAV = [["fy", "home", "اكتشف"], ["clips", "play", "كليبس"], ["create", "plus", "انشر"], ["svc", "grid", "الخدمات"], ["me2", "user", "حسابي"]];
export const pageOf = t => ({ fy: "fy", clips: "clips", svc: "svc", me2: "me2", cat: "me2" })[t] || "svc";   // every other existing tab lives under Services
export const navHtml = page => `<nav class="hb2-nav" aria-label="التنقل الرئيسي">${NAV.map(([p, i, l]) => p === "create"
  ? `<button class="hb2-create" data-composer="menu" aria-label="انشر"><span class="hb2-plus">${ico(i)}</span><small>${l}</small></button>`
  : `<button data-pg="${p}" class="${page === p ? "on" : ""}" ${page === p ? 'aria-current="page"' : ""}>${ico(i)}<small>${l}</small></button>`).join("")}</nav>`;
export const topHtml = () => `<header class="hb2-top"><b class="hb2-brand">نجدة</b><span class="hb2-sp"></span><button class="hb2-sosmini" data-sos aria-label="بلاغ إنقاذ عاجل">🆘 إنقاذ</button><button class="hb2-ib" data-ux="search" aria-label="بحث">${ico("search")}</button><button class="hb2-ib" data-ux="bell" aria-label="الإشعارات">${ico("bell")}</button></header>`;
export const shellHtml2 = (F, st, quick, escf = esc) => `<div class="hb hb2" data-page="${pageOf(st.t)}">${topHtml()}
  ${F.search ? `<div class="hb2-sbar" id="hb2Sbar" hidden><form class="hb-search" id="hbSearch" role="search"><span aria-hidden="true">🔎</span><input id="hbQ" type="search" enterkeyhint="search" autocomplete="off" maxlength="200" placeholder="ابحث: قطة بيضاء صغيرة في الرياض…" aria-label="بحث شامل" value="${escf(st.q || "")}"><button type="submit">ابحث</button></form><div class="hb-quick" aria-label="بحث سريع">${quick.map(q => `<button data-q="${escf(q)}">${escf(q)}</button>`).join("")}</div></div><p class="hb-note" id="hbNote" role="status"></p>` : ""}
  <div id="hbMain" aria-live="polite"></div><div id="hbMore" class="hb-more"></div>${navHtml(pageOf(st.t))}</div>`;

// services: the existing destinations, grouped in one place. [id, icon, label, action]  (a: t:<tab> | act:<app action> | skind:<feed kind>)
export const SERVICES = [["map", "🗺", "الخريطة", "act:map"], ["adopt", "🏠", "التبني", "t:adopt"], ["rescue", "🆘", "بلاغ إنقاذ", "act:rescue"], ["lost", "😿", "المفقودات", "t:lost"], ["found", "💚", "معثور عليها", "act:found"], ["vets", "🏥", "العيادات", "act:vets"], ["radar", "📡", "رادار التبني", "t:radar"], ["shop", "🛍", "التسوق", "skind:shop"], ["news", "📰", "أخبار تلقرام", "t:news"], ["disc", "💬", "النقاشات", "t:disc"], ["comm", "👥", "المجتمعات", "t:comm"], ["vis", "🖼", "معرض الصور", "t:vis"], ["mine", "♥", "محفوظاتي", "t:mine"]];
const svcOn = (id, F) => id === "radar" ? !!F.radar : id === "news" || id === "comm" ? !!F.community : id === "disc" ? !!F.discussions : id === "vis" ? !!F.visual : id === "adopt" ? F.adopt !== false : id === "shop" ? !!F.foryou : true;
export const servicesHtml = F => `<section class="hb2-pg"><h2>الخدمات</h2><p>كل ما تحتاجه في مكان واحد.</p><input class="hb2-ssearch" type="search" placeholder="ابحث عن خدمة" data-svc-q aria-label="ابحث عن خدمة"><div class="hb2-grid">${SERVICES.filter(([id]) => svcOn(id, F)).map(([id, i, l, a]) => `<button data-svc="${id}" data-a="${a}"><span aria-hidden="true">${i}</span>${l}</button>`).join("")}</div></section>`;
export const SUB_TITLE = { adopt: "التبني", lost: "المفقودات", news: "أخبار تلقرام", disc: "النقاشات", comm: "المجتمعات", vis: "معرض الصور", mine: "محفوظاتي", radar: "رادار التبني", you: "الرئيسية", cat: "قطتي" };
export const subBack = t => SUB_TITLE[t] ? `<div class="hb2-back"><button data-t="${t === "cat" ? "me2" : "svc"}" aria-label="رجوع">→</button><b>${SUB_TITLE[t]}</b></div>` : "";

// interests: optional onboarding choice + behaviour; never a visible picker on the homepage
export const INTERESTS = [["all", "لكل الاهتمامات"], ["adopt", "أبحث عن تبنّي"], ["owner", "عندي قطة"], ["rescue", "أساعد بالإنقاذ"], ["fan", "أحب القطط"]];
export const ORDER = ["cases", "clips", "commerce"];   // module order is the SAME for everyone (stable, muscle memory); interest only re-ranks inside modules and labels why
export const WHY = { adopt: "لأنك تبحث عن تبنّي", owner: "لأن عندك قطة", rescue: "لأنك تساعد بالإنقاذ", fan: "لأنك تحب القطط", all: "" };
export function interestOf(explicit, bhv) {
  if (INTERESTS.some(([k]) => k === explicit)) return explicit;   // chosen in onboarding / profile
  const b = bhv || {}, n = k => +b[k] || 0, best = [["adopt", n("adopt")], ["rescue", n("lost") + n("rescue") + n("case")], ["fan", n("clip")], ["owner", n("shop")]].sort((x, y) => y[1] - x[1])[0];
  return best[1] >= 3 ? best[0] : "all";   // behaviour only counts after a few real actions
}
export const onboardHtml = () => `<section class="hb2-onb" aria-label="اهتماماتك"><b>خلّ نجدة تناسبك <small>(اختياري)</small></b><div>${INTERESTS.filter(([k]) => k !== "all").map(([k, l]) => `<button data-intr="${k}">${l}</button>`).join("")}<button class="skip" data-intr-skip>تخطي</button></div></section>`;
export const profileHtml = c => `<section class="hb2-pg hb2-prof"><div class="hb2-pc"><div class="hb2-av">${c.avatar ? `<img src="${esc(c.avatar)}" alt="">` : `<b>${esc(c.ini || "🐱")}</b>`}</div><h2>${esc(c.name || "عضو نجدة")}</h2><div class="hb2-cnt"><span><b>${c.stories}</b> قصصي</span><span><b>${c.follows}</b> أتابعهم</span><span><b>${c.saved}</b> محفوظات</span></div>${c.hasCat ? "" : `<button class="hb-btn go" data-composer="cat">＋ أضف قطتك</button>`}</div>
  <div class="hb2-grid"><button data-t="cat"><span>🐱</span>قطتي</button><button data-pstory><span>📸</span>قصصي</button><button data-pact="mine"><span>🏠</span>حالاتي وإعلاناتي</button><button data-t="mine"><span>♥</span>المحفوظات</button><button data-pact="activity"><span>🔔</span>نشاطي وطلباتي</button><button data-pact="settings"><span>⚙</span>الإعدادات</button><button data-pact="invite"><span>🤝</span>ادعُ صديقاً</button></div>
  <div class="hb2-int"><b>اهتماماتي</b><div>${INTERESTS.map(([k, l]) => `<button data-intr="${k}" class="${c.interest === k ? "on" : ""}" aria-pressed="${c.interest === k}">${l}</button>`).join("")}</div><small>تغيّر ترتيب الأقسام فقط، والتنقل ثابت.</small></div></section>`;
export const sosHtml = () => `<button class="hb2-sos" data-sos><span aria-hidden="true">🆘</span><b>بلاغ إنقاذ عاجل</b><i aria-hidden="true">‹</i></button>`;
