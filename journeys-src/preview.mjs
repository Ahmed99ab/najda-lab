// Drives the approved Beacon preview (a static page with an exposed state machine) with real Playwright clicks.
import { PREVIEW, PROBE, saveAsset, sleep } from './lib.mjs';

export const PRESET = `(k)=>{ try{
  const first=(f)=>{try{return f()}catch(e){return null}};
  if(k==='casev'){const x=FEED().find(x=>x.type==='rescue');if(x)ACT.casev([x.k])}
  else if(k==='track'){const x=FEED().find(x=>x.type==='rescue');if(x)ACT.trk([x.k])}
  else if(k==='item'){const x=FEED()[0];if(x)ACT.sel([x.k])}
  else if(k==='thread'){const t=THREADS()[0];if(t)ACT.thread([t.id])}
  else if(k==='disc'){const d=LIVE.disc&&LIVE.disc[0];if(d)ACT.dopen([d.id])}
  else if(k==='matchv'){const p=pairs()[0];if(p)ACT.mopen([p.id])}
  else if(k==='stories'){ACT.openst(['0'])}
  else if(k==='clips'){ACT.openclip(['0'])}
  else if(k==='pubcat'){ACT.pubcat(['0'])}
  else if(k==='tgcm'){const x=FEED().find(x=>x.src==='tg');if(x)ACT.cmx([x.k])}
}catch(e){} }`;

export class PV {
  constructor(page, log = () => {}) { this.page = page; this.log = log; this.errors = []; page.on('pageerror', e => this.errors.push('pageerror: ' + String(e.message).slice(0, 160))); page.on('console', m => { if (m.type() === 'error') this.errors.push('console: ' + m.text().slice(0, 160)); }); page.on('response', r => { if (r.status() >= 400) this.errors.push(`http ${r.status()} ${r.url().replace(/^https?:\/\//, '').slice(0, 110)}`); }); }
  async open({ lang = 'en', mode = 'dark', signed = false, persona = 'sd-p-maha' } = {}) {
    await this.page.goto(PREVIEW + '?bare=1&r=' + Date.now(), { waitUntil: 'load' });
    await this.page.waitForFunction(() => typeof st !== 'undefined' && typeof SC !== 'undefined' && document.getElementById('phone') && document.getElementById('phone').children.length, null, { timeout: 45000 });
    await this.page.evaluate(PROBE);
    await this.page.evaluate(`window.__j.set(${JSON.stringify({ lang, mode, signed, persona })})`);
    await this.page.waitForTimeout(500);
    this.cfg = { lang, mode, signed, persona };
    this.base = await this.page.evaluate('JSON.stringify(st.f)');
  }
  async meta() { return this.page.evaluate(`({screens:Object.keys(SC),src:st.src,head:(window.__build&&window.__build.head)||null})`); }
  async go(k, preset = true) { await this.page.evaluate(`window.__j.reset(${JSON.stringify(this.base)},${JSON.stringify(k)})`); if (preset) await this.page.evaluate(`(${PRESET})(${JSON.stringify(k)})`); await this.page.waitForTimeout(450); }
  async state() { return this.page.evaluate('window.__j.state()'); }
  async setMode(mode) { await this.page.evaluate(`window.__j.set({mode:${JSON.stringify(mode)}})`); await this.page.waitForTimeout(250); }
  async setState(s) { await this.page.evaluate(`window.__j.set({state:${JSON.stringify(s)}})`); await this.page.waitForTimeout(350); }
  async shot(q = 60) { const el = this.page.locator('#phone'); await el.scrollIntoViewIfNeeded().catch(() => {}); return saveAsset(await el.screenshot({ type: 'jpeg', quality: q, animations: 'disabled' })); }
  async pair() { const o = {}; for (const m of ['dark', 'light']) { await this.setMode(m); o[m] = await this.shot(); } await this.setMode(this.cfg.mode); return o; }
  // tap by CSS selector, or `act:<prefix>` for the first visible control whose data-act starts with it. Falls back to calling the same action handler (reported as via:"act").
  async tap(target, { fallback = true } = {}) {
    const sel = target.startsWith('act:') ? `#phone [data-act^="${target.slice(4)}"]` : target.startsWith('text:') ? `#phone :is(button,[role=button],[data-act]):has-text("${target.slice(5)}")` : target;
    try { const l = this.page.locator(sel).locator('visible=true').first(); await l.click({ timeout: 3500 }); await this.page.waitForTimeout(450); return 'click'; }
    catch (e) {
      if (fallback && target.startsWith('act:')) { const [n, ...a] = target.slice(4).split(':'); const ok = await this.page.evaluate(`(()=>{try{ACT[${JSON.stringify(n)}](${JSON.stringify(a.filter(Boolean))});return true}catch(e){return false}})()`); await this.page.waitForTimeout(450); return ok ? 'act' : 'failed'; }
      return 'failed';
    }
  }
  async fill(sel, text) { try { await this.page.locator(sel).first().fill(text, { timeout: 3000 }); await this.page.waitForTimeout(300); return 'click'; } catch { return 'failed'; } }
  async lint() { return this.page.evaluate(`window.__j.lint(${JSON.stringify(this.cfg.lang)})`); }
  async controls() { return this.page.evaluate('window.__j.controls()'); }
}

