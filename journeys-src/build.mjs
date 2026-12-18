// Merge capture parts and build the Journey Review Lab site (journey viewers made with the ui-journey-review builder + dashboards).
import { readFile, readdir, writeFile, mkdir, cp, rm, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JOURNEYS } from './defs.mjs';
import { STAGING_STEPS } from './staging.mjs';
import { FINDINGS, CAPABILITIES } from './findings.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.env.JR_OUT || 'jr-out'), SITE = path.resolve(process.env.JR_SITE || 'journeys-new');
const J = f => JSON.parse(f);
const LAYOUT = path.join(here, 'vendor/ui-journey-review/layout.py');

async function loadParts() {
  const M = { screens: {}, desktop: {}, lint: {}, states: {}, errors: {}, audits: {}, journeys: {}, staging: {}, videos: [], clipProbe: [], deep: null, videocheck: {}, metas: [] };
  for (const f of await readdir(path.join(OUT, 'data'))) {
    if (!f.endsWith('.json')) continue; const d = J(await readFile(path.join(OUT, 'data', f), 'utf8')); M.metas.push(d.meta);
    for (const k of ['screens', 'desktop', 'lint', 'states', 'errors', 'audits', 'journeys', 'staging']) if (d[k]) Object.assign(M[k], d[k]);
    for (const k of ['keys', 'caps', 'groups']) if (d[k]) M[k] = d[k];
    if (d.videos) M.videos = d.videos; if (d.clipProbe) M.clipProbe = d.clipProbe; if (d.checks) { M.deep = M.deep || { checks: [], clips: [], a11y: [] }; M.deep.checks.push(...d.checks); M.deep.clips.push(...(d.clips || [])); M.deep.a11y.push(...(d.a11y || [])); } if (d.videocheck) M.videocheck = d.videocheck;
  }
  return M;
}
const metaOf = M => { const m = M.metas.find(x => x.part === 'matrix') || M.metas[0] || {}; return { previewHead: m.previewHead || 'unknown', designHead: m.designHead, stagingCommit: (m.stagingCommit || 'unknown').slice(0, 7), stagingVersion: m.stagingVersion, capturedAt: m.capturedAt, runtime: m.runtime, device: m.device }; };

