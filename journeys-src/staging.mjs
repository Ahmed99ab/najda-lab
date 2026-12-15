// The actual staging website (isolated test environment) walked along the same 22 journeys. Only public, anonymous, read-only paths are used:
// no account is created, no report is submitted, no message is sent. Anything that would need those is recorded as NOT TESTED with the reason.
import { STAGING, saveAsset, sleep } from './lib.mjs';

const SAN = `(()=>{
  document.querySelectorAll('.hb-card,.hb-pet').forEach(c=>{ if(!/sd-/.test(c.dataset.id||'')) { c.style.filter='blur(7px)'; c.dataset.sanitized='1'; } });
  document.querySelectorAll('img').forEach(i=>{ if(!/sd-|wikimedia|icon|logo|tile|openstreetmap|leaflet|basemaps|cartocdn/.test(i.src||'')) i.style.filter='blur(10px)'; });
  if(!document.getElementById('jr-san')){ const b=document.createElement('div'); b.id='jr-san'; b.textContent='Journey review: real staging content is blurred'; b.style.cssText='position:fixed;left:6px;bottom:6px;z-index:2147483647;background:#111c;color:#fff;font:10px system-ui;padding:3px 6px;border-radius:6px;pointer-events:none'; document.body.appendChild(b); }
})()`;
const none = (id, en, ar, status, note) => ({ id, en, ar, status, note, none: true });
const pg = (id, en, ar, status, url, run, note) => ({ id, en, ar, status, note, url, run });
const hubSearch = q => async p => { await p.evaluate(q => { const i = document.querySelector('#hbQ') || (document.querySelector('button[aria-label="بحث"]')?.click(), document.querySelector('#hbQ')); if (!i) return; i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); i.closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }, q); await sleep(3500); };
const clickTab = t => async p => { await p.locator(`[data-tab="${t}"]`).first().click({ timeout: 4000 }); await sleep(900); };
const NA_AUTH = 'Needs a signed-in staging account; creating accounts is outside this review.';