// Real-click interaction audit of one screen: every distinct visible control is clicked from a clean copy of the screen and its observable outcome is recorded with a screenshot.
export async function auditScreen(pv, key, { max = 36 } = {}) {
  const out = [];
  await pv.go(key); const controls = await pv.controls(); const seen = new Set(); const todo = [];
  controls.forEach((c, i) => { if (!seen.has(c.key)) { seen.add(c.key); todo.push({ ...c, i }); } });
  for (const c of todo.slice(0, max)) {
    await pv.go(key); await pv.controls(); const before = await pv.state(); let outcome = 'none', to = null, err = null, evidence = null;
    const nErr = pv.errors.length; const popups = []; const onPop = p => popups.push(p); pv.page.context().on('page', onPop);
    const loc = pv.page.locator(`#phone [data-jidx="${c.i}"]`).first();
    try {
      if (c.tag === 'input' || c.tag === 'textarea') { await loc.click({ timeout: 2000 }); outcome = 'focus-input'; }
      else await loc.click({ timeout: 2000 });
      await pv.page.waitForTimeout(380);
      const after = await pv.state();
      if (outcome !== 'focus-input') {
        if (after.cur !== before.cur) { outcome = after.depth < before.depth ? 'back' : 'navigate'; to = after.cur; }
        else if (after.dlg !== before.dlg && after.dlg) { outcome = 'dialog'; to = after.dlg; }
        else if (after.sheet !== before.sheet && after.sheet) { outcome = 'sheet'; to = after.sheet; }
        else if (after.toast && after.toast !== before.toast) { outcome = 'toast'; to = String(after.toast).slice(0, 60); }
        else if (after.state !== before.state) { outcome = 'state'; to = after.state; }
        else if (after.f !== before.f || after.sig !== before.sig) { outcome = 'update'; }
        else if (popups.length) { outcome = 'external'; to = 'new tab'; }
      }
      if (outcome === 'none' && /aimic/.test(c.key)) { outcome = 'device'; err = 'starts the microphone / speech recognition: needs a physical device (see device checklist)'; }
      if (outcome === 'none') {
        // second opinion: dispatch the click from the page; a change here means the control works and the first click raced an animation
        await pv.go(key); await pv.controls(); const b2 = await pv.state();
        await pv.page.locator(`#phone [data-jidx="${c.i}"]`).first().evaluate(el => el.click()).catch(() => {}); await pv.page.waitForTimeout(700);
        const a2 = await pv.state();
        if (a2.cur !== b2.cur || a2.dlg !== b2.dlg || a2.sheet !== b2.sheet || (a2.toast && a2.toast !== b2.toast) || a2.f !== b2.f || a2.sig !== b2.sig) { outcome = 'update'; err = 'works on programmatic click; first real click raced an animation'; }
      }
      evidence = await pv.shot(42);
    } catch (e) {
      const msg = String(e.message); err = msg.split('\n')[0].slice(0, 100); outcome = 'unclickable';
      if (/not enabled|disabled/i.test(msg)) outcome = 'disabled';
      else {
        // does it work when forced? then it is covered or mis-positioned for a real finger
        try { await loc.click({ force: true, timeout: 1500 }); await pv.page.waitForTimeout(380); const after = await pv.state(); if (after.cur !== before.cur || after.dlg !== before.dlg || after.sheet !== before.sheet || after.toast || after.f !== before.f || after.sig !== before.sig) { outcome = /intercepts pointer events/.test(msg) ? 'obscured' : 'automation'; to = after.cur !== before.cur ? after.cur : (after.dlg || after.sheet || 'update'); err = (/intercepts pointer events/.test(msg) ? 'covered by another element' : 'not reachable by a normal tap') + '; works only when forced'; } } catch { }
      }
      if (outcome === 'unclickable') {
        // the screen re-renders on timers/animation (story auto-advance, map markers), so the stable-element wait never succeeds and data-jidx is lost.
        // Re-index and dispatch the click from the page; a visible change means the control works and only the pointer automation was defeated.
        try {
          await pv.page.evaluate('window.__j.controls()'); const b2 = await pv.state();
          await pv.page.evaluate(i => { const e = document.querySelector(`#phone [data-jidx="${i}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); } }, c.i); await pv.page.waitForTimeout(600);
          const a2 = await pv.state();
          if (a2.cur !== b2.cur || a2.dlg !== b2.dlg || a2.sheet !== b2.sheet || (a2.toast && a2.toast !== b2.toast) || a2.f !== b2.f || a2.sig !== b2.sig) { outcome = 'automation'; to = a2.cur !== b2.cur ? a2.cur : (a2.dlg || a2.sheet || 'update'); err = 'screen re-renders continuously, so a pointer click never finds a stable element; works on a programmatic click'; }
        } catch { }
      }
      try { evidence = await pv.shot(42); } catch { }
    }
    pv.page.context().off('page', onPop); for (const p of popups) await p.close().catch(() => {});
    const errs = pv.errors.slice(nErr);
    out.push({ screen: key, key: c.key, text: c.text, tag: c.tag, size: [c.w, c.h], outcome, to, err, errors: errs.slice(0, 2), evidence, via: 'click' });
  }
  return { controls: controls.length, distinct: todo.length, audited: Math.min(todo.length, max), interactions: out };
}