function nodeTitle(s, lang) { return lang === 'ar' ? s.ar : s.en; }
function buildSpec(j, lang, M, meta) {
  const rec = M.journeys[`${j.id}.${lang}`]; if (!rec) return null;
  const T = (en, ar) => lang === 'ar' ? ar : en;
  const prov = (extra = {}) => ({ sourceRevision: `preview ${meta.previewHead}`, device: 'Phone element 390x844 in Chromium 480x900, DPR 1', runtime: 'Chromium 158 headless via Playwright', locale: lang, captureDate: meta.capturedAt, fixture: true, ...extra });
  const spec = { id: `${j.id}-${lang}`, title: `${j.n}. ${lang === 'ar' ? j.ar : j.en}`, subtitle: T('Approved Beacon preview (synthetic data) and the actual staging website', 'معاينة بيكون المعتمدة (بيانات تجريبية) وموقع staging الفعلي'), platform: 'mobile', defaultProvenance: prov(), screens: {}, nodes: [], branches: [] };
  const mains = [], branches = [];
  j.steps.forEach((st, i) => {
    const r = rec.steps[i]; const id = 'p-' + st.id;
    const meaning = !r || r.via === 'failed' ? 'NOT TESTED' : 'SIMULATED';
    if (!r || !r.shots) { const n = { id, kind: 'text', title: nodeTitle(st, lang), state: `NOT TESTED${r && r.err ? ': ' + r.err : ''}` }; (st.branch ? branches : mains).push({ st, n }); return; }
    spec.screens[id] = { title: nodeTitle(st, lang), variants: { light: { src: r.shots.light }, dark: { src: r.shots.dark } } };
    const taps = r.via === 'click' ? 'real tap' : r.via === 'act' ? 'action called directly' : r.via === 'state' ? 'state set by harness' : 'opened directly';
    const n = { id, kind: 'screen', screen: id, title: nodeTitle(st, lang), state: `SIMULATED · ${taps}` };
    (st.branch ? branches : mains).push({ st, n });
  });
  mains.forEach(({ n }) => spec.nodes.push(n));
  const mainIds = new Set(mains.map(m => m.n.id));
  // staging lane: the same journey on the actual website
  const stg = STAGING_STEPS[j.id] || []; const sn = [];
  for (const st of stg) {
    const recs = (M.staging[`${j.id}.${st.id}`] || []).filter(x => x.device === 'mobile' && x.lang === lang);
    const d = recs.find(x => x.scheme === 'dark'), l = recs.find(x => x.scheme === 'light'), status = (d && d.status) || st.status;
    const title = `${T('Website', 'الموقع')}: ${lang === 'ar' ? st.ar : st.en}`;
    if (d && l && d.shot && l.shot) {
      const id = 's-' + st.id; spec.screens[id] = { title, variants: { light: { src: l.shot, provenance: prov({ sourceRevision: `staging ${meta.stagingCommit}`, device: 'Mobile 390x844, DPR 1', fixture: false }) }, dark: { src: d.shot, provenance: prov({ sourceRevision: `staging ${meta.stagingCommit}`, device: 'Mobile 390x844, DPR 1', fixture: false }) } } };
      sn.push({ id, kind: 'screen', screen: id, title, state: `${status}${st.note ? ' · ' + st.note.slice(0, 70) : ''}` });
    } else sn.push({ id: 's-' + st.id, kind: 'text', title, state: `${d ? d.status : st.status}${(d && d.note) || st.note ? ': ' + ((d && d.note) || st.note).slice(0, 110) : ''}` });
  }
  if (!mains.length) return null;
  if (sn.length) spec.branches.push({ id: 'staging', from: mains[0].n.id, title: T('Actual staging website', 'موقع staging الفعلي'), action: T('Compare with staging', 'قارن مع staging'), nodes: sn });
  const used = new Set();
  for (const { st, n } of branches) { const from = mainIds.has('p-' + st.from) ? 'p-' + st.from : mains[0].n.id; const bid = 'b-' + st.id; if (used.has(bid)) continue; used.add(bid); spec.branches.push({ id: bid, from, title: nodeTitle(st, lang), action: (st.action && st.action[lang]) || nodeTitle(st, lang), nodes: [n] }); }
  return spec;
}

function runLayout(specPath, outJson, siteDir) { execFileSync('python3', [LAYOUT, specPath, '--output', outJson, '--build', siteDir], { stdio: ['ignore', 'pipe', 'pipe'] }); }

