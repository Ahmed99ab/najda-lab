// Najda App Studio: free design assistant.
// Understands short Gulf-Arabic design commands and applies them live. Runs fully in the browser:
// no AI service, no network, no cost. Anything it can't do is saved as a design request for the developer.
(() => {
  const NS = (window.NajdaStudio = window.NajdaStudio || {});

  const norm = t => String(t || "").toLowerCase()
    .replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g, " ").trim();
  const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const has = (t, words) => words.some(w => new RegExp(`(^|[\\s،,.؟?!])(و|ب|ل|ال|وال|بال|لل)?${rx(norm(w))}`).test(t));

  const FEAT = {
    stories: ["قصص", "القصص", "ستوري", "استوري", "الستوري", "stories", "story"],
    clips: ["مقاطع", "المقاطع", "ريلز", "فيديو", "فيديوهات", "الفيديوهات", "clips", "reels"],
    autoplay: ["تشغيل تلقائي", "التشغيل التلقائي", "يشتغل لحاله", "autoplay"],
    communities: ["مجتمعات", "المجتمعات", "مجتمع", "كوميونتي", "communities"],
    marketplace: ["سوق", "السوق", "متجر", "المتجر", "ماركت", "المنتجات", "marketplace", "market"],
    doubleTapLike: ["ضغطتين", "دبل تاب", "ضغطه مزدوجه", "double tap"],
    reactions: ["تفاعلات", "ريأكشن", "رياكشن", "reactions", "ايموجيات"],
    urgencyBanner: ["شريط عاجل", "الشريط العاجل", "شريط الانقاذ", "البانر", "عاجل"],
    nearbyFirst: ["الانقاذ اول", "القريب اول", "الاولويه", "ترتيب الانقاذ"],
    suggestions: ["اقتراحات", "الاقتراحات", "اقتراحات المتابعه"],
    fundraise: ["صندوق", "التبرع", "تبرعات", "التبرعات", "صندوق الحاله"],
    tips: ["دعم صناع", "الهدايا", "هدايا", "هديه", "tips"],
    charityCut: ["نسبه للانقاذ", "نسبه الانقاذ", "١٠٪", "10%"],
    smartMatch: ["مطابقه", "المطابقه", "المطابقه الذكيه"],
    quickReplies: ["ردود سريعه", "الردود السريعه", "ردود جاهزه"],
    viewCounts: ["مشاهدات", "المشاهدات", "عدد المشاهدات"],
    compactCards: ["مضغوط", "مضغوطه", "بطاقات صغيره", "مصغر", "compact"],
    liveSim: ["محاكاه حيه", "المحاكاه الحيه", "تنبيهات تلقائيه", "النشاط التلقائي"],
  };
  const HIDE = {
    mail: ["الرسائل", "رسائل", "البريد", "المسجات", "الدردشه"],
    bell: ["الجرس", "التنبيهات", "الاشعارات", "اشعارات"],
    cart: ["السله", "سله", "عربه التسوق"],
    create: ["زر النشر", "زر الاضافه", "زر +", "زر الزائد"],
    captions: ["الوصف", "النص تحت الصور", "الكابشن"],
    cta: ["الازرار تحت المنشور", "ازرار الاجراء", "بطاقات الاجراء"],
  };
  const COLORS = { "احمر": "#d9483b", "ازرق": "#2a7bd8", "كحلي": "#1f3a6b", "اخضر": "#28765d", "زيتي": "#5b6b2e", "ذهبي": "#c9962e", "اصفر": "#e0b000", "بنفسجي": "#7a4fd0", "موف": "#8e5cc7", "وردي": "#e0607e", "زهري": "#e0607e", "برتقالي": "#e8863c", "اسود": "#1c1c1c", "تركوازي": "#149c9c", "فيروزي": "#149c9c", "بني": "#8a5a3b", "رمادي": "#6b737c" };
  const GO = { market: ["السوق", "المتجر"], rescueHub: ["الانقاذ", "البلاغات", "الخريطه"], adoptHub: ["التبني"], lostHub: ["المفقودات", "المفقود"], notifications: ["التنبيهات", "الاشعارات"], inbox: ["الرسائل"], cart: ["السله"] };
  const TABS = { home: ["الرئيسيه", "الهوم", "الفيد"], explore: ["الاستكشاف", "استكشف", "اكسبلور"], clips: ["المقاطع", "الريلز"], create: ["النشر", "صفحه النشر"], profile: ["البروفايل", "حسابي", "الملف"] };

  const V = {
    remove: ["احذف", "حذف", "شيل", "امسح", "اخف", "اخفي", "طف", "طفي", "وقف", "الغ", "بدون", "سكر", "ما ابي", "مابي", "لا تعرض", "لاتعرض", "نزل"],
    add: ["اضف", "ضيف", "حط", "شغل", "فعل", "اظهر", "رجع", "ابي", "اعرض", "خل", "خلي", "زود"],
    explain: ["اشرح", "وش", "ايش", "شنو", "ليش", "وش فايده", "فهمني", "عرفني", "شلون"],
    go: ["وريني", "ورني", "افتح", "ودني", "روح", "خذني", "اعرض لي", "ابي اشوف"],
  };

  let history = [];
  const S = () => NS.studio;
  const cfgOf = side => S().store.configs[side];

  function sides(t, fallback) {
    if (has(t, ["الاثنين", "الثنتين", "كلهم", "النسختين", "a و b", "a وb"])) return ["A", "B"];
    if (/(^|\s)(b|بي)(\s|$)|نسخه ب(\s|$)|في ب(\s|$)|التصميم ب(\s|$)/.test(t)) return ["B"];
    if (/(^|\s)(a|اي|ايه)(\s|$)|نسخه ا(\s|$)/.test(t)) return ["A"];
    return [fallback];
  }
  const label = side => (S().store.ui.compare ? ` في ${side}` : "");
  const featName = k => (S().FEATURES.find(f => f[0] === k) || [k, k])[1];

  function snapshotCfg() { history.push(JSON.stringify(S().store.configs)); if (history.length > 40) history.shift(); }
  function applied() { const st = S(); st.store.save(); st.store.apps.forEach(a => a.render(true)); st.syncBar(); }

  // Returns {text, changed}
  function run(raw, side0) {
    const st = S(), store = st.store, t = norm(raw);
    if (!t) return { text: "اكتب وش تبي تغيّر 🙂" };
    const out = []; let changed = false;
    const ss = sides(t, side0);

    if (has(t, ["تراجع", "رجع زي ما كان", "رجعه زي ما كان", "undo", "الغ اخر"])) {
      const prev = history.pop(); if (!prev) return { text: "ما فيه شي أتراجع عنه." };
      store.configs = JSON.parse(prev); applied(); return { text: "رجّعت آخر تعديل ↩️", changed: true };
    }
    if (has(t, ["مساعده", "وش تقدر", "شتقدر", "help", "الاوامر"]) || t === "?" || t === "؟") return { text: HELP };
    if (has(t, ["الفرق بين", "وش الفرق", "قارن"])) {
      const d = st.FEATURES.filter(([k]) => cfgOf("A").toggles[k] !== cfgOf("B").toggles[k]).map(([k, l]) => `• ${l}: A ${cfgOf("A").toggles[k] ? "✅" : "—"} / B ${cfgOf("B").toggles[k] ? "✅" : "—"}`);
      if (has(t, ["قارن", "جنب بعض"]) && !store.ui.compare && !store.ui.full) { store.ui.compare = true; store.save(); st.mount(); }
      return { text: `A: ${st.VARIANTS[cfgOf("A").variant]}\nB: ${st.VARIANTS[cfgOf("B").variant]}\n${d.length ? d.join("\n") : "نفس الميزات، الفرق بالتصميم بس."}` };
    }
    if (has(t, ["صفر", "الافتراضي", "من جديد", "ريست"]) && has(t, ["التصميم", "الاعدادات", "الافتراضي", "ريست", "كل شي"])) {
      snapshotCfg(); const def = st.defaultConfigs(); ss.forEach(s => (store.configs[s] = def[s])); applied();
      return { text: `رجّعت${label(ss.join(" و "))} للإعدادات الأصلية ✅ (تقدر تقول «تراجع»)`, changed: true };
    }
    if (has(t, ["احفظ"])) {
      const name = raw.replace(/.*?(باسم|اسمها|بعنوان)\s*/, "").trim() || `نسخة المساعد ${new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}`;
      st.saveSnaps([st.snapshot(name.slice(0, 60)), ...st.loadSnaps()].slice(0, 40));
      return { text: `حفظت النسخة «${name.slice(0, 60)}» 💾 تلقاها في «نسخ».` };
    }

    // Explain a feature
    const featHits = Object.keys(FEAT).filter(k => has(t, FEAT[k]));
    if (has(t, V.explain) && !has(t, V.remove) && featHits.length) {
      return { text: featHits.map(k => { const f = st.FEATURES.find(x => x[0] === k); return `«${f[1]}»: ${f[2]}. حالياً: A ${cfgOf("A").toggles[k] ? "شغالة" : "طافية"}، B ${cfgOf("B").toggles[k] ? "شغالة" : "طافية"}.`; }).join("\n") };
    }

    // Navigation
    if (has(t, V.go)) {
      const app = store.apps.find(a => a.side === ss[0]) || store.apps[0];
      for (const [tab, words] of Object.entries(TABS)) if (has(t, words)) { app.setTab(tab); return { text: `فتحت ${words[0]} 👀` }; }
      for (const [to, words] of Object.entries(GO)) if (has(t, words)) { app.go(to); return { text: `فتحت ${words[0]} 👀` }; }
      if (has(t, ["قصه", "القصص", "ستوري"])) { app.setTab("home"); app.overlay = { type: "story", i: 0, f: 0 }; app.render(true); return { text: "فتحت أول قصة 👀" }; }
    }

    // Design variant
    const variant = has(t, ["داكن", "ليلي", "غامق", "دارك", "dark", "ليل", "الليل"]) ? "night" : has(t, ["فاتح", "نهاري", "رمل", "لايت", "light", "ابيض"]) && !has(t, ["الخط"]) ? "sand" : has(t, ["نخله", "بطاقات عريضه", "عريض", "palm"]) ? "palm" : null;
    if (variant && !Object.keys(COLORS).some(c => has(t, ["لون " + c, "اللون " + c]))) {
      snapshotCfg(); ss.forEach(s => (cfgOf(s).variant = variant)); changed = true;
      out.push(`غيّرت التصميم${label(ss.join(" و "))} إلى «${st.VARIANTS[variant]}» 🎨`);
    }

    // Colors
    const color = Object.keys(COLORS).find(c => has(t, [c]));
    if (color && has(t, ["لون", "اللون", "الالوان", "خله", "خلي", "غير", "سو"])) {
      snapshotCfg();
      const second = has(t, ["الثاني", "الثانوي", "الذهبي", "التمييز", "الشارات"]);
      ss.forEach(s => { const c = (cfgOf(s).custom ||= {}); c[second ? "acc2" : "acc"] = COLORS[color]; });
      changed = true; out.push(`صار اللون ${second ? "الثانوي" : "الأساسي"}${label(ss.join(" و "))} ${color} ✅`);
    }

    // Font size
    if (has(t, ["الخط", "الكتابه", "النص", "الحروف", "خط"]) && has(t, ["كبر", "اكبر", "كبير", "صغر", "اصغر", "صغير", "عادي", "طبيعي"])) {
      snapshotCfg();
      ss.forEach(s => { const c = (cfgOf(s).custom ||= {}); const cur = c.font || 1; c.font = has(t, ["عادي", "طبيعي"]) ? 1 : has(t, ["كبر", "اكبر", "كبير"]) ? Math.min(1.4, +(cur + 0.1).toFixed(2)) : Math.max(0.8, +(cur - 0.1).toFixed(2)); });
      changed = true; out.push(`حجم الخط الحين ${Math.round((cfgOf(ss[0]).custom.font || 1) * 100)}٪ 🔠`);
    }

    // Corners / spacing
    if (has(t, ["زوايا", "الزوايا", "الحواف", "حواف", "دائري", "مدور", "حاد"])) {
      snapshotCfg(); const round = !has(t, ["حاد", "مربع", "بدون"]);
      ss.forEach(s => { const c = (cfgOf(s).custom ||= {}); c.radius = round ? 20 : 0; c.gap = round ? 10 : 0; });
      changed = true; out.push(round ? "صارت البطاقات بزوايا دائرية ومسافات بينها ⬜" : "رجعت البطاقات بزوايا حادة بدون مسافات ⬛");
    }
    if (has(t, ["شريط التنقل", "التبويبات", "القائمه تحت", "البار تحت", "الناف"]) && has(t, ["عائم", "طاير", "فوق", "دائري", "عادي", "ثابت"])) {
      snapshotCfg(); const fl = !has(t, ["عادي", "ثابت"]);
      ss.forEach(s => ((cfgOf(s).custom ||= {}).floatNav = fl)); changed = true; out.push(fl ? "صار شريط التنقل عائم 🛟" : "رجع شريط التنقل ثابت تحت");
    }

    // Rename app
    const rn = raw.match(/(?:سم|سمي|سمّ|غير اسم التطبيق|اسم التطبيق|غيّر اسم التطبيق)\s*(?:الى|إلى|ل|يكون)?\s*[«"']?([^«»"'\n]{1,18})[»"']?\s*$/);
    if (rn && has(t, ["اسم", "سم", "سمي"])) {
      snapshotCfg(); ss.forEach(s => ((cfgOf(s).custom ||= {}).appName = rn[1].trim())); changed = true; out.push(`صار اسم التطبيق «${rn[1].trim()}» ✍️`);
    }

    // Toggle features / hide header items
    const remove = has(t, V.remove), add = !remove && has(t, V.add);
    if ((remove || add) && !variant && !color) {
      const hideHits = Object.keys(HIDE).filter(k => has(t, HIDE[k]) && (k !== "bell" || !featHits.length) && (k !== "cart" || !featHits.includes("marketplace")));
      const feats = featHits.filter(k => !(k === "liveSim" && hideHits.includes("bell")));
      if (feats.length || hideHits.length) {
        snapshotCfg();
        ss.forEach(s => {
          const c = cfgOf(s);
          feats.forEach(k => (c.toggles[k] = remove ? 0 : 1));
          hideHits.forEach(k => ((c.custom ||= {}).hide ||= {})[k] = remove ? 1 : 0);
        });
        changed = true;
        const names = [...feats.map(featName), ...hideHits.map(k => HIDE[k][0])].join("، ");
        out.push(`${remove ? "شلت" : "رجّعت"} ${names}${label(ss.join(" و "))} ${remove ? "🗑" : "✅"}`);
      }
    }

    // Simulation events
    if (!changed) {
      const ev = has(t, ["بلاغ", "حاله انقاذ"]) ? "rescue" : has(t, ["طلب شراء", "طلب جديد", "اوردر"]) ? "order" : has(t, ["متابع"]) ? "follower" : has(t, ["ينتشر", "فايرل", "viral"]) ? "viral" : has(t, ["تعليقات", "تعليق"]) ? "comment" : null;
      if (ev && has(t, ["سو", "اضف", "جرب", "حاكي", "ابي", "خل"])) { st.simEvent(ev, true); return { text: "سويتها بالمحاكاة 🎭 شوف التطبيق" }; }
    }

    if (changed) { applied(); return { text: out.join("\n") + "\n\nتبي ترجع؟ قل «تراجع».", changed: true }; }

    // Not understood → save as a design request for the developer
    (store.state.requests ||= []).push({ text: String(raw).slice(0, 300), side: ss[0], at: Date.now() });
    store.save();
    return { text: "هذي ما أقدر أطبقها مباشرة هنا، بس سجّلتها كـ «طلب تصميم» 📝\nتلقاها في ✅ الاعتماد وتطلع مع تقرير الاعتماد للمطوّر.\n\nجرّب مثلاً: «احذف القصص»، «خله داكن»، «غيّر اللون أزرق»." };
  }

  const HELP = `أقدر أسوي لك هذي مباشرة (وتشوفها بالتطبيق فوراً):
• تشيل أو ترجع ميزة: «احذف القصص»، «رجّع السوق»، «شغّل التفاعلات»
• تخفي أزرار: «شيل الرسائل»، «اخفِ السلة»
• التصميم: «خله داكن»، «فاتح»، «نخلة»
• الألوان: «غيّر اللون أزرق»، «اللون الثانوي وردي»
• الخط والشكل: «كبّر الخط»، «زوايا دائرية»، «شريط التنقل عائم»
• الاسم: «سمّ التطبيق نجدة بلس»
• التنقل: «وريني السوق»، «افتح التبني»
• الشرح: «اشرح المطابقة»، «وش الفرق بين A و B»
• النسخ: «احفظ باسم تجربة ١»، «تراجع»، «رجّع الافتراضي»
• للنسخة B بس: أضف «في B» مثل «احذف القصص في B»
وأي طلب ثاني أسجّله لك كطلب تصميم للمطوّر.`;

  const SUGG = ["احذف القصص", "خله داكن", "غيّر اللون أزرق", "كبّر الخط", "زوايا دائرية", "وريني السوق", "شغّل التفاعلات", "وش الفرق بين A و B", "تراجع", "وش تقدر تسوي؟"];
  let chatSide = "A";
  const esc = s => NS.esc(s);

  function panel() {
    const st = S(), log = (st.store.state.chat ||= []);
    if (!log.length) log.push({ who: "bot", text: "هلا 👋 أنا مساعد التصميم. قل لي وش تبي تشيل أو تعدّل أو تضيف، وأطبّقه على التطبيق قدامك.\nمجاني ويشتغل داخل جهازك بس.\nاكتب «وش تقدر تسوي؟» للأمثلة." });
    return `${st.store.ui.compare ? `<div class="chatside">أعدّل على: <button data-chat-side="A" class="${chatSide === "A" ? "on" : ""}">A</button><button data-chat-side="B" class="${chatSide === "B" ? "on" : ""}">B</button><button data-chat-side="AB" class="${chatSide === "AB" ? "on" : ""}">الاثنين</button></div>` : ""}
      <div class="chatlog" id="chatlog">${log.map(m => `<div class="cm cm-${m.who}">${esc(m.text)}</div>`).join("")}</div>
      <div class="chatsugg">${SUGG.map(s => `<button data-chat-say="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      <form class="chatform" id="chatform" autocomplete="off"><input id="chatin" placeholder="مثلاً: احذف المقاطع وخله داكن" enterkeyhint="send"><button aria-label="إرسال">↑</button></form>`;
  }
  function say(text) {
    const st = S(), log = (st.store.state.chat ||= []);
    log.push({ who: "me", text: String(text).slice(0, 400) });
    const parts = String(text).split(/\s*(?:،|,|\n|\s+وبعدين\s+|\s+بعدين\s+|\s+وكمان\s+|\s+و(?=(?:احذف|شيل|امسح|اخف|طف|خل|خلي|غير|غيّر|كبر|كبّر|صغر|صغّر|اضف|أضف|ضيف|حط|شغل|شغّل|فعل|رجع|رجّع|وريني|افتح|سم|سمّ)))\s*/).filter(Boolean);
    const side = chatSide === "AB" ? "A" : chatSide;
    const replies = parts.map(p => run(chatSide === "AB" ? p + " الاثنين" : p, side).text);
    log.push({ who: "bot", text: replies.join("\n\n") });
    if (log.length > 120) log.splice(0, log.length - 120);
    st.store.save();
    st.refreshPanel();
    const l = document.getElementById("chatlog"); if (l) l.scrollTop = l.scrollHeight;
  }
  NS.assistant = { run: (t, side = "A") => run(t, side), say, norm };

  NS.onStudioReady = () => {
    const st = S();
    st.PANELS.chat = panel;
    const p = document.getElementById("panel");
    p.addEventListener("submit", e => {
      if (e.target.id !== "chatform") return;
      e.preventDefault(); e.stopPropagation();
      const inp = document.getElementById("chatin"); const v = inp.value.trim(); if (!v) return;
      say(v);
      setTimeout(() => document.getElementById("chatin")?.focus({ preventScroll: true }), 30);
    }, true);
    p.addEventListener("click", e => {
      const s = e.target.closest("[data-chat-say]"); if (s) { say(s.dataset.chatSay); return; }
      const sd = e.target.closest("[data-chat-side]"); if (sd) { chatSide = sd.dataset.chatSide; st.refreshPanel(); }
    });
    const scroll = () => { const l = document.getElementById("chatlog"); if (l) l.scrollTop = l.scrollHeight; };
    new MutationObserver(scroll).observe(document.getElementById("panelbody"), { childList: true });
  };
})();
