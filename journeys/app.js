// Najda Journey Review Lab: journey selector, interactive canvas (ui-journey-review viewer in an iframe), coverage dashboard, gallery, videos, compare, findings.
const $ = (s, r = document) => r.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cls = s => String(s).replace(/\s+/g, '-');
let S, lang = localStorage.getItem('jr-lang') || 'en', theme = localStorage.getItem('jr-theme') || '';
const T = (en, ar) => lang === 'ar' ? ar : en;
const chip = s => `<span class="chip ${cls(s)}">${esc(s)}</span>`;
const route = () => { const h = location.hash.replace(/^#\/?/, '').split('/'); return { v: h[0] || 'journeys', a: h[1] || '', b: h[2] || '' }; };
const NAV = [['journeys', 'Journeys', 'الرحلات'], ['coverage', 'Coverage', 'التغطية'], ['screens', 'All 84 screens', 'الشاشات ٨٤'], ['videos', 'Recordings', 'التسجيلات'], ['compare', 'Preview vs staging', 'المعاينة مقابل staging'], ['quality', 'Quality gates', 'بوابات الجودة'], ['findings', 'Findings', 'الملاحظات'], ['device-checklist.html', 'Device checklist', 'قائمة الأجهزة']];

function top() {
  const r = route(); document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; if (theme) document.documentElement.dataset.theme = theme; else delete document.documentElement.dataset.theme;
  $('#top').innerHTML = `<b>${T('Najda Journey Review Lab', 'مختبر مراجعة رحلات نجدة')}</b><nav>${NAV.map(([k, en, ar]) => `<a class="tab" href="${/\.html$/.test(k) ? k : '#/' + k}" ${r.v === k ? 'aria-current="page"' : ''}>${T(en, ar)}</a>`).join('')}</nav>
  <button class="tab" id="bl">${lang === 'ar' ? 'English' : 'العربية'}</button><button class="tab" id="bt">${T('Night / Dawn / Auto', 'ليلي / فجر / تلقائي')}</button>`;
  $('#bl').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('jr-lang', lang); render(); };
  $('#bt').onclick = () => { theme = theme === '' ? 'dark' : theme === 'dark' ? 'light' : ''; localStorage.setItem('jr-theme', theme); render(); };
}
const metaLine = () => { const m = S.meta; return `<p class="muted sm">${T('Preview', 'المعاينة')} <b>${esc(m.previewHead)}</b> · ${T('staging', 'staging')} <b>${esc(m.stagingCommit)}</b> · ${esc((m.capturedAt || '').slice(0, 16).replace('T', ' '))} UTC · ${esc(m.runtime || '')}</p>`; };

// ---------- zoomable lightbox for any screenshot
function lightbox(src, title) {
  const lb = $('#lb'); lb.hidden = false; lb.innerHTML = `<div class="bar2"><b style="flex:1">${esc(title || '')}</b><button class="tab" data-z="+">+</button><button class="tab" data-z="-">−</button><button class="tab" data-z="0">${T('Fit', 'ملاءمة')}</button><button class="tab" data-z="x">✕</button></div><div class="stage"><img src="${esc(src)}" alt=""></div>`;
  const st = $('.stage', lb), im = $('img', lb); let sc = 1, x = 0, y = 0;
  const apply = () => im.style.transform = `translate(${x}px,${y}px) scale(${sc})`;
  const fit = () => { const w = st.clientWidth, h = st.clientHeight, iw = im.naturalWidth || 390, ih = im.naturalHeight || 844; sc = Math.min(w / iw, h / ih, 2); x = (w - iw * sc) / 2; y = (h - ih * sc) / 2; apply(); };
  im.onload = fit; if (im.complete) fit();
  const zoom = (f, cx = st.clientWidth / 2, cy = st.clientHeight / 2) => { const n = Math.max(.2, Math.min(8, sc * f)); x = cx - (cx - x) * n / sc; y = cy - (cy - y) * n / sc; sc = n; apply(); };
  st.onwheel = e => { e.preventDefault(); const r = st.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); };
  let d = null; st.onpointerdown = e => { d = { x: e.clientX - x, y: e.clientY - y }; st.setPointerCapture(e.pointerId); st.style.cursor = 'grabbing'; }; st.onpointermove = e => { if (d) { x = e.clientX - d.x; y = e.clientY - d.y; apply(); } }; st.onpointerup = () => { d = null; st.style.cursor = 'grab'; };
  st.ondblclick = () => fit();
  const close = () => { lb.hidden = true; lb.innerHTML = ''; document.removeEventListener('keydown', key); }; const key = e => { if (e.key === 'Escape') close(); if (e.key === '+') zoom(1.2); if (e.key === '-') zoom(1 / 1.2); if (e.key === '0') fit(); };
  document.addEventListener('keydown', key);
  lb.onclick = e => { const z = e.target.dataset && e.target.dataset.z; if (z === 'x') close(); else if (z === '+') zoom(1.25); else if (z === '-') zoom(.8); else if (z === '0') fit(); };
}
document.addEventListener('click', e => { const i = e.target.closest('img[data-zoom]'); if (i) lightbox(i.dataset.zoom, i.alt); });
const img = (f, alt = '', cls = 'shot') => f ? `<img class="${cls}" loading="lazy" src="${esc(f)}" data-zoom="${esc(f)}" alt="${esc(alt)}">` : `<span class="muted sm">—</span>`;

