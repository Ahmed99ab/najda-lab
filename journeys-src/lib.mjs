// Shared helpers for the Najda Journey Review Lab capture harness (runs in GitHub Actions, never on the owner's machine: CLAUDE.md §11).
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const PREVIEW = process.env.JR_PREVIEW || 'https://ahmed99ab.github.io/najda-lab/preview/';
export const STAGING = process.env.JR_STAGING || 'https://staging-najda-site.najda-cats.workers.dev';
export const STAGING_API = process.env.JR_STAGING_API || 'https://najda-api-staging.najda-cats.workers.dev';
export const LAB = process.env.JR_LAB || 'https://ahmed99ab.github.io/najda-lab/';
export const OUT = path.resolve(process.env.JR_OUT || 'jr-out');
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function ensureDirs() { for (const d of ['assets', 'video', 'data']) await mkdir(path.join(OUT, d), { recursive: true }); }

// Content-addressed asset: identical pixels give an identical file name, so regenerating a review adds no new blobs to git for unchanged screens.
const written = new Map();
export async function saveAsset(buf, ext = 'jpg') {
  const h = createHash('sha1').update(buf).digest('hex').slice(0, 16), rel = `assets/${h}.${ext}`;
  if (!written.has(rel)) { await writeFile(path.join(OUT, rel), buf); written.set(rel, buf.length); }
  return rel;
}
export const assetBytes = () => [...written.values()].reduce((a, b) => a + b, 0);

// Injected into the preview page. The preview exposes its global state (`st`, `SC`, `ACT`, `go`, `draw`, `cur`) so the harness can drive and observe it.
export const PROBE = `(()=>{
  const h=s=>{let x=5381;for(let i=0;i<s.length;i++)x=((x<<5)+x+s.charCodeAt(i))|0;return x};
  const ROOTS=["home","adopt","clips","me"];
  window.__j={
    set(o){ if(o.lang)st.lang=o.lang; if(o.mode)st.mode=o.mode; if('signed' in o){st.signed=!!o.signed; if(o.persona)st.f.persona=o.persona} if(o.state)st.state=o.state; if(o.plat)st.plat=o.plat; draw(); },
    go(k){ st.stack=ROOTS.includes(k)||['community','cats'].includes(k)?[k]:['home',k]; st.dlg=null; st.sheet=null; st.busy=0; st.toast=''; draw(1); },
    reset(base,k){ st.f=JSON.parse(base); this.go(k); },
    state(){ const p=document.getElementById('phone'); return {cur:cur(),depth:st.stack.length,dlg:st.dlg,sheet:st.sheet,toast:st.toast,state:st.state,sig:h(p.innerHTML),f:JSON.stringify(st.f)}; },
    controls(){ const hit=(e,r)=>{let w=r.width,h=r.height;for(const ps of ['::before','::after']){const cs=getComputedStyle(e,ps);if(cs.content!=='none'&&cs.position==='absolute'){const pw=parseFloat(cs.width),ph=parseFloat(cs.height);if(pw>0&&ph>0&&pw>=w*0.9&&ph>=h*0.9&&pw*ph>w*h){w=Math.max(w,pw);h=Math.max(h,ph)}}}return [w,h]}; const p=document.getElementById('phone'),pr=p.getBoundingClientRect(),out=[];
      const sel='[data-act],[data-tab],[data-sheet],button,input,textarea,select,[role=button],a[href]';
      [...p.querySelectorAll(sel)].forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width<2||r.height<2||r.bottom<pr.top||r.top>pr.bottom||r.right<pr.left||r.left>pr.right) return; if(getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).display==='none') return;
        const key=e.dataset.act||(e.dataset.tab?'tab:'+e.dataset.tab:e.hasAttribute('data-sheet')?'sheet:create':e.tagName.toLowerCase()+':'+(e.getAttribute('aria-label')||e.textContent||e.placeholder||'').trim().slice(0,24));
        out.push({key,tag:e.tagName.toLowerCase(),text:(e.getAttribute('aria-label')||e.textContent||e.placeholder||'').trim().replace(/\\s+/g,' ').slice(0,40),w:Math.round(hit(e,r)[0]),h:Math.round(hit(e,r)[1]),named:!!((e.getAttribute('aria-label')||e.textContent||e.title||e.placeholder||'').trim())}); e.dataset.jidx=String(out.length-1); });
      return out; },
    lint(lang){ const p=document.getElementById('phone'),pg=p.querySelector('.pg')||p,r=[];
      const ctl=this.controls(); const small=ctl.filter(c=>(c.w<40||c.h<40)&&c.tag!=='input'); const unnamed=ctl.filter(c=>!c.named);
      const txt=[]; const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ const t=n.textContent.trim(); if(t&&n.parentElement&&!['SCRIPT','STYLE'].includes(n.parentElement.tagName)) txt.push(t); }
      const latin=lang==='ar'?txt.filter(t=>/[A-Za-z]{4,}/.test(t)&&!/^(Najda|PREVIEW|Telegram|TikTok|WhatsApp|Pet Pass|QR|iOS|Android|Apple|Google|OpenStreetMap|Leaflet)/.test(t)).slice(0,6):[];
      const arab=lang==='en'?txt.filter(t=>/[\\u0600-\\u06FF]{3,}/.test(t)).slice(0,6):[];
      const over=[...pg.querySelectorAll('*')].filter(e=>{const cs=getComputedStyle(e);return e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&cs.overflowX==='visible'&&cs.display!=='inline'}).length;
      const imgs=[...p.querySelectorAll('img')]; const broken=imgs.filter(i=>i.complete&&i.naturalWidth===0).length;
      const exits=ctl.filter(c=>/^(back|tab:|go:|sheet:)/.test(c.key)).length;
      return {controls:ctl.length,smallTargets:small.length,smallSample:small.slice(0,4).map(c=>c.key),unnamed:unnamed.length,unnamedSample:unnamed.slice(0,4).map(c=>c.key),latinInAr:latin,arabicInEn:arab,overflow:over,brokenImages:broken,images:imgs.length,exits,scrollH:pg.scrollHeight,textLen:txt.join('').length}; }
  };
})()`;
