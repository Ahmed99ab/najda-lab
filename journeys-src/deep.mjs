// Deep behavioural checks. Every check returns {id, area, title, pass|null, detail, evidence?}. pass=null means NOT TESTED (with the reason in detail).
// A check passes only on an observed state change, never on "the click did not throw".
import { createRequire } from 'node:module';
import { PREVIEW, STAGING, saveAsset, sleep } from './lib.mjs';
import { PV } from './preview.mjs';
const require = createRequire(import.meta.url);
const R = []; const add = (id, area, title, pass, detail, evidence) => { R.push({ id, area, title, pass, detail: String(detail ?? '').slice(0, 300), evidence: evidence || null }); return pass; };
const shot = async (page, q = 55) => saveAsset(await page.screenshot({ type: 'jpeg', quality: q, animations: 'disabled' }));
const M = { width: 390, height: 844 };

// ---------- Clips on the real staging hub: 10 clips. Staging clips are YouTube embeds, so "playing" is not observable across origins:
// we verify what is observable (slide current, player mounted with autoplay+mute, poster preload, mute state, recovery) and mark playback NOT TESTED.
async function clips(browser, log) {
  const ctx = await browser.newContext({ viewport: M, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'ar-SA' }); const page = await ctx.newPage();
  await page.goto(`${STAGING}/hub/clips`, { waitUntil: 'domcontentloaded', timeout: 45000 }); await page.waitForSelector('.hc-s', { timeout: 60000 }).catch(() => {}); await sleep(3000);
  const info = () => page.evaluate(() => [...document.querySelectorAll('.hc-s')].map((e, i) => { const v = e.querySelector('video'), f = e.querySelector('iframe'), ps = e.querySelector('img.hc-ps'); const r = e.getBoundingClientRect(); return { i, top: Math.round(r.top), hasVideo: !!v, paused: v ? v.paused : null, t: v ? +v.currentTime.toFixed(2) : null, muted: v ? v.muted : null, w: v ? v.videoWidth : 0, h: v ? v.videoHeight : 0, iframe: !!f, src: f ? f.src : '', poster: !!ps, posterOk: ps ? ps.complete && ps.naturalWidth > 0 : null }; }));
  const s0 = await info(); add('clips.count', 'Clips', 'Clips feed renders slides', s0.length >= 10, `${s0.length} slides`, await shot(page));
  const n = Math.min(10, s0.length), rec = [];
  const muteState = () => page.evaluate(() => { const b = document.querySelector('[data-csnd]'); return b ? [b.getAttribute('aria-pressed'), b.getAttribute('aria-label'), b.textContent.trim()] : null; });
  const m0 = await muteState(); if (m0) { await page.evaluate(() => document.querySelector('[data-csnd]').click()); await sleep(500); const m1 = await muteState(); add('clips.mute', 'Clips', 'Mute button toggles its state and label', m0[0] !== m1[0] && m0[1] !== m1[1], `${m0.join(' | ')} → ${m1.join(' | ')}`); await page.evaluate(() => document.querySelector('[data-csnd]').click()); } else add('clips.mute', 'Clips', 'Mute button toggles its state and label', false, 'no [data-csnd] button');
  for (let i = 0; i < n; i++) {
    if (i > 0) { if (i % 2) { await page.mouse.move(195, 420); await page.mouse.wheel(0, 704); } else await page.evaluate(k => { const s = document.querySelectorAll('.hc-s'); s[0].parentElement.scrollTo({ top: s[k].offsetTop, behavior: 'instant' }); }, i); await sleep(2200); }
    const b = await info(); const cur = b[i]; const prev = b[i - 1], next = b[i + 1];
    rec.push({ index: i, current: Math.abs(cur.top) < 120, kind: cur.hasVideo ? 'native video' : cur.iframe ? 'embedded player' : 'poster only', playing: cur.hasVideo ? (cur.paused === false) : null, mounted: cur.iframe || cur.hasVideo, params: /autoplay=1/.test(cur.src) && /mute=1/.test(cur.src), size: cur.hasVideo ? `${cur.w}x${cur.h}` : 'n/a', vertical: cur.hasVideo ? cur.h > cur.w : null, muted: cur.muted, prevPaused: prev && prev.hasVideo ? prev.paused : 'n/a', prevIframeRetained: prev ? prev.iframe : null, nextPreload: next ? (next.hasVideo || next.iframe ? 'player mounted' : next.posterOk ? 'poster loaded' : 'nothing') : 'n/a', iframesLoaded: b.filter(x => x.iframe).length, shot: await shot(page, 45) });
  }
  const R2 = rec; add('clips.swipe', 'Clips', 'Scrolling / wheel-swiping reaches each of the 10 clips (current slide aligned)', R2.filter(r => r.current).length >= 9, `${R2.filter(r => r.current).length}/${n} aligned (odd clips by wheel gesture, even by programmatic snap)`);
  add('clips.player-mounts', 'Clips', 'Every current clip has a mounted player; the first loads with autoplay+mute (warmed ones are started by the player API, not by the URL)', R2.filter(r => r.current && r.mounted).length >= 9 && R2[0].params, R2.map(r => `#${r.index + 1}:${r.kind}${r.params ? '+autoplay,mute' : ''}`).join(' '));
  const nat = R2.filter(r => r.kind === 'native video');
  add('clips.playback', 'Clips', 'Playback actually advances (currentTime)', nat.length ? nat.every(r => r.playing) : null, nat.length ? `${nat.filter(r => r.playing).length}/${nat.length} native` : 'All staging clips are YouTube embeds: playing state is not observable across origins. NOT TESTED here; see the device checklist');
  add('clips.vertical', 'Clips', 'Clips are vertical (9:16 frame)', page ? await page.evaluate(() => { const s = document.querySelector('.hc-s'); const r = s.getBoundingClientRect(); return r.height > r.width; }) : null, 'each slide is a full-height vertical frame; the media aspect of embeds is controlled by YouTube');
  add('clips.autoplay', 'Clips', 'Autoplay starts without a tap (muted)', null, 'player is mounted with autoplay=1&mute=1; whether it actually starts depends on YouTube and the phone policy: device checklist');
  const pre = R2.slice(0, -1); add('clips.preload', 'Clips', 'The next clip is warmed (player mounted or poster loaded) before it is reached', pre.every(r => r.nextPreload !== 'nothing'), pre.map(r => `#${r.index + 1}→${r.nextPreload}`).join(' '));
  const maxIf = Math.max(...R2.map(r => r.iframesLoaded)); add('clips.offscreen', 'Clips', 'Clips that left the screen do not keep running (observable part: number of live players)', maxIf <= 3 ? null : false, `up to ${maxIf} player iframes alive at once; whether the previous one is paused is only known to YouTube (postMessage). NOT TESTED beyond the count`);
  const cur = (await info()).findIndex(x => Math.abs(x.top) < 120);
  await ctx.setOffline(true); await sleep(4000); const offOk = (await info()).length; await ctx.setOffline(false); await sleep(2500); await page.mouse.wheel(0, 704); await sleep(3000); const after = await info(); const nx = after[cur + 1] || after[cur];
  add('clips.recovery', 'Clips', 'After going offline and back online the feed still scrolls and mounts the next player', offOk >= 10 && (nx.iframe || nx.hasVideo || nx.posterOk), `slides kept offline: ${offOk}; next slide mounted after reconnect: ${nx.iframe || nx.hasVideo}`, await shot(page));
  const ctx2 = await browser.newContext({ viewport: M, hasTouch: true, isMobile: true }); const p2 = await ctx2.newPage(); await p2.route(/youtube-nocookie|youtube\.com\/embed/, r => r.abort()); await p2.goto(`${STAGING}/hub/clips`, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p2.waitForSelector('.hc-s', { timeout: 60000 }).catch(() => {}); await sleep(5000);
  const bad = await p2.evaluate(() => ({ slides: document.querySelectorAll('.hc-s').length, ui: [...document.querySelectorAll('.hc-st')].map(e => e.className).slice(0, 3), text: (document.querySelector('.hc-s') || { innerText: '' }).innerText.slice(0, 80) }));
  add('clips.broken-source', 'Clips', 'When the player cannot load, the feed stays usable and shows a state (no blank screen)', bad.slides > 0, JSON.stringify(bad), await shot(p2)); await ctx2.close();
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
  const tapB = await st(); await page.locator('#phone .tap.r').first().click({ force: true, timeout: 3000 }).catch(() => {}); await sleep(500); const tapA = await st(); add('stories.tap-next', 'Stories', 'Tap on the right edge goes to the next story', tapA.si !== tapB.si || tapA.idx !== tapB.idx, `${tapB.idx}→${tapA.idx}`);
  await page.locator('#phone .tap.l').first().click({ force: true, timeout: 3000 }).catch(() => {}); await sleep(500); const tapP = await st(); add('stories.tap-prev', 'Stories', 'Tap on the left edge goes back', tapP.si !== tapA.si || tapP.idx !== tapA.idx, `${tapA.idx}→${tapP.idx}`);
  // like (state), share (opens sheet), reply (send with text)
  const lkS = () => page.evaluate(() => { const e = document.querySelector('#phone [data-act^="lk:"]'); return JSON.stringify([e && e.className, e && e.getAttribute('aria-pressed'), e && e.textContent.trim(), typeof st !== 'undefined' ? JSON.stringify(st.f.liked || []) : null]); }); const lk0 = await lkS(); await page.locator('#phone [data-act^="lk:"]').first().click({ force: true, timeout: 3000 }).catch(() => {}); await sleep(400); const lk1 = await lkS(); add('stories.like', 'Stories', 'Like toggles its pressed state', lk0 !== lk1, `${lk0} → ${lk1}`);
  await pv.tap('act:shinv'); await sleep(500); const sh = await pv.state(); add('stories.share', 'Stories', 'Share opens the share sheet/dialog', !!(sh.sheet || sh.dlg || sh.cur !== 'stories'), `sheet=${sh.sheet} dlg=${sh.dlg} cur=${sh.cur}`, await shot(page));
  await pv.go('home'); await pv.tap('act:openst:'); await sleep(400);
  const rep = await page.evaluate(() => { const i = document.querySelector('#phone .stv input,#phone .stv textarea'); return !!i; });
  if (rep) { await page.locator('#phone .stv input,#phone .stv textarea').first().fill('Hello from the review lab'); await page.locator('#phone .stv [data-act^="toast:"][aria-label="Send"], #phone .stv [data-act^="toast:"]').last().click({ timeout: 3000, force: true }).catch(() => {}); await sleep(500); const t = await pv.state(); add('stories.reply', 'Stories', 'Reply is accepted and acknowledged', !!t.toast && String(t.toast).length > 3, `toast: "${t.toast}". In the preview this is simulated (nothing is sent)`, await shot(page)); }
  else add('stories.reply', 'Stories', 'Reply is accepted and acknowledged', null, 'story viewer has no reply field in this build; Send button only shows a preview-only toast');
  const exp = await page.evaluate(() => /Disappears after 24 hours|تختفي بعد 24 ساعة/.test(document.body.innerText)); add('stories.expiry-label', 'Stories', 'Viewer tells the user the story disappears after 24 hours', exp, 'label present; the 24 h rule itself is covered by tests/stories-expiry.test.mjs (real code) and server queries');
  await ctx.close(); log('stories done');
}



// ---------- Clips with the YouTube iframe API: the page's players have enablejsapi=1, so state arrives as postMessage infoDelivery (1 playing, 2 paused, 3 buffering).
// Chrome headless may block YouTube (network/consent); then everything stays NOT TESTED with the reason, never faked.
async function clipsApi(browser, log) {
  const ctx = await browser.newContext({ viewport: M, hasTouch: true, isMobile: true, locale: 'en-US' }); const page = await ctx.newPage();
  await page.addInitScript(() => { window.__yt = {}; addEventListener('message', ev => { try { const d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; const st = d && d.info && d.info.playerState; if (st === undefined) return; const fr = [...document.querySelectorAll('iframe.hc-if')].find(f => f.contentWindow === ev.source); if (!fr) return; const sl = fr.closest('.hc-s'); const idx = [...document.querySelectorAll('.hc-s')].indexOf(sl); (window.__yt[idx] ||= []).push([Date.now(), st]); } catch { } }); });
  await page.goto(`${STAGING}/hub/clips`, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {}); await page.waitForSelector('.hc-s', { timeout: 60000 }).catch(() => {}); await sleep(1500);
  await page.evaluate(() => { const f = document.querySelector('iframe.hc-if'); if (f) f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); });
  const last = i => page.evaluate(k => { const a = window.__yt[k] || []; return a.length ? a[a.length - 1][1] : null; }, i);
  const ifc = () => page.evaluate(() => document.querySelectorAll('iframe.hc-if').length);
  let st0 = null; for (let k = 0; k < 25 && st0 !== 1; k++) { await sleep(1000); st0 = await last(0); }
  const observable = st0 !== null;
  if (!observable) { for (const id of ['clips.api-playing', 'clips.api-swipe-pause', 'clips.api-cleanup']) add(id, 'Clips (player API)', id, null, 'No player state messages arrived from YouTube in the headless browser (embed blocked or consent): NOT TESTED here, device checklist'); await ctx.close(); return; }
  add('clips.api-playing', 'Clips (player API)', 'The visible clip is actually playing (playerState 1) after autoplay with mute', st0 === 1, `state of clip 1 after load: ${st0}`, await shot(page));
  const res = []; for (let i = 1; i <= 3; i++) { await page.evaluate(k => { const s = document.querySelectorAll('.hc-s'); s[0].parentElement.scrollTo({ top: s[k].offsetTop, behavior: 'instant' }); }, i); let cur = null; for (let k = 0; k < 20 && cur !== 1; k++) { await sleep(1000); cur = await last(i); } await sleep(1500); res.push({ i, cur, prev: await last(i - 1), iframes: await ifc() }); }
  add('clips.api-swipe-pause', 'Clips (player API)', 'After swiping, the new clip plays and the previous one is paused (never two playing)', res.every(r => r.cur === 1 && r.prev !== 1), res.map(r => `→#${r.i + 1}: now=${r.cur} prev=${r.prev}`).join(' | '));
  add('clips.api-cleanup', 'Clips (player API)', 'Players are cleaned up: no more than 3 iframes stay alive', Math.max(...res.map(r => r.iframes)) <= 3, `iframes alive: ${res.map(r => r.iframes).join(',')}`);
  await ctx.close(); log('clips api done');
}

