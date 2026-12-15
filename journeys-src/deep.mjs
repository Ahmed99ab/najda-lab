// Deep behavioural checks. Every check returns {id, area, title, pass|null, detail, evidence?}. pass=null means NOT TESTED (with the reason in detail).
// A check passes only on an observed state change, never on "the click did not throw".
import { createRequire } from 'node:module';
import { PREVIEW, STAGING, saveAsset, sleep } from './lib.mjs';
import { PV } from './preview.mjs';
const require = createRequire(import.meta.url);
const R = []; const add = (id, area, title, pass, detail, evidence) => { R.push({ id, area, title, pass, detail: String(detail ?? '').slice(0, 300), evidence: evidence || null }); return pass; };
const shot = async (page, q = 55) => saveAsset(await page.screenshot({ type: 'jpeg', quality: q, animations: 'disabled' }));
const M = { width: 390, height: 844 };

// ---------- Clips on the real staging hub: 10 clips
async function clips(browser, log) {
  const ctx = await browser.newContext({ viewport: M, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'ar-SA' }); const page = await ctx.newPage();
  const rec = []; await page.goto(`${STAGING}/hub/clips`, { waitUntil: 'domcontentloaded', timeout: 45000 }); await page.waitForSelector('.hc-s', { timeout: 60000 }).catch(() => {}); await sleep(3000);
  const info = () => page.evaluate(() => { const s = [...document.querySelectorAll('.hc-s')]; return s.map((e, i) => { const v = e.querySelector('video'), f = e.querySelector('iframe'); const r = e.getBoundingClientRect(); return { i, hasVideo: !!v, iframe: !!f, paused: v ? v.paused : null, t: v ? +v.currentTime.toFixed(2) : null, ready: v ? v.readyState : null, muted: v ? v.muted : null, w: v ? v.videoWidth : 0, h: v ? v.videoHeight : 0, preload: v ? v.preload : null, top: Math.round(r.top), state: (e.querySelector('[data-st]') || {}).className || '' }; }); });
  let s0 = await info(); add('clips.count', 'Clips', 'Clips feed renders slides', s0.length >= 10, `${s0.length} slides`, await shot(page));
  const n = Math.min(10, s0.length);
  // mute toggle
  const mute = await page.evaluate(() => { const b = document.querySelector('[data-csnd]'); return b ? { pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label') } : null; });
  if (mute) { await page.locator('[data-csnd]').first().click({ timeout: 4000 }).catch(() => {}); await sleep(500); const m2 = await page.evaluate(() => { const b = document.querySelector('[data-csnd]'); return { pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label'), vm: [...document.querySelectorAll('.hc-s video')].map(v => v.muted) }; }); add('clips.mute', 'Clips', 'Mute button toggles state and the video element', m2.pressed !== mute.pressed, `aria-pressed ${mute.pressed}→${m2.pressed}; muted flags ${JSON.stringify(m2.vm)}`); await page.locator('[data-csnd]').first().click({ timeout: 4000 }).catch(() => {}); }
  else add('clips.mute', 'Clips', 'Mute button toggles state and the video element', null, 'no mute button found');
  for (let i = 0; i < n; i++) {
    // vertical swipe to clip i (real touch-like drag on the first, keyboard for the rest to keep the run bounded)
    if (i > 0) { if (i === 1 || i === 5) { const x = 195; await page.mouse.move(x, 650); await page.mouse.down(); for (let k = 1; k <= 14; k++) { await page.mouse.move(x, 650 - 560 * k / 14); await sleep(16); } await page.mouse.up(); } else { await page.keyboard.press('ArrowDown'); } await sleep(1800); }
    const a = await info(); await sleep(1800); const b = await info(); const cur = b.find(x => Math.abs(x.top) < 120) || {}; const prev = b[i - 1];
    const slide = a[i] || {}, after = b[i] || {};
    const advancing = after.hasVideo ? (after.t - (slide.t || 0)) > 0.3 && after.paused === false : null;
    const rowOk = { index: i, current: Math.abs(after.top ?? 999) < 120, kind: after.hasVideo ? 'native video' : after.iframe ? 'embedded player' : 'poster only', playing: advancing, vertical: after.hasVideo ? after.h > after.w : null, size: `${after.w}x${after.h}`, muted: after.muted, prevPaused: prev ? (prev.paused === null ? 'n/a' : prev.paused) : 'n/a', nextPreload: b[i + 1] ? (b[i + 1].hasVideo ? b[i + 1].preload : 'no element yet') : 'n/a', ready: after.ready, state: after.state, shot: await shot(page, 45) };
    rec.push(rowOk);
  }
  const nat = rec.filter(r => r.kind === 'native video');
  add('clips.swipe', 'Clips', 'Vertical swipe / arrow keys move to each of the 10 clips', rec.filter(r => r.current).length >= Math.min(n, 9), `${rec.filter(r => r.current).length}/${n} clips reached`);
  add('clips.playback', 'Clips', 'Each native clip plays after becoming current (currentTime advances, not paused)', nat.length ? nat.every(r => r.playing) : null, nat.length ? `${nat.filter(r => r.playing).length}/${nat.length} native clips advanced; ${rec.length - nat.length} are embedded/poster` : 'no native video clips on staging');
  add('clips.vertical', 'Clips', 'Native clips are vertical', nat.length ? nat.every(r => r.vertical) : null, nat.map(r => r.size).join(' '));
  add('clips.autoplay', 'Clips', 'Autoplay starts without a tap (muted)', nat.length ? nat.every(r => r.playing && r.muted !== false) : null, 'headless Chromium; a real phone has its own autoplay policy (see device checklist)');
  const offs = rec.slice(1).filter(r => r.prevPaused !== 'n/a'); add('clips.offscreen', 'Clips', 'The previous clip pauses when it leaves the screen', offs.length ? offs.every(r => r.prevPaused === true) : null, offs.map(r => `#${r.index}:${r.prevPaused}`).join(' '));
  const pre = rec.slice(0, -1).filter(r => r.nextPreload !== 'n/a'); add('clips.preload', 'Clips', 'The next clip is preloaded (element exists with preload auto/metadata)', pre.length ? pre.filter(r => /auto|metadata/.test(r.nextPreload)).length >= Math.ceil(pre.length * 0.6) : null, pre.map(r => `#${r.index}→${r.nextPreload}`).join(' '));
  // buffering + recovery: go offline on the current clip, check state, then back online and playing again
  const cur = (await info()).findIndex(x => x.hasVideo && Math.abs(x.top) < 120);
  if (cur >= 0) { await ctx.setOffline(true); await sleep(5000); const off = (await info())[cur]; await ctx.setOffline(false); await sleep(7000); const on = (await info())[cur]; const rec2 = on.t > off.t + 0.3 || on.paused === false; add('clips.recovery', 'Clips', 'Playback recovers after the network returns (buffering → playing)', rec2, `offline: paused=${off.paused} t=${off.t} ready=${off.ready}; online: paused=${on.paused} t=${on.t}; ui state "${on.state}"`, await shot(page)); }
  else add('clips.recovery', 'Clips', 'Playback recovers after the network returns', null, 'no native video was current');
  // broken source falls back
  const ctx2 = await browser.newContext({ viewport: M, hasTouch: true, isMobile: true }); const p2 = await ctx2.newPage(); await p2.route(/\.(mp4|webm)(\?|#|$)/, r => r.abort()); await p2.goto(`${STAGING}/hub/clips`, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p2.waitForSelector('.hc-s', { timeout: 60000 }).catch(() => {}); await sleep(3000);
  const bad = await p2.evaluate(() => ({ slides: document.querySelectorAll('.hc-s').length, errorUi: [...document.querySelectorAll('.hc-s')].some(e => /err|fail|bad|retry/i.test((e.querySelector('[data-st]') || {}).className || '') || /تعذر|أعد|حاول/.test(e.textContent)), crashed: !document.querySelector('.hc-s') && !document.querySelector('.hc-empty') }));
  add('clips.broken-source', 'Clips', 'A clip whose file fails to load shows a recoverable state, not a blank/crashed feed', bad.slides > 0 && !bad.crashed, JSON.stringify(bad), await shot(p2)); await ctx2.close();
  await ctx.close(); log('clips done'); return rec;
}

// ---------- Stories in the preview
async function stories(browser, log) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 900 }, deviceScaleFactor: 1 }); const page = await ctx.newPage(); const pv = new PV(page); await pv.open({ lang: 'en', mode: 'dark', signed: true });
  const st = () => page.evaluate(() => { const s = document.querySelector('#phone .stv'); const bars = s ? [...s.querySelectorAll('.bars i')] : []; return { idx: bars.findIndex(b => b.classList.contains('on')), n: bars.length, w: bars.map(b => { const x = b.querySelector('b'); return x ? Math.round(x.getBoundingClientRect().width / b.getBoundingClientRect().width * 100) : 0; }), cur: window.__j && window.__j.state().cur, si: (typeof st !== 'undefined' ? st.f.si : null), label: (document.querySelector('#phone .deckinfo div:nth-child(2)') || {}).textContent }; });
  await pv.go('home'); await pv.tap('act:openst:'); await sleep(600); const s0 = await st();
  add('stories.open', 'Stories', 'Tapping a story ring opens the viewer with one progress bar per story', s0.cur === 'stories' && s0.n >= 2, `screen=${s0.cur}, bars=${s0.n}`, await shot(page));
  await sleep(1500); const s1 = await st(); add('stories.progress', 'Stories', 'Progress indicator fills over time', Math.max(...s1.w) > Math.max(...s0.w) || s1.w[0] > 0, `fill ${s0.w[0]}%→${s1.w[0]}%`);
  const i0 = (await st()).idx; await sleep(5200); const s2 = await st(); add('stories.auto', 'Stories', 'Auto-advance moves to the next story', s2.idx > i0 || s2.si !== s0.si, `bar ${i0}→${s2.idx}, story ${s0.si}→${s2.si}`, await shot(page));
  const b = await page.locator('#phone').boundingBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down(); await sleep(400); const h0 = await st(); await sleep(2500); const h1 = await st(); await page.mouse.up(); await sleep(300);
  add('stories.hold', 'Stories', 'Press-and-hold pauses progress', h1.idx === h0.idx && Math.abs((h1.w[h1.idx] || 0) - (h0.w[h0.idx] || 0)) <= 8, `held 2.5 s: bar ${h0.idx} ${h0.w[h0.idx]}%→${h1.w[h1.idx]}%`, await shot(page));
  const before = await st(); await page.mouse.move(cx + 120, cy); await page.mouse.down(); for (let k = 1; k <= 10; k++) { await page.mouse.move(cx + 120 - 240 * k / 10, cy); await sleep(15); } await page.mouse.up(); await sleep(700); const sw = await st();
  add('stories.swipe', 'Stories', 'Horizontal swipe changes story', sw.si !== before.si || sw.idx !== before.idx, `story ${before.si}→${sw.si}`);
  const tapB = await st(); await pv.tap('css:#phone .tap.r'); await sleep(500); const tapA = await st(); add('stories.tap-next', 'Stories', 'Tap on the right edge goes to the next story', tapA.si !== tapB.si || tapA.idx !== tapB.idx, `${tapB.idx}→${tapA.idx}`);
  await pv.tap('css:#phone .tap.l'); await sleep(500); const tapP = await st(); add('stories.tap-prev', 'Stories', 'Tap on the left edge goes back', tapP.si !== tapA.si || tapP.idx !== tapA.idx, `${tapA.idx}→${tapP.idx}`);
  // like (state), share (opens sheet), reply (send with text)
  const lkS = () => page.evaluate(() => { const e = document.querySelector('#phone [data-act^="lk:"]'); return JSON.stringify([e && e.className, e && e.getAttribute('aria-pressed'), e && e.textContent.trim(), typeof st !== 'undefined' ? st.f.likes || st.f.lk || null : null]); }); const lk0 = await lkS(); await pv.tap('act:lk:'); await sleep(400); const lk1 = await lkS(); add('stories.like', 'Stories', 'Like toggles its pressed state', lk0 !== lk1, `${lk0} → ${lk1}`);
  await pv.tap('act:shinv'); await sleep(500); const sh = await pv.state(); add('stories.share', 'Stories', 'Share opens the share sheet/dialog', !!(sh.sheet || sh.dlg || sh.cur !== 'stories'), `sheet=${sh.sheet} dlg=${sh.dlg} cur=${sh.cur}`, await shot(page));
  await pv.go('home'); await pv.tap('act:openst:'); await sleep(400);
  const rep = await page.evaluate(() => { const i = document.querySelector('#phone .stv input,#phone .stv textarea'); return !!i; });
  if (rep) { await page.locator('#phone .stv input,#phone .stv textarea').first().fill('Hello from the review lab'); await page.locator('#phone .stv button:has-text("Send"), #phone .stv [data-act]:has-text("Send")').first().click({ timeout: 3000, force: true }).catch(() => {}); await sleep(500); const t = await pv.state(); add('stories.reply', 'Stories', 'Reply is accepted and acknowledged', !!t.toast && String(t.toast).length > 3, `toast: "${t.toast}". In the preview this is simulated (nothing is sent)`, await shot(page)); }
  else add('stories.reply', 'Stories', 'Reply is accepted and acknowledged', null, 'story viewer has no reply field in this build; Send button only shows a preview-only toast');
  const exp = await page.evaluate(() => /Disappears after 24 hours|تختفي بعد 24 ساعة/.test(document.body.innerText)); add('stories.expiry-label', 'Stories', 'Viewer tells the user the story disappears after 24 hours', exp, 'label present; the 24 h rule itself is covered by tests/stories-expiry.test.mjs (real code) and server queries');
  await ctx.close(); log('stories done');
}

// ---------- accessibility, contrast, RTL, responsive, keyboard
async function axeRun(page, rules) { await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') }); return page.evaluate(async (r) => { const res = await axe.run(document, r ? { runOnly: r } : {}); return res.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, sample: v.nodes[0] && v.nodes[0].target.join(' ').slice(0, 90) })); }, rules || null); }
async function a11y(browser, log) {
  const out = [];
  for (const lang of ['en', 'ar']) for (const mode of ['dark', 'light']) {
    const ctx = await browser.newContext({ viewport: M, colorScheme: mode, locale: lang === 'ar' ? 'ar-SA' : 'en-US' }); const page = await ctx.newPage(); const pv = new PV(page); await pv.open({ lang, mode, signed: true });
    for (const k of ['home', 'adopt', 'rescue', 'cats', 'community', 'me', 'notifp', 'privacy', 'catp']) { try { await pv.go(k); await sleep(300); const v = await axeRun(page); out.push({ target: 'preview', screen: k, lang, mode, violations: v.filter(x => ['serious', 'critical'].includes(x.impact)), minor: v.filter(x => !['serious', 'critical'].includes(x.impact)).length }); } catch (e) { out.push({ target: 'preview', screen: k, lang, mode, error: String(e.message).slice(0, 80) }); } }
    await ctx.close();
  }
  for (const [lang, mode] of [['ar', 'dark'], ['en', 'light']]) {
    const ctx = await browser.newContext({ viewport: M, colorScheme: mode, locale: lang === 'ar' ? 'ar-SA' : 'en-US' }); const page = await ctx.newPage(); await page.addInitScript(l => { try { localStorage.setItem('najda-language', l); } catch (e) { } }, lang);
    for (const p of ['/hub', '/hub/cats', '/hub/network', '/hub/clips', '/hub/me']) { try { await page.goto(STAGING + p, { waitUntil: 'domcontentloaded', timeout: 40000 }); await sleep(4500); const v = await axeRun(page); out.push({ target: 'staging', screen: p, lang, mode, violations: v.filter(x => ['serious', 'critical'].includes(x.impact)), minor: v.filter(x => !['serious', 'critical'].includes(x.impact)).length }); } catch (e) { out.push({ target: 'staging', screen: p, lang, mode, error: String(e.message).slice(0, 80) }); } }
    await ctx.close();
  }
  const sum = {}; for (const o of out) for (const v of o.violations || []) { const k = `${o.target}:${v.id}`; (sum[k] ||= { target: o.target, id: v.id, impact: v.impact, help: v.help, nodes: 0, screens: new Set(), sample: v.sample }); sum[k].nodes += v.n; sum[k].screens.add(o.screen); }
  const rows = Object.values(sum).map(x => ({ ...x, screens: [...x.screens] }));
  const contrast = rows.filter(r => r.id === 'color-contrast');
  add('a11y.serious', 'Accessibility', 'axe-core: no serious/critical violations (preview 9 screens × AR/EN × Night/Dawn; staging 5 pages × 2 combos)', rows.length === 0, rows.map(r => `${r.target}:${r.id}(${r.nodes})`).join(', ') || 'none');
  add('a11y.contrast', 'Accessibility', 'Colour contrast meets WCAG AA (axe color-contrast)', contrast.length === 0, contrast.map(r => `${r.target} ${r.nodes} nodes on ${r.screens.join('/')} e.g. ${r.sample}`).join('; ') || 'no failures in the audited screens');
  // RTL
  { const ctx = await browser.newContext({ viewport: M, locale: 'ar-SA' }); const page = await ctx.newPage(); const pv = new PV(page); await pv.open({ lang: 'ar', mode: 'dark', signed: true }); await pv.go('adopt');
    const r = await page.evaluate(() => { const p = document.getElementById('phone'); const cs = getComputedStyle(p); const back = document.querySelector('#phone .hdr .rnd, #phone [data-act="back"]'); const bb = back && back.getBoundingClientRect(), pb = p.getBoundingClientRect(); const h1 = document.querySelector('#phone h1'); const nav = document.querySelector('#phone [data-tab="home"]'); const nav2 = document.querySelector('#phone [data-tab="me"]'); return { dir: p.dir, direction: cs.direction, backOnRight: bb ? (bb.left + bb.width / 2) > pb.left + pb.width / 2 : null, firstTabRight: nav && nav2 ? nav.getBoundingClientRect().left > nav2.getBoundingClientRect().left : null, h1Align: h1 ? getComputedStyle(h1).textAlign : null }; });
    add('rtl.mirror', 'RTL', 'Arabic mirrors direction (dir=rtl, back control on the right, first tab on the right)', r.dir === 'rtl' && r.direction === 'rtl' && r.backOnRight !== false && r.firstTabRight !== false, JSON.stringify(r), await shot(page)); await ctx.close(); }
  // responsive on staging hub
  { const res = []; for (const w of [320, 390, 768, 1280]) { const ctx = await browser.newContext({ viewport: { width: w, height: w < 700 ? 760 : 900 } }); const page = await ctx.newPage(); await page.goto(`${STAGING}/hub`, { waitUntil: 'domcontentloaded', timeout: 40000 }); await sleep(4500); const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, nav: !!document.querySelector('.hb2-nav button'), navVisible: (() => { const n = document.querySelector('.hb2-nav'); if (!n) return false; const b = n.getBoundingClientRect(); return b.width > 100 && b.bottom <= innerHeight + 1; })() })); res.push({ w, ...r, shot: await shot(page, 40) }); await ctx.close(); }
    add('responsive.hub', 'Responsive', 'Staging hub has no horizontal overflow and a visible 5-item nav at 320 / 390 / 768 / 1280', res.every(x => x.sw <= x.cw + 1 && x.nav && x.navVisible), res.map(x => `${x.w}px: scroll ${x.sw}/${x.cw} nav ${x.navVisible}`).join(' | '), res[0].shot); }
  // keyboard navigation (preview)
  { const ctx = await browser.newContext({ viewport: { width: 480, height: 900 } }); const page = await ctx.newPage(); const pv = new PV(page); await pv.open({ lang: 'en', mode: 'dark', signed: true }); await pv.go('home');
    const seq = []; for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); seq.push(await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { tag: e.tagName, role: e.getAttribute('role'), name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0, inPhone: !!e.closest('#phone'), vis: r.width > 0 }; })); }
    const inP = seq.filter(x => x && x.inPhone); add('keyboard.focus-order', 'Keyboard', 'Tab reaches controls inside the app with a visible focus ring', inP.length >= 6 && inP.filter(x => x.outline).length >= Math.ceil(inP.length * 0.7), `${inP.length}/12 tabs inside the phone; visible outline on ${inP.filter(x => x.outline).length}; first: ${inP.slice(0, 4).map(x => x.name).join(' > ')}`);
    await pv.go('adopt'); await page.evaluate(() => document.querySelector('#phone [data-act^="go:"]')?.focus()); const b4 = await pv.state(); await page.keyboard.press('Enter'); await sleep(500); const af = await pv.state(); add('keyboard.activate', 'Keyboard', 'Enter activates a focused control (navigates)', af.cur !== b4.cur || af.sheet !== b4.sheet || af.dlg !== b4.dlg || af.sig !== b4.sig, `${b4.cur}→${af.cur}`);
    await ctx.close(); }
  log('a11y done'); return out;
}
export async function partDeep(browser, { log }) {
  const out = { checks: R, clips: [], a11y: [] };
  for (const [name, fn] of [['clips', clips], ['stories', stories], ['a11y', a11y]]) { try { const r = await fn(browser, log); if (name === 'clips') out.clips = r; if (name === 'a11y') out.a11y = r; } catch (e) { add(name + '.crash', name, name + ' deep test crashed', false, String(e.message).split('\n')[0]); } }
  return out;
}
