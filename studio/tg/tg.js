// Telegram post-embed PoC: renders references from feed.json with Telegram's official embed.
// Measures on the device it runs on: load time, resize/ready events, missing posts, concurrency.
(() => {
  const $ = s => document.querySelector(s);
  const TG = window.Telegram && window.Telegram.WebApp;
  const inTelegram = !!(TG && TG.platform && TG.platform !== "unknown");
  const S = { items: [], shown: 0, page: 8, on: new Set(), mounted: new Map(), maxConcurrent: 0, stats: [], feedAt: null, refreshes: [] };
  const params = new URLSearchParams(location.search);
  if (inTelegram) { TG.ready(); TG.expand(); document.body.classList.add("in-tg"); if (TG.colorScheme === "dark") $("#dark").checked = true; }
  if (params.get("mode") === "widget") $("#mode").value = "widget";
  if (params.has("dark")) $("#dark").checked = params.get("dark") !== "0";

  const MISSING = { post: "telegram/99999", at: null, media: "text", test: true };
  const mode = () => $("#mode").value, dark = () => $("#dark").checked;
  document.documentElement.classList.toggle("dark", dark());

  async function loadFeed(bust) {
    const t0 = performance.now();
    const r = await fetch("feed.json" + (bust ? "?t=" + Date.now() : ""), { cache: bust ? "no-store" : "default" });
    const j = await r.json();
    return { j, ms: Math.round(performance.now() - t0) };
  }
  const visibleItems = () => [...($("#missing").checked ? [MISSING] : []), ...S.items].filter(i => i.test || S.on.has(i.post.split("/")[0]));

  function renderSources() {
    const counts = {}; S.items.forEach(i => { const c = i.post.split("/")[0]; counts[c] = (counts[c] || 0) + 1; });
    if (!S.on.size) Object.keys(counts).forEach(c => S.on.add(c));
    $("#sources").innerHTML = Object.entries(counts).map(([c, n]) => `<button class="chip ${S.on.has(c) ? "on" : ""}" data-src="${c}">@${c} <small>${n}</small></button>`).join("");
  }
  function meta() {
    $("#meta").textContent = `${S.items.length} منشور (مراجع فقط) · آخر اكتشاف ${S.feedAt ? new Date(S.feedAt).toLocaleString("ar-SA") : "—"} · ${inTelegram ? `داخل Telegram (${TG.platform})` : "متصفح"} · إطارات مركّبة الحين ${S.mounted.size} (أقصى ${S.maxConcurrent})`;
  }

  // ---------- cards, lazy mount + virtualization ----------
  const io = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? mount(e.target) : unmount(e.target))), { rootMargin: "900px 0px" });
  function card(item) {
    const d = document.createElement("article");
    d.className = "card" + (item.test ? " test" : "");
    d.dataset.post = item.post;
    d.style.minHeight = (item.media === "text" ? 220 : 480) + "px";
    d.innerHTML = `<div class="ph">${item.test ? "🧪 منشور غير موجود (لاختبار كشف المحذوف)" : `@${item.post.replace("/", " · #")}`}<span class="st">بانتظار التحميل</span></div>`;
    return d;
  }
  function mount(d) {
    if (S.mounted.has(d)) return;
    const post = d.dataset.post, rec = { post, mode: mode(), t0: performance.now(), ready: null, resizes: 0, h: 0, test: d.classList.contains("test") };
    S.stats.push(rec);
    const holder = document.createElement("div"); holder.className = "embed";
    if (mode() === "iframe") {
      const f = document.createElement("iframe");
      f.src = `https://t.me/${post}?embed=1&mode=tme${dark() ? "&dark=1" : ""}`;
      f.loading = "lazy"; f.referrerPolicy = "no-referrer"; f.title = "Telegram post " + post;
      f.setAttribute("scrolling", "no"); f.style.height = d.style.minHeight;
      holder.appendChild(f); rec.frame = f;
    } else {
      const s = document.createElement("script");
      s.async = true; s.src = "https://telegram.org/js/telegram-widget.js?22";
      s.dataset.telegramPost = post; s.dataset.width = "100%"; if (dark()) s.dataset.dark = "1";
      holder.appendChild(s);
      const find = setInterval(() => { const f = holder.querySelector("iframe"); if (f) { rec.frame = f; clearInterval(find); } }, 50);
      setTimeout(() => clearInterval(find), 15000);
    }
    d.appendChild(holder); S.mounted.set(d, rec);
    S.maxConcurrent = Math.max(S.maxConcurrent, S.mounted.size);
    rec.timeout = setTimeout(() => { if (!rec.ready) { rec.failed = true; status(d, "⚠️ ما وصل رد من Telegram خلال ١٠ ثواني", "bad"); } }, 10000);
    meta();
  }
  function unmount(d) {
    const rec = S.mounted.get(d); if (!rec) return;
    // keep the measured height so scrolling does not jump, then drop the iframe to save memory
    if (rec.h) d.style.minHeight = rec.h + 34 + "px";
    clearTimeout(rec.timeout); d.querySelector(".embed")?.remove(); S.mounted.delete(d); meta();
  }
  function status(d, t, cls = "") { const s = d.querySelector(".st"); if (s) { s.textContent = t; s.className = "st " + cls; } }

  // Telegram embeds post {"event":"resize","height":N} and {"event":"ready"} to the parent
  addEventListener("message", e => {
    if (e.origin !== "https://t.me") return;
    let data; try { data = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
    for (const [d, rec] of S.mounted) {
      if (!rec.frame || rec.frame.contentWindow !== e.source) continue;
      if (data.event === "resize" && data.height) {
        rec.resizes++; rec.h = data.height;
        if (mode() === "iframe") rec.frame.style.height = data.height + "px";
        d.style.minHeight = "0";
      }
      if (data.event === "ready" || (data.event === "resize" && !rec.ready)) {
        if (!rec.ready) { rec.ready = Math.round(performance.now() - rec.t0); clearTimeout(rec.timeout); }
      }
      // a missing post renders Telegram's small "Post not found" box: tiny height, no media
      if (rec.ready && rec.h) {
        rec.missing = rec.h < 110;
        status(d, rec.missing ? "🗑 Telegram يقول: المنشور غير موجود (محذوف)" : `✅ ${rec.ready} ms`, rec.missing ? "warn" : "ok");
        d.classList.toggle("gone", rec.missing && !rec.test);
      }
      break;
    }
  });

  // ---------- pagination (infinite scroll over references) ----------
  function more() {
    const list = visibleItems(); const next = list.slice(S.shown, S.shown + S.page);
    next.forEach(i => { const c = card(i); $("#feed").appendChild(c); io.observe(c); });
    S.shown += next.length;
    $("#sentinel").textContent = S.shown >= list.length ? `— نهاية المراجع (${list.length}) —` : "…";
  }
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && more()), { rootMargin: "1200px 0px" }).observe($("#sentinel"));
  function reset() { io.disconnect(); [...S.mounted.keys()].forEach(unmount); $("#feed").innerHTML = ""; S.shown = 0; document.documentElement.classList.toggle("dark", dark()); more(); }

  // ---------- refresh: refetch references, merge by key (dedup) ----------
  async function refresh() {
    const { j, ms } = await loadFeed(true);
    const before = new Set(S.items.map(i => i.post)); let added = 0, dups = 0;
    const merged = new Map(S.items.map(i => [i.post, i]));
    for (const it of j.items) { if (merged.has(it.post)) dups++; else added++; merged.set(it.post, it); }
    S.items = [...merged.values()].sort((a, b) => String(b.at).localeCompare(String(a.at)));
    S.feedAt = j.generatedAt;
    S.refreshes.push({ at: new Date().toISOString(), ms, fetched: j.items.length, added, dupsDropped: dups, before: before.size, after: S.items.length });
    renderSources(); meta();
    flash(`تحديث: ${added} جديد، ${dups} مكرر انشال (${ms} ms)`);
    if (added) reset();
  }
  function flash(t) { const f = document.createElement("div"); f.className = "flash"; f.textContent = t; document.body.appendChild(f); setTimeout(() => f.remove(), 2600); }

  // ---------- device report ----------
  function report() {
    const done = S.stats.filter(r => r.ready), times = done.map(r => r.ready).sort((a, b) => a - b);
    const pct = p => times.length ? times[Math.min(times.length - 1, Math.floor(p * times.length))] : null;
    const ua = navigator.userAgent;
    const env = { platform: inTelegram ? `Telegram ${TG.platform} WebApp ${TG.version}` : /iPhone|iPad/.test(ua) ? "iOS browser" : /Android/.test(ua) ? "Android browser" : "Desktop browser", ua, viewport: `${innerWidth}x${innerHeight}@${devicePixelRatio}` };
    const r = {
      env, mode: mode(), dark: dark(),
      embeds: { mounted: S.stats.length, ready: done.length, noResponse10s: S.stats.filter(x => x.failed).length, readyMs: { p50: pct(0.5), p95: pct(0.95), max: times.at(-1) ?? null }, resizeEvents: S.stats.reduce((a, x) => a + x.resizes, 0), maxConcurrentIframes: S.maxConcurrent },
      missingTest: S.stats.filter(x => x.test).map(x => ({ detected: !!x.missing, height: x.h, readyMs: x.ready })),
      missingInFeed: S.stats.filter(x => !x.test && x.missing).map(x => x.post),
      refreshes: S.refreshes, references: S.items.length, feedGeneratedAt: S.feedAt,
      verdict: done.length && !S.stats.some(x => x.failed && !x.test) ? "PASS" : done.length ? "PARTIAL" : "FAIL",
    };
    $("#out").textContent = JSON.stringify(r, null, 1);
    $("#panel").hidden = false;
    return r;
  }
  window.__tgPoC = { report, S };

  document.addEventListener("click", e => {
    const c = e.target.closest("[data-src]"); if (c) { S.on.has(c.dataset.src) ? S.on.delete(c.dataset.src) : S.on.add(c.dataset.src); renderSources(); reset(); }
    if (e.target.id === "refresh") refresh();
    if (e.target.id === "report") report();
    if (e.target.id === "close") $("#panel").hidden = true;
    if (e.target.id === "copy") navigator.clipboard?.writeText($("#out").textContent).then(() => flash("انسخت ✅"), () => flash("انسخ يدوي من المربع"));
  });
  ["#mode", "#dark", "#missing"].forEach(s => $(s).addEventListener("change", reset));

  loadFeed(false).then(({ j, ms }) => {
    S.items = j.items; S.feedAt = j.generatedAt; S.refreshes.push({ at: new Date().toISOString(), ms, fetched: j.items.length, initial: true });
    renderSources(); meta(); more();
  }).catch(err => { $("#feed").innerHTML = `<p class="err">ما قدرنا نقرأ feed.json: ${String(err.message || err)}</p>`; });
})();
