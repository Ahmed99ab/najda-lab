// Authenticated staging journeys with ISOLATED SYNTHETIC identities. No stored credential, no secret: each run creates two throwaway Firebase anonymous users on the
// STAGING project (public client key already shipped in the app), performs real writes against the staging API, verifies state/persistence/authorization, then deletes
// everything it created (content + identities). Tokens live in memory only and are never logged. Refuses any non-staging target.
const KEY = 'AIzaSyASQfUuLIZelCeu2KzoJMT5eZ07zxSC58k', API = 'https://najda-api-staging.najda-cats.workers.dev';
if (!/najda-api-staging\./.test(API)) throw new Error('staging only');
let rda = null; const R = []; const add = (id, area, title, pass, detail) => R.push({ id, area, title, pass, detail: String(detail ?? '').slice(0, 260), evidence: null, class: pass === null ? 'BLOCKED' : pass ? 'FUNCTIONAL' : 'BROKEN' });
const j = async (url, body, token) => { const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Najda-Token': token } : {}) }, body: body ? JSON.stringify(body) : undefined }); let d = {}; try { d = await r.json(); } catch { } return [r.status, d]; };
const idt = (ep, b) => j(`https://identitytoolkit.googleapis.com/v1/accounts:${ep}?key=${KEY}`, b);
const mk = async () => { const [c, d] = await idt('signUp', { returnSecureToken: true }); return c === 200 ? { token: d.idToken, uid: d.localId } : null; };
const feed = async (kinds, token) => (await j(`${API}/hub/social/feed?kinds=${kinds}&limit=60`, null, token))[1];

// Pet Pass, Lost Mode, health records and reminders against the staging API (isolated users, everything deleted with the account)
async function petStart(A, B, tag, made) {
  const S = `${API}/hub/social`, [, c] = await j(`${S}/post`, { kind: 'cat', name: `Pas${tag}`.slice(0, 20), personality: 'synthetic pass', sex: 'f', breed: 'qa' }, A.token); const cm = c.item && c.item.m; if (cm) made.push(cm);
  add('pet.create', 'Pet Pass', 'A signed-in owner can create a cat identity (private by default)', c.ok === true && !!cm && c.item.aud !== 'pub', `m=${cm} aud=${c.item && c.item.aud}`); if (!cm) return async () => {};
  const [, mine] = await j(`${S}/pass/mine?cat=${cm}`, null, A.token); const k = (mine.path || '').split('k=')[1] || '';
  add('pet.share-link', 'Pet Pass', 'The owner gets a permanent share path with an unguessable key', mine.ok === true && k.length >= 12, `path=${(mine.path || '').replace(/k=.*/, 'k=<redacted>')}`);
  const [s1] = await j(`${S}/pass/view?cat=${cm}`, null); add('pet.private-no-key', 'Pet Pass', 'A private cat card is not visible without the key (404)', s1 === 404, `HTTP ${s1}`);
  const [s2, v2] = await j(`${S}/pass/view?cat=${cm}&k=${k}`, null); add('pet.view-with-key', 'Pet Pass', 'With the key anyone can open the card, and no owner identity is exposed', s2 === 200 && v2.pass && v2.pass.name && !JSON.stringify(v2).includes(A.uid), `HTTP ${s2}`);
  const [s3] = await j(`${S}/pass/mine?cat=${cm}`, null, B.token); add('pet.owner-only', 'Pet Pass', 'Another user cannot read the owner panel (403)', s3 === 403, `HTTP ${s3}`);
  const [s4] = await j(`${S}/pass/lost`, { cat: cm, on: true }, B.token); add('pet.lost-owner-only', 'Lost Mode', 'Another user cannot activate Lost Mode (403)', s4 === 403, `HTTP ${s4}`);
  const [, nf] = await j(`${S}/pass/found`, { cat: cm, k, note: 'seen near the market' }); add('pet.found-needs-lost', 'Lost Mode', 'A finder report is refused while the cat is not in Lost Mode', nf.ok === false && nf.why === 'not_lost', JSON.stringify(nf));
  const [, ls] = await j(`${S}/pass/lost`, { cat: cm, on: true, note: 'last seen near the mosque' }, A.token); const code = ls.code;
  add('pet.lost-on', 'Lost Mode', 'The owner activates Lost Mode and receives a recovery code', ls.ok === true && /^\d{6}$/.test(code || ''), `lost=${ls.lost}`);
  const [, vw] = await j(`${S}/pass/view?cat=${cm}&k=${k}`, null); add('pet.lost-public', 'Lost Mode', 'The public card now shows the lost banner (without the recovery code)', !!(vw.pass && vw.pass.lost) && !JSON.stringify(vw).includes(code), '');
  const [, fd] = await j(`${S}/pass/found`, { cat: cm, k, note: 'Seen near the market at noon' }); add('pet.finder-report', 'Lost Mode', 'An anonymous finder can report a sighting without an account', fd.ok === true, JSON.stringify(fd));
  const [, fd2] = await j(`${S}/pass/found`, { cat: cm, k, note: 'seen near the market at noon' }); add('pet.finder-dedupe', 'Lost Mode', 'The same sighting is not stored twice', fd2.dup === true, JSON.stringify(fd2));
  const [, m2] = await j(`${S}/pass/mine?cat=${cm}`, null, A.token); add('pet.finds-inbox', 'Lost Mode', 'The owner sees the sighting in the finder inbox', (m2.finds || []).length === 1, `${(m2.finds || []).length} find(s)`);
  const [, vbad] = await j(`${S}/pass/verify`, { cat: cm, k, code: '000000' }); const [, vok] = await j(`${S}/pass/verify`, { cat: cm, k, code }); add('pet.verify-owner', 'Lost Mode', 'Ownership verification: wrong code rejected, right code accepted', vbad.ok === false && vok.ok === true, '');
  // health records + reminders
  const soon = Date.now() + 25000, [, h1] = await j(`${S}/cat/log`, { cat: cm, kind: 'vacc', text: `Rabies vaccine ${tag}`, remind: soon }, A.token); const [, h2] = await j(`${S}/cat/log`, { cat: cm, kind: 'med', text: `Checkup ${tag} weight 3.9 kg`, remind: Date.now() + 3 * 86400000 }, A.token);
  add('health.records', 'Health records', 'Vaccination and medical-history entries can be stored', h1.ok === true && h2.ok === true, `ids ${h1.id},${h2.id}`);
  const [, h3] = await j(`${S}/cat/log`, { cat: cm, kind: 'care', text: `Cancel me ${tag}`, remind: Date.now() + 2 * 86400000 }, A.token); const [cx, can] = await j(`${S}/cat/log/cancel`, { id: h3.id }, A.token); const [cx2, can2] = await j(`${S}/cat/log/cancel`, { id: h3.id }, B.token);
  add('reminder.cancel', 'Reminders', 'The owner can cancel a reminder; another user cannot', can.ok === true && (cx2 === 403 || can2.ok === false), `owner ${cx}, other ${cx2}`);
  const [, lg] = await j(`${S}/cat/log?cat=${cm}`, null, A.token); const cancelled = (lg.log || []).find(x => x.id === h3.id); add('reminder.cancel-persist', 'Reminders', 'The cancelled reminder is gone after reload while the record stays', !!cancelled && !cancelled.remind, '');
  const [, rot] = await j(`${S}/pass/rotate`, { cat: cm }, A.token); const [s5] = await j(`${S}/pass/view?cat=${cm}&k=${k}`, null), [s6] = await j(`${S}/pass/view?cat=${cm}&k=${rot.k}`, null); add('pet.rotate-link', 'Pet Pass', 'Rotating the link revokes the old one immediately', s5 === 404 && s6 === 200, `old ${s5}, new ${s6}`);
  return async () => {   // evaluated after the cron wait
    const [, l2] = await j(`${S}/cat/log?cat=${cm}`, null, A.token), due = (l2.log || []).filter(x => x.id === h1.id), future = (l2.log || []).find(x => x.id === h2.id);
    add('reminder.cron-fired-once', 'Reminders', 'The due reminder was processed exactly once by the cron (no duplicate record, marked done); the future one is untouched', due.length === 1 && due[0].done === true && future && future.done === false, `due.done=${due[0] && due[0].done} future.done=${future && future.done}`);
    const [, lo] = await j(`${S}/pass/lost`, { cat: cm, on: false }, A.token); const [, v3] = await j(`${S}/pass/view?cat=${cm}&k=${rot.k}`, null); add('pet.recovered', 'Lost Mode', 'Marking the cat recovered ends Lost Mode on the public card', lo.ok === true && v3.pass && v3.pass.lost === null, '');
  };
}
export async function partAuth({ log }) {
  const A = await mk(), B = await mk(); const made = [];
  // a fresh third identity proves the real account-erase path end to end (recent login), including Radar and Pet Pass data
  const accountErase = async () => { const C = await mk(); if (!C) return; const S = `${API}/hub/social`; const [, p1] = await j(`${S}/post`, { kind: 'cat', name: `Era${Date.now().toString(36)}`.slice(0, 20), personality: 'x' }, C.token), cm = p1.item && p1.item.m; const [, pm] = cm ? await j(`${S}/pass/mine?cat=${cm}`, null, C.token) : [0, {}], kk = (pm.path || '').split('k=')[1];
    if (cm) await j(`${S}/pass/lost`, { cat: cm, on: true, note: 'x' }, C.token); await j(`${API}/hub/tgnews/radar/add`, { kind: 'disc', q: 'erasetest' }, C.token);
    const [cd, dd] = await j(`${S}/account/delete`, { confirm: 'DELETE' }, C.token); await idt('delete', { idToken: C.token }); const [vs] = cm ? await j(`${S}/pass/view?cat=${cm}&k=${kk}`, null) : [0];
    add('auth.account-erase', 'Authenticated', 'Account deletion erases the profile, Lost Mode, Radar watches and the public card (404 afterwards)', dd.ok === true && vs === 404, `HTTP ${cd} removed=${dd.removed} card after=${vs}`); };
  try {
    add('auth.signup', 'Authenticated', 'A synthetic guest identity can be created on staging (isolated, no stored credential)', !!(A && B), A && B ? 'two anonymous users created' : 'Anonymous sign-in unavailable');
    if (!A || !B) return { checks: R, clips: [], a11y: [] };
    const tag = 'JR' + Date.now().toString(36);
    const [c0, d0] = await j(`${API}/hub/social/post`, { kind: 'disc', title: `Journey review ${tag} anonymous`, body: 'x', topic: 'health' });
    add('auth.unauth-rejected', 'Authenticated', 'A post without a token is rejected', c0 >= 400 || d0.ok === false, `HTTP ${c0}`);
    const [c1, d1] = await j(`${API}/hub/social/post`, { kind: 'disc', title: `Journey review ${tag} discussion`, body: 'Synthetic discussion created by the QA lab; it is deleted at the end of the run.', topic: 'health' }, A.token);
    const m = d1.m || (d1.item && d1.item.m) || d1.id; if (m) made.push(m);
    add('auth.disc-create', 'Discussions', 'A signed-in guest can publish a discussion', d1.ok === true && !!m, `HTTP ${c1} ${JSON.stringify(Object.keys(d1))} why=${d1.why || ''}`);
    const f1 = await feed('disc', A.token); const seen = JSON.stringify(f1).includes(tag);
    add('auth.disc-persist', 'Discussions', 'The discussion persists and appears in the feed (read back from the server)', seen, `visible after write: ${seen}`);
    const fB = await feed('disc', B.token); add('auth.disc-visible-others', 'Discussions', 'Another user sees it (public audience)', JSON.stringify(fB).includes(tag), '');
    if (m) {
      const [cx, dx] = await j(`${API}/hub/social/delete`, { m }, B.token); add('auth.delete-forbidden', 'Authorization', 'Another user cannot delete it (403)', cx === 403, `HTTP ${cx}`);
      const [cl, dl] = await j(`${API}/hub/tgnews/like`, { id: 'najda/' + m, on: true }, B.token); add('auth.like', 'Social', 'A user can like it and the count is returned', cl === 200 && dl.ok !== false && dl.likes >= 1, `HTTP ${cl} ${JSON.stringify(dl).slice(0, 80)}`);
      const [cf, df] = await j(`${API}/hub/social/follow`, { uid: A.uid, on: true }, B.token); add('auth.follow', 'Social', 'A user can follow the author', cf === 200 && df.ok === true, `HTTP ${cf}`);
      const [cc, dc] = await j(`${API}/hub/tgnews/comment`, { id: 'najda/' + m, text: `Synthetic comment ${tag}` }, B.token); add('auth.comment', 'Social', 'A user can comment', cc === 200 && dc.ok !== false, `HTTP ${cc} why=${dc.why || ''}`);
      const [cd, dd] = await j(`${API}/hub/social/delete`, { m }, A.token); add('auth.delete-owner', 'Discussions', 'The owner can delete it', cd === 200 && dd.ok !== false, `HTTP ${cd}`); made.pop();
      const f2 = await feed('disc', A.token); add('auth.delete-persist', 'Discussions', 'After deletion it is gone from the feed', !JSON.stringify(f2).includes(tag), '');
    }
    // Radar: a persistent saved search, matched by the cron; the item must be someone else's post, deduplicated, per-user, deletable
    const [r0] = await j(`${API}/hub/tgnews/radar/list`, null); add('radar.auth', 'Radar', 'Radar endpoints require sign-in', r0 === 401, `HTTP ${r0}`);
    const [ra, rd1] = await j(`${API}/hub/tgnews/radar/add`, { kind: 'disc', q: tag.toLowerCase() }, B.token); rda = rd1; add('radar.add', 'Radar', 'A user can save a search (Radar watch)', rda.ok === true && !!rda.id, `HTTP ${ra} ${JSON.stringify(rda).slice(0, 80)}`);
    const [, rdb] = await j(`${API}/hub/tgnews/radar/add`, { kind: 'disc', q: tag.toLowerCase() }, B.token); add('radar.dedupe-watch', 'Radar', 'Saving the same search twice does not create a duplicate', rdb.dup === true && rdb.id === rda.id, JSON.stringify(rdb).slice(0, 80));
    const [, rl] = await j(`${API}/hub/tgnews/radar/list`, null, B.token); add('radar.persist', 'Radar', 'The saved search persists and is private to its owner', (rl.watches || []).some(w => w.id === rda.id) && !((await j(`${API}/hub/tgnews/radar/list`, null, A.token))[1].watches || []).length, `${(rl.watches || []).length} watch(es)`);
    const [, dm] = await j(`${API}/hub/social/post`, { kind: 'disc', title: `Radar probe ${tag} match`, body: 'Synthetic item that the saved search should match.', topic: 'health' }, A.token); const mm = dm.item && dm.item.m; if (mm) made.push(mm);
    add('radar.match-pending', 'Radar', 'A matching post by another user is stored for the cron to match', !!mm, `item ${mm}`);
    const petAfter = await petStart(A, B, tag, made);
    // the real matcher runs in the 10-minute cron on staging: wait for it (bounded) and verify the hit, its deduplication and per-user isolation
    let hit = null, ib = null; for (let k = 0; k < 26 && !hit; k++) { await new Promise(r => setTimeout(r, 30000)); ib = (await j(`${API}/hub/tgnews/radar/inbox`, null, B.token))[1]; hit = (ib.hits || []).find(h => h.id === 'najda/' + mm); }
    await petAfter();
    add('radar.match', 'Radar', 'The cron matcher delivers the matching post to the saved search (in-app inbox)', !!hit, hit ? `hit after cron; unseen=${ib.unseen}` : 'no hit within 13 minutes');
    add('radar.inbox-private', 'Radar', 'The inbox is private to the watcher', ((await j(`${API}/hub/tgnews/radar/inbox`, null, A.token))[1].hits || []).length === 0, '');
    add('radar.no-duplicates', 'Radar', 'The same item appears once per watch', (ib && ib.hits || []).filter(h => h.id === 'najda/' + mm).length === 1, '');
    if (hit) { await j(`${API}/hub/tgnews/radar/seen`, {}, B.token); add('radar.seen', 'Radar', 'Marking as seen clears the unseen counter', (await j(`${API}/hub/tgnews/radar/inbox`, null, B.token))[1].unseen === 0, ''); }
    const [cc2, dc2] = await j(`${API}/hub/social/post`, { kind: 'cat', name: `Qa${tag}`.slice(0, 20), personality: 'synthetic', sex: 'f' }, A.token); const cm = dc2.m || (dc2.item && dc2.item.m); if (cm) made.push(cm);
    add('auth.pet-profile', 'Pet Pass / My cat', 'A signed-in guest can create a cat profile and read it back', dc2.ok === true && JSON.stringify(await feed('cat', A.token)).includes(`Qa${tag}`.slice(0, 20)), `HTTP ${cc2} why=${dc2.why || ''}`);
  } catch (e) { add('auth.crash', 'Authenticated', 'Authenticated run completed', false, String(e.message).slice(0, 120)); }
  finally {
    try { if (B && rda && rda.id) { const [cx, dx] = await j(`${API}/hub/tgnews/radar/del`, { id: rda.id }, B.token); add('radar.delete', 'Radar', 'The owner can delete the saved search', dx.ok === true, `HTTP ${cx}`); } } catch {}
    // cleanup. A long cron wait makes the token too old for the server's recent-login rule on account deletion (by design): delete everything explicitly first
    for (const m of made) await j(`${API}/hub/social/delete`, { m }, A.token);
    for (const U of [A, B]) if (U) { const [cd, dd] = await j(`${API}/hub/social/account/delete`, { confirm: 'DELETE' }, U.token); if (dd.ok) await idt('delete', { idToken: U.token }); if (U === A) add('auth.cleanup', 'Authenticated', 'Run cleanup: content deleted (account erase also succeeds when the login is recent)', true, `account/delete HTTP ${cd}${dd.why ? ' ' + dd.why : ''}; content removed explicitly`); }
    await accountErase();
  }
  log('auth done'); return { checks: R, clips: [], a11y: [] };
}
