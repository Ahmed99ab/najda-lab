// Journey Review Lab capture. Usage: node capture.mjs --part=matrix|audit|journeys|staging|video [--shard=i/n]
// Runs only in GitHub Actions (public lab repository). Writes assets/ + data/<part>[-shard].json under $JR_OUT.
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PREVIEW, STAGING, STAGING_API, OUT, ensureDirs, saveAsset, assetBytes, sleep } from './lib.mjs';
import { PV, auditScreen } from './preview.mjs';
import { JOURNEYS } from './defs.mjs';
import { STAGING_STEPS, runStagingStep } from './staging.mjs';

const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const part = arg('part'), shard = (arg('shard') || '0/1').split('/').map(Number);
const t0 = Date.now(), log = (...a) => console.log(`[${Math.round((Date.now() - t0) / 1000)}s]`, ...a);
const LANGS = ['en', 'ar'], MODES = ['dark', 'light'];

async function launch() {
  const exe = process.env.CHROME_PATH || process.env.QA_CHROME_PATH;
  return chromium.launch({ executablePath: exe || undefined, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'] });
}
const MOBILE = { viewport: { width: 480, height: 900 }, deviceScaleFactor: 1 };
async function pvFor(browser, cfg, ctxOpts = {}) { const ctx = await browser.newContext({ ...MOBILE, ...ctxOpts }); const page = await ctx.newPage(); const pv = new PV(page); await pv.open(cfg); return { ctx, page, pv }; }

async function versions() {
  const j = async u => { try { return await (await fetch(u)).json(); } catch { return null; } };
  const pv = await j(PREVIEW + 'versions.json'), st = await j(STAGING + '/version.json');
  return { previewHead: pv && pv.head, designHead: pv && pv.designHead, stagingCommit: st && st.commit, stagingVersion: st && st.v };
}

async function partMatrix(browser) {
  const res = { screens: {}, desktop: {}, lint: {}, states: {}, errors: {} };
  let keys = null;
  for (const signed of [false, true]) for (const lang of LANGS) {
    const { ctx, pv } = await pvFor(browser, { lang, mode: 'dark', signed, persona: 'sd-p-maha' });
    if (!keys) { keys = (await pv.meta()).screens; res.keys = keys; res.caps = await pv.page.evaluate(`Object.fromEntries(Object.keys(SC).map(k=>[k,String(SC[k].cap||'')]))`); res.groups = await pv.page.evaluate(`GROUPS.map(g=>[g[0],g[1]])`); }
    for (const k of keys) {
      try {
        const e0 = pv.errors.length; await pv.go(k); const pair = await pv.pair();
        (res.screens[k] ||= {})[`${signed ? 'signed' : 'anon'}.${lang}`] = pair;
        if (!signed) { res.lint[`${k}.${lang}`] = await pv.lint(); if (lang === 'en') { const st = {}; for (const s of ['loading', 'empty', 'error', 'offline', 'limit']) { await pv.setState(s); st[s] = await pv.shot(); } await pv.setState('ok'); res.states[k] = st; } }
        const errs = pv.errors.slice(e0); if (errs.length) (res.errors[k] ||= []).push(...errs.slice(0, 2));
      } catch (e) { (res.errors[k] ||= []).push('harness: ' + String(e.message).split('\n')[0].slice(0, 100)); }
    }
    log('matrix', signed ? 'signed' : 'anon', lang, 'done'); await ctx.close();
  }
  // desktop layout of the same preview (>= 900px shows the web layout)
  for (const [lang, mode] of [['en', 'dark'], ['ar', 'light']]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), page = await ctx.newPage(), pv = new PV(page); await pv.open({ lang, mode, signed: false });
    for (const k of keys) { try { await pv.go(k); (res.desktop[k] ||= {})[`${lang}.${mode}`] = saveAsset ? await saveAsset(await page.screenshot({ type: 'jpeg', quality: 55, animations: 'disabled' })) : null; } catch (e) { (res.errors[k] ||= []).push('desktop: ' + String(e.message).slice(0, 80)); } }
    log('desktop', lang, mode, 'done'); await ctx.close();
  }
  return res;
}

async function partAudit(browser) {
  const res = { audits: {} };
  const { ctx, pv } = await pvFor(browser, { lang: 'en', mode: 'dark', signed: true, persona: 'sd-p-maha' });
  const keys = (await pv.meta()).screens.filter((_, i) => i % shard[1] === shard[0]);
  for (const k of keys) { try { res.audits[k] = await auditScreen(pv, k); } catch (e) { res.audits[k] = { error: String(e.message).slice(0, 120), interactions: [] }; } log('audit', k, res.audits[k].audited ?? 'err'); }
  await ctx.close(); return res;
}

async function partJourneys(browser) {
  const res = { journeys: {} };
  for (const lang of LANGS) for (const j of JOURNEYS) {
    const { ctx, page, pv } = await pvFor(browser, { lang, mode: 'dark', signed: false });
    const rec = (res.journeys[`${j.id}.${lang}`] = { id: j.id, lang, steps: [] });
    for (const st of j.steps) {
      const e0 = pv.errors.length; let via = 'failed', shots = null, state = null, err = null;
      try {
        if (pv.external) { await pv.open(pv.cfg); pv.external = false; }
        const before = pv.tapCount || 0;
        via = await st.run(pv);
        if (st.external) {
          pv.external = true; shots = {};
          for (const m of MODES) { await page.emulateMedia({ colorScheme: m }); await sleep(250); shots[m] = await saveAsset(await page.screenshot({ type: 'jpeg', quality: 60, animations: 'disabled' })); }
          state = { url: 'lab/instant' };
        } else { state = await pv.state(); shots = await pv.pair(); }
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); via = 'failed'; }
      rec.steps.push({ id: st.id, via, state: state && { cur: state.cur, dlg: state.dlg, sheet: state.sheet, toast: state.toast, st: state.state }, shots, errors: pv.errors.slice(e0, e0 + 2), err, branch: !!st.branch, from: st.from || null });
    }
    log('journey', j.id, lang); await ctx.close();
  }
  return res;
}

