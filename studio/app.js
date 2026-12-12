// Najda App Studio: one interactive app instance (rendered inside a device frame).
// Pure client-side; reads/writes only the in-memory lab store (persisted to localStorage).
(() => {
  const NS = (window.NajdaStudio = window.NajdaStudio || {});
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "K" : String(n)).replace(/\.0(?=[KM])/, "");
  const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const NOW = () => (NS.now ? NS.now() : Date.now());
  const ago = t => { const m = Math.max(1, Math.round((NOW() - t) / 60000)); return m < 60 ? `قبل ${ar(m)} د` : m < 1440 ? `قبل ${ar(Math.round(m / 60))} س` : `قبل ${ar(Math.round(m / 1440))} يوم`; };
  const sar = n => `${ar(n)} ر.س`;
  NS.esc = esc;

  const KIND = {
    rescue: { label: "إنقاذ", icon: "🚑", cls: "k-rescue" }, adopt: { label: "تبني", icon: "🏡", cls: "k-adopt" },
    lost: { label: "مفقود", icon: "🔎", cls: "k-lost" }, found: { label: "معثور عليه", icon: "📍", cls: "k-found" },
    market: { label: "سوق", icon: "🛍", cls: "k-market" }, photo: { label: "", icon: "", cls: "" }, tg: { label: "", icon: "📡", cls: "k-tg" },
  };
  const ROLE = { member: "", creator: "✦ صانع محتوى", volunteer: "🦺 متطوع", merchant: "🛍 تاجر" };
  const REACTIONS = ["🧡", "😿", "🙏", "💪", "😂"];

  class App {
    constructor({ el, side, frame, store }) {
      this.el = el; this.side = side; this.frame = frame; this.store = store;
      this.stack = [{ name: "home" }]; this.overlay = null; this.tab = "home";
      this.taps = {}; this.query = ""; this.filter = "all";
      el.classList.add("app");
      el.addEventListener("click", e => this.onClick(e));
      el.addEventListener("submit", e => { e.preventDefault(); this.onSubmit(e.target); });
      el.addEventListener("input", e => this.onInput(e));
      el.addEventListener("scroll", e => this.onScroll(e), true);
      el.addEventListener("pointerdown", e => this.onPress(e));
      el.addEventListener("pointerup", () => clearTimeout(this.pressT));
      el.addEventListener("pointerleave", () => clearTimeout(this.pressT));
      this.render();
    }
    get s() { return this.store.state; }
    get sb() { return this.store.sandbox || null; }
    get cfg() { return this.store.config(this.side); }
    on(f) { return !!this.cfg.toggles[f]; }
    user(id) { return (this.sb ? this.sb.user(id) : this.s.users.find(u => u.id === id)) || { name: "؟", handle: "", hue: 0, role: "member" }; }
    track(ev) { this.store.track(this.side, ev); }
    get route() { return this.stack[this.stack.length - 1]; }
    go(name, params = {}) { NS.onGo?.(); this.stack.push({ name, ...params }); this.overlay = null; this.render(); this.scrollTop(); this.store.emitNav(this); }
    back() { if (this.overlay) { this.overlay = null; this.render(); return true; } if (this.stack.length > 1) { this.stack.pop(); this.render(); this.store.emitNav(this); return true; } return false; }
    setTab(t) { this.tab = t; this.stack = [{ name: t }]; this.overlay = null; this.render(); this.scrollTop(); this.store.emitNav(this); }
    scrollTopSmooth() { this.el.querySelector(".scr")?.scrollTo({ top: 0, behavior: "smooth" }); }
    scrollTop() { const m = this.el.querySelector(".scr"); if (m) m.scrollTop = 0; }
    toast(text, icon = "✅") { const t = document.createElement("div"); t.className = "toast"; t.innerHTML = `<span>${icon}</span>${esc(text)}`; this.el.appendChild(t); setTimeout(() => t.classList.add("out"), 1900); setTimeout(() => t.remove(), 2400); }
    push(n) { if (!this.on("liveSim") && !n.force) return; const b = document.createElement("div"); b.className = "pushbar"; b.innerHTML = `<b>${esc(n.icon)}</b><div><small>نجدة · الآن</small><div>${esc(n.text)}</div></div>`; b.dataset.act = "nav"; b.dataset.to = "notifications"; this.el.appendChild(b); setTimeout(() => b.classList.add("out"), 3200); setTimeout(() => b.remove(), 3700); }
    haptic(ms = 10) { if ((this.frame === "tg" || NS.realPhone) && navigator.vibrate && navigator.userActivation?.isActive) navigator.vibrate(ms); }

    // ---------- shared fragments ----------
    avatar(u, size = 34, ring = false) {
      const seen = ring === "seen";
      return `<span class="av${ring ? " ring" : ""}${seen ? " seen" : ""}" style="--h:${u.hue};width:${size}px;height:${size}px;font-size:${size * 0.42}px" data-act="profile" data-id="${u.id}">${esc((u.name || "?").replace("أنت (تجريبي)", "أ")[0])}${u.role === "merchant" ? '<i class="badge">🛍</i>' : u.role === "volunteer" ? '<i class="badge">🦺</i>' : u.role === "creator" ? '<i class="badge ok">✦</i>' : ""}</span>`;
    }
    followBtn(id, small) {
      if (id === this.s.me) return "";
      const f = this.s.following.includes(id);
      return `<button class="btn ${small ? "sm" : ""} ${f ? "ghost" : "pri"}" data-act="follow" data-id="${id}" data-bind-follow="${id}">${f ? "تتابعه" : "تابع"}</button>`;
    }
    carousel(p) {
      if (!p.media.length) return "";
      const imgs = p.media.map((m, i) => `<div class="slide"><img alt="صورة اصطناعية ${i + 1}" src="${NS.art(m)}" loading="lazy" draggable="false"></div>`).join("");
      const dots = p.media.length > 1 ? `<div class="dots" data-dots="${p.id}">${p.media.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div><span class="count" data-count="${p.id}">١/${ar(p.media.length)}</span>` : "";
      const k = KIND[p.kind];
      return `<div class="media" data-act="tapmedia" data-id="${p.id}"><div class="car" data-car="${p.id}">${imgs}</div>${dots}${k.label ? `<span class="kind ${k.cls}">${k.icon} ${k.label}</span>` : ""}<span class="burst" data-burst="${p.id}">🧡</span></div>`;
    }
    entityCta(p) {
      const s = this.s;
      if (p.kind === "rescue") { const c = s.rescue.find(x => x.id === p.ref); const pct = Math.min(100, Math.round((c.raised / c.goal) * 100)); return `<div class="cta k-rescue-bg"><div><b>${esc(c.need)}</b> · ${esc(c.area)}، ${esc(c.city)} · ${ar(c.km)} كم<br><small>الحالة: ${esc(c.status)}${this.on("fundraise") ? ` · جمعنا ${sar(c.raised)} من ${sar(c.goal)}` : ""}</small>${this.on("fundraise") ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ""}</div><button class="btn pri sm" data-act="nav" data-to="case" data-id="${c.id}">ساعد</button></div>`; }
      if (p.kind === "adopt") { const c = s.adopt.find(x => x.id === p.ref); return `<div class="cta k-adopt-bg"><div><b>${esc(c.cat)}</b> · ${esc(c.age)} · ${esc(c.gender)} · ${esc(c.city)}<br><small>${c.vaccinated ? "مطعّم ✔" : "غير مطعّم"} · ${c.neutered ? "معقّم ✔" : "غير معقّم"} · ${ar(c.apps)} طلب</small></div><button class="btn pri sm" data-act="nav" data-to="adopt" data-id="${c.id}">تبنَّ</button></div>`; }
      if (p.kind === "lost" || p.kind === "found") { const c = s.lost.find(x => x.id === p.ref); return `<div class="cta k-lost-bg"><div><b>${p.kind === "lost" ? "مفقود" : "معثور عليه"}: ${esc(c.cat)}</b> · ${esc(c.area)}، ${esc(c.city)}<br><small>${esc(c.when)} · العلامة: ${esc(c.mark)} · ${ar(c.sightings)} مشاهدة</small></div><button class="btn pri sm" data-act="nav" data-to="lostcase" data-id="${c.id}">${p.kind === "lost" ? "شفته!" : "هذا قطي"}</button></div>`; }
      if (p.kind === "market" && this.on("marketplace")) { const pr = s.products.find(x => x.id === p.ref); return `<div class="cta k-market-bg"><div><b>${esc(pr.title)}</b><br><small>${sar(pr.price)} · ⭐ ${ar(pr.rating)} · متوفر ${ar(pr.stock)}</small></div><button class="btn pri sm" data-act="nav" data-to="product" data-id="${pr.id}">اشترِ</button></div>`; }
      return "";
    }
    postCard(p) {
      const u = this.user(p.by), s = this.s;
      const liked = s.liked[p.id], saved = s.saved[p.id], react = s.reacted[p.id];
      const com = p.community ? s.communities.find(c => c.id === p.community) : null;
      const nComments = (s.comments[p.id] || []).length;
      return `<article class="post" data-post="${p.id}">
        <header>${this.avatar(u)}<div class="who" data-act="profile" data-id="${u.id}"><b>${esc(u.name)}</b>${ROLE[u.role] ? `<small class="role">${ROLE[u.role]}</small>` : ""}<small>${com ? `في <a data-act="nav" data-to="community" data-id="${com.id}">${esc(com.name)}</a> · ` : ""}${esc(u.city)} · ${ago(p.at)}</small></div>${this.followBtn(u.id, true)}<button class="ic" data-act="more" data-id="${p.id}" aria-label="المزيد">⋯</button></header>
        ${p.src ? `<div class="tgsrc"><span class="tgi">📡</span><div class="grow"><b>${esc(p.src.title)}</b><small>t.me/${esc(p.src.handle)}/${ar(p.src.msg)} · مصدر Telegram <u>محاكى</u></small></div><span class="tgtag">SIM</span></div>` : ""}
        ${this.carousel(p)}${p.src && !p.media.length ? `<p class="tgtext">${esc(p.text)}</p>` : ""}
        <div class="acts">
          <button class="ic ${liked ? "on" : ""}" data-act="like" data-id="${p.id}" data-bind-like="${p.id}" aria-label="أعجبني">${react || (liked ? "🧡" : "🤍")}</button>
          <button class="ic" data-act="comments" data-id="${p.id}" aria-label="تعليقات">💬</button>
          <button class="ic" data-act="share" data-id="${p.id}" aria-label="مشاركة">↗️</button>
          ${this.on("tips") && u.role === "creator" ? `<button class="ic" data-act="tip" data-id="${u.id}" aria-label="ادعم">🎁</button>` : ""}
          <span class="sp"></span>
          <button class="ic ${saved ? "on" : ""}" data-act="save" data-id="${p.id}" data-bind-save="${p.id}" aria-label="حفظ">${saved ? "🔖" : "📑"}</button>
        </div>
        <div class="meta"><b data-bind-likes="${p.id}">${ar(num(p.likes))} إعجاب</b>${this.on("viewCounts") ? ` · <span class="mut">${ar(num(p.views))} مشاهدة</span>` : ""}</div>
        <p class="cap"><b data-act="profile" data-id="${u.id}">${esc(u.handle)}</b> ${esc(p.text)}</p>
        ${this.entityCta(p)}
        ${nComments ? `<button class="link" data-act="comments" data-id="${p.id}">شوف التعليقات (${ar(nComments)})</button>` : ""}
      </article>`;
    }
    storiesRow() {
      if (!this.on("stories")) return "";
      const me = this.user(this.s.me);
      return `<div class="stories">${`<div class="story" data-act="nav" data-to="create"><span class="av add" style="--h:${me.hue}">＋</span><small>قصتك</small></div>`}${this.s.stories.map((st, i) => { const u = this.user(st.user); return `<div class="story" data-act="story" data-i="${i}">${this.avatar(u, 58, st.seen ? "seen" : true).replace('data-act="profile"', 'data-x="1"')}<small>${esc(u.name)}</small></div>`; }).join("")}</div>`;
    }
    header(title, { back = false, icons = true } = {}) {
      if (this.frame === "tg" && back) return `<div class="hdr tgsub"><b>${esc(title)}</b></div>`;
      const unread = this.s.notifications.filter(n => !n.read).length;
      const cart = this.s.cart.reduce((a, c) => a + c.qty, 0);
      return `<div class="hdr">${back ? `<button class="ic" data-act="back" aria-label="رجوع">→</button>` : ""}<b class="${back ? "" : "logo"}">${back ? esc(title) : esc((this.cfg.custom || {}).appName || "نجدة") + "<small>🐾</small>"}</b><span class="sp"></span>${icons ? `${this.on("marketplace") ? `<button class="ic" data-act="nav" data-to="cart" aria-label="السلة">🛒${cart ? `<i class="dot">${ar(cart)}</i>` : ""}</button>` : ""}<button class="ic" data-act="nav" data-to="notifications" aria-label="التنبيهات">🔔${unread ? `<i class="dot">${ar(unread)}</i>` : ""}</button><button class="ic" data-act="nav" data-to="inbox" aria-label="الرسائل">✉️</button>` : ""}</div>`;
    }

    // ---------- screens ----------
    sHome() {
      const s = this.s;
      if (this.sb && !this.user("me").created) return NS.sandboxOnboard ? NS.sandboxOnboard(this) : { html: "" };
      let posts = this.sb ? this.sbFeed() : [...s.posts];
      if (!this.on("marketplace")) posts = posts.filter(p => p.kind !== "market");
      if (this.on("nearbyFirst")) {
        const pr = p => (p.kind === "rescue" ? 0 : p.kind === "lost" ? 1 : 2);
        posts.sort((a, b) => pr(a) - pr(b) || b.at - a.at);
      } else if (!this.sb) posts.sort((a, b) => b.at - a.at);
      const urgent = s.rescue.filter(r => r.urgent && r.status !== "تم الإنقاذ").sort((a, b) => a.km - b.km)[0];
      const banner = this.on("urgencyBanner") && urgent ? `<div class="urgent" data-act="nav" data-to="case" data-id="${urgent.id}"><span class="pulse"></span><div><b>🚨 إنقاذ عاجل على بعد ${ar(urgent.km)} كم</b><small>${esc(urgent.need)} · ${esc(urgent.area)}، ${esc(urgent.city)}</small></div><span>←</span></div>` : "";
      const suggest = this.on("suggestions") ? `<section class="suggest"><h4>اقتراحات للمتابعة</h4><div class="hs">${(this.sb ? this.sb.suggestFor("me", 8) : s.users.filter(u => u.id !== s.me && !s.following.includes(u.id)).slice(0, 8)).map(u => `<div class="scard">${this.avatar(u, 54)}<b>${esc(u.name)}</b><small>${ROLE[u.role] || esc(u.city)}</small>${this.followBtn(u.id, true)}</div>`).join("")}</div></section>` : "";
      const html = posts.map((p, i) => this.postCard(p) + (i === 2 ? suggest : "")).join("");
      return { html: this.header() + `<div class="scr">${banner}${this.storiesRow()}${html}${this.sb ? `<button class="btn ghost block" data-act="sbmore">↻ حمّل منشورات جديدة</button><p class="end">🧪 مجتمع محاكى: ١٠٠٠ مستخدم افتراضي، كل التفاعل نتيجة نموذج، مو ناس حقيقيين</p>` : `<p class="end">وصلت للنهاية 🐾 كل المحتوى هنا اصطناعي</p>`}</div>` };
    }
    sbFeed() {
      const now = NOW(), mine = this.s.posts.filter(p => p.by === "me" && now - p.at < 6 * 3600000);
      this.feedCache ||= this.sb.feedFor("me", 40, this.feedSalt || 0);
      const live = new Set(this.s.posts.map(p => p.id));
      return [...mine, ...this.feedCache.filter(p => p.by !== "me" && live.has(p.id))];
    }
    sExplore() {
      const s = this.s, q = this.query.trim();
      const chips = [["all", "الكل"], ["rescue", "🚑 إنقاذ"], ["adopt", "🏡 تبني"], ["lost", "🔎 مفقود"], ["market", "🛍 سوق"], ["people", "👥 أشخاص"]].filter(c => c[0] !== "market" || this.on("marketplace"));
      const hubs = `<div class="hubs"><button data-act="nav" data-to="rescueHub"><b>🚑</b>الإنقاذ<small>${ar(s.rescue.filter(r => r.status !== "تم الإنقاذ").length)} حالة</small></button><button data-act="nav" data-to="adoptHub"><b>🏡</b>التبني<small>${ar(s.adopt.length)} قطة</small></button><button data-act="nav" data-to="lostHub"><b>🔎</b>المفقودات<small>${ar(s.lost.length)} بلاغ</small></button>${this.on("hub") ? `<button data-act="nav" data-to="hub"><b>✨</b>اكتشف<small>نجدة هب</small></button>` : ""}${this.on("marketplace") ? `<button data-act="nav" data-to="market"><b>🛍</b>السوق<small>${ar(s.products.length)} منتج</small></button>` : ""}</div>`;
      const comms = this.on("communities") ? `<h4 class="sec">مجتمعات</h4><div class="hs comms">${s.communities.map(c => `<div class="comm" data-act="nav" data-to="community" data-id="${c.id}"><span class="cov" style="--h:${(NS.hash(c.id) % 360)}">${c.emoji}</span><b>${esc(c.name)}</b><small>${ar(num(c.members))} عضو</small><button class="btn sm ${c.joined ? "ghost" : "pri"}" data-act="join" data-id="${c.id}">${c.joined ? "عضو ✓" : "انضم"}</button></div>`).join("")}</div>` : "";
      return { html: `<div class="hdr"><form class="search" data-form="search"><input name="q" placeholder="دوّر قطة، حي، مجتمع، شخص…" value="${esc(this.query)}" autocomplete="off"></form></div><div class="scr"><div class="chips">${chips.map(([k, l]) => `<button class="chip ${this.filter === k ? "on" : ""}" data-act="filter" data-id="${k}">${l}</button>`).join("")}</div>${q || this.filter !== "all" ? "" : hubs + comms}<div data-results>${this.exploreResults()}</div></div>` };
    }
    exploreResults() {
      const s = this.s, q = this.query.trim(), f = this.filter;
      if (f === "people" || (q && f === "all")) {
        const ppl = s.users.filter(u => u.id !== s.me && (!q || (u.name + u.handle + u.city).includes(q))).slice(0, this.sb ? 40 : 999);
        const comms = this.on("communities") ? s.communities.filter(c => !q || c.name.includes(q)) : [];
        const peopleHtml = `<div class="list">${ppl.map(u => `<div class="row">${this.avatar(u, 42)}<div class="grow" data-act="profile" data-id="${u.id}"><b>${esc(u.name)}</b><small>@${esc(u.handle)} · ${ROLE[u.role] || esc(u.city)}</small></div>${this.followBtn(u.id, true)}</div>`).join("")}</div>`;
        if (f === "people") return peopleHtml;
        const posts = s.posts.filter(p => p.text.includes(q)).slice(0, 90);
        return `${comms.map(c => `<div class="row" data-act="nav" data-to="community" data-id="${c.id}"><span class="cov sm" style="--h:${NS.hash(c.id) % 360}">${c.emoji}</span><div class="grow"><b>${esc(c.name)}</b><small>${ar(num(c.members))} عضو</small></div></div>`).join("")}${peopleHtml}${this.grid(posts)}${!ppl.length && !posts.length && !comms.length ? '<p class="empty">ما لقينا شي، جرّب كلمة ثانية</p>' : ""}`;
      }
      let posts = s.posts.filter(p => f === "all" || p.kind === f || (f === "lost" && p.kind === "found"));
      if (!this.on("marketplace")) posts = posts.filter(p => p.kind !== "market");
      return this.grid(this.sb ? posts.slice(0, 90) : posts, this.on("clips") && f === "all");
    }
    grid(posts, withClips) {
      const tiles = posts.map(p => `<div class="tile" data-act="nav" data-to="post" data-id="${p.id}">${p.media.length ? `<img src="${NS.art(p.media[0])}" alt="" loading="lazy">` : `<span class="ttext">${esc(p.text.slice(0, 60))}</span>`}${p.media.length > 1 ? '<i class="multi">❐</i>' : ""}${KIND[p.kind].icon ? `<i class="kk">${KIND[p.kind].icon}</i>` : ""}</div>`);
      if (withClips) this.s.clips.slice(0, 20).forEach((c, i) => tiles.splice(i * 5 + 1, 0, `<div class="tile tall" data-act="clipAt" data-i="${i}"><img src="${NS.art(c.art, { w: 360, h: 640 })}" alt="" loading="lazy"><i class="multi">▶ ${ar(num(c.views))}</i></div>`));
      return `<div class="grid3">${tiles.join("")}</div>`;
    }
    sClips(start = 0) {
      if (!this.on("clips")) return { html: this.header("مقاطع", { back: true }) + `<div class="scr"><p class="empty">ميزة المقاطع مقفلة في هذا الإصدار التجريبي</p></div>` };
      const s = this.s;
      const items = s.clips.slice(0, this.sb ? 30 : 999).map((c, i) => {
        const u = this.user(c.by), liked = s.liked[c.id];
        return `<section class="clip" data-clip="${c.id}" data-i="${i}" style="--d:${c.dur}s">
          <div class="video anim-${c.anim}" data-act="clipTap" data-id="${c.id}" style="--dur:${c.dur}s">${c.frames ? `<div class="slideshow" style="--n:${c.frames.length}">${c.frames.map((f, k) => `<img src="${NS.art(f, { w: 360, h: 640 })}" alt="" style="--k:${k}" draggable="false">`).join("")}</div>` : `<img src="${NS.art(c.art, { w: 360, h: 640 })}" alt="مقطع اصطناعي" draggable="false">`}<span class="sparkles">✨</span><span class="paused">▶</span><span class="burst" data-burst="${c.id}">🧡</span></div>
          <div class="rail"><div>${this.avatar(u, 42)}${u.id !== s.me && !s.following.includes(u.id) ? `<button class="plus" data-act="follow" data-id="${u.id}">＋</button>` : ""}</div>
            <button data-act="like" data-id="${c.id}" data-bind-like="${c.id}" class="${liked ? "on" : ""}">${liked ? "🧡" : "🤍"}<small data-bind-likes-n="${c.id}">${ar(num(c.likes + (liked ? 1 : 0)))}</small></button>
            <button data-act="comments" data-id="${c.id}">💬<small>${ar(num(c.comments + (s.comments[c.id] || []).length))}</small></button>
            <button data-act="share" data-id="${c.id}">↗️<small>${ar(num(c.shares))}</small></button>
            ${this.on("tips") ? `<button data-act="tip" data-id="${u.id}">🎁<small>ادعم</small></button>` : ""}
          </div>
          <div class="cinfo"><b data-act="profile" data-id="${u.id}">@${esc(u.handle)}</b> ${u.role === "creator" ? "✦" : ""}<p>${esc(c.text)}</p><small>🎵 ${esc(c.sound)} · ${ar(num(c.views))} مشاهدة</small></div>
          <div class="prog"><i></i></div>
        </section>`;
      }).join("");
      return { html: `<div class="clipsHdr"><b>مقاطع</b><span class="mut">لك · متابَعين</span></div><div class="scr clips" data-start="${start}">${items}</div>`, dark: true };
    }
    sProfile(id) {
      const s = this.s, u = this.user(id || s.me), me = u.id === s.me;
      const posts = s.posts.filter(p => p.by === u.id);
      const followers = this.sb ? u.followers : u.followers + (s.following.includes(u.id) ? 1 : 0);
      const tab = this.route.ptab || "posts";
      let dash = "";
      if (me) {
        const persona = this.user(this.sb ? "me" : this.store.persona);
        if (persona.role === "merchant") {
          const mine = s.products.filter(p => p.merchant === persona.id);
          const sales = s.orders.flatMap(o => o.items).filter(i => mine.some(p => p.id === i.id));
          dash = `<div class="dash"><h4>🛍 لوحة التاجر (تجريبي)</h4><div class="kpis"><div><b>${ar(mine.length)}</b>منتج</div><div><b>${ar(sales.reduce((a, i) => a + i.qty, 0))}</b>مبيعات بالاستوديو</div><div><b>${sar(sales.reduce((a, i) => a + i.qty * i.price, 0))}</b>إيراد وهمي</div></div><button class="btn ghost" data-act="nav" data-to="market">إدارة المنتجات</button></div>`;
        } else if (persona.role === "volunteer") {
          const tasks = s.rescue.filter(r => r.volunteers.includes(s.me));
          dash = `<div class="dash"><h4>🦺 مهامي التطوعية</h4>${tasks.length ? tasks.map(r => `<div class="row" data-act="nav" data-to="case" data-id="${r.id}"><span class="kk">🚑</span><div class="grow"><b>${esc(r.cat)} · ${esc(r.need)}</b><small>${esc(r.status)} · ${ar(r.km)} كم</small></div><span>←</span></div>`).join("") : '<p class="mut">ما عندك مهام. افتح «الإنقاذ» واختر حالة قريبة.</p>'}<button class="btn pri" data-act="nav" data-to="rescueHub">حالات قريبة</button></div>`;
        } else if (persona.role === "creator") {
          dash = `<div class="dash"><h4>✦ إحصاءات صانع المحتوى</h4><div class="kpis"><div><b>${ar(num(s.clips.reduce((a, c) => a + c.views, 0)))}</b>مشاهدات</div><div><b>${ar(s.tips.length)}</b>دعم وصلك</div><div><b>${ar(num(followers))}</b>متابع</div></div></div>`;
        }
      }
      const grid = tab === "posts" ? this.grid(posts) : tab === "saved" ? this.grid(s.posts.filter(p => s.saved[p.id])) : `<div class="list">${s.orders.length ? s.orders.map(o => `<div class="row"><span class="kk">🧾</span><div class="grow"><b>${esc(o.ref)}</b><small>${ar(o.items.length)} منتج · ${sar(o.total)} · ${esc(o.status)}</small></div></div>`).join("") : '<p class="empty">ما فيه طلبات بعد</p>'}</div>`;
      return {
        html: this.header(me ? "حسابي" : u.name, { back: !me || this.stack.length > 1, icons: me }) + `<div class="scr"><div class="prof">
          <div class="ptop">${this.avatar(u, 84, s.stories.some(x => x.user === u.id))}<div class="stats"><div><b>${ar(posts.length)}</b>منشور</div><div><b>${ar(num(followers))}</b>متابع</div><div><b>${ar(me ? s.following.length : this.sb ? (u.following || []).length : 100 + (NS.hash(u.id) % 300))}</b>يتابع</div></div></div>
          <b class="pname">${esc(u.name)} ${ROLE[u.role] ? `<small class="role">${ROLE[u.role]}</small>` : ""}</b><small class="mut">@${esc(u.handle)} · ${esc(u.area)}، ${esc(u.city)}</small><p>${esc(u.bio)}</p>
          ${this.sb && !me && u.p ? `<small class="simtag">🧪 شخصية محاكاة: ${esc(NS.simLib.PERSONA_AR[u.p])} · اهتمامات: ${esc(NS.simLib.TOPICS.map((t, k) => [t, u.i[k]]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => NS.simLib.TOPIC_AR[x[0]]).join("، "))}</small>` : ""}
          ${this.sb && me ? NS.sandboxMyStats?.(this) || "" : ""}
          <div class="pacts">${me ? `${this.sb ? "" : `<button class="btn ghost" data-act="persona">تبديل الشخصية</button>`}<button class="btn ghost" data-act="nav" data-to="create">＋ نشر</button>` : `${this.followBtn(u.id)}<button class="btn ghost" data-act="dm" data-id="${u.id}">رسالة</button>${this.on("tips") && u.role === "creator" ? `<button class="btn ghost" data-act="tip" data-id="${u.id}">🎁 ادعم</button>` : ""}`}</div>
          ${dash}</div>
          <div class="ptabs"><button class="${tab === "posts" ? "on" : ""}" data-act="ptab" data-id="posts">▦ المنشورات</button>${me ? `<button class="${tab === "saved" ? "on" : ""}" data-act="ptab" data-id="saved">🔖 المحفوظة</button><button class="${tab === "orders" ? "on" : ""}" data-act="ptab" data-id="orders">🧾 طلباتي</button>` : ""}</div>
          ${grid || '<p class="empty">لا يوجد</p>'}</div>`,
      };
    }
    sPost(id) {
      const p = this.s.posts.find(x => x.id === id);
      if (!p) return { html: this.header("منشور", { back: true }) + '<div class="scr"><p class="empty">انحذف المنشور</p></div>' };
      return { html: this.header("منشور", { back: true, icons: false }) + `<div class="scr">${this.postCard(p)}<div class="inline-comments">${this.commentsList(p.id)}</div></div>`, main: this.mainFor(p) };
    }
    mainFor(p) {
      if (p.kind === "rescue") return { label: "🦺 أنا جاي أساعد", act: "volunteer", id: p.ref };
      if (p.kind === "adopt") return { label: "🏡 قدّم طلب تبني", act: "nav", to: "apply", id: p.ref };
      if (p.kind === "lost") return { label: "👀 شفته! بلّغ", act: "nav", to: "lostcase", id: p.ref };
      if (p.kind === "market" && this.on("marketplace")) return { label: "🛒 أضف للسلة", act: "addcart", id: p.ref };
      return null;
    }
    sCommunity(id) {
      const s = this.s, c = s.communities.find(x => x.id === id);
      const posts = s.posts.filter(p => p.community === id || (!p.community && ({ "إنقاذ": ["rescue"], "تبني": ["adopt"], "مفقود": ["lost", "found"], "سوق": ["market"] }[c.topic] || ["photo"]).includes(p.kind))).slice(0, 8);
      const members = s.users.filter((_, i) => (NS.hash(id + i) % 3) === 0).slice(0, 7);
      return { html: this.header(c.name, { back: true, icons: false }) + `<div class="scr"><div class="chero" style="--h:${NS.hash(c.id) % 360}"><span>${c.emoji}</span><b>${esc(c.name)}</b><small>${ar(num(c.members + (c.joined ? 1 : 0)))} عضو · ${esc(c.topic)}</small><p>${esc(c.desc)}</p><div class="faces">${members.map(u => this.avatar(u, 28)).join("")}</div><button class="btn ${c.joined ? "ghost" : "pri"}" data-act="join" data-id="${c.id}">${c.joined ? "عضو ✓ (اضغط للمغادرة)" : "انضم للمجتمع"}</button></div>${c.joined ? `<form class="composer" data-form="cpost" data-id="${c.id}"><input name="t" placeholder="اكتب شي للمجتمع…" required><button class="btn pri sm">نشر</button></form>` : ""}${posts.map(p => this.postCard(p)).join("")}</div>`, main: c.joined ? null : { label: "انضم للمجتمع", act: "join", id: c.id } };
    }
    sNotifications() {
      const s = this.s;
      const html = s.notifications.slice().sort((a, b) => b.at - a.at).map(n => `<div class="row ${n.read ? "" : "unread"}"><span class="kk">${esc(n.icon)}</span><div class="grow"><div>${esc(n.text)}</div><small>${ago(n.at)}</small></div></div>`).join("");
      setTimeout(() => { if (s.notifications.some(n => !n.read)) { s.notifications.forEach(n => (n.read = true)); this.store.save(); } }, 1200);
      return { html: this.header("التنبيهات", { back: true, icons: false }) + `<div class="scr"><div class="list">${html}</div><p class="end">${this.on("liveSim") ? "المحاكاة الحية شغالة: بتوصلك تنبيهات اصطناعية" : "فعّل «المحاكاة الحية» من لوحة الميزات لتنبيهات تلقائية"}</p></div>` };
    }
    sInbox() {
      const s = this.s, ppl = [...new Set([...Object.keys(s.dms || {}), ...s.following])].map(id => this.user(id));
      const thread = this.route.id;
      if (thread) {
        const u = this.user(thread); const msgs = (s.dms = s.dms || {})[thread] || [{ me: false, t: "هلا! شكراً على المتابعة 🐾" }];
        return { html: this.header(u.name, { back: true, icons: false }) + `<div class="scr chat">${msgs.map(m => `<div class="msg ${m.me ? "me" : ""}">${esc(m.t)}</div>`).join("")}</div><form class="composer fixed" data-form="dm" data-id="${thread}"><input name="t" placeholder="اكتب رسالة…" required autocomplete="off"><button class="btn pri sm">إرسال</button></form>` };
      }
      return { html: this.header("الرسائل", { back: true, icons: false }) + `<div class="scr"><div class="list">${ppl.map(u => `<div class="row" data-act="dm" data-id="${u.id}">${this.avatar(u, 44)}<div class="grow"><b>${esc(u.name)}</b><small>${esc(((s.dms || {})[u.id] || []).slice(-1)[0]?.t || "ابدأ محادثة")}</small></div></div>`).join("")}</div></div>` };
    }
    sCreate() {
      const t = this.route.ctype || "photo";
      const types = [["photo", "📷 منشور"], ["rescue", "🚑 بلاغ إنقاذ"], ["adopt", "🏡 عرض تبني"], ["lost", "🔎 مفقود"], ["clip", "🎬 مقطع"]];
      if (this.on("marketplace") && this.user(this.store.persona).role === "merchant") types.push(["market", "🛍 منتج"]);
      const extra = { rescue: `<label>الاحتياج<select name="need"><option>نقل للعيادة</option><option>استضافة مؤقتة</option><option>أكل وماء</option></select></label><label><input type="checkbox" name="urgent" checked> عاجل</label>`, adopt: `<label>اسم القطة<input name="cat" value="${esc(NS.CATNAMES[Date.now() % NS.CATNAMES.length])}"></label><label>العمر<select name="age"><option>٣ شهور</option><option>سنة</option><option>سنتين</option></select></label>`, lost: `<label>اسم القطة<input name="cat" value="لولو"></label><label>العلامة المميزة<input name="mark" value="طوق أحمر"></label>`, market: `<label>اسم المنتج<input name="title" value="وعاء ماء مزدوج"></label><label>السعر (ر.س)<input name="price" type="number" value="29" min="1"></label>` }[t] || "";
      const seed = this.route.seed || "new" + Date.now();
      return { html: this.header("نشر جديد", { back: this.stack.length > 1, icons: false }) + `<div class="scr"><div class="chips">${types.map(([k, l]) => `<button class="chip ${k === t ? "on" : ""}" data-act="ctype" data-id="${k}">${l}</button>`).join("")}</div>
        <form class="form" data-form="create" data-type="${t}" data-seed="${seed}"><div class="pickrow">${[0, 1, 2].map(i => `<img src="${NS.art(seed + i, t === "clip" ? { w: 360, h: 640 } : {})}" alt="">`).join("")}<button type="button" class="btn ghost sm" data-act="reshuffle">🔀 صور ثانية</button></div>
        <small class="mut">الصور مولّدة اصطناعياً داخل الاستوديو؛ ما فيه رفع ملفات حقيقية.</small>
        <label>الوصف<textarea name="text" rows="3" required placeholder="اكتب بلهجتك…">${t === "rescue" ? "قطة تحتاج مساعدة قريب مني" : ""}</textarea></label>${extra}
        <label>المدينة<select name="city">${NS.CITIES.map(c => `<option>${c.name}</option>`).join("")}</select></label>
        ${this.on("communities") ? `<label>انشر في مجتمع<select name="community"><option value="">بدون</option>${this.s.communities.filter(c => c.joined).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>` : ""}
        <button class="btn pri block">نشر (داخل الاستوديو فقط)</button></form></div>` };
    }
    sMarket() {
      const s = this.s;
      return { html: this.header("السوق", { back: this.stack.length > 1 }) + `<div class="scr"><div class="note-sim">💳 كل المعاملات هنا وهمية. رصيدك التجريبي: <b>${sar(s.wallet)}</b></div><div class="pgrid">${s.products.map(p => { const m = this.user(p.merchant); return `<div class="pcard" data-act="nav" data-to="product" data-id="${p.id}"><div class="pimg"><img src="${NS.art(p.art)}" alt=""><span>${p.icon}</span></div><b>${esc(p.title)}</b><small>${esc(m.name)} · ⭐ ${ar(p.rating)}</small><span class="price">${sar(p.price)}</span></div>`; }).join("")}</div></div>` };
    }
    sProduct(id) {
      const s = this.s, p = s.products.find(x => x.id === id), m = this.user(p.merchant);
      return { html: this.header(p.title, { back: true }) + `<div class="scr"><div class="media"><div class="car" data-car="${p.id}"><div class="slide"><img src="${NS.art(p.art)}" alt=""></div><div class="slide"><img src="${NS.art(p.art + "b")}" alt=""></div></div><div class="dots" data-dots="${p.id}"><i class="on"></i><i></i></div></div><div class="pad"><h3>${p.icon} ${esc(p.title)}</h3><span class="price big">${sar(p.price)}</span><p class="mut">⭐ ${ar(p.rating)} · بيع ${ar(p.sold)} · متوفر ${ar(p.stock)}</p><div class="row">${this.avatar(m, 40)}<div class="grow" data-act="profile" data-id="${m.id}"><b>${esc(m.name)}</b><small>تاجر تجريبي · ${esc(m.city)}</small></div>${this.followBtn(m.id, true)}</div><p>منتج اصطناعي للتجربة. ${this.on("charityCut") ? "🧡 ١٠٪ من السعر يروح لصندوق الإنقاذ (محاكاة)." : ""}</p>${this.frame === "tg" ? "" : `<button class="btn pri block" data-act="addcart" data-id="${p.id}">🛒 أضف للسلة</button>`}</div></div>`, main: { label: `🛒 أضف للسلة · ${sar(p.price)}`, act: "addcart", id: p.id }, noSticky: true };
    }
    sCart() {
      const s = this.s;
      const items = s.cart.map(c => ({ ...c, p: s.products.find(p => p.id === c.id) }));
      const total = items.reduce((a, c) => a + c.qty * c.p.price, 0);
      return { html: this.header("السلة", { back: true, icons: false }) + `<div class="scr">${items.length ? `<div class="list">${items.map(c => `<div class="row"><img class="thumb" src="${NS.art(c.p.art)}" alt=""><div class="grow"><b>${esc(c.p.title)}</b><small>${sar(c.p.price)}</small></div><div class="qty"><button class="ic" data-act="qty" data-id="${c.id}" data-d="-1">−</button><b>${ar(c.qty)}</b><button class="ic" data-act="qty" data-id="${c.id}" data-d="1">＋</button></div></div>`).join("")}</div><div class="pad"><div class="sum"><span>المجموع</span><b>${sar(total)}</b></div><small class="mut">الرصيد التجريبي: ${sar(s.wallet)} · ما فيه أي دفع حقيقي</small>${this.frame === "tg" ? "" : `<button class="btn pri block" data-act="checkout">ادفع (وهمي) ${sar(total)}</button>`}</div>` : '<p class="empty">السلة فاضية 🛒</p><button class="btn pri block" data-act="nav" data-to="market">روح للسوق</button>'}</div>`, main: items.length ? { label: `ادفع (وهمي) · ${sar(total)}`, act: "checkout" } : null, noSticky: true };
    }
    sRescueHub() {
      const s = this.s;
      const pins = s.rescue.map((r, i) => `<button class="pin ${r.urgent ? "urg" : ""}" style="right:${12 + ((NS.hash(r.id) % 70))}%;top:${14 + ((NS.hash(r.id + "y") % 64))}%" data-act="nav" data-to="case" data-id="${r.id}" title="${esc(r.cat)}">${r.status === "تم الإنقاذ" ? "✅" : "🐈"}</button>`).join("");
      return { html: this.header("الإنقاذ", { back: true }) + `<div class="scr"><div class="map">${pins}<span class="me">📍 أنت</span><small class="maplbl">خريطة تقريبية اصطناعية</small></div><div class="list">${s.rescue.slice().sort((a, b) => a.km - b.km).map(r => `<div class="row" data-act="nav" data-to="case" data-id="${r.id}"><img class="thumb" src="${NS.art(r.id + "a")}" alt=""><div class="grow"><b>${r.urgent ? "🚨 " : ""}${esc(r.cat)} · ${esc(r.need)}</b><small>${esc(r.area)}، ${esc(r.city)} · ${ar(r.km)} كم · ${esc(r.status)}</small></div><span class="st">${ar(r.volunteers.length)}🦺</span></div>`).join("")}</div></div>`, main: { label: "🚑 بلّغ عن حالة", act: "nav", to: "create", ctype: "rescue" } };
    }
    sCase(id) {
      const s = this.s, r = s.rescue.find(x => x.id === id), u = this.user(r.by);
      const steps = ["جديد", "متطوع بالطريق", "تم الإنقاذ", "تحت العلاج", "جاهز للتبني"];
      const at = steps.indexOf(r.status), mine = r.volunteers.includes(s.me);
      const pct = Math.min(100, Math.round((r.raised / r.goal) * 100));
      return { html: this.header("حالة إنقاذ", { back: true, icons: false }) + `<div class="scr"><div class="media"><div class="car" data-car="${r.id}">${[r.id + "a", r.id + "b", r.id + "c"].map(m => `<div class="slide"><img src="${NS.art(m)}" alt=""></div>`).join("")}</div><div class="dots" data-dots="${r.id}"><i class="on"></i><i></i><i></i></div></div><div class="pad">
        <h3>${r.urgent ? "🚨 " : ""}${esc(r.cat)} · ${esc(r.need)}</h3><p class="mut">${esc(r.area)}، ${esc(r.city)} · ${ar(r.km)} كم منك · بلّغ عنها ${esc(u.name)}</p>
        <ol class="steps">${steps.map((st, i) => `<li class="${i <= at ? "done" : ""}">${st}</li>`).join("")}</ol>
        ${this.on("fundraise") ? `<div class="fund"><div class="sum"><span>صندوق الحالة (وهمي)</span><b>${sar(r.raised)} / ${sar(r.goal)}</b></div><div class="bar"><i style="width:${pct}%"></i></div><div class="chips">${[10, 25, 50].map(v => `<button class="chip" data-act="donate" data-id="${r.id}" data-v="${v}">ادعم ${sar(v)}</button>`).join("")}</div></div>` : ""}
        <p><b>المتطوعين:</b> ${r.volunteers.length ? r.volunteers.map(v => esc(this.user(v).name)).join("، ") : "لسا ما أحد"}</p>
        ${this.frame === "tg" ? "" : `<button class="btn ${mine ? "ghost" : "pri"} block" data-act="volunteer" data-id="${r.id}">${mine ? "✔ أنت متطوع، اضغط لتحديث الحالة" : "🦺 أنا جاي أساعد"}</button>`}
        <button class="btn ghost block" data-act="share" data-id="po_${r.id.replace("r", "r")}">↗️ شارك الحالة</button></div></div>`, main: { label: mine ? "⏭ حدّث الحالة للخطوة الجاية" : "🦺 أنا جاي أساعد", act: "volunteer", id: r.id }, noSticky: true };
    }
    sAdoptHub() {
      const s = this.s, f = this.route.af || "all";
      const list = s.adopt.filter(a => f === "all" || (f === "young" ? a.age.includes("شهور") : f === "vacc" ? a.vaccinated : a.city === "الرياض"));
      return { html: this.header("التبني", { back: true }) + `<div class="scr"><div class="chips">${[["all", "الكل"], ["young", "صغار"], ["vacc", "مطعّم"], ["ryd", "الرياض"]].map(([k, l]) => `<button class="chip ${f === k ? "on" : ""}" data-act="afilter" data-id="${k}">${l}</button>`).join("")}</div><div class="pgrid">${list.map(a => `<div class="pcard" data-act="nav" data-to="adopt" data-id="${a.id}"><div class="pimg"><img src="${NS.art(a.id + "a")}" alt=""></div><b>${esc(a.cat)} <small>${a.gender === "ذكر" ? "♂" : "♀"}</small></b><small>${esc(a.age)} · ${esc(a.city)}</small><small>${a.vaccinated ? "💉" : ""}${a.neutered ? " ✂️" : ""} ${esc(a.temper)}</small></div>`).join("")}</div></div>` };
    }
    sAdopt(id) {
      const s = this.s, a = s.adopt.find(x => x.id === id), u = this.user(a.by);
      const app = s.applications.find(x => x.ref === id);
      return { html: this.header(a.cat, { back: true, icons: false }) + `<div class="scr"><div class="media"><div class="car" data-car="${a.id}">${["a", "b", "c", "d"].map(k => `<div class="slide"><img src="${NS.art(a.id + k)}" alt=""></div>`).join("")}</div><div class="dots" data-dots="${a.id}"><i class="on"></i><i></i><i></i><i></i></div></div><div class="pad"><h3>${esc(a.cat)} يدوّر بيت 🏡</h3>
        <div class="facts"><span>🎂 ${esc(a.age)}</span><span>${a.gender === "ذكر" ? "♂ ذكر" : "♀ أنثى"}</span><span>📍 ${esc(a.city)}</span><span>${a.vaccinated ? "💉 مطعّم" : "غير مطعّم"}</span><span>${a.neutered ? "✂️ معقّم" : "غير معقّم"}</span><span>🧠 ${esc(a.temper)}</span></div>
        <div class="row">${this.avatar(u, 40)}<div class="grow" data-act="profile" data-id="${u.id}"><b>${esc(u.name)}</b><small>المسؤول عن التبني</small></div><button class="btn ghost sm" data-act="dm" data-id="${u.id}">رسالة</button></div>
        ${app ? `<div class="appstate"><b>طلبك: ${esc(app.status)}</b><ol class="steps">${["مستلم", "قيد المراجعة", "مقابلة", "مقبول 🎉"].map((st, i) => `<li class="${i <= app.step ? "done" : ""}">${st}</li>`).join("")}</ol><button class="btn ghost sm" data-act="advanceApp" data-id="${id}">⏭ حاكِ الخطوة الجاية</button></div>` : this.frame === "tg" ? "" : `<button class="btn pri block" data-act="nav" data-to="apply" data-id="${id}">🏡 قدّم طلب تبني</button>`}</div></div>`, main: app ? null : { label: "🏡 قدّم طلب تبني", act: "nav", to: "apply", id }, noSticky: true };
    }
    sApply(id) {
      const a = this.s.adopt.find(x => x.id === id);
      return { html: this.header("طلب تبني", { back: true, icons: false }) + `<div class="scr"><form class="form" data-form="apply" data-id="${id}"><p>تقديم على <b>${esc(a.cat)}</b>. البيانات تبقى داخل الاستوديو.</p><label>نوع السكن<select name="home"><option>شقة</option><option>فيلا</option><option>دور</option></select></label><label>عندك قطاوة ثانية؟<select name="pets"><option>لا</option><option>نعم</option></select></label><label>ليش تبي تتبنى؟<textarea name="why" rows="3" required>أبي أعطيه بيت دافي وأهتم فيه</textarea></label><label><input type="checkbox" required> أتعهد بالتطعيم والرعاية</label><button class="btn pri block">إرسال الطلب (تجريبي)</button></form></div>` };
    }
    sLostHub() {
      const s = this.s, k = this.route.lk || "lost";
      const list = s.lost.filter(l => l.kind === k);
      return { html: this.header("المفقودات", { back: true }) + `<div class="scr"><div class="seg"><button class="${k === "lost" ? "on" : ""}" data-act="lk" data-id="lost">🔎 مفقود</button><button class="${k === "found" ? "on" : ""}" data-act="lk" data-id="found">📍 معثور عليه</button></div>${this.on("smartMatch") ? `<div class="note-sim">🧠 مطابقة ذكية (تجريبية): نقارن اللون والحي والعلامة بين البلاغات.</div>` : ""}<div class="list">${list.map(l => { const match = this.on("smartMatch") ? s.lost.find(o => o.kind !== l.kind && (o.city === l.city || o.mark === l.mark)) : null; return `<div class="row" data-act="nav" data-to="lostcase" data-id="${l.id}"><img class="thumb" src="${NS.art(l.id + "a")}" alt=""><div class="grow"><b>${esc(l.cat)}</b><small>${esc(l.area)}، ${esc(l.city)} · ${esc(l.when)} · ${esc(l.mark)}</small>${match ? `<small class="match">🧠 تطابق محتمل مع بلاغ في ${esc(match.city)}</small>` : ""}</div><span class="st">${ar(l.sightings)}👀</span></div>`; }).join("")}</div></div>`, main: { label: "🔎 بلّغ عن مفقود", act: "nav", to: "create", ctype: "lost" } };
    }
    sLostCase(id) {
      const s = this.s, l = s.lost.find(x => x.id === id), mine = s.sightings.filter(x => x.ref === id);
      return { html: this.header(l.kind === "lost" ? "مفقود" : "معثور عليه", { back: true, icons: false }) + `<div class="scr"><div class="media"><div class="car" data-car="${l.id}">${["a", "b"].map(k => `<div class="slide"><img src="${NS.art(l.id + k)}" alt=""></div>`).join("")}</div><div class="dots" data-dots="${l.id}"><i class="on"></i><i></i></div></div><div class="pad"><h3>${esc(l.cat)}</h3><div class="facts"><span>📍 ${esc(l.area)}، ${esc(l.city)}</span><span>🕒 ${esc(l.when)}</span><span>🏷 ${esc(l.mark)}</span><span>👀 ${ar(l.sightings)} مشاهدة</span></div>
        <form class="form" data-form="sighting" data-id="${id}"><label>${l.kind === "lost" ? "وين شفته؟" : "ليش تعتقد إنه قطك؟"}<input name="where" required placeholder="${l.kind === "lost" ? "مثلاً: جنب البقالة بشارع ..." : "مثلاً: نفس الطوق"}"></label>${this.frame === "tg" ? "" : `<button class="btn pri block">${l.kind === "lost" ? "👀 بلّغ عن مشاهدة" : "🙋 هذا قطي"}</button>`}</form>
        ${mine.length ? `<div class="list">${mine.map(m => `<div class="row"><span class="kk">👀</span><div class="grow">${esc(m.where)}<small>أرسلتها ${ago(m.at)}</small></div></div>`).join("")}</div>` : ""}</div></div>`, main: { label: l.kind === "lost" ? "👀 بلّغ عن مشاهدة" : "🙋 هذا قطي", act: "submitForm", id: "sighting" }, noSticky: true };
    }

    // ---------- overlays ----------
    commentsList(pid) {
      const list = this.s.comments[pid] || [];
      return `<div class="clist">${list.map(c => { const u = this.user(c.by); return `<div class="cmt">${this.avatar(u, 30)}<div class="grow"><b>${esc(u.handle)}</b> ${esc(c.text)}<small>${ago(c.at)} · ${ar(c.likes)} إعجاب</small></div><button class="ic sm" data-act="clike" data-pid="${pid}" data-id="${c.id}">${c.mine ? "🧡" : "🤍"}</button></div>`; }).join("") || '<p class="empty">كن أول من يعلّق</p>'}</div>
        <form class="composer" data-form="comment" data-id="${pid}">${this.on("quickReplies") ? `<div class="quick">${["🧡", "الله يحفظه", "أقدر أساعد", "شاركته"].map(q => `<button type="button" class="chip" data-act="quick" data-t="${q}">${q}</button>`).join("")}</div>` : ""}<input name="t" placeholder="أضف تعليق…" required autocomplete="off"><button class="btn pri sm">نشر</button></form>`;
    }
    renderOverlay() {
      const o = this.overlay; if (!o) return "";
      if (o.type === "comments") return `<div class="sheet-bg" data-act="close"></div><div class="sheet"><div class="grab"></div><h4>التعليقات</h4>${this.commentsList(o.id)}</div>`;
      if (o.type === "share") {
        const ppl = this.s.following.map(id => this.user(id));
        return `<div class="sheet-bg" data-act="close"></div><div class="sheet"><div class="grab"></div><h4>مشاركة</h4><div class="hs">${ppl.map(u => `<div class="scard mini" data-act="sendto" data-id="${u.id}">${this.avatar(u, 48).replace('data-act="profile"', 'data-x="1"')}<small>${esc(u.name)}</small></div>`).join("")}</div><div class="sharegrid"><button data-act="shareto" data-id="story">➕ لقصتك</button><button data-act="shareto" data-id="community">👥 لمجتمع</button><button data-act="shareto" data-id="link">🔗 نسخ رابط وهمي</button><button data-act="shareto" data-id="tg">✈️ قروب تجريبي</button></div><small class="mut">ما يطلع شي برا الاستوديو.</small></div>`;
      }
      if (o.type === "more") return `<div class="sheet-bg" data-act="close"></div><div class="sheet"><div class="grab"></div><button class="mitem" data-act="save" data-id="${o.id}">🔖 حفظ</button><button class="mitem" data-act="hidepost" data-id="${o.id}">🙈 مو مهتم</button><button class="mitem" data-act="report" data-id="${o.id}">🚩 إبلاغ (محاكاة إشراف)</button><button class="mitem" data-act="close">إلغاء</button></div>`;
      if (o.type === "reactions") return `<div class="sheet-bg clear" data-act="close"></div><div class="reactbar" style="top:${o.y}px">${REACTIONS.map(r => `<button data-act="react" data-id="${o.id}" data-r="${r}">${r}</button>`).join("")}</div>`;
      if (o.type === "tip") { const u = this.user(o.id); return `<div class="sheet-bg" data-act="close"></div><div class="sheet"><div class="grab"></div><h4>🎁 ادعم ${esc(u.name)}</h4><p class="mut">دعم وهمي من رصيدك التجريبي (${sar(this.s.wallet)}).</p><div class="chips">${[5, 10, 20].map(v => `<button class="chip" data-act="dotip" data-id="${u.id}" data-v="${v}">${sar(v)}</button>`).join("")}</div></div>`; }
      if (o.type === "persona") return `<div class="sheet-bg" data-act="close"></div><div class="sheet"><div class="grab"></div><h4>جرّب التطبيق كـ</h4>${[["me", "👤 مستخدم عادي"], ["u1", "✦ صانع محتوى"], ["u2", "🦺 متطوع"], ["m0", "🛍 تاجر"]].map(([id, l]) => `<button class="mitem ${this.store.persona === id ? "on" : ""}" data-act="setpersona" data-id="${id}">${l}${id !== "me" ? ` · ${esc(this.user(id).name)}` : ""}</button>`).join("")}</div>`;
      if (o.type === "receipt") return `<div class="sheet-bg" data-act="close"></div><div class="sheet"><div class="grab"></div><h4>✅ تم الطلب (وهمي)</h4><div class="receipt"><div>رقم العملية <b>${esc(o.order.ref)}</b></div><div>المبلغ <b>${sar(o.order.total)}</b></div><div>الحالة <b>${esc(o.order.status)}</b></div><small>لا بطاقة ولا دفع حقيقي. سجل وهمي للاستوديو فقط.</small></div><button class="btn pri block" data-act="close">تمام</button></div>`;
      if (o.type === "story") {
        const st = this.s.stories[o.i]; if (!st) return "";
        const u = this.user(st.user), fr = st.frames[o.f];
        return `<div class="storyv" data-act="storytap"><div class="sbars">${st.frames.map((_, k) => `<i class="${k < o.f ? "done" : k === o.f ? "run" : ""}"><b></b></i>`).join("")}</div><div class="shead">${this.avatar(u, 30)}<b>${esc(u.name)}</b><small>${ago(Date.now() - (o.i + 1) * 3600000)}</small><span class="sp"></span><button class="ic" data-act="close">✕</button></div><img src="${NS.art(fr.art, { w: 360, h: 640 })}" alt="">${fr.text ? `<span class="sticker">${esc(fr.text)}</span>` : ""}<form class="sreply" data-form="sreply" data-id="${u.id}"><input name="t" placeholder="رد على ${esc(u.name)}…" autocomplete="off"><button class="ic" type="button" data-act="slike">🧡</button></form></div>`;
      }
      return "";
    }

    // ---------- render ----------
    screen() {
      const r = this.route;
      switch (r.name) {
        case "home": return this.sHome();
        case "explore": return this.sExplore();
        case "clips": return this.sClips(r.i || 0);
        case "create": return this.sCreate();
        case "profile": return this.sProfile(r.id);
        case "post": return this.sPost(r.id);
        case "community": return this.sCommunity(r.id);
        case "notifications": return this.sNotifications();
        case "inbox": return this.sInbox();
        case "market": return this.sMarket();
        case "product": return this.sProduct(r.id);
        case "cart": return this.sCart();
        case "rescueHub": return this.sRescueHub();
        case "case": return this.sCase(r.id);
        case "hub": return { html: this.header("اكتشف", { back: true }) + `<div class="scr"><div class="hubhost" id="hubhost"></div></div>` };
        case "adoptHub": return this.sAdoptHub();
        case "adopt": return this.sAdopt(r.id);
        case "apply": return this.sApply(r.id);
        case "lostHub": return this.sLostHub();
        case "lostcase": return this.sLostCase(r.id);
        default: return this.sHome();
      }
    }
    render(keep = false) {
      const saved = keep ? this.captureScroll() : null;
      const v = this.cfg.variant;
      const sc = this.screen();
      this.main = sc.main || null;
      const tabs = [["home", "🏠", "الرئيسية"], ["explore", "🧭", "استكشف"], ["create", "➕", "نشر"], ["clips", "🎬", "مقاطع"], ["profile", "👤", "حسابي"]].filter(t => t[0] !== "clips" || this.on("clips"));
      const nav = `<nav class="tabs">${tabs.map(([k, i, l]) => `<button class="${this.tab === k ? "on" : ""} ${k === "create" ? "create" : ""}" data-act="tab" data-id="${k}" aria-label="${l}"><span>${i}</span><small>${l}</small></button>`).join("")}</nav>`;
      const sticky = sc.main && this.frame !== "tg" && !sc.noSticky ? `<button class="sticky btn pri" data-act="${sc.main.act}" data-id="${sc.main.id || ""}" data-to="${sc.main.to || ""}" data-ctype="${sc.main.ctype || ""}">${esc(sc.main.label)}</button>` : "";
      const cu = this.cfg.custom || {};
      this.el.className = `app v-${v} f-${this.frame}${sc.dark ? " dark-screen" : ""}${this.on("compactCards") ? " compact" : ""}${cu.floatNav ? " float-nav" : ""}${Object.keys(cu.hide || {}).filter(k => cu.hide[k]).map(k => " hide-" + k).join("")}`;
      this.el.style.cssText = "";
      if (cu.acc) this.el.style.setProperty("--acc", cu.acc);
      if (cu.acc2) this.el.style.setProperty("--acc2", cu.acc2);
      if (cu.radius != null) this.el.style.setProperty("--radius", cu.radius + "px");
      if (cu.gap != null) this.el.style.setProperty("--gap", cu.gap + "px");
      if (cu.font) this.el.style.setProperty("--zoom", cu.font);
      this.el.innerHTML = `<div class="screen">${sc.html}${sticky}</div>${nav}${this.renderOverlay()}`;
      if (saved) this.restoreScroll(saved);
      this.afterRender();
      this.store.emitChrome(this);
    }
    captureScroll() { const o = {}; this.el.querySelectorAll(".scr,.car,.hs,.clist").forEach((n, i) => (o[i] = [n.scrollTop, n.scrollLeft])); return o; }
    restoreScroll(o) { this.el.querySelectorAll(".scr,.car,.hs,.clist").forEach((n, i) => { if (o[i]) { n.scrollTop = o[i][0]; n.scrollLeft = o[i][1]; } }); }
    afterRender() {
      { const hh = this.el.querySelector("#hubhost"); if (hh && NS.StudioHub) NS.StudioHub.mount(hh, this); }
      const clips = this.el.querySelector(".clips");
      if (clips) {
        const start = +clips.dataset.start || 0;
        if (start) requestAnimationFrame(() => (clips.scrollTop = start * clips.clientHeight));
        this.io?.disconnect();
        this.io = new IntersectionObserver(es => es.forEach(e => {
          const sec = e.target; const vid = sec.querySelector(".video");
          if (e.isIntersecting && e.intersectionRatio > 0.6) { sec.classList.add("active"); if (this.on("autoplay") && !vid.classList.contains("user-paused")) vid.classList.add("playing"); if (!sec.dataset.viewed) { sec.dataset.viewed = 1; this.track("clipView"); } }
          else { sec.classList.remove("active"); vid.classList.remove("playing"); }
        }), { root: clips, threshold: [0, 0.6, 1] });
        clips.querySelectorAll(".clip").forEach(c => this.io.observe(c));
      }
      if (this.overlay?.type === "story") {
        clearTimeout(this.storyT);
        this.storyT = setTimeout(() => this.storyNext(), 4200);
      }
    }
    storyNext(dir = 1) {
      const o = this.overlay; if (!o || o.type !== "story") return;
      const st = this.s.stories[o.i]; st.seen = true;
      o.f += dir;
      if (o.f < 0) { o.i = Math.max(0, o.i - 1); o.f = 0; }
      else if (o.f >= st.frames.length) { o.i += 1; o.f = 0; if (o.i >= this.s.stories.length) { this.overlay = null; this.store.save(); this.render(true); return; } }
      this.track("storyFrame");
      this.render(true);
    }
    // update only bound counters (smooth likes without re-render)
    syncLight() {
      const s = this.s;
      this.el.querySelectorAll("[data-bind-like]").forEach(b => { const id = b.dataset.bindLike, on = !!s.liked[id]; b.classList.toggle("on", on); const r = s.reacted[id]; const small = b.querySelector("small"); b.firstChild.nodeValue = r || (on ? "🧡" : "🤍"); if (small) small.textContent = ar(num((s.clips.find(c => c.id === id)?.likes || 0) + (on ? 1 : 0))); });
      this.el.querySelectorAll("[data-bind-likes]").forEach(b => { const p = s.posts.find(x => x.id === b.dataset.bindLikes); if (p) b.textContent = `${ar(num(p.likes))} إعجاب`; });
      this.el.querySelectorAll("[data-bind-save]").forEach(b => { const on = !!s.saved[b.dataset.bindSave]; b.classList.toggle("on", on); b.textContent = on ? "🔖" : "📑"; });
      this.el.querySelectorAll("[data-bind-follow]").forEach(b => { const f = s.following.includes(b.dataset.bindFollow); b.textContent = f ? "تتابعه" : "تابع"; b.classList.toggle("pri", !f); b.classList.toggle("ghost", f); });
    }

    // ---------- interactions ----------
    burst(id) { this.el.querySelectorAll(`[data-burst="${id}"]`).forEach(b => { b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }); }
    like(id, force) {
      const s = this.s, p = s.posts.find(x => x.id === id);
      const on = force ?? !s.liked[id];
      if (!!s.liked[id] === on) { if (on) this.burst(id); return; }
      if (on) { s.liked[id] = 1; this.track("like"); this.burst(id); } else { delete s.liked[id]; delete s.reacted[id]; }
      if (this.sb) this.sb.act("like", { id, on });
      else if (p) p.likes += on ? 1 : -1;
      this.haptic();
      this.store.commit({ light: true });
    }
    onPress(e) {
      const b = e.target.closest('[data-act="like"]');
      if (!b || !this.on("reactions")) return;
      clearTimeout(this.pressT);
      this.pressT = setTimeout(() => { this.suppressClick = true; const r = b.getBoundingClientRect(), base = this.el.getBoundingClientRect(); this.overlay = { type: "reactions", id: b.dataset.id, y: Math.max(40, (r.top - base.top) / (base.height / this.el.offsetHeight) - 56) }; this.render(true); }, 450);
    }
    onScroll(e) {
      const car = e.target.closest?.(".car");
      if (car && e.target === car) {
        const i = Math.round(Math.abs(car.scrollLeft) / car.clientWidth), id = car.dataset.car;
        this.el.querySelectorAll(`[data-dots="${id}"] i`).forEach((d, k) => d.classList.toggle("on", k === i));
        const c = this.el.querySelector(`[data-count="${id}"]`); if (c) c.textContent = `${ar(i + 1)}/${ar(car.children.length)}`;
        if (car.dataset.last != i) { car.dataset.last = i; if (i) this.track("swipe"); }
      }
    }
    onInput(e) {
      if (e.target.name === "q" && e.target.closest('[data-form="search"]')) {
        this.query = e.target.value;
        const box = this.el.querySelector("[data-results]");
        if (box) box.innerHTML = this.exploreResults();
        const hubs = this.el.querySelectorAll(".hubs,.comms,.sec");
        hubs.forEach(h => (h.style.display = this.query.trim() ? "none" : ""));
      }
    }
    onSubmit(form) {
      const s = this.s, f = form.dataset.form, fd = Object.fromEntries(new FormData(form));
      if (f === "search") return;
      if (f === "comment") {
        const list = (s.comments[form.dataset.id] ||= []);
        list.push({ id: "mc" + Date.now(), by: s.me, text: fd.t, at: NOW(), likes: 0 });
        this.track("comment"); if (this.sb) this.sb.act("comment", { id: form.dataset.id }); this.store.commit(); this.toast("تم نشر التعليق", "💬");
        if (this.on("liveSim") && !this.sb) this.store.later(() => { list.push({ id: "sc" + Date.now(), by: s.users[Math.floor(Math.random() * 10)].id, text: NS.COMMENTS[Math.floor(Math.random() * NS.COMMENTS.length)], at: NOW(), likes: 0 }); this.store.notify({ icon: "💬", text: "رد أحد على تعليقك" }); this.store.commit(); }, 2500);
        return;
      }
      if (f === "cpost") { const cp = { id: "my" + Date.now(), kind: "photo", by: s.me, at: NOW(), text: fd.t, media: ["mine" + Date.now()], community: form.dataset.id, likes: 0, shares: 0, saves: 0, views: 0 }; if (this.sb) this.sb.act("post", { post: cp }); else s.posts.unshift(cp); this.track("post"); this.store.commit(); this.toast("نُشر في المجتمع"); return; }
      if (f === "dm") { (s.dms ||= {})[form.dataset.id] = [...(s.dms[form.dataset.id] || [{ me: false, t: "هلا! شكراً على المتابعة 🐾" }]), { me: true, t: fd.t }]; this.store.commit(); if (this.sb) { this.sb.act("dm", { to: form.dataset.id }); return; } this.store.later(() => { s.dms[form.dataset.id].push({ me: false, t: ["أبشر 🌷", "تمام، نتواصل", "الله يعطيك العافية", "وصلت 👍"][Math.floor(Math.random() * 4)] }); this.store.commit(); }, 1500); return; }
      if (f === "sreply") { if (fd.t) { this.toast("تم إرسال الرد", "✉️"); this.track("storyReply"); } return; }
      if (f === "apply") { s.applications.push({ ref: form.dataset.id, status: "مستلم", step: 0, at: NOW(), ...fd }); const a = s.adopt.find(x => x.id === form.dataset.id); a.apps++; this.track("adoptApply"); this.stack.pop(); this.store.commit(); this.toast("وصل طلبك! تقدر تتابع الحالة هنا", "🏡"); this.store.notify({ icon: "🏡", text: `طلب تبني ${a.cat}: مستلم` }); return; }
      if (f === "sighting") { const l = s.lost.find(x => x.id === form.dataset.id); l.sightings++; s.sightings.push({ ref: l.id, where: fd.where, at: NOW() }); this.track("sighting"); this.store.commit(); this.toast("وصل بلاغك لصاحب الإعلان", "👀"); return; }
      if (f === "create") {
        const t = form.dataset.type, seed = form.dataset.seed, id = "my" + Date.now(), media = [0, 1, 2].map(i => seed + i);
        const city = NS.CITIES.find(c => c.name === fd.city) || NS.CITIES[0];
        const post = { id, kind: t === "clip" ? "photo" : t, by: s.me, at: NOW(), text: fd.text, media, community: fd.community || null, likes: 0, shares: 0, saves: 0, views: 0 };
        let ent = null, entKind = null;
        if (t === "rescue") { const r = { id: "rm" + Date.now(), by: s.me, cat: "قطة", city: city.name, area: city.areas[0], km: 0.3, status: "جديد", urgent: !!fd.urgent, need: fd.need, goal: 300, raised: 0, volunteers: [], art: seed }; ent = r; entKind = "rescue"; if (!this.sb) s.rescue.unshift(r); post.ref = r.id; post.media = [r.id + "a", r.id + "b", r.id + "c"]; }
        if (t === "adopt") { const a = { id: "am" + Date.now(), by: s.me, cat: fd.cat, age: fd.age, gender: "أنثى", city: city.name, vaccinated: true, neutered: false, temper: "لطيفة", apps: 0 }; ent = a; entKind = "adopt"; if (!this.sb) s.adopt.unshift(a); post.ref = a.id; post.media = ["a", "b", "c", "d"].map(k => a.id + k); }
        if (t === "lost") { const l = { id: "lm" + Date.now(), by: s.me, kind: "lost", cat: fd.cat, city: city.name, area: city.areas[0], when: "اليوم", mark: fd.mark, sightings: 0 }; ent = l; entKind = "lost"; if (!this.sb) s.lost.unshift(l); post.ref = l.id; post.media = [l.id + "a", l.id + "b"]; }
        if (t === "market") { const p = { id: "pm" + Date.now(), title: fd.title, price: +fd.price || 1, icon: "🆕", merchant: this.store.persona, stock: 10, sold: 0, rating: "5.0", art: seed }; if (this.sb) p.merchant = "me"; ent = p; entKind = "products"; if (!this.sb) s.products.unshift(p); post.ref = p.id; post.by = this.sb ? "me" : this.store.persona; }
        if (t === "clip") { const cl = { id: "clm" + Date.now(), by: s.me, art: seed + "0", anim: "zoom", text: fd.text, sound: "صوت أصلي · أنت", likes: 0, comments: 0, shares: 0, views: 0, dur: 9 }; if (this.sb) this.sb.act("clip", { clip: cl }); else s.clips.unshift(cl); this.track("post"); this.store.commit(); this.setTab("clips"); this.toast("نُشر المقطع", "🎬"); return; }
        if (this.sb) this.sb.act("post", { post, entity: ent, entKind }); else s.posts.unshift(post); this.track("post");
        this.store.commit(); this.setTab("home"); this.toast("تم النشر داخل الاستوديو", "✅");
        if (t === "rescue" && this.on("liveSim") && !this.sb) this.store.later(() => { const r = s.rescue[0]; r.volunteers.push("u2"); r.status = "متطوع بالطريق"; this.store.notify({ icon: "🦺", text: "سارة (متطوعة تجريبية) قبلت بلاغك وهي بالطريق" }); this.store.commit(); }, 4000);
      }
    }
    onClick(e) {
      if (this.suppressClick) { this.suppressClick = false; e.preventDefault(); return; }
      const t = e.target.closest("[data-act]"); if (!t || !this.el.contains(t)) return;
      const a = t.dataset.act, id = t.dataset.id, s = this.s;
      if (t.tagName === "A" || t.tagName === "BUTTON") e.preventDefault();
      e.stopPropagation();
      switch (a) {
        case "tab": if (id === this.tab && this.stack.length === 1) { this.scrollTopSmooth(); return; } return this.setTab(id);
        case "back": return this.back();
        case "nav": { const p = { id }; if (t.dataset.ctype) p.ctype = t.dataset.ctype; if (t.dataset.to === "create" && t.dataset.ctype) { this.tab = "create"; } return this.go(t.dataset.to, p); }
        case "profile": if (id === s.me && this.stack.length === 1 && this.tab === "profile") return; return this.go("profile", { id });
        case "like": return this.like(id);
        case "react": s.liked[id] = 1; s.reacted[id] = t.dataset.r; { const p = s.posts.find(x => x.id === id); if (p && !p._r) { p.likes++; p._r = 1; } } this.overlay = null; this.track("reaction"); this.store.commit(); return;
        case "tapmedia": { const now = Date.now(); if (this.on("doubleTapLike") && now - (this.taps[id] || 0) < 320) { this.taps[id] = 0; this.like(id, true); } else this.taps[id] = now; return; }
        case "clipTap": { const now = Date.now(), v = t; if (this.on("doubleTapLike") && now - (this.taps[id] || 0) < 320) { this.taps[id] = 0; clearTimeout(this.clipT); this.like(id, true); return; } this.taps[id] = now; clearTimeout(this.clipT); this.clipT = setTimeout(() => { const playing = v.classList.toggle("playing"); v.classList.toggle("user-paused", !playing); }, 260); return; }
        case "clipAt": this.tab = "clips"; this.stack = [{ name: "clips", i: +t.dataset.i }]; this.render(); return;
        case "save": if (s.saved[id]) delete s.saved[id]; else { s.saved[id] = 1; this.toast("انحفظ في «المحفوظة»", "🔖"); this.track("save"); } if (this.overlay) this.overlay = null; this.store.commit({ light: !this.overlay }); if (this.overlay === null) this.render(true); return;
        case "follow": { const i = s.following.indexOf(id); if (this.sb) { this.sb.act("follow", { id, on: i < 0 }); if (i < 0) { this.track("follow"); this.toast(`صرت تتابع ${this.user(id).name}`, "👥"); } } else if (i >= 0) s.following.splice(i, 1); else { s.following.push(id); this.track("follow"); this.toast(`صرت تتابع ${this.user(id).name}`, "👥"); } this.haptic(); this.store.commit(); return; }
        case "comments": this.overlay = { type: "comments", id }; this.render(true); setTimeout(() => this.el.querySelector(".sheet input")?.focus(), 50); return;
        case "share": this.overlay = { type: "share", id }; this.track("shareOpen"); this.render(true); return;
        case "sendto": this.overlay = null; this.track("share"); this.render(true); this.toast(`انرسل لـ ${this.user(id).name}`, "✈️"); return;
        case "shareto": this.overlay = null; this.track("share"); this.render(true); this.toast({ story: "انضاف لقصتك", community: "انشر في مجتمع تجريبي", link: "انسخ رابط وهمي: najda.sim/" + (Math.random() * 1e6 | 0), tg: "انرسل لقروب Telegram تجريبي (محاكاة)" }[id], "↗️"); return;
        case "more": this.overlay = { type: "more", id }; this.render(true); return;
        case "hidepost": { const p = s.posts.findIndex(x => x.id === id); if (this.sb) this.sb.act("hide", { id }); else if (p >= 0) s.posts.splice(p, 1); this.overlay = null; this.store.commit(); this.toast("ما راح تشوف مثله كثير", "🙈"); return; }
        case "report": this.overlay = null; this.render(true); this.toast("وصل البلاغ لفريق الإشراف (محاكاة)", "🚩"); this.track("report"); return;
        case "close": this.overlay = null; this.render(true); return;
        case "story": this.overlay = { type: "story", i: +t.dataset.i, f: 0 }; this.track("storyOpen"); this.render(true); return;
        case "storytap": { if (e.target.closest("form,button")) return; const r = t.getBoundingClientRect(); const x = e.clientX - r.left; this.storyNext(x > r.width / 2 ? -1 : 1); return; } // RTL: left = next
        case "slike": this.toast("وصل إعجابك بالقصة", "🧡"); return;
        case "join": { this.haptic(); const c = s.communities.find(x => x.id === id); if (this.sb) this.sb.act("join", { id, on: !c.joined }); else c.joined = !c.joined; if (c.joined) { this.track("join"); this.toast(`انضميت لـ ${c.name}`, "👥"); } this.store.commit(); return; }
        case "filter": this.filter = id; this.render(true); return;
        case "afilter": this.route.af = id; this.render(true); return;
        case "lk": this.route.lk = id; this.render(true); return;
        case "ptab": this.route.ptab = id; this.render(true); return;
        case "ctype": this.route.ctype = id; this.render(true); return;
        case "reshuffle": this.route.seed = "new" + Date.now(); this.render(true); return;
        case "quick": { const inp = t.closest("form").querySelector("input"); inp.value = t.dataset.t; inp.focus(); return; }
        case "clike": { const c = (s.comments[t.dataset.pid] || []).find(x => x.id === id); if (c) { c.mine = !c.mine; c.likes += c.mine ? 1 : -1; this.store.commit(); } return; }
        case "dm": return this.go("inbox", { id });
        case "tip": this.overlay = { type: "tip", id }; this.render(true); return;
        case "dotip": { const v = +t.dataset.v; if (s.wallet < v) { this.toast("الرصيد التجريبي ما يكفي", "⚠️"); return; } s.wallet -= v; s.tips.push({ to: id, v, at: NOW() }); this.overlay = null; this.track("tip"); this.store.commit(); this.toast(`وصل دعمك ${sar(v)} (وهمي)`, "🎁"); return; }
        case "donate": { const v = +t.dataset.v, r = s.rescue.find(x => x.id === id); if (s.wallet < v) { this.toast("الرصيد التجريبي ما يكفي", "⚠️"); return; } s.wallet -= v; r.raised += v; this.track("donate"); this.store.commit(); this.toast(`شكراً! ${sar(v)} للحالة (وهمي)`, "🧡"); return; }
        case "volunteer": {
          const r = s.rescue.find(x => x.id === id); const steps = ["جديد", "متطوع بالطريق", "تم الإنقاذ", "تحت العلاج", "جاهز للتبني"];
          if (!r.volunteers.includes(s.me)) { r.volunteers.push(s.me); if (r.status === "جديد") r.status = "متطوع بالطريق"; this.track("volunteer"); this.toast("أبشر! صاحب البلاغ وصله إنك بالطريق", "🦺"); }
          else { const i = steps.indexOf(r.status); r.status = steps[Math.min(steps.length - 1, i + 1)]; this.toast(`الحالة الآن: ${r.status}`, "⏭"); if (r.status === "تم الإنقاذ") this.store.notify({ icon: "🎉", text: `تم إنقاذ ${r.cat}! شكراً لك` }); }
          if (this.route.name !== "case") return this.go("case", { id });
          this.store.commit(); return;
        }
        case "advanceApp": { const ap = s.applications.find(x => x.ref === id); ap.step = Math.min(3, ap.step + 1); ap.status = ["مستلم", "قيد المراجعة", "مقابلة", "مقبول 🎉"][ap.step]; this.store.notify({ icon: "🏡", text: `طلب التبني: ${ap.status}` }); this.store.commit(); return; }
        case "addcart": { this.haptic(); const c = s.cart.find(x => x.id === id); if (c) c.qty++; else s.cart.push({ id, qty: 1 }); this.track("addCart"); this.store.commit(); this.toast("انضاف للسلة", "🛒"); return; }
        case "qty": { const c = s.cart.find(x => x.id === id); c.qty += +t.dataset.d; if (c.qty <= 0) s.cart.splice(s.cart.indexOf(c), 1); this.store.commit(); return; }
        case "checkout": {
          const items = s.cart.map(c => { const p = s.products.find(x => x.id === c.id); return { id: p.id, qty: c.qty, price: p.price }; });
          const total = items.reduce((a, i) => a + i.qty * i.price, 0);
          if (!items.length) return;
          if (s.wallet < total) { this.toast("الرصيد التجريبي ما يكفي، صفّر البيانات من اللوحة", "⚠️"); return; }
          s.wallet -= total; items.forEach(i => { const p = s.products.find(x => x.id === i.id); if (this.sb) this.sb.act("buy", { id: i.id, qty: i.qty }); else p.sold += i.qty; p.stock = Math.max(0, p.stock - i.qty); });
          const order = { ref: "SIM-" + Math.random().toString(36).slice(2, 8).toUpperCase(), items, total, status: "قيد التجهيز", at: NOW() };
          s.orders.unshift(order); s.cart = []; this.track("checkout");
          this.overlay = { type: "receipt", order }; this.store.commit();
          this.store.later(() => { order.status = "تم الشحن 🚚"; this.store.notify({ icon: "🚚", text: `طلبك ${order.ref} انشحن (وهمي)` }); this.store.commit(); }, 5000);
          return;
        }
        case "persona": this.overlay = { type: "persona" }; this.render(true); return;
        case "setpersona": this.store.setPersona(id); this.overlay = null; this.store.commit(); this.toast(`تجرّب الآن كـ ${id === "me" ? "مستخدم عادي" : ROLE[this.user(id).role]}`, "🎭"); return;
        case "sbmore": this.feedCache = null; this.feedSalt = (this.feedSalt || 0) + 1; this.render(); this.scrollTop(); return;
        case "sbaccount": return NS.sandboxCreate?.(this, t.closest("form"));
        case "submitForm": { const fm = this.el.querySelector(`form[data-form="${id}"]`); if (fm?.reportValidity()) this.onSubmit(fm); return; }
      }
    }
    // Called by the frame chrome (Telegram MainButton / Android back).
    runMain() { if (!this.main) return; const m = this.main; const fake = document.createElement("button"); Object.assign(fake.dataset, { act: m.act, id: m.id || "", to: m.to || "", ctype: m.ctype || "" }); this.el.querySelector(".screen").appendChild(fake); fake.click(); fake.remove(); this.haptic(); }
  }
  NS.App = App;
})();