// ---------- journeys
function vJourneys(r) {
  const j = S.journeys.find(x => x.id === r.a) || S.journeys[0]; const ok = j.viewers[lang];
  const stepRows = j.steps.map(s => `<tr><td>${esc(T(s.en, s.ar))}${s.branch ? ' <span class="muted sm">(branch)</span>' : ''}</td><td>${chip(s.via === 'failed' ? 'NOT TESTED' : 'SIMULATED')}</td><td class="sm">${esc(s.via)}</td><td>${s.shots ? `<span class="thumbs">${img(s.shots.dark, s.en + ' · Night')}${img(s.shots.light, s.en + ' · Dawn')}</span>` : esc(s.err || '')}</td></tr>`).join('');
  const stg = j.staging.map(s => `<tr><td>${esc(T(s.en, s.ar))}</td><td>${chip(s.status)}</td><td class="sm">${esc(s.note)}</td><td><span class="thumbs">${s.shots.filter(x => x.shot && x.device === 'mobile' && x.lang === lang).map(x => img(x.shot, `${s.en} · ${x.scheme}`)).join('')}</span></td></tr>`).join('');
  return `<div class="split"><nav class="list card" aria-label="journeys">${S.journeys.map(x => { const bad = x.staging.filter(s => /NOT TESTED|PREVIEW-ONLY|EXTERNAL/.test(s.status)).length; return `<a href="#/journeys/${x.id}" ${x.id === j.id ? 'aria-current="true"' : ''}><b>${x.n}</b><span>${esc(T(x.en, x.ar))}</span></a>`; }).join('')}</nav>
  <section><h2 style="margin:0 0 6px">${j.n}. ${esc(T(j.en, j.ar))}</h2>${metaLine()}
  ${ok ? `<iframe class="viewer" title="${esc(j.en)}" src="j/${j.id}/${lang}/index.html"></iframe><p class="muted sm">${T('Interactive canvas: drag to pan, wheel or pinch to zoom, click a screenshot to enlarge it, the viewer switches Night/Dawn. Branches open from the action labels.', 'لوحة تفاعلية: اسحب للتحريك، العجلة أو القرص للتكبير، اضغط على اللقطة لتكبيرها، والعارض يبدّل ليلي/فجر.')}</p>` : `<div class="card">${T('No viewer was built for this journey in this language (see Coverage › build problems).', 'لم يُبنَ عارض لهذه الرحلة بهذه اللغة.')}</div>`}
  <h3>${T('Approved Beacon preview (synthetic data)', 'معاينة بيكون المعتمدة (بيانات تجريبية)')}</h3><div class="card"><table><tr><th>${T('Step', 'الخطوة')}</th><th>${T('Status', 'الحالة')}</th><th>${T('How', 'كيف')}</th><th>${T('Evidence', 'الدليل')}</th></tr>${stepRows}</table></div>
  <h3>${T('Actual staging website', 'موقع staging الفعلي')}</h3><div class="card"><table><tr><th>${T('Step', 'الخطوة')}</th><th>${T('Status', 'الحالة')}</th><th>${T('Note', 'ملاحظة')}</th><th>${T('Evidence', 'الدليل')}</th></tr>${stg || `<tr><td colspan=4 class="muted">${T('No website equivalent', 'لا يوجد مقابل في الموقع')}</td></tr>`}</table></div></section></div>`;
}