async function partStaging(browser) {
  const res = { staging: {}, vitals: null };
  const combos = [];
  for (const lang of LANGS) for (const scheme of MODES) combos.push({ lang, scheme, w: 390, h: 844, device: 'mobile' });
  combos.push({ lang: 'en', scheme: 'dark', w: 1280, h: 800, device: 'desktop' }, { lang: 'ar', scheme: 'light', w: 1280, h: 800, device: 'desktop' });
  for (const c of combos) {
    const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, colorScheme: c.scheme, locale: c.lang === 'ar' ? 'ar-SA' : 'en-US', deviceScaleFactor: 1 });
    await ctx.addInitScript(l => { try { localStorage.setItem('najda-language', l); localStorage.setItem('najda_data_mode', 'demo'); } catch { } }, c.lang);
    const page = await ctx.newPage();
    for (const [jid, steps] of Object.entries(STAGING_STEPS)) for (const st of steps) {
      const r = await runStagingStep(page, st, c.lang, c.scheme); r.device = c.device; r.journey = jid;
      (res.staging[`${jid}.${st.id}`] ||= []).push(r);
    }
    log('staging', c.device, c.lang, c.scheme); await ctx.close();
  }
  return res;
}

const parts = { matrix: partMatrix, audit: partAudit, journeys: partJourneys, staging: partStaging };
async function main() {
  await ensureDirs();
  if (part === 'video') { const { partVideo } = await import('./video.mjs'); const b = await launch(); const r = await partVideo(b, { log }); await b.close(); return finish(r); }
  if (part === 'uij') { const { partUij } = await import('./uij.mjs'); const b = await launch(); const r = await partUij(b, { log }); await b.close(); return finish(r); }
  if (part === 'auth') { const { partAuth } = await import('./auth.mjs'); return finish(await partAuth({ log })); }
  if (part === 'deep') { const { partDeep } = await import('./deep.mjs'); const b = await launch(); const r = await partDeep(b, { log }); await b.close(); return finish(r); }
  const fn = parts[part]; if (!fn) throw new Error('unknown part ' + part);
  const browser = await launch(); const r = await fn(browser); await browser.close(); await finish(r);
}
async function finish(r) {
  r.meta = { part, shard: shard.join('/'), capturedAt: new Date().toISOString(), ...(await versions()), runtime: 'Chromium (chrome-headless-shell 158) via playwright-core 1.65', device: 'Preview: 390x844 phone element in a 480x900 viewport, DPR 1; staging: 390x844 mobile and 1280x800 desktop, DPR 1', assetBytes: assetBytes(), seconds: Math.round((Date.now() - t0) / 1000) };
  await writeFile(path.join(OUT, 'data', `${part}${shard[1] > 1 ? '-' + shard[0] : ''}.json`), JSON.stringify(r)); log('wrote', part, 'assets', Math.round(assetBytes() / 1024) + 'KB');
}
main().catch(e => { console.error(e); process.exit(1); });
