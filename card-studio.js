(() => {
  const root = document.querySelector("#card-studio-app");
  if (!root) return;

  const themes = {
    emerald: { label: "زمردي / ذهبي", ink: "#173b31", accent: "#d7a83e", soft: "#e8f4ed", deep: "#0e241d" },
    ivory: { label: "عاجي دافئ", ink: "#493a2d", accent: "#b87945", soft: "#fff6e8", deep: "#30251c" },
    mint: { label: "نعناعي ناعم", ink: "#165A46", accent: "#28765D", soft: "#D5E9DF", deep: "#165A46", sub: "#356B58" },
    forest: { label: "أخضر غابة داكن", ink: "#edf8ef", accent: "#88c57a", soft: "#173527", deep: "#0b2119" },
  };
  const types = {
    adoption: { label: "إعلان تبنّي", title: "مشمش يبحث عن بيت", lines: ["تبنّي مجاني", "العمر: ٣ شهور · مطعّم", "الرياض"] },
    rescue: { label: "بلاغ إنقاذ", title: "قطة تحتاج مساعدة", lines: ["قيد الإنقاذ", "قريب من حي النرجس", "الرياض"] },
    lost: { label: "قطة مفقودة", title: "مفقودة — لولو", lines: ["آخر مشاهدة اليوم", "حي النرجس · الرياض", "ساعدنا نلقاها"] },
  };
  const media = {
    none: { label: "بدون صورة" },
    single: { label: "صورة واحدة" },
    multiple: { label: "عدة صور" },
  };
  const privacyScenarios = [
    "إعلان ناقص / صورة أو معلومات مفقودة",
    "طلب موقع أو متابعة",
    "خطأ تحقق أو رفض إشراف",
    "إعلان مكرر",
    "إنقاذ · تبنّي · مفقود",
    "تعديل · حذف · إلغاء",
    "خلل تقني واسترجاع",
  ];
  const state = { theme: "mint", type: "adoption", media: "single", mode: "light", status: "المعاينة محاكاة اصطناعية — لم تُرسل إلى Telegram." };

  const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const photo = (theme, index = 0, composite = false) => {
    const t = themes[theme], hue = ["#d5a13a", "#e98f78", "#78b8a1"][index % 3];
    const label = composite ? "نجدة" : "صورة القط";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 480"><defs><linearGradient id="g" x1="0" x2="1"><stop stop-color="${t.soft}"/><stop offset="1" stop-color="${t.accent}"/></linearGradient></defs><rect width="720" height="480" fill="url(#g)"/><circle cx="${180 + index * 170}" cy="245" r="105" fill="${hue}" opacity=".82"/><circle cx="${150 + index * 170}" cy="220" r="16" fill="${t.deep}"/><circle cx="${215 + index * 170}" cy="220" r="16" fill="${t.deep}"/><path d="M155 270 Q185 295 215 270" fill="none" stroke="${t.deep}" stroke-width="10" stroke-linecap="round"/><text x="360" y="430" text-anchor="middle" fill="${t.ink}" font-family="Arial" font-size="28" font-weight="700">${label}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };
  const imageMarkup = (variant) => {
    if (state.media === "none") return `<div class="cs-no-photo"><span>🐈</span><small>بدون صورة</small></div>`;
    const count = state.media === "multiple" ? 3 : 1;
    return `<div class="cs-photos">${Array.from({ length: count }, (_, i) => `<img src="${photo(state.theme, i, variant === "composite")}" alt="معاينة صورة القط ${i + 1}">`).join("")}</div>`;
  };
  const buttons = type => {
    const rows = type === "adoption"
      ? [["🏠 تابع الإعلان"], ["🗑 احذف إعلاني", "🔗 افتح الإعلان"]]
      : type === "rescue"
        ? [["🛵 أقدر أساعد"], ["📍 أرسل موقعي", "✅ تم الإنقاذ"]]
        : [["🔗 شارك المفقودة"], ["✅ انلقت", "🗑 احذف الإعلان"]];
    return rows.map(row => `<div class="cs-btn-row">${row.map(text => `<button class="cs-tg-button" data-action="button">${esc(text)}</button>`).join("")}</div>`).join("");
  };
  const card = variant => {
    const t = themes[state.theme], d = types[state.type], dark = state.mode === "dark";
    const bg = dark ? "#17231f" : "#ffffff", ink = dark ? "#f1fff6" : t.ink, sub = dark ? "#a9c5b5" : (t.sub || "#65766e");
    return `<div class="cs-phone ${dark ? "is-dark" : ""}" style="--cs-accent:${t.accent};--cs-ink:${ink};--cs-sub:${sub};--cs-bg:${bg}">
      <div class="cs-tg-head"><span>‹</span><b>Telegram · ${variant === "original" ? "صورة أصلية" : "تركيب نجدة"}</b><span>⋮</span></div>
      <div class="cs-chat-bg"><div class="cs-date">اليوم</div><div class="cs-message"><div class="cs-sender">نجدة</div>
        ${variant === "composite" ? `<div class="cs-brand-strip">🐈 نجدة · ${esc(d.label)}</div>` : ""}
        ${imageMarkup(variant)}
        <h4>${esc(d.title)}</h4><p>${d.lines.map(esc).join(" · ")}</p>
        <div class="cs-native-buttons">${buttons(state.type)}</div><small class="cs-time">12:42 ✓✓</small>
      </div></div>
    </div>`;
  };
  const render = () => {
    const t = themes[state.theme], d = types[state.type];
    root.innerHTML = `<div class="cs-shell" style="--cs-accent:${t.accent};--cs-ink:${t.ink};--cs-soft:${t.soft};--cs-deep:${t.deep}">
      <div class="cs-controls">
        <label>الثيم<select data-key="theme">${Object.entries(themes).map(([key, x]) => `<option value="${key}" ${key === state.theme ? "selected" : ""}>${x.label}</option>`).join("")}</select></label>
        <label>نوع الإعلان<select data-key="type">${Object.entries(types).map(([key, x]) => `<option value="${key}" ${key === state.type ? "selected" : ""}>${x.label}</option>`).join("")}</select></label>
        <label>الوسائط<select data-key="media">${Object.entries(media).map(([key, x]) => `<option value="${key}" ${key === state.media ? "selected" : ""}>${x.label}</option>`).join("")}</select></label>
        <div class="cs-mode"><span>المظهر</span><button data-mode="light" class="${state.mode === "light" ? "active" : ""}">فاتح</button><button data-mode="dark" class="${state.mode === "dark" ? "active" : ""}">داكن</button></div>
      </div>
      <div class="cs-legend"><span class="cs-sim-badge">محاكاة بصرية</span><span>لا تمثل هذه الصور تسليم Telegram فعليًا.</span></div>
      <div class="cs-privacy"><b>مصفوفة الخصوصية — محاكاة QA</b><span>كل رد user-specific في قروب partner موجه للمرسل فقط عند تفعيل ephemeral، ولا يوجد fallback عام.</span><div>${privacyScenarios.map(item => `<span>✓ ${esc(item)}</span>`).join("")}</div></div>
      <div class="cs-compare"><section><h3>خفيف: الصورة الأصلية</h3>${card("original")}</section><section><h3>علامة نجدة: تركيب بصري</h3>${card("composite")}</section></div>
      <div class="cs-actions"><button data-action="view">👁 مشاهدة الإعلان</button><button data-action="share">↗ مشاركة</button><button data-action="delete">🗑 حذف الإعلان</button><button class="cs-live-send" data-action="telegram">🧪 اختبار البطاقة في Telegram staging</button></div>
      <p class="cs-status" role="status">${esc(state.status)}</p>
      <p class="cs-note">أزرار المعاينة تفاعلية فقط. زر Telegram يفتح مسار QA المعتمد؛ لا توجد أسرار أو رسائل عامة من هذه الصفحة.</p>
    </div>`;
  };
  const style = document.createElement("style");
  style.textContent = `.cs-shell{margin-top:10px;color:var(--cs-ink)}.cs-controls{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.cs-controls label{display:grid;gap:4px;color:var(--mut);font-size:12px}.cs-controls select{min-width:145px}.cs-mode{display:flex;gap:5px;align-items:center;color:var(--mut);font-size:12px}.cs-mode button.active{outline:2px solid var(--cs-accent)}.cs-legend{display:flex;gap:8px;align-items:center;margin:12px 0;color:var(--mut);font-size:12px}.cs-sim-badge{background:#443713;color:#ffd166;border:1px solid #806322;border-radius:99px;padding:2px 8px}.cs-privacy{display:grid;gap:5px;background:color-mix(in srgb,var(--cs-soft) 55%,transparent);border:1px solid var(--cs-accent);border-radius:10px;padding:9px;margin:10px 0;color:var(--cs-ink);font-size:11px}.cs-privacy>span{color:var(--mut)}.cs-privacy>div{display:flex;flex-wrap:wrap;gap:5px 12px;color:var(--cs-ink)}.cs-compare{display:grid;grid-template-columns:1fr 1fr;gap:14px}.cs-compare>section{min-width:0}.cs-compare h3{font-size:14px;color:var(--cs-ink);margin:6px 0}.cs-phone{max-width:315px;margin:auto;border:8px solid #202927;border-radius:27px;overflow:hidden;box-shadow:0 12px 30px #0004;background:var(--cs-bg);color:var(--cs-ink)}.cs-tg-head{height:38px;background:var(--cs-deep);color:#fff;display:flex;justify-content:space-between;align-items:center;padding:0 10px;font-size:11px}.cs-chat-bg{padding:10px 8px;background:linear-gradient(135deg,var(--cs-soft),var(--cs-bg));min-height:365px}.is-dark .cs-chat-bg{background:linear-gradient(135deg,#142b22,#19211f)}.cs-date{font-size:10px;text-align:center;color:var(--cs-sub);margin-bottom:8px}.cs-message{background:var(--cs-bg);border-radius:12px;padding:8px;box-shadow:0 2px 8px #0002}.cs-sender{font-size:10px;color:var(--cs-accent);font-weight:bold;margin-bottom:5px}.cs-brand-strip{background:var(--cs-deep);color:#fff;padding:5px 7px;border-radius:6px 6px 0 0;font-size:10px}.cs-photos{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}.cs-photos img{width:100%;aspect-ratio:1.45;object-fit:cover}.cs-photos img:first-child:last-child{grid-column:1/-1;aspect-ratio:1.5}.cs-no-photo{height:105px;background:var(--cs-soft);display:grid;place-content:center;text-align:center;color:var(--cs-accent);font-size:30px}.cs-no-photo small{font-size:10px;color:var(--cs-sub)}.cs-message h4{margin:7px 0 2px;font-size:14px;color:var(--cs-ink)}.cs-message p{margin:0 0 7px;color:var(--cs-sub);font-size:10px}.cs-native-buttons{display:grid;gap:3px}.cs-btn-row{display:flex;gap:3px}.cs-tg-button{flex:1;background:transparent;border:1px solid var(--cs-accent);color:var(--cs-ink);border-radius:5px;padding:4px 2px;font-size:9px}.cs-tg-button:hover{background:var(--cs-accent);color:#15251e}.cs-time{display:block;text-align:left;color:var(--cs-sub);font-size:8px;margin-top:4px}.cs-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:14px}.cs-actions button{font-size:12px}.cs-live-send{border-color:#e2b84b;background:#4b3b16}.cs-status{color:var(--cs-ink);min-height:24px;margin:10px 0 0}.cs-note{color:var(--mut);font-size:12px;margin:4px 0}.cs-deleted{opacity:.45;filter:grayscale(1)}@media(max-width:800px){.cs-compare{grid-template-columns:1fr}.cs-phone{max-width:360px}}`;
  document.head.append(style);
  root.addEventListener("change", event => { const key = event.target.dataset.key; if (key) { state[key] = event.target.value; state.status = "تم تبديل التصميم — هذه معاينة محاكاة."; render(); } });
  root.addEventListener("click", async event => {
    const mode = event.target.dataset.mode, action = event.target.dataset.action;
    if (mode) { state.mode = mode; state.status = `المعاينة الآن بوضع ${mode === "dark" ? "داكن" : "فاتح"}.`; render(); return; }
    if (!action) return;
    if (action === "view") state.status = `عرض ${types[state.type].label} — محاكاة فقط.`;
    if (action === "share") {
      const text = `${types[state.type].title} · ${types[state.type].label}`;
      try { if (navigator.share) await navigator.share({ title: "نجدة", text }); else await navigator.clipboard?.writeText(text); state.status = "تم تجهيز المشاركة — محاكاة فقط."; } catch { state.status = "أُلغيت المشاركة."; }
    }
    if (action === "delete") { state.status = "حذف معاينة الإعلان فقط — لا يلمس أي بيانات حقيقية."; document.querySelectorAll(".cs-phone").forEach(x => x.classList.add("cs-deleted")); }
    if (action === "button") state.status = "تم الضغط على زر Telegram أصلي في المعاينة — لا يوجد إرسال فعلي.";
    if (action === "telegram") {
      const payload = JSON.stringify({ theme: state.theme, type: state.type, media: state.media, mode: state.mode });
      try { await navigator.clipboard?.writeText(payload); } catch {}
      window.open("https://github.com/Ahmed99ab/najda/actions/workflows/lab.yml", "_blank", "noopener");
      state.status = "فُتح مسار QA المعتمد لـstaging. استخدم مدخلات الاختبار هناك؛ لم تُرسل الصفحة رسالة مباشرة.";
    }
    const status = root.querySelector(".cs-status"); if (status) status.textContent = state.status;
  });
  render();
})();
