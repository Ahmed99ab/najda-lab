// Test/Lab kit: builds a complete throw-away trust world (roots, operational key, approver, keyset, server state, clients). Used by the unit tests and the Instant Update Lab. Keys here are ephemeral demo keys.
import { genKey, signEnv, makeApproval, canon, sha256, DOMAIN, createClient, UI_SCHEMA } from "./instant.js";
import { memStore, getBundle, getPart, publishKeyset, stage, approve, rollback, loadState } from "./instant-server.js";
import * as FX from "./fixtures.js";
export const mkKV = () => { const m = new Map(); return { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, m }; };
export async function makeWorld({ jitter, now = () => Date.now() } = {}) {
  const r1 = await genKey(), r2 = await genKey(), op1 = await genKey(), ap = await genKey(), roots = [{ kid: "root-1", pub: r1.pub }, { kid: "root-2", pub: r2.pub }], rootPriv = { "root-1": r1.priv, "root-2": r2.priv };
  const keyset = (seq, keys, { revoked = [], revokedRoots = [], signer = "root-1", issuedAt = now(), epoch = 1 } = {}) => signEnv(DOMAIN.keyset, canon({ kind: "najda.keyset", v: 1, seq, epoch, issuedAt, keys, revoked, revokedRoots }), signer, rootPriv[signer]);
  const keyEntry = (kid, k, notBefore = 0, notAfter = null) => ({ kid, pub: k.pub, notBefore, notAfter });
  const ks1 = await keyset(1, [keyEntry("op-1", op1)]);
  const w = { roots, rootPriv, keys: { op1 }, keyset, keyEntry, ks1, approver: { kid: "owner-1", ...ap }, kv: mkKV(), store: memStore(jitter), now, kid: "op-1", priv: op1.priv };
  w.ctx = (o = {}) => ({ store: w.store, kv: w.kv, kid: w.kid, priv: w.priv, roots, approvers: [{ kid: "owner-1", pub: ap.pub }], actor: "stage-key", ...o });
  await publishKeyset(w.ctx(), ks1);
  w.approval = async (action, target, manifestSha, o = {}) => makeApproval(action, target, manifestSha, o.kid || "owner-1", o.priv || ap.priv, o.now || now(), o.ttl);
  w.stage = (rel, notes, extra = {}) => stage(w.ctx(), { parts: rel, notes, ...extra }, now());
  w.approve = async id => { const s = await loadState(w.store), sha = await sha256(s.staging.payload); return approve(w.ctx(), { id, token: await w.approval("approve", id, sha) }, now()); };
  w.rollback = async () => { const s = await loadState(w.store), cur = JSON.parse(s.live.payload).rev; return rollback(w.ctx(), { token: await w.approval("rollback", cur) }, now()); };
  w.live = async rel => { const s = await w.stage(rel, "t"); if (!s.ok) throw new Error(JSON.stringify(s)); const a = await w.approve(s.id); if (!a.ok) throw new Error(JSON.stringify(a)); return a; };
  w.compiled = { ...FX.COMPILED, keyset: ks1 };
  /** a phone: persistent store (survives "restarts"), network switches, optional tampering hooks */
  w.phone = (o = {}) => { let rec = o.rec || null; const net = { down: false, calls: 0 }, clock = { t: Date.now() }, ph = { net, clock, adv: ms => { clock.t += ms; }, rec: () => rec, store: { get: () => (rec ? JSON.parse(JSON.stringify(rec)) : null), set: x => { rec = JSON.parse(JSON.stringify(x)); } } };
    const channel = o.channel || "live", ctl = { bundle: o.bundle, part: o.part };
    ph.mk = () => createClient({ roots, store: ph.store, compiled: o.compiled || w.compiled, cap: o.cap || UI_SCHEMA, channel, now: () => clock.t, rnd: () => .5,
      fetchBundle: async ({ etag }) => { net.calls++; if (net.down) throw new Error("down"); let b = await getBundle({ store: w.store }, channel); if (ctl.bundle) b = await ctl.bundle(b); if (!b) return null; if (b.etag === etag) return { status: 304 }; return b; },
      fetchPart: async (k, sha) => { net.calls++; if (net.down) throw new Error("down"); const p = await getPart(w.kv, sha); return ctl.part ? ctl.part(k, p) : p; } });
    ph.c = ph.mk(); ph.ctl = ctl; ph.restart = () => { ph.c = ph.mk(); return ph.c; }; return ph; };
  return w;
}