async function main() {
  const M = await loadParts(), meta = metaOf(M);
  await rm(SITE, { recursive: true, force: true }); await mkdir(SITE, { recursive: true });
  const work = path.join(OUT, '_work'); await rm(work, { recursive: true, force: true });
  const built = [], problems = [];
  for (const j of JOURNEYS) for (const lang of ['en', 'ar']) {
    try {
      const spec = buildSpec(j, lang, M, meta); if (!spec) { problems.push(`${j.id}.${lang}: no captures`); continue; }
      const dir = path.join(work, spec.id); await mkdir(path.join(dir, 'assets'), { recursive: true });
      const files = new Set(); Object.values(spec.screens).forEach(s => Object.values(s.variants).forEach(v => files.add(v.src)));
      for (const f of files) await copyFile(path.join(OUT, f), path.join(dir, f));
      await writeFile(path.join(dir, 'spec.json'), JSON.stringify(spec));
      runLayout(path.join(dir, 'spec.json'), path.join(dir, 'journey.json'), path.join(SITE, 'j', j.id, lang));
      built.push(`${j.id}.${lang}`);
    } catch (e) { problems.push(`${j.id}.${lang}: ${String(e.stderr || e.message).split('\n').slice(-3).join(' ').slice(0, 200)}`); }
  }
  // gallery + dashboard assets
  await mkdir(path.join(SITE, 'assets'), { recursive: true }); await mkdir(path.join(SITE, 'video'), { recursive: true });
  const usedAssets = new Set(); const addAsset = f => { if (f) usedAssets.add(f); return f; };
  if (Object.keys(M.screens).length < 84) { console.error('refusing to publish: only ' + Object.keys(M.screens).length + ' of 84 screens captured (partial run); the previous site stays live'); process.exit(3); }
  const summary = await summarize(M, meta, addAsset, built, problems);
  // deep behavioural checks (clips, stories, accessibility, RTL, responsive, keyboard)
  const D = M.deep || { checks: [], clips: [], a11y: [] }; D.checks.forEach(c => addAsset(c.evidence)); D.clips.forEach(c => addAsset(c.shot));
  const a11yRoll = {}; for (const o of D.a11y) for (const v of o.violations || []) { const k = `${o.target}:${v.id}`; (a11yRoll[k] ||= { target: o.target, id: v.id, impact: v.impact, help: v.help, nodes: 0, screens: [], sample: v.sample }); a11yRoll[k].nodes += v.n; if (!a11yRoll[k].screens.includes(o.screen)) a11yRoll[k].screens.push(o.screen); }
  summary.deep = { checks: D.checks, clips: D.clips, a11y: Object.values(a11yRoll), a11yRuns: D.a11y.length };
  const auto = D.checks.filter(c => c.pass === false).map(c => ({ id: 'auto:' + c.id, sev: 'med', area: c.area, kind: 'broken', status: 'open', en: 'Check failed: ' + c.title, ar: 'فشل الفحص: ' + c.title, detail_en: c.detail, detail_ar: c.detail, evidence: ['quality'] }));
  summary.capabilities = CAPABILITIES;
  summary.findings = [...FINDINGS.map(f => ({ status: 'open', ...f })), ...auto];
  // regression against the previous release
  const prevP = path.join(OUT, 'prev', 'summary.json'); let prev = null; try { prev = JSON.parse(await readFile(prevP, 'utf8')); } catch { }
  const cur = { dead: summary.totals.dead.length, broken: summary.totals.broken.length, small: summary.totals.lint.smallTargets, unnamed: summary.totals.lint.unnamed, noExit: summary.totals.lint.noExit.length, interactions: summary.totals.interactions, verified: summary.totals.verified, checksPass: D.checks.filter(c => c.pass === true).length, checksFail: D.checks.filter(c => c.pass === false).length, checksNot: D.checks.filter(c => c.pass === null).length };
  const was = prev && prev.snapshot; const checkMap = Object.fromEntries(((prev && prev.deep && prev.deep.checks) || []).map(c => [c.id, c.pass]));
  const reg = { previous: was || null, current: cur, delta: was ? Object.fromEntries(Object.keys(cur).map(k => [k, cur[k] - (was[k] ?? 0)])) : null, regressed: D.checks.filter(c => checkMap[c.id] === true && c.pass === false).map(c => c.id), fixed: D.checks.filter(c => checkMap[c.id] === false && c.pass === true).map(c => c.id), newChecks: D.checks.filter(c => !(c.id in checkMap)).map(c => c.id) };
  summary.snapshot = cur; summary.regression = reg;
  const hist = []; try { hist.push(...JSON.parse(await readFile(path.join(OUT, 'history', 'index.json'), 'utf8'))); } catch { }
  hist.push({ at: meta.capturedAt, preview: meta.previewHead, staging: meta.stagingCommit, ...cur }); summary.history = hist.slice(-60);
  await mkdir(path.join(SITE, 'history'), { recursive: true }); await writeFile(path.join(SITE, 'history', 'index.json'), JSON.stringify(summary.history));
  await writeFile(path.join(SITE, 'history', `${String(meta.capturedAt).replace(/[:.]/g, '-')}.json`), JSON.stringify({ at: meta.capturedAt, snapshot: cur, checks: D.checks.map(c => ({ id: c.id, pass: c.pass })) }));
  for (const f of usedAssets) if (existsSync(path.join(OUT, f))) await copyFile(path.join(OUT, f), path.join(SITE, f));
  for (const v of summary.videos) if (v.file && existsSync(path.join(OUT, v.file))) await copyFile(path.join(OUT, v.file), path.join(SITE, v.file));
  await mkdir(path.join(SITE, 'data'), { recursive: true }); await writeFile(path.join(SITE, 'data', 'summary.json'), JSON.stringify(summary));
  for (const f of ['index.html', 'app.js', 'app.css', 'device-checklist.html']) await copyFile(path.join(here, 'site', f), path.join(SITE, f));
  await writeFile(path.join(SITE, '.nojekyll'), '');
  await writeFile(path.join(SITE, 'REVIEW.md'), review(summary));
  console.log('built', built.length, 'viewers; problems:', problems.length); problems.forEach(p => console.log('  -', p));
}