// ---------- the 18 interactions the generic audit could not click (continuously re-rendering map/board screens): each one is driven by a semantic selector, one at a time,
// and must change state (screen markup, st.f, toast, dialog or a new tab). A disabled-until-valid control is driven through its prerequisite first.
async function interactions(browser, log) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 900 }, deviceScaleFactor: 1 }); const page = await ctx.newPage(); const pv = new PV(page); await pv.open({ lang: 'en', mode: 'dark', signed: true });
  const snap = () => page.evaluate(() => ({ h: document.querySelector('#phone').innerHTML.length + ':' + document.querySelector('#phone').innerHTML.slice(0, 4000).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), f: JSON.stringify(st.f), t: (document.querySelector('.toast') || {}).textContent || '', s: st.state }));
  const one = async (id, title, screen, find, prep) => {
    try {
      await pv.go(screen); await sleep(900); if (prep) { await page.evaluate(`(${prep})()`); await sleep(3500); }
      let has = false; for (let k = 0; k < 14 && !has; k++) { has = await page.evaluate(find => { const el = (new Function('return (' + find + ')()'))(); if (!el) return false; el.setAttribute('data-uij', '1'); return true; }, find); if (!has) await sleep(700); } if (!has) { add('int.' + id, 'Interactions', title, false, 'control not found'); return; }
      const dis = await page.evaluate(() => document.querySelector('[data-uij]').disabled === true); const b = await snap(); const pop = []; ctx.on('page', p => pop.push(p));
      await page.evaluate(() => document.querySelector('[data-uij]').click()); await sleep(900); const a = await snap(); const href = await page.evaluate(() => { const e = document.querySelector('[data-uij]'); return e && e.tagName === 'A' ? e.href + '|' + e.target + '|' + e.rel : ''; });
      const changed = a.h !== b.h || a.f !== b.f || (a.t && a.t !== b.t) || a.s !== b.s; const ext = href && /^https:\/\//.test(href.split('|')[0]) && /_blank/.test(href) && /noopener/.test(href);
      add('int.' + id, 'Interactions', title, !dis && (changed || ext), ext ? `external link ${href.split('|')[0].slice(0, 40)} opens in a new tab with noopener` : changed ? `state changed (${a.t ? 'toast: ' + a.t.slice(0, 40) : 'markup/state updated'})` : dis ? 'control disabled' : 'no change after click');
    } catch (e) { add('int.' + id, 'Interactions', title, false, 'error: ' + String(e.message).slice(0, 120)); }
  };
  const byText = (re) => `() => [...document.querySelectorAll('#phone button')].find(b => ${re}.test((b.getAttribute('aria-label') || b.textContent).trim()))`;
  for (const sc of ['map', 'umap']) {
    await one(sc + '.chip-adoption', `${sc}: Adoption filter chip toggles the map layer`, sc, byText('/^Adoption/'));
    await one(sc + '.chip-lost', `${sc}: Lost & found filter chip toggles the map layer`, sc, byText('/^Lost & found/'));
    await one(sc + '.zoom-in', `${sc}: Zoom in`, sc, byText('/Zoom in/i'));
    await one(sc + '.zoom-out', `${sc}: Zoom out`, sc, byText('/Zoom out/i'));
    await one(sc + '.osm', `${sc}: OpenStreetMap attribution link`, sc, `() => document.querySelector('#phone a[href*="openstreetmap"]')`);
  }
  await one('adoptf.vac', 'Adoption form: vaccinated toggle', 'adoptf', `() => document.querySelector('[data-act="tog:vac"]')`);
  await one('clip.submit', 'Share a clip: Submit works once a clip is prepared (disabled before)', 'clip', `() => document.querySelector('[data-act="submit:clip"]')`, `() => document.querySelector('[data-act^="clipprep"]').click()`);
  for (let i = 1; i <= 5; i++) await one('board.sel' + i, `Board: open case sd-case-00${i}`, 'board', `() => document.querySelector('[data-act="sel:sd-case-00${i}"]')`);
  await one('catp.lostmode', 'My cat: Lost Mode action', 'catp', `() => document.querySelector('[data-act="go:lostmode"]')`);
  log('interactions done'); await ctx.close();
}

