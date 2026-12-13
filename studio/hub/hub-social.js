// Najda Social: pure rules shared by the Worker and the apps (no I/O). One content model: kind = disc | cat | story | clip | photo | news | adopt | lost.
// Sources are only: Najda users, authorised creator submissions of public TikTok / Instagram / YouTube links (official embeds, attribution + original link kept),
// public Telegram posts (Live Feed) and existing Najda listings. Nothing is downloaded, rehosted or scraped.
export const SOC_KINDS = ["disc", "cat", "story", "clip", "photo"];
export const SOC_TOPICS = [["health", "صحة"], ["food", "أكل"], ["behavior", "سلوك"], ["adoption", "تبني"], ["rescue", "إنقاذ"], ["training", "تدريب"], ["gear", "مستلزمات"], ["fun", "طرائف"]];
export const SOC_LIM = { title: 120, body: 1000, caption: 300, name: 30, photos: 6, imgBytes: 230000, storyHours: 24 };
export const SOC_CAT_LOG = ["diary", "milestone", "vacc", "care"];
export const SOC_AUD = ["pub", "fol", "me"];
// official embed of a public clip link. Returns { p, id, url, embed } or null. Only these three platforms, only their own official embed URLs.
export function clipParse(raw) {
  let u; try { u = new URL(String(raw || "").trim()); } catch (e) { return null; } if (u.protocol !== "https:") return null; const h = u.hostname.replace(/^(www|m|vm)\./, ""), p = u.pathname;
  let m;
  if (h === "youtube.com" && (m = /^\/(?:shorts|embed|live)\/([\w-]{11})/.exec(p))) return { p: "yt", id: m[1], url: `https://www.youtube.com/shorts/${m[1]}`, embed: `https://www.youtube-nocookie.com/embed/${m[1]}?playsinline=1&rel=0` };
  if (h === "youtube.com" && p === "/watch" && /^[\w-]{11}$/.test(u.searchParams.get("v") || "")) { const v = u.searchParams.get("v"); return { p: "yt", id: v, url: `https://www.youtube.com/watch?v=${v}`, embed: `https://www.youtube-nocookie.com/embed/${v}?playsinline=1&rel=0` }; }
  if (h === "youtu.be" && (m = /^\/([\w-]{11})/.exec(p))) return { p: "yt", id: m[1], url: `https://youtu.be/${m[1]}`, embed: `https://www.youtube-nocookie.com/embed/${m[1]}?playsinline=1&rel=0` };
  if (h === "tiktok.com" && (m = /^\/@[\w.]{1,40}\/video\/(\d{8,25})/.exec(p))) return { p: "tt", id: m[1], url: `https://www.tiktok.com/@${p.split("/")[1].slice(1)}/video/${m[1]}`, embed: `https://www.tiktok.com/embed/v2/${m[1]}` };
  if (h === "instagram.com" && (m = /^\/(?:[\w.]+\/)?(reel|reels|p)\/([\w-]{5,30})/.exec(p))) return { p: "ig", id: m[2], url: `https://www.instagram.com/${m[1] === "p" ? "p" : "reel"}/${m[2]}/`, embed: `https://www.instagram.com/${m[1] === "p" ? "p" : "reel"}/${m[2]}/embed` };
  return null;
}
export const clipOembed = c => c.p === "yt" ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(c.url)}` : c.p === "tt" ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(c.url)}` : "";   // keyless public oEmbed: validates the post exists + gives title/author for attribution (Instagram needs a token, so it is moderated instead)
// who may see an item: public, the author, or (audience "fol") people the author is followed by... i.e. viewers who follow the author
export const socCanSee = (it, viewer, follows) => it.aud === "pub" || (!!viewer && (it.uid === viewer || (it.aud === "fol" && follows && follows.has(it.uid))));
// 24 h stories
export const storyLive = (it, now = Date.now()) => it.kind !== "story" || now < it.at + SOC_LIM.storyHours * 3600000;
// unified feed scoring: maps any social item onto the Hub ranking shape so hubRank (recency, city, follows, diversity) is the single ranking layer
export function socAsHub(it) {
  return { id: it.id, type: it.kind, title: it.title || "", text: it.body || "", city: it.city || "", at: it.at, status: "open", media: it.img ? { thumb: it.img } : null, source: { comm: it.uid ? "u:" + it.uid : it.c, kind: "najda" }, also: it.also || [], topic: it.topic || "" };
}
// preferences { topics: [..], hideKinds: [..], hideItems: {id:1}, hideTopics: [..] } → filtered + topic boost, content-diversity handled by hubRank
export function socPrefs(items, prefs = {}) {
  const hk = new Set(prefs.hideKinds || []), ht = new Set(prefs.hideTopics || []), hi = prefs.hideItems || {}, tp = new Set(prefs.topics || []);
  return items.filter(i => !hk.has(i.type) && !hi[i.id] && !(i.topic && ht.has(i.topic))).map(i => ({ ...i, boost: i.topic && tp.has(i.topic) ? 0.5 : 0 }));
}
export const socAgo = (at, now = Date.now()) => { const m = Math.max(1, Math.round((now - at) / 60000)); return m < 60 ? `${m}د` : m < 1440 ? `${Math.round(m / 60)}س` : `${Math.round(m / 1440)}ي`; };

// ---- commerce + video rules (pure) ----
export const SOC_PROD_CATS = [["food", "أكل"], ["litter", "رمل وتنظيف"], ["toys", "ألعاب"], ["health", "عناية"], ["gear", "مستلزمات"], ["carrier", "نقل وسفر"]];
export const SOC_VID = { maxMs: 8000, maxB64: 2600000, perUser: 3, perDay: 200 };   // ≈1.9 MB, 8 s, 3 per person per day, 200 per day overall
export const vidKind = m => (m === "video/webm" || m === "video/mp4" ? m : "");
export const vidMagic = (bin, k) => k === "video/webm" ? bin.charCodeAt(0) === 0x1a && bin.charCodeAt(1) === 0x45 && bin.charCodeAt(2) === 0xdf && bin.charCodeAt(3) === 0xa3 : bin.slice(4, 8) === "ftyp";