async function summarize(M, meta, addAsset, built, problems) {
  const keys = M.keys || [], matrix = existsSync(path.join(here, 'matrix-status.json')) ? J(await readFile(path.join(here, 'matrix-status.json'), 'utf8')) : {};
  const grp = {}; (M.groups || []).forEach(([g, ks]) => ks.forEach(k => grp[k] = g));
  const screens = keys.map(k => {
    const sh = M.screens[k] || {}, a = M.audits[k] || { interactions: [] }, ints = a.interactions || [];
    const combos = Object.entries(sh).flatMap(([c, p]) => ['dark', 'light'].filter(m => p[m]).map(m => `${c}.${m}`));
    Object.values(sh).forEach(p => { addAsset(p.dark); addAsset(p.light); });
    Object.values(M.states[k] || {}).forEach(addAsset); Object.values(M.desktop[k] || {}).forEach(addAsset);
    ints.forEach(i => addAsset(i.evidence));
    const lint = { en: M.lint[`${k}.en`] || null, ar: M.lint[`${k}.ar`] || null };
    return { key: k, group: grp[k] || 'Other', cap: (M.caps || {})[k] || '', status: (matrix[k] || {}).status || 'UNCLASSIFIED', evidence: (matrix[k] || {}).evidence || '', gap: (matrix[k] || {}).gap || '', shots: sh, states: M.states[k] || {}, desktop: M.desktop[k] || {}, combos: combos.length, controls: a.controls ?? null, distinct: a.distinct ?? null, audited: a.audited ?? 0, interactions: ints, lint, errors: M.errors[k] || [] };
  });
  const outcomes = {}; let inter = 0, verified = 0; const dead = [], broken = [];
  screens.forEach(s => s.interactions.forEach(i => { inter++; outcomes[i.outcome] = (outcomes[i.outcome] || 0) + 1; if (i.evidence && i.outcome !== 'unclickable') verified++; if (i.outcome === 'none' && !/^(back|tab:)/.test(i.key)) dead.push({ screen: s.key, key: i.key, text: i.text, evidence: i.evidence }); if ((i.errors || []).length || i.outcome === 'unclickable' || i.outcome === 'obscured') broken.push({ screen: s.key, key: i.key, text: i.text, outcome: i.outcome, err: i.err || (i.errors || [])[0] }); }));
  const lintAgg = { smallTargets: 0, unnamed: 0, latinInAr: [], arabicInEn: [], overflow: [], brokenImages: [], noExit: [] };
  screens.forEach(s => { for (const l of ['en', 'ar']) { const x = s.lint[l]; if (!x) continue; lintAgg.smallTargets += x.smallTargets; lintAgg.unnamed += x.unnamed; if (l === 'ar' && x.latinInAr.length) lintAgg.latinInAr.push({ screen: s.key, sample: x.latinInAr.slice(0, 3) }); if (l === 'en' && x.arabicInEn.length) lintAgg.arabicInEn.push({ screen: s.key, sample: x.arabicInEn.slice(0, 3) }); if (x.overflow) lintAgg.overflow.push({ screen: s.key, lang: l, n: x.overflow }); if (x.brokenImages) lintAgg.brokenImages.push({ screen: s.key, n: x.brokenImages }); if (l === 'en' && x.controls > 0 && x.exits === 0) lintAgg.noExit.push(s.key); if (l === 'en' && x.controls === 0) lintAgg.noExit.push(s.key + ' (no controls)'); } });
  const journeys = JOURNEYS.map(j => {
    const steps = j.steps.map(st => { const r = (M.journeys[`${j.id}.en`] || { steps: [] }).steps.find(x => x.id === st.id) || {}; const ar = (M.journeys[`${j.id}.ar`] || { steps: [] }).steps.find(x => x.id === st.id) || {}; addAsset(r.shots && r.shots.dark); addAsset(r.shots && r.shots.light); return { id: st.id, en: st.en, ar: st.ar, branch: !!st.branch, via: r.via || 'failed', arVia: ar.via || 'failed', err: r.err || null, errors: r.errors || [], shots: r.shots || null, state: r.state || null }; });
    const stg = (STAGING_STEPS[j.id] || []).map(st => { const recs = (M.staging[`${j.id}.${st.id}`] || []); recs.forEach(r => addAsset(r.shot)); return { id: st.id, en: st.en, ar: st.ar, status: (recs[0] && recs[0].status) || st.status, note: (recs[0] && recs[0].note) || st.note || '', shots: recs.map(r => ({ device: r.device, lang: r.lang, scheme: r.scheme, shot: r.shot })), none: !!st.none }; });
    return { id: j.id, n: j.n, en: j.en, ar: j.ar, steps, staging: stg, viewers: { en: built.includes(`${j.id}.en`), ar: built.includes(`${j.id}.ar`) } };
  });
  const videos = (M.videos || []).map(v => { (v.frames || []).forEach(f => addAsset(f.file)); const vc = M.videocheck[path.basename(v.file || '')]; if (vc) (vc.frameFiles || []).forEach(f => addAsset(f.file)); return { ...v, check: vc || null }; });
  (M.clipProbe || []).forEach(c => addAsset(c.frame));
  const status = { REAL: 0, PARTIAL: 0, 'PREVIEW-ONLY': 0, 'EXTERNAL DEPENDENCY': 0 }; screens.forEach(s => { if (status[s.status] !== undefined) status[s.status]++; });
  const stgStatus = {}; journeys.forEach(j => j.staging.forEach(s => stgStatus[s.status] = (stgStatus[s.status] || 0) + 1));
  const viaC = {}; journeys.forEach(j => j.steps.forEach(s => viaC[s.via] = (viaC[s.via] || 0) + 1));
  return { meta, built: built.length, problems, screens, journeys, videos, clipProbe: M.clipProbe || [], findings: FINDINGS, totals: { screens: keys.length, journeys: JOURNEYS.length, steps: JOURNEYS.reduce((a, j) => a + j.steps.length, 0), stagingSteps: journeys.reduce((a, j) => a + j.staging.length, 0), interactions: inter, verified, outcomes, dead, broken, lint: lintAgg, matrixStatus: status, stagingStatus: stgStatus, via: viaC } };
}

function review(S) {
  const t = S.totals, m = S.meta;
  return `# Najda Journey Review: evidence index

- Preview source: ${m.previewHead} (design ${m.designHead || '?'}), environment: GitHub Pages lab preview, synthetic data only.
- Staging source: ${m.stagingCommit} (${m.stagingVersion || ''}), environment: isolated staging website and API, Rich demo mode.
- Captured: ${m.capturedAt}. Runtime: ${m.runtime}. Devices: ${m.device}.
- Screens inventoried: ${t.screens}. Journeys: ${t.journeys}. Interactions audited: ${t.interactions}, with evidence: ${t.verified}.
- Matrix status of screens: ${JSON.stringify(t.matrixStatus)}. Staging step status: ${JSON.stringify(t.stagingStatus)}.
- Dead controls: ${t.dead.length}. Broken or unclickable: ${t.broken.length}.

Nothing is marked verified without a screenshot or recording in this folder. Physical-device behaviour (camera, GPS, push, wallet, haptics, store builds) is NOT TESTED by this lab.
`;
}
main().catch(e => { console.error(e); process.exit(1); });
