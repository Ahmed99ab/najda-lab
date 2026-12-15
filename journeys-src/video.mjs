// Dynamic evidence: real screen recordings (webm, Playwright's built-in recorder: free) plus frame sequences for the experiences a still image cannot show.
import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { PREVIEW, STAGING, OUT, saveAsset, sleep } from './lib.mjs';
import { PV } from './preview.mjs';

const SZ = { width: 480, height: 900 };
async function rec(browser, id, fn, { staging = false, lang = 'en', mode = 'dark', signed = false } = {}) {
  const dir = path.join(OUT, 'video', '_tmp-' + id);
  const ctx = await browser.newContext({ viewport: staging ? { width: 390, height: 844 } : SZ, recordVideo: { dir, size: staging ? { width: 390, height: 844 } : SZ }, deviceScaleFactor: 1, colorScheme: mode, locale: lang === 'ar' ? 'ar-SA' : 'en-US' });
  const page = await ctx.newPage(); const out = { id, lang, mode, frames: [], notes: {}, error: null };
  const frame = async (label) => { out.frames.push({ label, file: await saveAsset(await page.screenshot({ type: 'jpeg', quality: 55, animations: 'disabled' })) }); };
  try {
    let pv = null;
    if (!staging) { pv = new PV(page); await pv.open({ lang, mode, signed }); }
    await fn({ page, pv, frame, out });
  } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 140); }
  const v = page.video(); await ctx.close();
  try { const file = `video/${id}-${lang}.webm`; await v.saveAs(path.join(OUT, file)); out.file = file; } catch (e) { out.error = (out.error || '') + ' video: ' + String(e.message).slice(0, 80); }
  return out;
}
const center = async page => { const b = await page.locator('#phone').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
const swipe = async (page, dx, dy, steps = 12) => { const { x, y } = await center(page); await page.mouse.move(x - dx / 2, y - dy / 2); await page.mouse.down(); for (let i = 1; i <= steps; i++) { await page.mouse.move(x - dx / 2 + dx * i / steps, y - dy / 2 + dy * i / steps); await sleep(18); } await page.mouse.up(); await sleep(500); };
const vids = `[...document.querySelectorAll('#phone video')].map(v=>({paused:v.paused,t:+v.currentTime.toFixed(2),muted:v.muted,w:v.videoWidth,h:v.videoHeight,ready:v.readyState,src:(v.currentSrc||'').split('/').pop().slice(0,40)}))`;

export async function partVideo(browser, { log }) {
  const res = { videos: [], clipProbe: [] };
  for (const lang of ['en', 'ar']) {
    res.videos.push(await rec(browser, 'stories', async ({ page, pv, frame, out }) => {
      await pv.go('home'); await frame('discover with story rail');
      await pv.tap('act:openst:'); await sleep(500); await frame('story opens (progress bar starts)');
      for (let i = 0; i < 4; i++) { await sleep(2200); await frame(`auto-advance ${i + 1}`); }
      const { x, y } = await center(page); await page.mouse.move(x, y); await page.mouse.down(); await sleep(1600); await frame('press and hold pauses'); await page.mouse.up(); await sleep(400);
      await swipe(page, -260, 0); await frame('swipe left: next story'); await swipe(page, 260, 0); await frame('swipe right: previous story');
      out.notes.progress = await page.evaluate(`[...document.querySelectorAll('#phone [class*=prog] i, #phone [class*=prog] b, #phone .bars > *')].length`);
      await pv.setMode(out.mode === 'dark' ? 'dark' : 'light');
    }, { lang }));
    res.videos.push(await rec(browser, 'clips', async ({ page, pv, frame, out }) => {
      await pv.go('home'); await pv.tap('act:openclip:'); await sleep(2500); await frame('clip 1 playing');
      out.notes.first = await page.evaluate(vids);
      await swipe(page, 0, -520); await sleep(1500); await frame('swipe up: clip 2'); out.notes.second = await page.evaluate(vids);
      const { x, y } = await center(page); await page.mouse.dblclick(x, y); await sleep(250); await frame('double-tap: like animation'); await sleep(900);
      await swipe(page, 0, -520); await sleep(1200); await frame('clip 3'); await swipe(page, 0, 520); await sleep(1000); await frame('swipe down: back to clip 2');
      await page.mouse.click(x, y); await sleep(500); await frame('tap: pause / play'); out.notes.afterTap = await page.evaluate(vids);
    }, { lang }));
    res.videos.push(await rec(browser, 'map', async ({ page, pv, frame }) => {
      await pv.go('umap'); await sleep(1800); await frame('living map');
      const b = await page.locator('#phone .leaflet-container').first().boundingBox().catch(() => null) || (await center(page)).b;
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2; await page.mouse.move(cx, cy);
      await page.mouse.wheel(0, -400); await sleep(900); await frame('zoom in'); await page.mouse.wheel(0, -400); await sleep(900); await frame('zoom in more');
      await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 1; i <= 14; i++) { await page.mouse.move(cx + i * 8, cy + i * 5); await sleep(20); } await page.mouse.up(); await sleep(700); await frame('pan');
      await page.mouse.wheel(0, 900); await sleep(1000); await frame('zoom out: clustering');
      const m = page.locator('#phone .leaflet-marker-icon').first(); if (await m.count()) { await m.click({ timeout: 2000 }).catch(() => {}); await sleep(700); await frame('marker tapped'); }
    }, { lang }));
    res.videos.push(await rec(browser, 'emergency', async ({ page, pv, frame }) => {
      await pv.go('rescue'); await frame('send disabled'); await pv.tap('act:dlg:camera'); await frame('camera dialog');
      await page.evaluate(`st.f.photo=1;st.dlg=null;draw()`); await sleep(500); await pv.tap('act:dlg:loc2'); await frame('location dialog'); await page.evaluate(`st.f.loc=1;st.dlg=null;draw()`); await sleep(500); await frame('send enabled');
      await pv.tap('act:submit:rescue'); await sleep(500); await frame('sending'); await sleep(1500); await frame('success');
    }, { lang }));
    res.videos.push(await rec(browser, 'transitions', async ({ page, pv, frame }) => {
      await pv.go('home'); for (const t of ['cats', 'community', 'me', 'home']) { await pv.tap(`[data-tab="${t}"]`); await sleep(900); await frame('tab: ' + t); }
      await pv.tap('act:go:search'); await sleep(700); await frame('push: search'); await pv.tap('#phone [data-act="back"]'); await sleep(700); await frame('back');
      await pv.tap('[data-sheet]'); await sleep(800); await frame('create sheet'); await page.keyboard.press('Escape'); await sleep(400);
    }, { lang, signed: true }));
    res.videos.push(await rec(browser, 'cats-deck', async ({ page, pv, frame }) => {
      await pv.go('cats'); await sleep(900); await frame('immersive deck'); await swipe(page, 0, -520); await sleep(700); await frame('swipe up: next cat'); await swipe(page, 0, -520); await sleep(700); await frame('next cat');
      await pv.tap('act:seg:nv:list'); await sleep(700); await frame('list view'); await pv.tap('act:seg:nv:map'); await sleep(1500); await frame('map view');
    }, { lang }));
  }
  res.videos.push(await rec(browser, 'staging-report-search', async ({ page, frame }) => {
    await page.addInitScript(() => { try { localStorage.setItem('najda-language', 'ar'); } catch { } });
    await page.goto(STAGING + '/?ux2=off', { waitUntil: 'load' }); await sleep(2500); await frame('website landing');
    await page.locator('[data-tab="report"]').first().click({ timeout: 4000 }).catch(() => {}); await sleep(1200); await frame('report sheet');
    await page.keyboard.press('Escape'); await page.goto(STAGING + '/hub', { waitUntil: 'load' }); await sleep(2500); await frame('hub discover');
    await page.evaluate(() => { const i = document.querySelector('#hbQ') || (document.querySelector('button[aria-label="بحث"]')?.click(), document.querySelector('#hbQ')); if (i) { i.value = 'قط أبيض الرياض'; i.dispatchEvent(new Event('input', { bubbles: true })); i.closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } });
    await sleep(3500); await page.evaluate(() => document.querySelectorAll('.hb-card,.hb-pet').forEach(c => { if (!/sd-/.test(c.dataset.id || '')) c.style.filter = 'blur(7px)'; })); await frame('hub search results');
  }, { staging: true, lang: 'ar' }));
  // playback of every one of the 10 clips: real video element state and real decoded dimensions
  const ctx = await browser.newContext({ viewport: SZ, deviceScaleFactor: 1 }), page = await ctx.newPage(), pv = new PV(page); await pv.open({ lang: 'en', mode: 'dark' });
  for (let i = 0; i < 10; i++) {
    try { await pv.go('home'); await page.evaluate(`ACT.openclip(['${i}'])`); await sleep(3500); const v = await page.evaluate(vids); res.clipProbe.push({ index: i, videos: v, frame: await saveAsset(await page.screenshot({ type: 'jpeg', quality: 55 })) }); }
    catch (e) { res.clipProbe.push({ index: i, error: String(e.message).slice(0, 100) }); }
  }
  await ctx.close(); log('video done'); return res;
}
