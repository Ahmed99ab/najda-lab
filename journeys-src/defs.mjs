// The 22 journeys of Najda Beacon V2. Each step is a real interaction on the approved preview (the "design" lane).
// `run(P)` returns how it was done: "click" (a real Playwright click), "act" (the same action handler called directly), "state" (state set by the harness), "nav" (opened directly).
const s = (id, en, ar, run, o = {}) => ({ id, en, ar, run, ...o });
const nav = k => async P => { await P.go(k); return 'nav'; };
const tap = (t, o) => async P => P.tap(t, o);
const ev = code => async P => { await P.page.evaluate(code); await P.page.waitForTimeout(450); return 'state'; };
const home = async P => { await P.go('home'); return 'nav'; };
const sign = (on, persona = 'sd-p-maha') => async P => { await P.page.evaluate(`__j.set({signed:${on},persona:${JSON.stringify(persona)}})`); await P.page.waitForTimeout(300); return 'state'; };
const wait = ms => async P => { await P.page.waitForTimeout(ms); return 'state'; };
const seq = (...f) => async P => { let v = 'click'; for (const x of f) { const r = await x(P); if (r === 'failed') return 'failed'; if (r === 'act' || r === 'state') v = r; } return v; };
const fill = (sel, t) => async P => P.fill(sel, t);

