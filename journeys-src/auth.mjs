// Authenticated staging journeys with ISOLATED SYNTHETIC identities. No stored credential, no secret: each run creates two throwaway Firebase anonymous users on the
// STAGING project (public client key already shipped in the app), performs real writes against the staging API, verifies state/persistence/authorization, then deletes
// everything it created (content + identities). Tokens live in memory only and are never logged. Refuses any non-staging target.
const KEY = 'AIzaSyASQfUuLIZelCeu2KzoJMT5eZ07zxSC58k', API = 'https://najda-api-staging.najda-cats.workers.dev';
if (!/najda-api-staging\./.test(API)) throw new Error('staging only');
const R = []; const add = (id, area, title, pass, detail) => R.push({ id, area, title, pass, detail: String(detail ?? '').slice(0, 260), evidence: null, class: pass === null ? 'BLOCKED' : pass ? 'FUNCTIONAL' : 'BROKEN' });
const j = async (url, body, token) => { const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Najda-Token': token } : {}) }, body: body ? JSON.stringify(body) : undefined }); let d = {}; try { d = await r.json(); } catch { } return [r.status, d]; };
const idt = (ep, b) => j(`https://identitytoolkit.googleapis.com/v1/accounts:${ep}?key=${KEY}`, b);
const mk = async () => { const [c, d] = await idt('signUp', { returnSecureToken: true }); return c === 200 ? { token: d.idToken, uid: d.localId } : null; };
const feed = async (kinds, token) => (await j(`${API}/hub/social/feed?kinds=${kinds}&limit=60`, null, token))[1];
export async function partAuth({ log }) {
  const A = await mk(), B = await mk(); const made = [];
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
    const [cc2, dc2] = await j(`${API}/hub/social/post`, { kind: 'cat', name: `Qa${tag}`.slice(0, 20), personality: 'synthetic', sex: 'f' }, A.token); const cm = dc2.m || (dc2.item && dc2.item.m); if (cm) made.push(cm);
    add('auth.pet-profile', 'Pet Pass / My cat', 'A signed-in guest can create a cat profile and read it back', dc2.ok === true && JSON.stringify(await feed('cat', A.token)).includes(`Qa${tag}`.slice(0, 20)), `HTTP ${cc2} why=${dc2.why || ''}`);
  } catch (e) { add('auth.crash', 'Authenticated', 'Authenticated run completed', false, String(e.message).slice(0, 120)); }
  finally {
    for (const U of [A, B]) if (U) { const [cd, dd] = await j(`${API}/hub/social/account/delete`, { confirm: 'DELETE' }, U.token); await idt('delete', { idToken: U.token }); if (U === A) add('auth.cleanup', 'Authenticated', 'Account deletion removes the synthetic identity and its content', dd.ok === true, `HTTP ${cd}`); }
  }
  log('auth done'); return { checks: R, clips: [], a11y: [] };
}
