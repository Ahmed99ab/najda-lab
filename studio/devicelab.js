// Najda App Studio · Device Lab: side-by-side review of real-device runs (Android vs iPhone).
// Isolation: no network. The Mac runs `devctl compare <journey>` against the owner's phones; the Studio only imports
// the resulting *.najda-device.json bundle (kind "najda-device-compare", images inline as data: URLs) and keeps it in memory.
(() => {
  const NS = window.NajdaStudio;
  const esc = (s) => NS.esc(s == null ? "" : String(s));
  const lab = { sides: [], a: null, b: null, err: null }; let seq = 0;
  const IMG = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;
  // lower is better for timings/sizes/jank; higher is better for fps.
  const METRICS = [["lcp", "LCP ms"], ["fcp", "FCP ms"], ["ttfb", "TTFB ms"], ["load", "تحميل ms"], ["cls", "CLS"], ["transferKB", "حجم KB"], ["requests", "طلبات"], ["domNodes", "عناصر DOM"], ["jsHeapMB", "ذاكرة JS MB"],
    ["coldStartMs", "تشغيل بارد ms"], ["warmStartMs", "تشغيل دافئ ms"], ["launchWallMs", "زمن الفتح ms"], ["jankyPct", "تقطيع %"], ["p90FrameMs", "إطار p90 ms"], ["memMB", "ذاكرة MB"], ["pssMB", "ذاكرة PSS MB"], ["cpuPct", "معالج %"], ["fps", "FPS"], ["apkMB", "حجم التطبيق MB"]];
  const HIGHER_BETTER = new Set(["fps"]);
  const icon = (p) => (p === "ios" ? "" : p === "android" ? "🤖" : "📱");

  function validate(b) {
    if (!b || b.kind !== "najda-device-compare" || !Array.isArray(b.sides)) throw new Error("مو ملف مختبر أجهزة (najda-device-compare)");
    return b.sides.slice(0, 8).map((s, k) => ({
      ...s, _id: `${b.createdAt || ""}#${k}#${++seq}`, _bundle: String(b.name || "").slice(0, 60), _at: b.createdAt || s.startedAt,
      steps: (Array.isArray(s.steps) ? s.steps : []).slice(0, 80).map((st) => ({ ...st, shots: (Array.isArray(st.shots) ? st.shots : []).filter((u) => typeof u === "string" && IMG.test(u)).slice(0, 3) })),
      findings: (Array.isArray(s.findings) ? s.findings : []).slice(0, 60), metrics: s.metrics && typeof s.metrics === "object" ? s.metrics : {},
    }));
  }
  function label(s) { const d = s.device || {}; return `${icon(s.platform)} ${d.brand || ""} ${d.model || d.name || s.platform || "?"} · ${d.os || ""} · ${s._bundle}`; }
  function autoPick() {
    const find = (p) => lab.sides.find((s) => s.platform === p && s.status !== "blocked") || lab.sides.find((s) => s.platform === p);
    lab.a = (find("android") || lab.sides[0])?._id || null;
    lab.b = (find("ios") || lab.sides.find((s) => s._id !== lab.a))?._id || null;
  }
  const side = (id) => lab.sides.find((s) => s._id === id) || null;

  function header(s) {
    if (!s) return `<div class="dl-card"><p class="hint">اختر جهاز</p></div>`;
    const d = s.device || {}, sum = s.summary || {};
    const badge = s.status === "pass" ? "✅ نجح" : s.status === "blocked" ? "⛔ موقوف" : "⚠️ فيه أخطاء";
    return `<div class="dl-card"><b>${icon(s.platform)} ${esc(d.brand)} ${esc(d.model || d.name || s.platform)}</b><small>${esc(d.os)} · ${esc(d.transport || "")} · ${esc(new Date(s._at || Date.now()).toLocaleString("ar"))}</small>
      <div class="dl-badge ${esc(s.status)}">${badge}</div>${s.blocker ? `<p class="hint">يحتاج منك: ${esc(s.blocker)}</p>` : ""}
      <small>خطوات ${esc(sum.passed ?? 0)}/${esc(sum.steps ?? 0)} · ملاحظات: 🔴 ${esc(sum.high ?? 0)} · 🟠 ${esc(sum.medium ?? 0)} · ⚪ ${esc(sum.low ?? 0)}</small>
      ${(s.notes || []).map((n) => `<small class="dl-note">${esc(n)}</small>`).join("")}</div>`;
  }
  function stepsTable(A, B) {
    const n = Math.max(A?.steps.length || 0, B?.steps.length || 0); if (!n) return "";
    const cell = (st) => !st ? "<td>–</td>" : `<td title="${esc(st.error || st.skipped || "")}">${st.skipped ? "⏭️" : st.ok ? "✅" : "❌"} <small>${esc(st.ms ?? "")}ms</small></td>`;
    let rows = "";
    for (let i = 0; i < n; i++) { const a = A?.steps[i], b = B?.steps[i]; rows += `<tr><td>${esc((a || b).name)}</td>${cell(a)}${cell(b)}</tr>`; }
    return `<h5>الوظائف (نفس الرحلة على الجهازين)</h5><table class="dl-t"><tr><th>الخطوة</th><th>A</th><th>B</th></tr>${rows}</table>`;
  }
  function metricsTable(A, B) {
    const keys = [...new Set([...Object.keys(A?.metrics || {}), ...Object.keys(B?.metrics || {})])];
    let rows = "";
    for (const k of keys) for (const [m, name] of METRICS) {
      const x = A?.metrics?.[k]?.[m], y = B?.metrics?.[k]?.[m];
      if (typeof x !== "number" && typeof y !== "number") continue;
      let wa = "", wb = "";
      if (typeof x === "number" && typeof y === "number" && x !== y) { const aBetter = HIGHER_BETTER.has(m) ? x > y : x < y; (aBetter ? (wa = "win") : (wb = "win")); }
      rows += `<tr><td>${esc(k)} · ${esc(name)}</td><td class="${wa}">${esc(x ?? "–")}</td><td class="${wb}">${esc(y ?? "–")}</td></tr>`;
    }
    return rows ? `<h5>الأداء والتخطيط (الأخضر أفضل)</h5><table class="dl-t"><tr><th>المقياس</th><th>A</th><th>B</th></tr>${rows}</table>` : "";
  }
  function findings(A, B) {
    const list = (s) => !s ? "" : (s.findings || []).slice(0, 10).map((f) => `<li><b class="sev-${esc(f.severity)}">${esc(f.severity)}</b> ${esc(f.rule)}${f.count > 1 ? ` ×${esc(f.count)}` : ""}: ${esc(String(f.msg || "").slice(0, 140))}</li>`).join("") || "<li>ما فيه ملاحظات 👌</li>";
    return `<h5>تجربة المستخدم والوصول</h5><div class="dl-2"><ul class="diff">${list(A)}</ul><ul class="diff">${list(B)}</ul></div>`;
  }
  function screens(A, B) {
    const n = Math.max(A?.steps.length || 0, B?.steps.length || 0); let out = "";
    for (let i = 0; i < n; i++) {
      const a = A?.steps[i], b = B?.steps[i];
      if (!a?.shots?.length && !b?.shots?.length) continue;
      const im = (st) => st?.shots?.length ? st.shots.map((u) => `<img src="${u}" alt="${esc(st.name)}" loading="lazy">`).join("") : `<span class="hint">–</span>`;
      out += `<div class="dl-shot"><small>${esc((a || b).name)}</small><div class="dl-2"><div>${im(a)}</div><div>${im(b)}</div></div></div>`;
    }
    return out ? `<h5>الشاشات جنب بعض</h5>${out}` : "";
  }
  function caps(A, B) {
    const keys = [...new Set([...Object.keys(A?.caps || {}), ...Object.keys(B?.caps || {})])]; if (!keys.length) return "";
    const c = (s, k) => { const f = s?.caps?.[k]; return f ? `<td title="${esc(f.ok ? f.backend : f.note)}">${f.ok ? "✓" : "✗"}</td>` : "<td>–</td>"; };
    return `<details><summary>القدرات والأدوات المستخدمة</summary><table class="dl-t">${keys.map((k) => `<tr><td>${esc(k)}</td>${c(A, k)}${c(B, k)}</tr>`).join("")}</table><p class="hint">مرّر على ✓/✗ تشوف الأداة أو السبب.</p></details>`;
  }

  NS.deviceLab = {
    html() {
      const opts = (sel) => lab.sides.map((s) => `<option value="${esc(s._id)}" ${s._id === sel ? "selected" : ""}>${esc(label(s))}</option>`).join("");
      const A = side(lab.a), B = side(lab.b);
      return `<h5>🧪 مختبر الأجهزة الحقيقية: أندرويد و آيفون</h5>
        <p class="hint">الاستوديو معزول بدون شبكة، فما يكلّم الجوالات مباشرة. وصّل الجوالات بالماك، شغّل التجربة، وبعدها استورد الملف هنا:</p>
        <p class="urlbox" dir="ltr">devctl compare ux-compare</p>
        <p class="hint">أو: <span dir="ltr">devctl compare studio-sandbox</span> · قارن منافس: <span dir="ltr">devctl bench &lt;app&gt; --ios</span> ثم <span dir="ltr">devctl export</span></p>
        <label class="btn pri file">📥 استيراد نتائج الأجهزة<input type="file" accept=".json,application/json" multiple data-pact="dlimport" hidden></label>
        ${lab.err ? `<p class="hint">⚠️ ${esc(lab.err)}</p>` : ""}
        ${lab.sides.length ? `<div class="dl-2 dl-pick"><label>A<select data-pact="dlside" data-v="a">${opts(lab.a)}</select></label><label>B<select data-pact="dlside" data-v="b">${opts(lab.b)}</select></label></div>
          <div class="dl-2">${header(A)}${header(B)}</div>${stepsTable(A, B)}${metricsTable(A, B)}${findings(A, B)}${screens(A, B)}${caps(A, B)}
          <p><button class="btn ghost sm" data-pact="dlswap">⇄ بدّل A و B</button> <button class="btn ghost sm" data-pact="dlclear">مسح من الذاكرة</button></p>
          <p class="hint">النتائج تبقى في هالصفحة بس (ما تنحفظ). حدّثت الصفحة؟ استوردها مرة ثانية.</p>` : ""}`;
    },
    // Returns a Promise when the panel must re-render after async work (file reads).
    act(a, t) {
      if (a === "dlimport") {
        const files = [...(t.files || [])].slice(0, 6); if (!files.length) return null;
        return Promise.all(files.map((f) => f.text().then((txt) => validate(JSON.parse(txt))).catch((e) => { lab.err = `${f.name}: ${e.message}`; return []; })))
          .then((all) => { const add = all.flat(); if (add.length) { lab.err = null; lab.sides = [...add, ...lab.sides].slice(0, 16); autoPick(); } });
      }
      if (a === "dlside") lab[t.dataset.v] = t.value;
      if (a === "dlswap") [lab.a, lab.b] = [lab.b, lab.a];
      if (a === "dlclear") { lab.sides = []; lab.a = lab.b = null; lab.err = null; }
      return true;
    },
    _validate: validate,
    _load(b) { lab.sides = validate(b); autoPick(); },
  };
})();
