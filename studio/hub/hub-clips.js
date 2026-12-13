// Najda Clips player: full-viewport vertical snap feed on top of the OFFICIAL provider players (YouTube / TikTok / Instagram embeds) and
// optimised HTML5 video for Najda-owned clips. No download, no re-hosting, no ad/branding removal. Reuses the existing feed, likes, comments,
// follows and behaviour counters; personalisation is a light on-device re-rank of already-loaded clips (no new recommendation engine).

export const SIG_KEY = "hub:clipsig", MUTE_KEY = "hub:clipmute";
const PLAT = { yt: "يوتيوب", tt: "تيك توك", ig: "إنستقرام", nv: "نجدة" };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

// ---- pure helpers (unit-tested) ----
export function playerUrl(c, { mute = true, play = true, origin = "" } = {}) {
  if (!c) return "";
  if (c.p === "yt") return `https://www.youtube-nocookie.com/embed/${c.id}?autoplay=${play ? 1 : 0}&mute=${mute ? 1 : 0}&playsinline=1&rel=0&loop=1&playlist=${c.id}&enablejsapi=1&modestbranding=1${origin ? "&origin=" + encodeURIComponent(origin) : ""}`;
  if (c.p === "tt") return `https://www.tiktok.com/player/v1/${c.id}?autoplay=${play ? 1 : 0}&loop=1&music_info=1&description=0&rel=0&native_context_menu=0&closed_caption=0`;
  if (c.p === "ig") return c.embed || "";   // Instagram offers no autoplay: one provider tap
  return c.embed || "";
}
export const canAuto = c => !!c && (c.p === "yt" || c.p === "tt" || c.p === "nv");   // providers with a documented autoplay / control channel
export function windowOf(i, n, r = 1) { const o = []; for (let k = i - r; k <= i + r; k++) if (k >= 0 && k < n) o.push(k); return o; }
export const emptySig = () => ({ done: {}, skip: {}, like: {}, ni: {}, by: {}, pf: {}, t: 0 });
export function bump(sig, it, kind) {   // kind: done | skip | like | unlike | ni
  const by = it.by || "", pf = (it.clip && it.clip.p) || "", w = { done: 2, like: 3, skip: -1, ni: -4, unlike: -3 }[kind] || 0;
  if (kind === "done" || kind === "skip" || kind === "like" || kind === "ni") sig[kind][it.id] = 1; if (kind === "unlike") delete sig.like[it.id];
  if (by) sig.by[by] = Math.max(-6, Math.min(12, (sig.by[by] || 0) + w)); if (pf) sig.pf[pf] = Math.max(-4, Math.min(8, (sig.pf[pf] || 0) + w / 2)); sig.t = Date.now(); return sig;
}
export function score(it, sig, i, n) {   // earlier = fresher (feed order), then personal affinity
  const base = (n - i) / Math.max(1, n) * 3, a = (sig.by[it.by] || 0) * 0.9 + (sig.pf[(it.clip || {}).p] || 0) * 0.4, soc = Math.log2(1 + (it.likes || 0) + (it.cm || 0) * 2) * 0.5, seen = sig.done[it.id] ? -2.5 : sig.skip[it.id] ? -1.5 : 0;
  return base + a + soc + seen + (it.following ? 1.2 : 0);
}
export function pick(items, sig, { tab = "fy", creator = "", seen = null } = {}) {
  let l = items.filter(it => it.clip && !sig.ni[it.id] && !(seen && seen.bad && seen.bad[it.id]));
  if (creator) l = l.filter(it => it.by === creator);
  else if (tab === "fol") l = l.filter(it => it.following);
  else if (tab === "fun") l = l.filter(it => it.clip.curated || it.clip.p !== "nv");
  if (tab === "trend") return l.slice().sort((a, b) => ((b.likes || 0) + (b.cm || 0) * 2) - ((a.likes || 0) + (a.cm || 0) * 2));
  if (tab === "fy" && !creator) { const n = l.length; return l.map((it, i) => [it, score(it, sig, i, n)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
  return l;
}
function netKB() { try { let b = 0; for (const e of performance.getEntriesByType("resource")) b += e.transferSize || 0; return Math.round(b / 1024); } catch (e) { return 0; } }   // only entries the browser exposes (same-origin, posters); provider iframes are opaque
export function createPerf() {
  const P = { ttff: [], s2p: [], buf: 0, auto: { ok: 0, total: 0 }, warmT: 0, warmOk: 0, swipes: 0, rapid: 0, errs: 0, last: 0, heap: [] };
  P.note = (kind, v) => { if (kind === "ttff") P.ttff.push(v); else if (kind === "s2p") P.s2p.push(v); else if (kind === "buf") P.buf++; else if (kind === "err") P.errs++; else if (kind === "warm") { P.warmT++; if (v) P.warmOk++; } else if (kind === "auto") { P.auto.total++; if (v) P.auto.ok++; } else if (kind === "swipe") { const t = Date.now(); P.swipes++; if (P.last && t - P.last < 700) P.rapid++; P.last = t; try { const m = performance.memory; if (m) P.heap.push(Math.round(m.usedJSHeapSize / 1048576)); } catch (e) {} } };
  const med = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  P.report = () => ({ clips: P.swipes, ttffMs: med(P.ttff), swipeToPlayMs: med(P.s2p), swipeToPlayMax: P.s2p.length ? Math.max(...P.s2p) : 0, buffering: P.buf, bufferingPerClip: P.swipes ? +(P.buf / P.swipes).toFixed(2) : 0, autoplayOk: P.auto.ok, autoplayTotal: P.auto.total, autoplayRate: P.auto.total ? +(P.auto.ok / P.auto.total).toFixed(2) : 0, rapidSwipes: P.rapid, errors: P.errs, warmHitRate: P.warmT ? +(P.warmOk / P.warmT).toFixed(2) : 0, netKB: netKB(), heapMB: P.heap.length ? [P.heap[0], P.heap[P.heap.length - 1]] : null });
  return P;
}
// provider state messages -> {state, time, dur, err}; unknown messages -> null
export function parseMsg(d) {
  let m = d; if (typeof d === "string") { try { m = JSON.parse(d); } catch (e) { return null; } } if (!m || typeof m !== "object") return null;
  if (m["x-tiktok-player"]) { if (m.type === "onStateChange") return { state: m.value }; if (m.type === "onCurrentTime") return { time: m.value && m.value.currentTime, dur: m.value && m.value.duration }; if (m.type === "onError") return { err: 1 }; return null; }
  if (m.event === "onStateChange") return { state: m.info }; if (m.event === "onError") return { err: m.info || 1 };
  if (m.event === "infoDelivery" && m.info) { const r = {}; if (m.info.playerState != null) r.state = m.info.playerState; if (m.info.currentTime != null) r.time = m.info.currentTime; if (m.info.duration != null) r.dur = m.info.duration; return Object.keys(r).length ? r : null; }
  return null;
}
export const cmd = (p, name, val) => p === "tt" ? { "x-tiktok-player": true, type: name === "playVideo" ? "play" : name === "pauseVideo" ? "pause" : name === "seekTo" ? "seekTo" : name === "mute" ? "mute" : name === "unMute" ? "unMute" : name, value: Array.isArray(val) ? val[0] : val } : { event: "command", func: name, args: val == null ? [] : Array.isArray(val) ? val : [val] };

// ---- DOM controller ----
export function mountClips(o) {
  const { host, esc: _e = esc, store, track = () => {}, getItems, more, onPos, startId, creator = "", tab = "fy", toast = () => {}, origin = (typeof location !== "undefined" ? location.origin : "") } = o;
  const get = k => { try { return JSON.parse(store.get(k) || "null"); } catch (e) { return null; } }, put = (k, v) => { try { store.set(k, JSON.stringify(v)); } catch (e) {} };
  const sig = Object.assign(emptySig(), get(SIG_KEY) || {}), perf = (typeof window !== "undefined" && window.__clipPerfObj) || createPerf(); if (typeof window !== "undefined") { window.__clipPerfObj = perf; window.__clipPerf = () => perf.report(); }
  const bad = {}; let list = [], cur = -1, muted = get(MUTE_KEY) !== 0 && get(MUTE_KEY) !== false, settle = 0, startT = 0, dead = false, loadingMore = false;
  const mem = {}, slides = [], wins = new Map(), SAVE = () => put(SIG_KEY, sig);
  const sc = host.querySelector(".hc-sc"), snd = host.querySelector("[data-csnd]");
  const itemAt = i => list[i], slide = i => slides[i];
  const url = (it, play, fm) => playerUrl(it.clip, { mute: fm || muted || !(typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.hasBeenActive), play, origin });
  function railHtml(it) { const sv = false; return `<div class="hc-r"><button data-cfol="${_e(it.by)}" class="hc-fol ${it.following ? "on" : ""}" aria-label="متابعة">${it.following ? "✓" : "＋"}</button><button data-nlike="${_e(it.id)}" class="${it.liked ? "on" : ""}" aria-pressed="${!!it.liked}" aria-label="إعجاب">${it.liked ? "♥" : "♡"} <i>${AR(it.likes || 0)}</i></button><button data-ncm="${_e(it.id)}" aria-label="تعليقات">💬 <i>${AR(it.cm || 0)}</i></button><button data-nsave="${_e(it.id)}" aria-label="حفظ">🔖</button><button data-sshare="${_e(it.id)}" aria-label="مشاركة">📤</button><button data-cno="${_e(it.id)}" aria-label="لا يهمني">🚫<small>لا يهمني</small></button>${it.mine && it.clip.p === "nv" && o.ytOn ? `<button data-cvyt="${_e(it.id)}" aria-label="انشر على قناتك في يوتيوب">▶<small>يوتيوب</small></button>` : ""}${it.mine && it.clip.p === "nv" ? `<button data-cvfile="${_e(it.id)}" aria-label="أرسل الفيديو">🎞<small>أرسل</small></button>` : ""}${it.mine ? `<button data-sdel="${it.m}" aria-label="حذف كليبي">🗑<small>حذف</small></button>` : it.m ? `<button data-srep="${it.m}" aria-label="بلّغ">🚩<small>بلّغ</small></button><button data-sblk="${_e(it.by)}" data-bname="${_e(it.name || "")}" aria-label="حظر العضو">🚫<small>حظر</small></button>` : ""}</div>`; }
  function actions(it) { const out = []; if (it.case) out.push(`<button class="hc-case" data-mcase="${_e(it.case)}">🐾 افتح الحالة</button>`); (it.prods || []).slice(0, 2).forEach(p => out.push(`<a class="hc-prod" href="${_e(p.go)}" target="_blank" rel="sponsored noopener">🛍 ${_e(p.name)}${p.aff ? " <small>رابط تسويقي</small>" : ""}</a>`)); return out.join(""); }
  const CCOL = { adopt: ["🏠", "تبنّي", "#0B7A5C"], rescue: ["🆘", "إنقاذ", "#B02A37"], lost: ["😿", "مفقودة", "#6D4AFF"], found: ["💚", "رجعت", "#1F6FEB"] };
  function caseSlide(it, i) { const m = CCOL[it.col] || CCOL.adopt, ph = it.photos && it.photos[0];
    return `<article class="hc-s hc-case-s" data-i="${i}" data-nid="${_e(it.id)}" data-slide="${_e(it.id)}"><div class="hc-f" style="background:linear-gradient(160deg,${m[2]},#111)">${ph ? `<img class="hc-cimg" src="${_e(ph)}" alt="${_e(it.title)}" ${i < 2 ? "" : 'loading="lazy"'} onerror="this.remove()">` : `<div class="hc-cbig">${m[0]}</div>`}</div><div class="hc-i"><span class="hc-badge" style="background:${m[2]}">${m[0]} حالة نجدة · ${m[1]}</span><b dir="auto">${_e(it.title)}</b><small dir="auto">${_e(it.sub || "")}</small><small>${_e(it.city || "")}${it.col === "found" ? " · بإفادة صاحب البلاغ" : ""}</small><div class="hc-a"><button class="hc-case" data-ccact="${_e(it.id)}">${_e(it.act || "افتح الحالة")}</button></div></div><div class="hc-r"><button data-cclike="${_e(it.id)}" class="${it.liked ? "on" : ""}" aria-pressed="${!!it.liked}" aria-label="إعجاب">${it.liked ? "♥" : "♡"} <i>${AR(it.likes || 0)}</i></button><button data-cccm="${_e(it.id)}" aria-label="تعليقات">💬 <i>${AR(it.cm || 0)}</i></button><button data-ccsave="${_e(it.id)}" class="${it.saved ? "on" : ""}" aria-label="حفظ">${it.saved ? "🔖" : "🏷"}</button><button data-ccshare="${_e(it.id)}" aria-label="مشاركة">📤</button></div></article>`; }
  function slideHtml(it, i) { if (it.kind === "case") return caseSlide(it, i); const c = it.clip, poster = c.p === "yt" ? `<img class="hc-ps" src="https://i.ytimg.com/vi/${_e(c.id)}/hqdefault.jpg" alt="" ${i < 2 ? "" : 'loading="lazy"'} onerror="this.remove()">` : (c.poster || (it.imgs && it.imgs[0])) ? `<img class="hc-ps" src="${_e(c.poster || it.imgs[0])}" alt="">` : "";
    return `<article class="hc-s" data-i="${i}" data-nid="${_e(it.id)}" data-slide="${_e(it.id)}"><div class="hc-f" data-frame>${poster}</div><div class="hc-st" data-st><span class="hc-sp"></span></div><div class="hc-tap" data-ctap hidden><button data-cplay aria-label="تشغيل">▶</button><small></small></div><div class="hc-i"><b dir="auto">${_e(it.title || "مقطع")}</b><button class="hc-by" data-ccr="${_e(it.by)}" dir="auto">@${_e(c.author || it.name || "")}</button><small>${_e(PLAT[c.p] || "")}${c.curated ? " · اختيار نجدة" : ""} · <a href="${_e(c.url || "#")}" target="_blank" rel="noopener">الأصل ↗</a></small><div class="hc-a">${actions(it)}</div></div>${railHtml(it)}</article>`; }
  function build() { sc.innerHTML = list.map(slideHtml).join("") || `<div class="hc-empty"><p>${tab === "fol" ? "تابع صنّاع المحتوى وتظهر مقاطعهم هنا." : "ما فيه كليبس بعد."}</p></div>`; slides.length = 0; sc.querySelectorAll(".hc-s").forEach(e => slides.push(e)); if (io) { io.disconnect(); slides.forEach(s => io.observe(s)); } }
  // ---- players ----
  function setState(i, s, msg) { const e = slide(i); if (!e) return; e.dataset.state = s; const t = e.querySelector("[data-ctap]"); if (t) { t.hidden = !(s === "tap" || s === "fail"); const sm = t.querySelector("small"); if (sm) sm.textContent = msg || (s === "fail" ? "تعذّر التشغيل" : ""); } }
  function ensure(i, play) { const it = itemAt(i), e = slide(i); if (!it || !e || it.clip.p === "case") return null; const warm = play === "warm"; if (warm) play = true; let m = mem[i]; const fr = e.querySelector("[data-frame]");
    if (m && m.el) { return m; } m = mem[i] = { t0: performance.now(), state: -9, played: false, el: null, pre: !play, warm: false, isWarm: warm }; const c = it.clip;
    if (c.p === "nv" && c.src) { const v = document.createElement("video"); v.src = c.src + "#t=0.05"; v.muted = warm || muted; v.loop = true; v.playsInline = true; v.preload = warm || play ? "auto" : "metadata"; v.setAttribute("playsinline", ""); v.className = "hc-v"; if (c.poster) v.poster = c.poster; fr.appendChild(v); m.el = v; m.native = true;
      v.addEventListener("playing", () => got(i, { state: 1 })); v.addEventListener("waiting", () => got(i, { state: 3 })); v.addEventListener("error", () => got(i, { err: 1 })); v.addEventListener("timeupdate", () => got(i, { time: v.currentTime, dur: v.duration })); }
    else { const f = document.createElement("iframe"); f.className = "hc-if"; f.setAttribute("allow", "autoplay; encrypted-media; fullscreen; picture-in-picture"); f.setAttribute("allowfullscreen", ""); f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = it.title || "مقطع"; f.src = url(it, play && canAuto(c), warm); fr.appendChild(f); m.el = f; wins.set(f, i); f.addEventListener("load", () => { try { if (c.p === "yt") f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: i, channel: "widget" }), "*"); } catch (e) {} m.loaded = true; if (cur === i) { setState(i, m.played ? "play" : "load"); if (m.pre) { send(i, "playVideo"); } } }); }
    return m; }
  function send(i, name, val) { const m = mem[i], it = itemAt(i); if (!m || !m.el) return; if (m.native) { try { if (name === "playVideo") m.el.play().catch(() => got(i, { state: -2 })); else if (name === "pauseVideo") m.el.pause(); else if (name === "mute") m.el.muted = true; else if (name === "unMute") m.el.muted = false; } catch (e) {} return; }
    try { m.el.contentWindow.postMessage(JSON.stringify(cmd(it.clip.p, name, val)), "*"); } catch (e) {} }
  function drop(i) { const m = mem[i]; if (!m) return; try { if (m.native) { m.el.pause(); m.el.removeAttribute("src"); m.el.load(); } else wins.delete(m.el); m.el.remove(); } catch (e) {} delete mem[i]; const e = slide(i); if (e) { e.dataset.state = ""; } }
  function got(i, r) { const m = mem[i], it = itemAt(i); if (!m || !it) return;
    if (r.err) { perf.note("err"); bad[it.id] = 1; setState(i, "fail", "المقطع غير متاح"); if (cur === i) { toast("المقطع غير متاح، ننتقل للتالي"); setTimeout(() => cur === i && go(i + 1), 1100); } return; }
    if (r.time != null && r.dur > 0 && !m.done && r.time / r.dur >= 0.9) { m.done = true; bump(sig, it, "done"); SAVE(); track("hub_clip_done", { p: it.clip.p }); }
    if (r.state == null) return; const was = m.state; m.state = r.state;
    if (r.state === 1) { if (!m.played) { m.played = true; if (cur === i) { const d = Math.round(performance.now() - (m.act || m.t0)); if (!m.first) { m.first = 1; perf.note(startT ? "ttff" : "s2p", d); startT = 0; } perf.note("auto", !m.tapped); } } clearTimeout(m.fail); if (cur !== i) { if (m.isWarm && !m.warm) { m.warm = true; m.warmAt = performance.now() - m.t0; send(i, "pauseVideo"); send(i, "seekTo", [0, true]); } else send(i, "pauseVideo"); setState(i, ""); } else { setState(i, "play"); m.shown = Date.now(); if (m.await) { perf.note("s2p", Math.round(performance.now() - m.await)); m.await = 0; } } }
    else if (r.state === 3) { if (m.played && cur === i && performance.now() - (m.act || 0) > 1500) { perf.note("buf"); } if (cur === i) setState(i, "buf"); }
    else if (r.state === -2) { setState(i, "tap", "اضغط للتشغيل"); }
    else if (r.state === 2 && cur === i && m.played && was === 1) { /* user paused inside provider UI: respect */ } }
  addEventListener("message", onMsg); function onMsg(ev) { if (dead) return; const f = ev.source; if (!f) return; for (const [el, i] of wins) if (el.contentWindow === f) { const r = parseMsg(ev.data); if (r) got(i, r); return; } }
  function activate(i, first) { if (i === cur || !itemAt(i)) return; const prev = cur, t = performance.now(); if (prev >= 0 && mem[prev]) { const pm = mem[prev], it = itemAt(prev), dw = pm.shown ? Date.now() - pm.shown : 0; send(prev, "pauseVideo"); if (it && !pm.done && dw < 2500) { bump(sig, it, "skip"); SAVE(); } }
    cur = i; perf.note("swipe"); if (onPos) onPos(itemAt(i).id, i); host.dataset.i = i; clearTimeout(settle);
    settle = setTimeout(() => { if (cur !== i || dead) return; const w = windowOf(i, list.length, 2).filter(k => k >= i - 1); Object.keys(mem).forEach(k => { if (!w.includes(+k)) drop(+k); });
      Object.keys(mem).forEach(k => { if (+k !== i) send(+k, "pauseVideo"); });
      const it = itemAt(i), ua = typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.hasBeenActive;
      if (it.clip.p === "case") { setState(i, "play"); warm(i); }
      else { const m = ensure(i, true); m.act = t; m.tapped = false;
        if (m.played) { m.await = performance.now(); perf.note("warm", !!m.warm); setState(i, "play"); send(i, "playVideo"); if (!muted && ua) send(i, "unMute"); m.shown = Date.now(); setTimeout(() => cur === i && m.await && send(i, "playVideo"), 700); }
        else { setState(i, "load"); perf.note("warm", false); if (m.pre) { send(i, "playVideo"); if (!muted && ua) send(i, "unMute"); setTimeout(() => cur === i && !m.played && send(i, "playVideo"), 900); } else if (m.native) send(i, "playVideo"); else if (!canAuto(it.clip)) setState(i, "tap", "اضغط تشغيل داخل المقطع");
          clearTimeout(m.fail); if (canAuto(it.clip)) m.fail = setTimeout(() => { if (cur === i && !m.played) { setState(i, "tap", "اضغط للتشغيل"); perf.note("auto", false); m.tapped = true; } }, 7000); }
        warm(i); }
      if (i >= list.length - 4 && more && !loadingMore) { loadingMore = true; Promise.resolve(more()).then(n => { if (n) refresh(true); }).finally(() => { loadingMore = false; }); }
      if (perf.swipes % 10 === 0) track("hub_clip_perf", perf.report()); }, first ? 0 : 140); }
  function warm(i) { const nx = itemAt(i + 1), pv = itemAt(i - 1); if (nx && nx.clip.p !== "ig" && nx.clip.p !== "case") ensure(i + 1, "warm"); const n2 = itemAt(i + 2); if (n2 && (n2.clip.p === "yt" || n2.clip.p === "tt")) ensure(i + 2, "warm"); if (pv && pv.clip.p === "yt") ensure(i - 1, false); }
  function go(i) { const e = slide(Math.max(0, Math.min(list.length - 1, i))); if (e) sc.scrollTo({ top: e.offsetTop, behavior: "smooth" }); }
  let io = null; if (typeof IntersectionObserver !== "undefined") io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio >= 0.6) { const i = +e.target.dataset.i; if (i !== cur) activate(i, false); } }), { root: sc, threshold: [0.6] });
  function setMute(v, say) { muted = v; put(MUTE_KEY, v ? 1 : 0); if (snd) { snd.textContent = v ? "🔇" : "🔊"; snd.setAttribute("aria-pressed", String(!v)); snd.setAttribute("aria-label", v ? "تشغيل الصوت" : "كتم الصوت"); } if (cur >= 0) send(cur, v ? "mute" : "unMute"); if (say) toast(v ? "الصوت مكتوم" : "الصوت شغّال"); }
  function refresh(keep) { const id = cur >= 0 && itemAt(cur) ? itemAt(cur).id : startId, nl = pick(getItems(), sig, { tab, creator, seen: { bad } }); const same = list.length && nl.slice(0, list.length).every((x, k) => x.id === list[k].id); if (keep && same) { const add = nl.slice(list.length); list = nl; add.forEach((it, k) => { sc.insertAdjacentHTML("beforeend", slideHtml(it, list.length - add.length + k)); const e = sc.lastElementChild; slides.push(e); if (io) io.observe(e); }); return; }
    Object.keys(mem).forEach(k => drop(+k)); list = nl; build(); const at = Math.max(0, list.findIndex(x => x.id === id)); cur = -1; if (list.length) { sc.scrollTop = slide(at).offsetTop; activate(at, true); } }
  // ---- input ----
  host.addEventListener("click", e => { const t = e.target; let x;
    if ((x = t.closest("[data-cplay]"))) { const i = +x.closest(".hc-s").dataset.i, m = mem[i] || ensure(i, true); m.tapped = true; if (m.native) send(i, "playVideo"); else if (itemAt(i).clip.p === "yt" || itemAt(i).clip.p === "tt") { send(i, "unMute"); send(i, "playVideo"); if (!muted) send(i, "unMute"); } setState(i, m.played ? "play" : "load"); m.fail = setTimeout(() => { if (cur === i && !m.played) setState(i, "fail", "المتصفح أو المزوّد منع التشغيل. افتح الأصل."); }, 5000); return; }
    if (t.closest("[data-csnd]")) { setMute(!muted, true); return; }
    if ((x = t.closest("[data-ctab]"))) { o.onTab && o.onTab(x.dataset.ctab); return; }
    if ((x = t.closest("[data-ccr]"))) { o.onCreator && o.onCreator(x.dataset.ccr); return; }
    if ((x = t.closest("[data-ccact],[data-cclike],[data-cccm],[data-ccsave],[data-ccshare]"))) { const k = x.hasAttribute("data-ccact") ? "act" : x.hasAttribute("data-cclike") ? "like" : x.hasAttribute("data-cccm") ? "cm" : x.hasAttribute("data-ccsave") ? "save" : "share", id = x.dataset.ccact || x.dataset.cclike || x.dataset.cccm || x.dataset.ccsave || x.dataset.ccshare, it = list.find(v => v.id === id); if (it && o.onCase) Promise.resolve(o.onCase(k, it)).then(() => { const e = slide(list.indexOf(it)); if (e) { const l = e.querySelector("[data-cclike]"), sv = e.querySelector("[data-ccsave]"), cm = e.querySelector("[data-cccm] i"); if (l) { l.classList.toggle("on", !!it.liked); l.innerHTML = `${it.liked ? "♥" : "♡"} <i>${AR(it.likes || 0)}</i>`; } if (sv) { sv.classList.toggle("on", !!it.saved); sv.textContent = it.saved ? "🔖" : "🏷"; } if (cm) cm.textContent = AR(it.cm || 0); } }); return; }
    if ((x = t.closest("[data-cvyt]"))) { const it = list.find(v => v.id === x.dataset.cvyt); if (it && o.onYoutube) o.onYoutube(it); return; }
    if ((x = t.closest("[data-cvfile]"))) { const it = list.find(v => v.id === x.dataset.cvfile); if (it && o.onShareFile) o.onShareFile(it); return; }
    if ((x = t.closest("[data-cno]"))) { const id = x.dataset.cno, i = list.findIndex(v => v.id === id), it = list[i]; if (!it) return; bump(sig, it, "ni"); SAVE(); o.onHide && o.onHide(id); track("hub_clip_ni", {}); const nx = list[i + 1] ? list[i + 1].id : null; toast("تمام، ما نعرض لك مثله كثير."); go(i + 1 < list.length ? i + 1 : i - 1); setTimeout(() => { if (!dead) refresh(false); }, 450); return; }
    if ((x = t.closest("[data-cfol]"))) { o.onFollow && o.onFollow(x.dataset.cfol, !x.classList.contains("on"), ok => { if (ok) host.querySelectorAll(`[data-cfol="${CSS.escape(x.dataset.cfol)}"]`).forEach(b => { b.classList.toggle("on"); b.textContent = b.classList.contains("on") ? "✓" : "＋"; }); }); return; }
    if ((x = t.closest("[data-nlike]"))) { const it = list.find(v => v.id === x.dataset.nlike); if (it) setTimeout(() => { bump(sig, it, it.liked ? "like" : "unlike"); SAVE(); }, 500); }
  });
  document.addEventListener("visibilitychange", onVis); function onVis() { if (dead || cur < 0) return; if (document.hidden) send(cur, "pauseVideo"); else if (mem[cur] && mem[cur].played) send(cur, "playVideo"); }
  host.addEventListener("keydown", e => { if (e.key === "ArrowDown") { go(cur + 1); e.preventDefault(); } else if (e.key === "ArrowUp") { go(cur - 1); e.preventDefault(); } });
  function destroy() { dead = true; clearTimeout(settle); removeEventListener("message", onMsg); document.removeEventListener("visibilitychange", onVis); Object.keys(mem).forEach(k => { const m = mem[k]; if (m && m.fail) clearTimeout(m.fail); drop(+k); }); if (io) io.disconnect(); SAVE(); }
  if (typeof document !== "undefined") for (const h of ["https://www.youtube-nocookie.com", "https://i.ytimg.com", "https://www.tiktok.com"]) if (!document.head.querySelector(`link[rel=preconnect][href="${h}"]`)) { const l = document.createElement("link"); l.rel = "preconnect"; l.href = h; document.head.appendChild(l); }
  setMute(muted, false); startT = 1; list = pick(getItems(), sig, { tab, creator, seen: { bad } });
  if (startId && !list.some(x => x.id === startId)) { const f = getItems().find(x => x.id === startId); if (f && f.clip) list.unshift(f); }
  build(); const at = Math.max(0, list.findIndex(x => x.id === startId)); if (list.length) { requestAnimationFrame(() => { sc.scrollTop = slide(at) ? slide(at).offsetTop : 0; activate(at, true); }); }
  return { destroy, go, refresh, perf, sig, get cur() { return cur; }, get list() { return list; } };
}