// ---------- coverage
const barOf = (o, colors) => { const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return `<div class="bar">${Object.entries(o).map(([k, v]) => `<i title="${esc(k)}: ${v}" style="width:${v / t * 100}%;background:${colors[k] || 'var(--m)'}"></i>`).join('')}</div><div class="sm">${Object.entries(o).map(([k, v]) => `<span class="${cls(k)}">● ${esc(k)} ${v}</span>`).join(' &nbsp; ')}</div>`; };
const COL = { REAL: 'var(--ok)', PARTIAL: 'var(--part)', 'PREVIEW-ONLY': 'var(--sim)', 'EXTERNAL DEPENDENCY': 'var(--ext)', 'NOT TESTED': 'var(--nt)', SIMULATED: 'var(--sim)' };
function vCoverage() {
  const t = S.totals, sc = S.screens, n = sc.length;
  const cm = {}; sc.forEach(s => Object.keys(s.shots).forEach(k => ['dark', 'light'].forEach(m => { if (s.shots[k][m]) { const key = `${k}.${m}`; cm[key] = (cm[key] || 0) + 1; } })));
  const dm = {}; sc.forEach(s => Object.keys(s.desktop).forEach(k => dm[k] = (dm[k] || 0) + 1));
  const stt = {}; ['loading', 'empty', 'error', 'offline', 'limit'].forEach(k => stt[k] = sc.filter(s => s.states[k]).length);
  const aud = sc.filter(s => s.audited > 0).length, unrev = sc.filter(s => (s.distinct || 0) > (s.audited || 0)).length;
  const dead = t.dead, ext = sc.filter(s => s.status === 'EXTERNAL DEPENDENCY' || s.status === 'PREVIEW-ONLY');
  return `${metaLine()}<div class="grid g4">
   ${[[t.screens, T('screens inventoried', 'شاشة مُحصاة')], [t.journeys, T('journeys', 'رحلة')], [t.steps, T('journey steps (preview)', 'خطوة (معاينة)')], [t.stagingSteps, T('staging steps', 'خطوة (staging)')], [t.interactions, T('interactions clicked', 'تفاعل مُجرَّب')], [t.verified, T('with screenshot evidence', 'بدليل لقطة')], [dead.length, T('dead controls', 'أزرار ميتة')], [t.broken.length, T('broken / unclickable', 'معطّلة')]].map(([a, b]) => `<div class="card"><div class="big">${a}</div><div class="muted">${b}</div></div>`).join('')}</div>
  <div class="grid g2" style="margin-top:10px"><div class="card"><h3>${T('Implementation status of the 84 screens', 'حالة تنفيذ الشاشات ٨٤')}</h3>${barOf(t.matrixStatus, COL)}<p class="muted sm">${T('From docs/beacon-implementation-matrix.md.', 'من مصفوفة التنفيذ.')}</p></div>
  <div class="card"><h3>${T('Staging website steps', 'خطوات موقع staging')}</h3>${barOf(t.stagingStatus, COL)}</div>
  <div class="card"><h3>${T('Interaction outcomes (real clicks)', 'نتائج التفاعلات (نقرات فعلية)')}</h3>${barOf(t.outcomes, { none: 'var(--bad)', unclickable: 'var(--bad)', obscured: 'var(--bad)', automation: 'var(--part)', device: 'var(--nt)', disabled: 'var(--m)', navigate: 'var(--ok)', back: 'var(--ok)', dialog: 'var(--ok)', sheet: 'var(--ok)', toast: 'var(--part)', update: 'var(--part)', state: 'var(--part)', 'focus-input': 'var(--m)' })}<p class="muted sm">${T('Screens audited', 'شاشات دُقّقت')}: ${aud}/${n}. ${T('Screens with controls beyond the per-screen cap (not all clicked)', 'شاشات تجاوزت سقف النقرات')}: ${unrev}.</p></div>
  <div class="card"><h3>${T('How journey steps were performed', 'كيف نُفّذت الخطوات')}</h3>${barOf(t.via, { click: 'var(--ok)', act: 'var(--part)', state: 'var(--sim)', nav: 'var(--m)', failed: 'var(--bad)' })}<p class="muted sm">click = real Playwright tap · act = same handler called · state = harness set state · nav = opened directly</p></div></div>
  <div class="card" style="margin-top:10px"><h3>${T('Language × theme × persona × device coverage (screens captured of 84)', 'تغطية اللغة × الثيم × الشخصية × الجهاز')}</h3><table><tr><th></th><th>Night (dark)</th><th>Dawn (light)</th></tr>
   ${['anon', 'signed'].flatMap(p => ['en', 'ar'].map(l => `<tr><td>${p === 'anon' ? T('Anonymous', 'زائر') : T('Demo persona (Maha)', 'شخصية تجريبية (مها)')} · ${l === 'en' ? 'English' : 'العربية'} · ${T('mobile 390×844', 'جوال')}</td><td>${cm[`${p}.${l}.dark`] || 0}/${n}</td><td>${cm[`${p}.${l}.light`] || 0}/${n}</td></tr>`)).join('')}
   <tr><td>${T('Desktop 1280×800: English Night', 'سطح المكتب: إنجليزي ليلي')}</td><td>${dm['en.dark'] || 0}/${n}</td><td>—</td></tr><tr><td>${T('Desktop 1280×800: Arabic Dawn', 'سطح المكتب: عربي فجر')}</td><td>—</td><td>${dm['ar.light'] || 0}/${n}</td></tr>
   <tr><td>${T('Screens that actually change for each state (the rest look identical to the normal state)', 'شاشات تغيّر شكلها فعلاً لكل حالة (الباقي يطابق الحالة العادية)')}</td><td colspan=2>${['loading', 'empty', 'error', 'offline', 'limit'].map(k => `${k} ${sc.filter(s => s.states[k] && s.states[k] !== (s.shots['anon.en'] || {}).dark).length}`).join(' · ')}</td></tr>
   <tr><td>${T('State variants (English Night): loading / empty / error / offline / limit', 'حالات: تحميل / فارغ / خطأ / دون اتصال / حد')}</td><td colspan=2>${stt.loading}/${n} · ${stt.empty}/${n} · ${stt.error}/${n} · ${stt.offline}/${n} · ${stt.limit}/${n}</td></tr></table>
   <p class="muted sm">${T('Staging website: mobile 390×844 in Arabic and English, Night and Dawn (OS colour scheme), desktop 1280×800 in two combinations. Anonymous only: no account is created.', 'موقع staging: جوال بالعربية والإنجليزية ليلي وفجر، وسطح المكتب بتركيبتين. زائر فقط.')}</p></div>
  <div class="grid g2" style="margin-top:10px"><div class="card"><h3>${T('Dead controls (click changed nothing)', 'أزرار ميتة (النقر لم يغيّر شيئاً)')}</h3>${dead.length ? `<table>${dead.slice(0, 80).map(d => `<tr><td>${esc(d.screen)}</td><td>${esc(d.text || d.key)}</td><td>${img(d.evidence, d.key)}</td></tr>`).join('')}</table>` : `<p class="muted">${T('None found among audited controls.', 'لا شيء بين ما دُقّق.')}</p>`}</div>
  <div class="card"><h3>${T('Broken / unclickable / console errors', 'معطّل / غير قابل للنقر / أخطاء')}</h3>${t.broken.length ? `<table>${t.broken.slice(0, 80).map(d => `<tr><td>${esc(d.screen)}</td><td>${esc(d.text || d.key)}</td><td class="sm">${esc(d.outcome)} ${esc(String(d.err || '').slice(0, 80))}</td></tr>`).join('')}</table>` : `<p class="muted">${T('None.', 'لا شيء.')}</p>`}</div></div>
  <div class="grid g2" style="margin-top:10px"><div class="card"><h3>${T('Automated UX lints', 'فحوص تلقائية للواجهة')}</h3><table>
   <tr><td>${T('Tap targets under 40 px (EN+AR passes)', 'أهداف لمس أقل من 40px')}</td><td>${t.lint.smallTargets}</td></tr><tr><td>${T('Controls without an accessible name', 'عناصر بلا اسم متاح')}</td><td>${t.lint.unnamed}</td></tr>
   <tr><td>${T('Screens with Latin text in Arabic mode', 'شاشات فيها نص لاتيني في العربية')}</td><td>${t.lint.latinInAr.length}</td></tr><tr><td>${T('Screens with Arabic text in English mode', 'شاشات فيها عربي في الإنجليزية')}</td><td>${t.lint.arabicInEn.length}</td></tr>
   <tr><td>${T('Screens with horizontal overflow', 'شاشات فيها تجاوز أفقي')}</td><td>${t.lint.overflow.length}</td></tr><tr><td>${T('Screens with broken images', 'شاشات فيها صور مكسورة')}</td><td>${t.lint.brokenImages.length}</td></tr>
   <tr><td>${T('Dead-end screens (no exit control)', 'شاشات بلا مخرج')}</td><td>${t.lint.noExit.length}: ${esc(t.lint.noExit.slice(0, 14).join(', '))}</td></tr></table></div>
  <div class="card"><h3>${T('Missing integrations and external dependencies', 'تكاملات ناقصة واعتمادات خارجية')}</h3><table>${ext.map(s => `<tr><td>${esc(s.key)}</td><td>${chip(s.status)}</td><td class="sm">${esc(s.gap)}</td></tr>`).join('')}</table></div></div>
  <div class="card" style="margin-top:10px"><h3>${T('Physical-device limitations (NOT TESTED)', 'قيود الأجهزة الفعلية (لم تُختبر)')}</h3><ul>
   <li>${T('Real camera, microphone, GPS, haptics, push permission prompts and OS share sheets.', 'الكاميرا والميكروفون وGPS والاهتزاز وطلبات الإشعارات وقوائم المشاركة.')}</li><li>${T('Apple/Google Wallet issuance, Telegram in-app browser, store builds, the native Instant Update client and rollback on a device.', 'المحفظة وتيليجرام داخل التطبيق ونسخ المتاجر وعميل التحديث الفوري على جهاز.')}</li>
   <li>${T('Safari/WebKit and Firefox rendering, real network loss, battery and thermal behaviour. This lab uses headless Chromium only.', 'سفاري وفايرفوكس وانقطاع الشبكة الفعلي.')}</li><li>${T('Colour contrast and screen-reader behaviour are not measured automatically.', 'التباين وقارئ الشاشة لا يُقاسان آلياً.')}</li></ul></div>
  ${S.problems.length ? `<div class="card" style="margin-top:10px"><h3>${T('Build problems', 'مشاكل البناء')}</h3><ul>${S.problems.map(p => `<li class="sm">${esc(p)}</li>`).join('')}</ul></div>` : ''}`;
}

