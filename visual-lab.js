(() => {
  const grid = document.querySelector("#visual-grid");
  const caption = document.querySelector("#visual-caption");
  const position = document.querySelector("#visual-position");
  const play = document.querySelector("#visual-play");
  const pause = document.querySelector("#visual-pause");
  const prev = document.querySelector("#visual-prev");
  const next = document.querySelector("#visual-next");
  const speed = document.querySelector("#visual-speed");
  if (!grid || !caption) return;

  const kindLabels = { real: "تنفيذ حي", recorded: "تسجيل حي من CI", synthetic: "محاكاة اصطناعية", blocked: "لم يُنفّذ", failed: "فشل" };
  const journeyLabels = {
    home: "واجهة الموقع", list: "قائمة البلاغات", report_open: "بطاقة الإنقاذ",
    report_approx: "موقع تقريبي", report_pending: "بلاغ بانتظار التحقق",
    report_done: "حالة بعد الإنقاذ", composer: "المبلّغ", me: "حساب المبلّغ",
    act: "واجهة المتطوع", adopt: "رحلة التبنّي", adopt_open: "بطاقة التبنّي",
  };
  const liveLabels = {
    official: "Telegram الرسمي", partner: "Telegram الشريك",
    "dedicated-admin": "حساب الإدارة المخصص", "web-push-delivery": "تسليم Web Push",
    reporter: "المبلّغ", adopter: "المتبنّي", volunteer: "المتطوع",
    "hidden-case-roundtrip": "بطاقة البلاغ الاصطناعي",
  };
  let steps = [], current = 0, timer = null;
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const state = step => step.status === "blocked" ? "blocked" : step.status === "fail" ? "failed" : step.kind;
  function badge(step) {
    const type = state(step), b = el("span", kindLabels[type] || type);
    b.className = `pill ${type === "failed" ? "fail" : type === "blocked" || type === "synthetic" ? "warn" : "pass"}`;
    return b;
  }
  function chat(step) {
    const box = el("div", null, "chat");
    const lines = step.status === "blocked"
      ? ["🔒 لم تُنفّذ: أسرار الرحلة المعزولة غير مهيأة.", "لا يُسمح بتحويل الحجب إلى نجاح."]
      : step.status === "fail"
        ? ["⚠️ فشل التنفيذ؛ راجع trace المسجّل.", "هذه الحالة لا تعني نجاح الرحلة."]
        : ["👤 المبلّغ: بلاغ إنقاذ — الرياض", "🤖 نجدة: أرسل الدليل أو الموقع", "🧑‍🔧 المتطوع: استلمت المهمة ✅"];
    for (const [i, line] of lines.entries()) box.append(el("div", line, `bubble ${i % 2 ? "bot" : "user"}`));
    return box;
  }
  function card(step) {
    const box = el("div"), cardBox = el("div", null, "note");
    cardBox.append(el("strong", step.status === "blocked" ? "بطاقة غير منشأة" : "بطاقة إنقاذ — مشمش (تجربة)"));
    cardBox.append(el("div", step.status === "blocked" ? "لا توجد نتيجة حقيقية لعرضها." : "الحالة: قيد الإنقاذ · الرياض · دليل اصطناعي"));
    box.append(cardBox);
    return box;
  }
  function map(step) {
    const box = el("div"), mapBox = el("div", null, "map");
    mapBox.append(el("span", "📍", "pin"));
    box.append(mapBox, el("div", step.status === "blocked" ? "الخريطة الحية لم تُتحقق" : "الموقع: الرياض · دليل بصري", "visual-caption"));
    return box;
  }
  function render() {
    if (!steps.length) {
      position.textContent = "لا توجد أدلة قابلة للعرض";
      caption.textContent = "لم تُسجّل هذه الجولة أدلة بصرية؛ لا تُفهم كنجاح.";
      grid.replaceChildren();
      return;
    }
    current = Math.max(0, Math.min(current, steps.length - 1));
    const step = steps[current], type = state(step);
    position.textContent = `${current + 1}/${steps.length} · ${journeyLabels[step.id] || liveLabels[step.id] || step.id}`;
    caption.textContent = `${step.label} · ${kindLabels[type] || type}${step.ms !== undefined ? ` · ${step.ms} ms` : ""}`;
    grid.replaceChildren();
    const telegram = el("section", null, "visual-panel"), th = el("h3");
    th.append("Telegram / المحادثة ", badge(step)); telegram.append(th);
    const tb = el("div", null, "visual-body"); tb.append(chat(step), card(step)); telegram.append(tb);
    const website = el("section", null, "visual-panel"), wh = el("h3");
    wh.append("الموقع / البطاقة ", badge(step)); website.append(wh);
    const wb = el("div", null, "visual-body");
    if (step.shot) {
      const img = document.createElement("img");
      img.src = step.shot; img.alt = `لقطة ${step.label}`; wb.append(img);
      wb.append(el("div", "لقطة شاشة فعلية مسجّلة من التنفيذ — وليست محاكاة.", "visual-caption"));
    }
    // The map remains visible even when this step has a real screenshot.
    // A screenshot is evidence of the website state; this map is the
    // synchronized location state for the same timeline frame.
    wb.append(map(step));
    if (!step.shot) wb.append(el("div", "المشهد البصري اصطناعي؛ نتيجة الرحلة ليست تنفيذًا حيًا.", "visual-caption"));
    website.append(wb);
    const trace = el("section", null, "visual-panel"), xh = el("h3");
    xh.append("Trace / التتبع ", badge(step)); trace.append(xh);
    const xb = el("div", null, "visual-body");
    xb.append(el("div", `الخطوة: ${step.label}`), el("div", `المصدر: ${step.source || "report.json"}`));
    if (step.trace) {
      const link = el("a", "فتح trace الكامل");
      link.href = step.trace; xb.append(link);
    }
    trace.append(xb); grid.append(telegram, website, trace);
  }
  function stop() {
    if (timer) clearInterval(timer);
    timer = null; play.disabled = false; pause.disabled = true;
  }
  function advance() { current = (current + 1) % steps.length; render(); }
  play.onclick = () => { if (timer || !steps.length) return; play.disabled = true; pause.disabled = false; timer = setInterval(advance, Number(speed.value)); };
  pause.onclick = stop;
  next.onclick = () => { stop(); current = Math.min(current + 1, steps.length - 1); render(); };
  prev.onclick = () => { stop(); current = Math.max(current - 1, 0); render(); };
  speed.onchange = () => { if (timer) { stop(); play.click(); } };
  fetch("./report.json").then(r => r.json()).then(report => {
    const shotSteps = (report.shots || []).map(shot => {
      const id = shot.split("/").pop().replace(".png", "");
      return { id, label: journeyLabels[id] || id, kind: "recorded", status: "pass", shot, source: "CI screenshot", trace: `out/traces/visual-${id}.log` };
    });
    const existingLive = new Set((report.liveE2E || []).map(item => item.id));
    const missingCritical = ["official", "partner", "dedicated-admin", "web-push-delivery"]
      .filter(id => !existingLive.has(id)).map(id => ({
        id, label: liveLabels[id], kind: "blocked", status: "blocked",
        source: "critical journey not recorded", reason: "not-run",
      }));
    const liveSteps = (report.liveE2E || []).map(item => ({
      ...item, label: liveLabels[item.id] || item.id,
      kind: item.result === "pass" ? "real" : item.result === "fail" ? "failed" : "blocked",
      status: item.result, source: `${item.channel} liveE2E`, trace: `out/traces/live-${item.id}.log`,
    }));
    const synthetic = ["report_open", "report_done", "act", "adopt_open"].map(id => ({
      id, label: journeyLabels[id], kind: "synthetic", status: "pass", source: "browser synthetic fixture",
    }));
    steps = [...shotSteps, ...liveSteps, ...missingCritical, ...synthetic]; render();
  }).catch(() => { caption.textContent = "تعذّر تحميل report.json؛ لا توجد نتيجة جاهزية."; });
})();