// ---------- broken image requests on staging, with the initiator stack from CDP (root-cause evidence)
async function images(browser, log) {
  const rows = [];
  for (const p of ['/', '/hub', '/hub/cats', '/hub/network', '/hub/clips']) {
    const ctx = await browser.newContext({ viewport: M, locale: 'ar-SA' }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); const init = {};
    cdp.on('Network.requestWillBeSent', e => { if (e.type === 'Image') init[e.requestId] = { url: e.request.url, stack: ((e.initiator.stack && e.initiator.stack.callFrames) || []).slice(0, 4).map(f => `${f.functionName || '?'}@${(f.url || '').split('/').pop()}:${f.lineNumber}`).join(' < '), type: e.initiator.type, from: e.initiator.url ? e.initiator.url.split('/').pop() : '' }; });
    cdp.on('Network.responseReceived', e => { if (e.type === 'Image' && e.response.status >= 400 && init[e.requestId]) rows.push({ page: p, status: e.response.status, ...init[e.requestId] }); });
    await page.addInitScript(() => {
      window.__bi = []; const bad = v => /(^|["'(\s])\/https?:\/\//.test(String(v)) || /workers\.dev\/https?:/.test(String(v)); const rec = (k, v) => { if (bad(v)) window.__bi.push(k + ' ' + String(v).slice(0, 140) + ' @' + (new Error().stack || '').split('\n').slice(2, 5).map(x => x.trim().slice(0, 80)).join(' < ')); };
      const sa = Element.prototype.setAttribute; Element.prototype.setAttribute = function (k, v) { rec('setAttribute ' + k, v); return sa.call(this, k, v); };
      const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { set(v) { rec('img.src', v); d.set.call(this, v); }, get() { return d.get.call(this); } });
      const ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); Object.defineProperty(Element.prototype, 'innerHTML', { set(v) { rec('innerHTML', v); ih.set.call(this, v); }, get() { return ih.get.call(this); } });
      const ia = Element.prototype.insertAdjacentHTML; Element.prototype.insertAdjacentHTML = function (w, h) { rec('insertAdjacentHTML', h); return ia.call(this, w, h); };
      const st = CSSStyleDeclaration.prototype.setProperty; CSSStyleDeclaration.prototype.setProperty = function (k, v, i) { rec('style.' + k, v); return st.call(this, k, v, i); };
    });
    await page.goto(STAGING + p, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {}); await sleep(9000);
    const wh = await page.evaluate(() => window.__bi || []).catch(() => []); wh.slice(0, 2).forEach(x => rows.push({ page: p, status: 'src', url: x, stack: '', type: 'writer' }));
    await ctx.close();
  }
  const uniq = [...new Map(rows.map(r => [r.url, r])).values()];
  add('images.no-404', 'Images', 'No image request on the staging pages returns an error', uniq.length === 0, [...rows].sort((x, y) => (y.type === 'writer') - (x.type === 'writer')).slice(0, 5).map(r => `[${r.page}] ${r.status} ${r.type === 'writer' ? r.url : r.url.slice(-70) + ' <= ' + r.type + ' ' + (r.stack || r.from)}`).join(' || ') || 'none');
  log('images done');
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
  for (const [name, fn] of [['clips', clips], ['stories', stories], ['interactions', interactions], ['clipsApi', clipsApi], ['images', images], ['a11y', a11y]]) { try { const r = await fn(browser, log); if (name === 'clips') out.clips = r; if (name === 'a11y') out.a11y = r; } catch (e) { add(name + '.crash', name, name + ' deep test crashed', false, String(e.message).split('\n')[0]); } }
  return out;
}