export const STAGING_STEPS = {
  'first-visit': [
    pg('home', 'Website landing: map and nearby cases', 'الموقع: الخريطة والبلاغات', 'REAL', '/?ux2=off', null),
    pg('hub', 'Hub: Discover', 'الهب: اكتشف', 'REAL', '/hub', null, 'Approved bar: Discover / Najda Cats / Create / Network / Profile (since the navigation milestone). The legacy site at / still has the old five tabs.'),
    pg('cats', 'Hub: Najda Cats', 'الهب: قطط نجدة', 'REAL', '/hub/cats', null),
    pg('network', 'Hub: Network', 'الهب: الشبكة', 'REAL', '/hub/network', null),
    pg('profile', 'Hub: Profile', 'الهب: الملف', 'REAL', '/hub/me', null, 'Guest profile; signed-in profile needs a staging account.'),
  ],
  auth: [
    pg('account', 'Website: profile tab (guest)', 'الموقع: تبويب أنا (زائر)', 'PARTIAL', '/?ux2=off', clickTab('me'), 'Sign-in UI reached; sign-up, login and reset were not submitted.'),
    none('signed', 'Signed-in profile', 'الملف بعد الدخول', 'NOT TESTED', NA_AUTH),
    none('delete', 'Account deletion', 'حذف الحساب', 'NOT TESTED', NA_AUTH),
  ],
  emergency: [
    pg('open', 'Report sheet: photo and location tiles', 'ورقة البلاغ: مربعا الصورة والموقع', 'REAL', '/?ux2=off', clickTab('report')),
    none('sent', 'Submit a report', 'إرسال البلاغ', 'NOT TESTED', 'Submitting creates a staging record; the synthetic end-to-end path is covered by tests/seed-emergency-e2e.test.mjs, not by this capture.'),
  ],
  volunteer: [
    pg('case', 'Case page for a synthetic report', 'صفحة بلاغ تجريبي', 'PARTIAL', '/?ux2=off#r=sd-case-018', null, 'Volunteer accept needs a signed-in volunteer; not exercised.'),
    pg('list', 'Reports list tab', 'تبويب البلاغات', 'REAL', '/?ux2=off', clickTab('list')),
  ],
  adoption: [
    pg('hub', 'Hub: adoption listings', 'الهب: إعلانات التبنّي', 'REAL', '/hub/services/adopt', null),
    pg('match', 'Hub search: adopt a cat in Riyadh', 'بحث: تبنّي قطة في الرياض', 'REAL', '/hub', hubSearch('أبي أتبنى قطة في الرياض'), 'City is a hard filter; reasons shown; district and distance appear when stated.'),
    pg('item', 'Listing page', 'صفحة الإعلان', 'REAL', '/a/sd-case-001', null),
    none('form', 'Post an adoption ad', 'نشر إعلان تبنٍّ', 'NOT TESTED', NA_AUTH),
  ],
  'lost-found': [
    pg('board', 'Hub: lost notices', 'الهب: المفقودات', 'PARTIAL', '/hub/services/lost', null, 'Lost items come from Telegram communities; there is no first-party lost-notice record.'),
    pg('poster', 'Lost poster generator', 'مولّد ملصق المفقود', 'REAL', '/lost.html', null),
    none('match', 'Possible lost/found match', 'مطابقة محتملة', 'PREVIEW-ONLY', 'No lost/found pair matching exists on the website yet.'),
  ],
  map: [pg('map', 'Website map', 'خريطة الموقع', 'PARTIAL', '/?ux2=off', async p => { await sleep(1500); }, 'OpenStreetMap + case pins; Beacon markers, clustering and layers are preview-only.')],
  telegram: [
    pg('tg', 'Hub: Telegram communities feed (blurred)', 'الهب: موجز تيليجرام (مموّه)', 'REAL', '/hub', async p => { await p.evaluate(() => window.scrollTo(0, 900)); await sleep(600); }),
    pg('dir', 'Hub: communities', 'الهب: المجتمعات', 'REAL', '/hub/services/communities', null),
  ],
  radar: [
    pg('radar', 'Hub: Radar', 'الهب: الرادار', 'PARTIAL', '/hub/services/radar', null, 'Saving a radar needs a signed-in or Telegram identity; not exercised.'),
    pg('notify', 'Website: notify me of nearby cases', 'الموقع: علّمني بالقريب', 'PARTIAL', '/?ux2=off', async p => { await p.getByText(/علّمني لما يجي بلاغ قريب|Notify me/).first().click({ timeout: 4000, force: true }); await sleep(800); }, 'Push permission is a browser/OS prompt; not granted in automation.'),
  ],
  matching: [
    pg('match', 'Hub: matching by search', 'الهب: مطابقة بالبحث', 'REAL', '/hub', hubSearch('قط أبيض الرياض')),
    none('pair', 'Lost/found pair matching', 'مطابقة المفقود/الموجود', 'PREVIEW-ONLY', 'Not built on the website.'),
  ],
  deals: [none('deals', 'Deals and price comparison', 'العروض', 'EXTERNAL DEPENDENCY', 'The deals flag is off on staging; needs merchant agreements.')],
  live: [none('live', 'Najda Live', 'نجدة لايف', 'NOT TESTED', 'The live flag is off on staging.')],
  discussions: [
    pg('disc', 'Hub: discussions', 'الهب: النقاشات', 'PARTIAL', '/hub/services/discussions', null, 'Feature is on; staging has no real discussions yet.'),
    pg('comm', 'Hub: communities', 'الهب: المجتمعات', 'REAL', '/hub/services/communities', null),
  ],
  clips: [pg('clips', 'Hub: Clips', 'الهب: كليبس', 'PARTIAL', '/hub/clips', null, 'Feature is on; staging has no real clips, so playback is not exercised here. Playback of the 10 preview clips is verified in the preview lane.')],
  stories: [pg('rail', 'Hub: story rail', 'الهب: شريط القصص', 'PARTIAL', '/hub', null, 'Story rail renders; no real stories are published on staging.')],
  inbox: [none('inbox', 'Unified inbox', 'الصندوق الموحّد', 'NOT TESTED', NA_AUTH)],
  search: [
    pg('query', 'Hub search: results', 'الهب: نتائج البحث', 'REAL', '/hub', hubSearch('قط أبيض الرياض')),
    pg('none', 'Hub search: no result and suggestions', 'الهب: لا نتيجة واقتراحات', 'REAL', '/hub', hubSearch('قط بنفسجي في أبها')),
  ],
  petpass: [none('pass', 'Pet Pass', 'هوية القط', 'PREVIEW-ONLY', 'No Pet Pass code exists on the website or Worker yet.'), pg('mycat', 'Hub: My Cat', 'الهب: قطتي', 'PARTIAL', '/hub/me/cat', null)],
  lostmode: [none('mode', 'Lost Mode', 'وضع المفقود', 'PREVIEW-ONLY', 'Depends on Pet Pass; not built.')],
  health: [none('health', 'Health records and care reminders', 'السجل الصحي والتذكيرات', 'PREVIEW-ONLY', 'Not built; vet sharing and reminders need new storage.')],
  clinics: [
    pg('clinics', 'Website: map with clinic markers', 'الموقع: العيادات على الخريطة', 'REAL', '/?ux2=off', async p => { await sleep(1800); }, 'Reads the staging clinics collection (10 synthetic clinics).'),
    none('vet', 'Vet library', 'مكتبة البيطري', 'EXTERNAL DEPENDENCY', 'Content withheld until a licensed vet reviews it.'),
  ],
  instant: [none('instant', 'Instant Update client and rollback', 'عميل التحديث الفوري والتراجع', 'EXTERNAL DEPENDENCY', 'Server logic is tested (tests/instant-security.test.mjs); the native client needs native builds and store accounts.')],
};

export async function runStagingStep(page, st, lang, scheme) {
  const rec = { id: st.id, status: st.status, note: st.note || null, lang, scheme, shot: null, error: null };
  if (st.none) return rec;
  try {
    await page.goto(STAGING + st.url, { waitUntil: 'load', timeout: 45000 }); await sleep(2200);
    if (st.run) await st.run(page);
    await page.evaluate(SAN).catch(() => {}); await sleep(250);
    rec.shot = await saveAsset(await page.screenshot({ type: 'jpeg', quality: 60, animations: 'disabled' }));
    rec.url = st.url;
  } catch (e) { rec.error = String(e.message).split('\n')[0].slice(0, 120); rec.status = 'NOT TESTED'; rec.note = (rec.note ? rec.note + ' ' : '') + 'Capture failed: ' + rec.error; }
  return rec;
}