export const JOURNEYS = [
  { id: 'first-visit', n: 1, en: 'First-time visitor', ar: 'أول زيارة', steps: [
    s('home', 'Open Najda: Discover', 'فتح نجدة: اكتشف', home),
    s('story', 'Tap a story ring', 'اضغط على قصة', seq(home, tap('act:openst:'))),
    s('cats', 'Najda Cats tab', 'تبويب قطط نجدة', seq(home, tap('[data-tab="cats"]'))),
    s('network', 'Network tab', 'تبويب الشبكة', seq(home, tap('[data-tab="community"]'))),
    s('services', 'Services', 'الخدمات', seq(home, tap('act:go:services'))),
    s('search-empty', 'Search with no result', 'بحث بلا نتيجة', seq(nav('search'), ev(`st.f.dq='قط بنفسجي في أبها';draw()`)), { branch: true, from: 'services', action: { en: 'No match', ar: 'لا نتيجة' } }),
  ] },
  { id: 'auth', n: 2, en: 'Registration and login', ar: 'التسجيل وتسجيل الدخول', steps: [
    s('account', 'Account: sign-in options', 'الحساب: خيارات الدخول', nav('account')),
    s('signed', 'Signed in: Profile', 'بعد الدخول: الملف', seq(sign(true), nav('me'))),
    s('settings', 'Settings', 'الإعدادات', seq(sign(true), nav('settings'))),
    s('accounts', 'Connected sign-in methods', 'طرق الدخول المرتبطة', seq(sign(true), nav('accounts'))),
    s('account-error', 'Sign-in error state', 'حالة خطأ الدخول', seq(sign(false), nav('account'), async P => { await P.setState('error'); return 'state'; }), { branch: true, from: 'account', action: { en: 'Error', ar: 'خطأ' } }),
    s('delete', 'Account deletion dialog', 'نافذة حذف الحساب', seq(sign(true), nav('settings'), tap('act:dlg:delacc')), { branch: true, from: 'settings', action: { en: 'Delete account', ar: 'حذف الحساب' } }),
  ] },
  { id: 'emergency', n: 3, en: 'Emergency rescue report', ar: 'بلاغ إنقاذ طارئ', steps: [
    s('open', 'Report opens: send is disabled', 'يفتح البلاغ: الإرسال معطّل', nav('rescue')),
    s('photo', 'Photo tile: camera dialog', 'مربع الصورة', seq(nav('rescue'), tap('act:dlg:camera'))),
    s('ready', 'Photo and location added: send enabled', 'أُضيفت الصورة والموقع', seq(nav('rescue'), ev(`st.f.photo=1;st.f.loc=1;st.dlg=null;draw()`))),
    s('sent', 'Sent: success', 'أُرسل بنجاح', seq(nav('rescue'), ev(`st.f.photo=1;st.f.loc=1;draw()`), tap('act:submit:rescue'), wait(1800))),
    s('track', 'Track the case', 'تتبّع الحالة', seq(nav('rescue-done'), tap('act:trk:'))),
    s('error', 'Send error state', 'حالة خطأ الإرسال', seq(nav('rescue'), async P => { await P.setState('error'); return 'state'; }), { branch: true, from: 'ready', action: { en: 'Send fails', ar: 'فشل الإرسال' } }),
    s('location', 'Pick the location on the map', 'تحديد الموقع على الخريطة', seq(nav('rescue'), tap('act:go:pick')), { branch: true, from: 'photo', action: { en: 'Pick place', ar: 'اختر المكان' } }),
  ] },
  { id: 'volunteer', n: 4, en: 'Volunteer acceptance and rescue tracking', ar: 'قبول المتطوع وتتبّع الإنقاذ', persona: 'signed', steps: [
    s('list', 'Open cases near you', 'بلاغات مفتوحة قربك', seq(sign(true), nav('volunteer'))),
    s('case', 'Case detail (approximate area)', 'تفاصيل الحالة', seq(sign(true), nav('volunteer'), tap('act:casev:'))),
    s('accept', 'Accept: what unlocks', 'القبول وما ينفتح', seq(sign(true), nav('volunteer'), tap('act:casev:'), tap('act:dlg:ihelp'))),
    s('track', 'Track status steps', 'خطوات الحالة', seq(sign(true), nav('volunteer'), tap('act:casev:'), tap('act:trk:'))),
    s('empty', 'No open cases (empty state)', 'لا بلاغات (حالة فارغة)', seq(sign(true), nav('volunteer'), async P => { await P.setState('empty'); return 'state'; }), { branch: true, from: 'list', action: { en: 'Nothing open', ar: 'لا شيء مفتوح' } }),
  ] },
  { id: 'adoption', n: 5, en: 'Cat adoption: discovery to completion', ar: 'تبنّي قطة: من الاكتشاف للإتمام', steps: [
    s('hub', 'Adoption hub', 'مركز التبنّي', nav('adoption')),
    s('match', 'Match: Riyadh selected', 'المطابقة: الرياض', seq(nav('match'), tap('act:chip:pc:riyadh'))),
    s('detail', 'Listing detail', 'تفاصيل الإعلان', seq(nav('match'), tap('act:chip:pc:riyadh'), tap('act:sel:'))),
    s('journey', 'Adoption journey checklist', 'مراحل التبنّي', nav('journey')),
    s('form', 'List a cat: form', 'نموذج عرض قطة', nav('adoptf')),
    s('done', 'Adoption posted', 'تم نشر الإعلان', seq(nav('adoptf'), tap('act:chip:age:kitten'), tap('act:seg:sex:f'), ev(`st.f.photo=1;draw()`), tap('act:submit:adoptf'), wait(1800))),
    s('invalid', 'Form validation (required fields)', 'التحقق من الحقول', seq(nav('adoptf'), tap('act:submit:adoptf')), { branch: true, from: 'form', action: { en: 'Submit empty', ar: 'إرسال فارغ' } }),
    s('adopter', 'Adopter profile', 'ملف المتبنّي', nav('adopter'), { branch: true, from: 'hub', action: { en: 'Adopter profile', ar: 'ملف المتبنّي' } }),
  ] },
  { id: 'lost-found', n: 6, en: 'Lost and found cats', ar: 'القطط المفقودة والموجودة', steps: [
    s('board', 'Board: lost notices', 'اللوحة: المفقودات', seq(nav('board'), tap('act:seg:bt:lost'))),
    s('form', 'Post a lost notice', 'نشر إعلان مفقود', nav('lost')),
    s('limit', 'Rate limit reached', 'بلغت الحد', seq(nav('lost'), async P => { await P.setState('limit'); return 'state'; }), { branch: true, from: 'form', action: { en: 'Too many', ar: 'تجاوز الحد' } }),
    s('done', 'Notice posted', 'تم النشر', nav('lost-done')),
    s('match', 'Possible lost/found match', 'مطابقة محتملة', nav('matchv')),
    s('poster', 'Lost poster', 'ملصق المفقود', nav('poster')),
  ] },
  { id: 'map', n: 7, en: 'Living Beacon map', ar: 'خريطة بيكون الحيّة', steps: [
    s('map', 'Living map', 'الخريطة الحيّة', nav('umap')),
    s('zoom', 'Zoom in', 'تكبير', seq(nav('umap'), async P => { const b = await P.page.locator('#phone .leaflet-container, #phone canvas, #phone [class*=map]').first().boundingBox().catch(() => null); if (!b) return 'failed'; await P.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await P.page.mouse.wheel(0, -500); await P.page.waitForTimeout(900); return 'click'; })),
    s('map2', 'Case map with filters', 'خريطة البلاغات', nav('map')),
    s('pick', 'Pick a location', 'تحديد موقع', nav('pick')),
  ] },
  { id: 'telegram', n: 8, en: 'Telegram to Najda', ar: 'من تيليجرام إلى نجدة', steps: [
    s('tg', 'Communities feed', 'موجز المجتمعات', nav('tg')),
    s('filter', 'Filter: adoption', 'تصفية: التبنّي', seq(nav('tg'), tap('act:chip:tk:adopt'))),
    s('dir', 'Communities directory', 'دليل المجتمعات', nav('comms')),
    s('comments', 'Comments on a post', 'تعليقات المنشور', nav('tgcm')),
    s('groups', 'Website: community groups', 'الموقع: مجموعات المجتمع', nav('w-groups')),
  ] },
  { id: 'radar', n: 9, en: 'Personal Radar', ar: 'الرادار الشخصي', persona: 'signed', steps: [
    s('radar', 'My Radar', 'رادارتي', seq(sign(true), nav('radar'))),
    s('criteria', 'Choose what to watch', 'اختر ما تراقب', seq(sign(true), nav('radar'), tap('act:chip:rw:adopt'))),
    s('alert', 'Switch alerts on', 'تفعيل التنبيه', seq(sign(true), nav('radar'), tap('act:tog:ral'))),
    s('detail', 'One radar: results', 'رادار واحد: النتائج', seq(sign(true), nav('radarv'))),
    s('prefs', 'Notification preferences', 'تفضيلات الإشعارات', seq(sign(true), nav('notifp'))),
  ] },
  { id: 'matching', n: 10, en: 'Intelligent Matching', ar: 'المطابقة الذكية', steps: [
    s('q', 'Answer a few questions', 'أجب عن أسئلة', nav('match')),
    s('age', 'Pick age', 'اختر العمر', seq(nav('match'), tap('act:chip:pa:kitten'))),
    s('city', 'Pick city: Riyadh', 'اختر المدينة', seq(nav('match'), tap('act:chip:pa:kitten'), tap('act:chip:pc:riyadh'))),
    s('alert', 'Alert me for similar', 'نبّهني بمثلها', seq(nav('match'), tap('act:tog:alertAd'))),
    s('pair', 'Lost/found pair signals', 'إشارات المطابقة', nav('matchv')),
  ] },
  { id: 'deals', n: 11, en: 'Deals and price comparison', ar: 'العروض ومقارنة الأسعار', steps: [
    s('net', 'Network: Deals tab', 'الشبكة: العروض', seq(nav('community'), tap('act:seg:net:deals'))),
    s('shop', 'Shop categories', 'أقسام المتجر', nav('shop')),
    s('loading', 'Loading state', 'حالة التحميل', seq(nav('shop'), async P => { await P.setState('loading'); return 'state'; }), { branch: true, from: 'shop', action: { en: 'Loading', ar: 'تحميل' } }),
  ] },
  { id: 'live', n: 12, en: 'Najda Live', ar: 'نجدة لايف', steps: [
    s('net', 'Network: Live tab', 'الشبكة: لايف', seq(nav('community'), tap('act:seg:net:live'))),
    s('hub', 'Network home', 'الشبكة: الرئيسية', seq(nav('community'), tap('act:seg:net:hub'))),
  ] },
  { id: 'discussions', n: 13, en: 'Discussions and Communities', ar: 'النقاشات والمجتمعات', steps: [
    s('tab', 'Network: Discussions', 'الشبكة: النقاشات', seq(nav('community'), tap('act:seg:net:disc'))),
    s('thread', 'Discussion thread', 'نقاش', nav('disc')),
    s('new', 'Start a discussion', 'بدء نقاش', nav('discnew')),
    s('draft', 'Draft saved (never published)', 'حُفظ كمسودة', seq(nav('discnew'), fill('input[data-f="dtitle"]', 'Is this normal for a kitten?'), tap('act:dpost'))),
    s('short', 'Too short: validation', 'قصير جداً', seq(nav('discnew'), tap('act:dpost')), { branch: true, from: 'new', action: { en: 'Post empty', ar: 'نشر فارغ' } }),
    s('comms', 'Communities', 'المجتمعات', nav('comms')),
    s('post', 'Post with report sheet', 'منشور مع الإبلاغ', seq(nav('post'), tap('act:sheet:report'))),
  ] },
  { id: 'clips', n: 14, en: 'Immersive Clips', ar: 'كليبس الغامرة', steps: [
    s('rail', 'Clips rail on Discover', 'شريط الكليبس', home),
    s('player', 'Full-screen vertical player', 'مشغّل عمودي كامل', seq(home, tap('act:openclip:'))),
    s('capture', 'Record or choose a clip', 'تسجيل كليب', nav('clip')),
    s('prep', 'On-device preparation', 'التحضير على الجهاز', seq(nav('clip'), tap('act:clipprep'))),
    s('done', 'Clip shared', 'تمت المشاركة', nav('clip-done')),
    s('saved', 'Saved clips', 'الكليبس المحفوظة', seq(nav('saved'), tap('act:chip:lcsaved:clips'))),
  ] },
  { id: 'stories', n: 15, en: 'Stories', ar: 'القصص', steps: [
    s('rail', 'Story rail', 'شريط القصص', home),
    s('viewer', 'Story viewer', 'عارض القصة', seq(home, tap('act:openst:'))),
    s('reply', 'Reply / action bar', 'الرد والإجراء', seq(home, tap('act:openst:'), wait(900))),
    s('studio', 'Story Studio', 'استوديو القصص', nav('studio')),
    s('template', 'Choose a template', 'اختر قالباً', seq(nav('studio'), tap('act:seg:stpl:adopt'))),
    s('built', 'Card built', 'بُنيت البطاقة', seq(nav('studio'), tap('act:seg:stpl:adopt'), tap('act:studioGo'), wait(900))),
  ] },
  { id: 'inbox', n: 16, en: 'Unified inbox and messaging', ar: 'الصندوق الموحّد والرسائل', persona: 'signed', steps: [
    s('inbox', 'Inbox', 'الصندوق', seq(sign(true), nav('inbox'))),
    s('filter', 'Filter: adoption', 'تصفية: التبنّي', seq(sign(true), nav('inbox'), tap('act:chip:ibk:adopt'))),
    s('thread', 'Conversation', 'محادثة', seq(sign(true), nav('inbox'), tap('act:thread:'))),
    s('activity', 'Activity centre', 'مركز النشاط', seq(sign(true), nav('activity'))),
    s('anon', 'Signed-out inbox', 'الصندوق بدون دخول', seq(sign(false), nav('inbox')), { branch: true, from: 'inbox', action: { en: 'Signed out', ar: 'بدون دخول' } }),
  ] },
  { id: 'search', n: 17, en: 'Search, filters and recommendations', ar: 'البحث والتصفية والتوصيات', steps: [
    s('open', 'Open search', 'فتح البحث', nav('search')),
    s('query', 'Search: white cat Riyadh', 'بحث: قط أبيض الرياض', seq(nav('search'), ev(`st.f.dq='قط أبيض الرياض';draw()`))),
    s('scope', 'Scope: Cats', 'النطاق: قطط', seq(nav('search'), ev(`st.f.dq='قط أبيض الرياض';draw()`), tap('act:chip:dscope:cats'))),
    s('none', 'No result: suggestions', 'لا نتيجة: اقتراحات', seq(nav('search'), ev(`st.f.dq='قط بنفسجي في أبها';draw()`)), { branch: true, from: 'query', action: { en: 'No match', ar: 'لا نتيجة' } }),
    s('recs', 'Recommendations on Discover', 'التوصيات في الرئيسية', seq(home, tap('act:chip:df:all'))),
  ] },
  { id: 'petpass', n: 18, en: 'Cat profile and Pet Pass', ar: 'ملف القطة وهوية القط', persona: 'signed', steps: [
    s('pass', 'Pet Pass cards', 'بطاقات الهوية', seq(sign(true), nav('petpass'))),
    s('profile', 'Cat profile + QR', 'ملف القطة و QR', seq(sign(true), nav('catp'))),
    s('theme', 'Choose card theme', 'اختيار لون البطاقة', seq(sign(true), nav('catp'), tap('act:seg:th0:sky'))),
    s('privacy', 'Public-page privacy switches', 'خصوصية الصفحة العامة', seq(sign(true), nav('catp'), tap('act:tog:pv0age'))),
    s('wallet', 'Wallet preview', 'معاينة المحفظة', seq(sign(true), nav('catp'), tap('act:wallet:apple:'))),
    s('public', 'Public page as a visitor sees it', 'الصفحة العامة للزائر', seq(sign(true), nav('pubcat'))),
    s('guest', 'Guest: no cats (empty state)', 'زائر: لا قطط', seq(sign(false), nav('petpass')), { branch: true, from: 'pass', action: { en: 'Signed out', ar: 'بدون دخول' } }),
  ] },
  { id: 'lostmode', n: 19, en: 'Lost Mode', ar: 'وضع المفقود', persona: 'signed', steps: [
    s('profile', 'Cat profile', 'ملف القطة', seq(sign(true), nav('catp'))),
    s('mode', 'Lost Mode', 'وضع المفقود', seq(sign(true), nav('lostmode'))),
    s('on', 'Activate Lost Mode', 'تفعيل وضع المفقود', seq(sign(true), nav('lostmode'), tap('act:lmset:0:'))),
    s('poster', 'Poster to share', 'الملصق', seq(sign(true), nav('poster'))),
    s('public', 'Public page switches to LOST', 'الصفحة العامة تتحول', seq(sign(true), nav('pubcat'))),
  ] },
  { id: 'health', n: 20, en: 'Health records and care reminders', ar: 'السجل الصحي وتذكيرات الرعاية', persona: 'signed', steps: [
    s('health', 'Health profile', 'الملف الصحي', seq(sign(true), nav('health'))),
    s('vacc', 'Add a vaccination', 'إضافة تطعيم', seq(sign(true), nav('health'), tap('act:addvacc'))),
    s('share', 'Share with a vet (time-limited)', 'مشاركة مع بيطري', seq(sign(true), nav('health'), tap('act:dlg:vetshare'))),
    s('reminders', 'Care reminders', 'تذكيرات الرعاية', seq(sign(true), nav('reminders'))),
    s('add', 'Add a reminder', 'إضافة تذكير', seq(sign(true), nav('reminders'), tap('act:remadd'))),
    s('timeline', 'Cat timeline', 'الخط الزمني', seq(sign(true), nav('timeline'))),
    s('mycat', 'My cat: daily check-in', 'قطتي: متابعة يومية', seq(sign(true), nav('mycat'), tap('act:ck:fed'))),
    s('ai', 'Ask Najda AI (scripted)', 'اسأل نجدة (مكتوب مسبقاً)', seq(sign(true), nav('ai'))),
  ] },
  { id: 'clinics', n: 21, en: 'Veterinary clinics', ar: 'العيادات البيطرية', steps: [
    s('list', 'Clinics directory', 'دليل العيادات', nav('clinics')),
    s('empty', 'No clinics (empty state)', 'لا عيادات', seq(nav('clinics'), async P => { await P.setState('empty'); return 'state'; }), { branch: true, from: 'list', action: { en: 'Empty', ar: 'فارغ' } }),
    s('vet', 'Vet library (withheld pending review)', 'مكتبة البيطري', nav('vet')),
    s('svc', 'From Services', 'من الخدمات', seq(nav('services'), tap('act:go:clinics'))),
  ] },
  { id: 'instant', n: 22, en: 'Instant Update and rollback', ar: 'التحديث الفوري والتراجع', steps: [
    s('about', 'About: build information', 'حول: معلومات البناء', nav('about')),
    s('settings', 'Settings', 'الإعدادات', nav('settings')),
    s('lab', 'Instant Update lab page', 'صفحة مختبر التحديث الفوري', async P => { await P.page.goto((process.env.JR_LAB || 'https://ahmed99ab.github.io/najda-lab/') + 'instant/', { waitUntil: 'load' }); await P.page.waitForTimeout(1200); return 'nav'; }, { external: 'lab' }),
  ] },
];