// ---------- screens gallery
const GF = { g: '', s: '', c: 'anon.en', m: 'dark', st: 'ok', d: 'mobile', q: '' };
function vScreens() {
  const groups = [...new Set(S.screens.map(s => s.group))], statuses = ['REAL', 'PARTIAL', 'PREVIEW-ONLY', 'EXTERNAL DEPENDENCY'];
  const list = S.screens.filter(s => (!GF.g || s.group === GF.g) && (!GF.s || s.status === GF.s) && (!GF.q || (s.key + s.cap).toLowerCase().includes(GF.q.toLowerCase())));
  const pick = s => GF.d === 'desktop' ? s.desktop[GF.c.startsWith('anon.ar') ? 'ar.light' : 'en.dark'] : GF.st !== 'ok' ? s.states[GF.st] : (s.shots[GF.c] || {})[GF.m];
  return `${metaLine()}<div class="ctl"><input id="fq" placeholder="${T('Search screens', 'ابحث')}" value="${esc(GF.q)}">
   <select id="fg"><option value="">${T('All groups', 'كل المجموعات')}</option>${groups.map(g => `<option ${GF.g === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
   <select id="fs"><option value="">${T('All statuses', 'كل الحالات')}</option>${statuses.map(g => `<option ${GF.s === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
   <select id="fc">${[['anon.en', 'Anonymous · English'], ['anon.ar', 'Anonymous · العربية'], ['signed.en', 'Persona · English'], ['signed.ar', 'Persona · العربية']].map(([v, l]) => `<option value="${v}" ${GF.c === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
   <select id="fm"><option value="dark" ${GF.m === 'dark' ? 'selected' : ''}>Night</option><option value="light" ${GF.m === 'light' ? 'selected' : ''}>Dawn</option></select>
   <select id="fst">${['ok', 'loading', 'empty', 'error', 'offline', 'limit'].map(v => `<option ${GF.st === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
   <select id="fd"><option value="mobile" ${GF.d === 'mobile' ? 'selected' : ''}>Mobile 390×844</option><option value="desktop" ${GF.d === 'desktop' ? 'selected' : ''}>Desktop 1280×800</option></select><span class="muted">${list.length}/${S.screens.length}</span></div>
   <div class="gal">${list.map(s => `<figure><a href="#/screens/${s.key}" style="text-decoration:none;color:inherit">${img(pick(s), s.key + ' ' + GF.c + ' ' + GF.m)}</a><figcaption><b>${esc(s.key)}</b> ${chip(s.status)}<br><span class="muted">${esc(s.group)} · ${s.audited}/${s.distinct ?? '?'} ${T('clicked', 'نُقر')}</span></figcaption></figure>`).join('')}</div>`;
}
function vScreen(key) {
  const s = S.screens.find(x => x.key === key); if (!s) return '<p>?</p>';
  const rows = s.interactions.map(i => `<tr><td class="sm">${esc(i.key)}</td><td>${esc(i.text)}</td><td>${chip(i.outcome === 'none' ? 'NOT TESTED' : 'SIMULATED').replace('NOT TESTED', i.outcome === 'none' ? 'dead' : i.outcome).replace('SIMULATED', i.outcome)}</td><td class="sm">${esc(i.to || i.err || '')}</td><td>${img(i.evidence, i.key)}</td></tr>`).join('');
  const sh = s.shots, lint = s.lint.en;
  return `<p><a href="#/screens">← ${T('All screens', 'كل الشاشات')}</a></p><h2 style="margin:0">${esc(s.key)} ${chip(s.status)}</h2><p>${esc(s.cap)}</p><p class="sm muted">${esc(s.evidence)} · ${T('Gap', 'الفجوة')}: ${esc(s.gap)}</p>
  <div class="grid g4">${Object.entries(sh).flatMap(([c, p]) => ['dark', 'light'].map(m => `<div class="card"><div class="sm muted">${esc(c)} · ${m === 'dark' ? 'Night' : 'Dawn'}</div>${img(p[m], s.key + c + m, 'shot" style="width:100%')}</div>`)).join('')}</div>
  <h3>${T('States', 'الحالات')}</h3><div class="thumbs">${Object.entries(s.states).map(([k, f]) => `<div>${img(f, s.key + ' ' + k)}<div class="sm muted">${k}</div></div>`).join('')}</div>
  <h3>${T('Lints (English)', 'فحوص')}</h3><p class="sm">${lint ? `${lint.controls} controls · ${lint.smallTargets} small targets · ${lint.unnamed} unnamed · overflow ${lint.overflow} · broken images ${lint.brokenImages} · exits ${lint.exits}` : '—'}</p>
  <h3>${T('Every control clicked (real clicks)', 'كل عنصر نُقر (نقرات فعلية)')}</h3><table><tr><th>action</th><th>${T('label', 'النص')}</th><th>${T('outcome', 'النتيجة')}</th><th></th><th>${T('after', 'بعد')}</th></tr>${rows}</table>`;
}

// ---------- videos
function vVideos() {
  const cp = S.clipProbe.map(c => { const v = (c.videos || []).find(x => x.w) || (c.videos || [])[0] || {}; return `<tr><td>${c.index + 1}</td><td>${c.error ? esc(c.error) : `${v.w}×${v.h}`}</td><td>${v.h > v.w ? chip('REAL').replace('REAL', 'vertical') : chip('NOT TESTED').replace('NOT TESTED', 'not vertical')}</td><td>${v.paused === false ? 'playing' : v.paused === true ? 'paused' : '—'} (t=${v.t ?? '—'}s)</td><td>${img(c.frame, 'clip ' + (c.index + 1))}</td></tr>`; }).join('');
  return `${metaLine()}<p class="muted">${T('Real screen recordings (webm) made with the built-in Playwright recorder, plus frame sequences. Recordings of the preview show the approved Beacon behaviour with synthetic data.', 'تسجيلات شاشة فعلية مع تسلسل لقطات.')}</p>
   <div class="grid g2">${S.videos.map(v => `<div class="card"><h3 style="margin:0">${esc(v.id)} · ${esc(v.lang)}</h3>${v.file ? `<video controls preload="none" src="${esc(v.file)}" style="max-height:480px"></video>` : `<p class="muted">${T('No recording', 'لا تسجيل')}${v.error ? ': ' + esc(v.error) : ''}</p>`}<div class="thumbs" style="margin-top:6px">${(v.frames || []).map(f => `<span>${img(f.file, f.label)}<div class="sm muted" style="width:96px">${esc(f.label)}</div></span>`).join('')}</div>${v.check ? `<p class="sm">${v.check.verdict === 'plays-with-motion' ? chip('REAL').replace('REAL', 'decoded: motion verified') : chip('NOT TESTED').replace('NOT TESTED', v.check.verdict)} ${v.check.duration}s · ${v.check.w}×${v.check.h} ${esc(v.check.codec || '')} · ${v.check.frames} frames · ${v.check.sceneChanges} scene changes · ${v.check.distinctFrames}/6 distinct sampled frames · black ${v.check.blackSeconds}s</p><div class="thumbs">${(v.check.frameFiles || []).map(f => `<span>${img(f.file, 'decoded frame at ' + f.t + 's')}<div class="sm muted">t=${f.t}s</div></span>`).join('')}</div>` : ''}${v.notes && Object.keys(v.notes).length ? `<details><summary>${T('Probe data', 'بيانات الفحص')}</summary><pre class="sm">${esc(JSON.stringify(v.notes, null, 1))}</pre></details>` : ''}</div>`).join('')}</div>
   <h3>${T('Playback and real decoded dimensions of every clip', 'تشغيل وأبعاد كل كليب')}</h3><div class="card"><table><tr><th>#</th><th>${T('decoded size', 'الأبعاد')}</th><th></th><th>${T('state after 3.5 s', 'الحالة بعد ٣٫٥ث')}</th><th></th></tr>${cp}</table></div>`;
}

// ---------- compare
function vCompare() {
  const rows = []; S.journeys.forEach(j => j.staging.forEach(s => { const st = s.shots.find(x => x.device === 'mobile' && x.lang === lang && x.scheme === 'dark'), stl = s.shots.find(x => x.device === 'mobile' && x.lang === lang && x.scheme === 'light'); const pv = j.steps.find(p => p.id === s.id) || j.steps.find(p => !p.branch); rows.push({ j, s, st, stl, pv }); }));
  return `${metaLine()}<p class="muted">${T('Left: the approved Beacon preview step. Right: the same journey on the actual staging website (Night). Differences are findings, not redesign requests.', 'يسار: خطوة المعاينة المعتمدة. يمين: الموقع الفعلي.')}</p>
  ${rows.map(({ j, s, st, pv }) => `<div class="card" style="margin-bottom:10px"><b>${j.n}. ${esc(T(j.en, j.ar))}</b> · ${esc(T(s.en, s.ar))} ${chip(s.status)}<div class="cmp" style="margin-top:6px"><div>${img(pv && pv.shots && pv.shots.dark, 'preview', 'shot" style="width:100%')}<div class="sm muted">${T('Preview', 'المعاينة')}: ${esc(pv ? T(pv.en, pv.ar) : '')}</div></div><div>${st && st.shot ? img(st.shot, 'staging', 'shot" style="width:100%') : `<div class="card muted">${esc(s.note || s.status)}</div>`}<div class="sm muted">${T('Staging website', 'موقع staging')}</div></div></div><p class="sm muted">${esc(s.note)}</p></div>`).join('')}`;
}

// ---------- quality gates: deep behavioural checks, accessibility, clips, regression
function vQuality() {
  const D = S.deep || { checks: [], clips: [], a11y: [] }, R = S.regression || {}, groups = {};
  D.checks.forEach(c => (groups[c.area] ||= []).push(c));
  const st = c => c.pass === true ? chip('REAL').replace('REAL', 'PASS') : c.pass === false ? chip('NOT TESTED').replace('NOT TESTED', 'FAIL').replace('NOT-TESTED', 'bad') : chip('NOT TESTED');
  const pass = D.checks.filter(c => c.pass === true).length, fail = D.checks.filter(c => c.pass === false).length, nt = D.checks.filter(c => c.pass === null).length;
  const dl = (k) => R.delta ? (R.delta[k] > 0 ? '+' : '') + R.delta[k] : '—';
  return `${metaLine()}<div class="grid g4">${[[pass, T('checks passed', 'فحوص نجحت')], [fail, T('checks failed', 'فحوص فشلت')], [nt, T('not tested (reason shown)', 'لم تُختبر')], [S.deep ? S.deep.a11yRuns : 0, T('axe-core runs', 'تشغيلات axe')]].map(([a, b]) => `<div class="card"><div class="big">${a}</div><div class="muted">${b}</div></div>`).join('')}</div>
  <div class="card" style="margin-top:10px"><h3>${T('Capability classes (observed behaviour only)', 'تصنيف القدرات (حسب السلوك المرصود فقط)')}</h3><table>${(S.capabilities || []).map(c => `<tr><td><span class="chip ${c[1] === 'FUNCTIONAL' ? 'REAL' : c[1] === 'PARTIAL' ? 'PARTIAL' : c[1] === 'SIMULATED' ? 'PREVIEW-ONLY' : 'NOT-TESTED'}">${c[1]}</span></td><td><b>${esc(c[0])}</b><div class="sm muted">${esc(c[2])}</div></td></tr>`).join('')}</table></div>
  <div class="card" style="margin-top:10px"><h3>${T('Regression against the previous release', 'الانحدار مقارنة بالإصدار السابق')}</h3>${R.previous ? `<table><tr><th></th><th>${T('previous', 'سابق')}</th><th>${T('now', 'الآن')}</th><th>Δ</th></tr>${Object.keys(R.current).map(k => `<tr><td>${esc(k)}</td><td>${R.previous[k] ?? '—'}</td><td>${R.current[k]}</td><td>${dl(k)}</td></tr>`).join('')}</table><p class="sm">${T('Regressed checks', 'فحوص تراجعت')}: ${(R.regressed || []).join(', ') || T('none', 'لا شيء')} · ${T('Fixed', 'أُصلحت')}: ${(R.fixed || []).join(', ') || T('none', 'لا شيء')}</p>` : `<p class="muted">${T('First recorded release: nothing to compare yet. The next run compares against this one.', 'أول إصدار مسجّل: لا مقارنة بعد.')}</p>`}
  <h3>${T('History', 'السجل')}</h3><table><tr><th>${T('captured', 'التاريخ')}</th><th>preview</th><th>staging</th><th>dead</th><th>broken</th><th>small</th><th>unnamed</th><th>noExit</th><th>checks ✓/✗/–</th></tr>${(S.history || []).slice().reverse().map(h => `<tr><td>${esc(String(h.at).slice(0, 16).replace('T', ' '))}</td><td>${esc(h.preview)}</td><td>${esc(h.staging)}</td><td>${h.dead}</td><td>${h.broken}</td><td>${h.small}</td><td>${h.unnamed}</td><td>${h.noExit}</td><td>${h.checksPass}/${h.checksFail}/${h.checksNot}</td></tr>`).join('')}</table></div>
  ${Object.entries(groups).map(([a, cs]) => `<div class="card" style="margin-top:10px"><h3>${esc(a)}</h3><table>${cs.map(c => `<tr><td>${st(c)}</td><td><b>${esc(c.title)}</b><div class="sm muted">${esc(c.detail)}</div></td><td>${c.evidence ? img(c.evidence, c.id) : ''}</td></tr>`).join('')}</table></div>`).join('')}
  <div class="card" style="margin-top:10px"><h3>${T('Clips: observed behaviour of each clip', 'الكليبات: السلوك المرصود لكل كليب')}</h3><table><tr><th>#</th><th>kind</th><th>playing</th><th>size</th><th>vertical</th><th>muted</th><th>prev paused</th><th>next preload</th><th></th></tr>${D.clips.map(c => `<tr><td>${c.index + 1}</td><td>${esc(c.kind)}</td><td>${c.playing === null ? '—' : c.playing ? '✓' : '✗'}</td><td>${esc(c.size)}</td><td>${c.vertical === null ? '—' : c.vertical ? '✓' : '✗'}</td><td>${c.muted}</td><td>${c.prevPaused}</td><td>${esc(c.nextPreload)}</td><td>${img(c.shot, 'clip ' + (c.index + 1))}</td></tr>`).join('')}</table></div>
  <div class="card" style="margin-top:10px"><h3>${T('axe-core: serious and critical violations', 'axe-core: مخالفات جسيمة وحرجة')}</h3>${(D.a11y || []).length ? `<table>${D.a11y.map(a => `<tr><td>${esc(a.target)}</td><td>${esc(a.id)} <span class="muted sm">(${esc(a.impact)})</span></td><td>${a.nodes} nodes</td><td class="sm">${esc(a.help)}<br>${esc(a.screens.join(', '))} · ${esc(a.sample || '')}</td></tr>`).join('')}</table>` : `<p class="muted">${T('None in the audited screens.', 'لا شيء في الشاشات المفحوصة.')}</p>`}</div>`;
}
// ---------- findings
function vFindings() {
  const F = S.findings || []; const order = { high: 0, med: 1, low: 2 };
  return `${metaLine()}<p class="muted">${T('Review only: nothing here changes the approved Beacon identity. Each finding names its evidence.', 'مراجعة فقط: لا تغيير في هوية بيكون.')}</p>
  ${F.sort((a, b) => order[a.sev] - order[b.sev]).map(f => `<div class="card" style="margin-bottom:8px"><b class="sev-${f.sev}">${esc(f.sev.toUpperCase())}</b> · ${esc(f.area)} · ${chip(f.kind)} · <span class="chip ${f.status === 'fixed' ? 'REAL' : f.status === 'verified' ? 'REAL' : 'PARTIAL'}">${esc((f.status || 'open').toUpperCase())}</span>${f.fix ? `<div class="sm">${T('Fix', 'الإصلاح')}: ${esc(T(f.fix, f.fix_ar || f.fix))}</div>` : ''}<h3 style="margin:4px 0">${esc(T(f.en, f.ar))}</h3><p class="sm">${esc(T(f.detail_en, f.detail_ar))}</p><p class="sm muted">${T('Evidence', 'الدليل')}: ${(f.evidence || []).map(e => `<a href="#/${e}">${esc(e)}</a>`).join(', ')}</p></div>`).join('') || '<p class="muted">—</p>'}`;
}

async function render() {
  if (!S) { S = await (await fetch('data/summary.json')).json(); }
  top(); const r = route(), v = $('#view');
  v.innerHTML = r.v === 'coverage' ? vCoverage() : r.v === 'screens' ? (r.a ? vScreen(r.a) : vScreens()) : r.v === 'videos' ? vVideos() : r.v === 'compare' ? vCompare() : r.v === 'quality' ? vQuality() : r.v === 'findings' ? vFindings() : vJourneys(r);
  if (r.v === 'screens' && !r.a) { for (const [id, k] of [['fq', 'q'], ['fg', 'g'], ['fs', 's'], ['fc', 'c'], ['fm', 'm'], ['fst', 'st'], ['fd', 'd']]) { const el = $('#' + id); if (el) el[id === 'fq' ? 'oninput' : 'onchange'] = e => { GF[k] = e.target.value; const p = e.target.selectionStart; render().then(() => { if (id === 'fq') { const q = $('#fq'); q.focus(); q.setSelectionRange(p, p); } }); }; } }
}
addEventListener('hashchange', render); render().catch(e => { $('#view').innerHTML = `<div class="card">Failed to load the review data: ${esc(e.message)}</div>`; });
