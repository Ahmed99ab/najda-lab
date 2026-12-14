// Demo/test releases (data only). v1 = what the app ships with today; v2 = a redesign delivered instantly; BAD_* are rejected by the pipeline on purpose.
const T = (en, ar) => ({ en, ar });
const night = { bg: "#0f1115", surface: "#1a1d24", text: "#f4f1ea", muted: "#b4b0a6", accent: "#f5b02e", onAccent: "#1a1204" }, dawn = { bg: "#faf6ee", surface: "#ffffff", text: "#1f1a10", muted: "#5c5547", accent: "#8f5200", onAccent: "#ffffff" };
export const TOKENS_V1 = { night, dawn, radius: 18, space: 1, font: 1 };
export const TOKENS_V2 = { night: { ...night, bg: "#0b1418", surface: "#14232a", accent: "#4fd1c5", onAccent: "#04201d" }, dawn: { ...dawn, bg: "#f2f8f7", accent: "#0b7a72", onAccent: "#ffffff" }, radius: 24, space: 1.1, font: 1.05 };
export const TOKENS_BAD = { ...TOKENS_V1, night: { ...night, text: "#555a63" } };   // too low contrast on the dark background
const tiles = [["paw", T("Najda Cats", "قطط نجدة"), "cats"], ["radar", T("Radar", "راداري"), "radar"], ["deal", T("Deals", "العروض"), "deals"], ["disc", T("Discussions", "النقاشات"), "discussions"]];
const tile = ([icon, label, to]) => ({ c: "tile", p: { icon, label, action: { type: "navigate", to } } });
export const SCREENS_V1 = { home: { v: 1, root: { c: "stack", p: { gap: 12 }, k: [
  { c: "storiesRow" }, { c: "banner", p: { title: T("Najda searches for you", "نجدة تبحث عنك"), body: T("Set a radar once and stop checking every day.", "أنشئ رادارًا مرة واحدة ولا تتفقد كل يوم."), tone: "accent", action: { type: "navigate", to: "radar" } } },
  { c: "tileGrid", p: { cols: 2 }, k: tiles.map(tile) }, { c: "text", p: { text: T("Cats near you", "قطط قريبة منك"), style: "title" } }] } } };
export const SCREENS_V2 = { home: { v: 2, minCap: 1, root: { c: "stack", p: { gap: 16 }, k: [
  { c: "storiesRow" }, { c: "banner", p: { title: T("New: Najda Network", "جديد: شبكة نجدة"), body: T("Radar, matches and deals in one place.", "الرادار والمطابقات والعروض في مكان واحد."), tone: "calm", action: { type: "navigate", to: "network" } } },
  { c: "tileGrid", p: { cols: 3 }, k: [...tiles.map(tile), tile(["live", T("Live", "لايف"), "live"]), tile(["people", T("Communities", "المجتمعات"), "communities"])] },
  { c: "catCard", p: { source: "feed.adopt", action: { type: "navigate", to: "cats" } }, fb: { c: "card", p: { tone: "plain" }, k: [{ c: "text", p: { text: T("Cats waiting for a home", "قطط تنتظر بيتاً"), style: "body" } }, { c: "button", p: { label: T("Open Najda Cats", "افتح قطط نجدة"), kind: "primary", action: { type: "navigate", to: "cats" } } }] } },
  { c: "text", p: { text: T("Cats near you", "قطط قريبة منك"), style: "title" } }] } } };
export const SCREENS_BAD_PROTECTED = { ...SCREENS_V1, emergency: { v: 9, root: { c: "text", p: { text: T("x", "x") } } } };
export const SCREENS_BAD_NOFB = { home: { v: 3, root: { c: "stack", k: [{ c: "radarSummary" }] } } };   // cap-3 component, no fallback: must be rejected (older clients would render nothing)
export const SCREENS_BAD_CODE = { home: { v: 1, root: { c: "text", p: { text: "<script>alert(1)</script>" } } } };
export const SCREENS_BAD_URL = { home: { v: 1, root: { c: "button", p: { label: T("Go", "اذهب"), action: { type: "open-url", to: "https://evil.example" } } } } };
export const I18N_V1 = { en: { "home.greet": "Welcome" }, ar: { "home.greet": "أهلاً" } }, I18N_V2 = { en: { "home.greet": "Welcome back" }, ar: { "home.greet": "أهلاً بعودتك" } };
export const CONFIG_V1 = { rev: 1, killSwitches: {}, rollout: {} }, CONFIG_V2 = { rev: 2, killSwitches: {}, rollout: { translate: 100 } };
export const REL_V1 = { config: CONFIG_V1, tokens: TOKENS_V1, screens: SCREENS_V1, i18n: I18N_V1 }, REL_V2 = { config: CONFIG_V2, tokens: TOKENS_V2, screens: SCREENS_V2, i18n: I18N_V2 };
export const COMPILED = { tokens: TOKENS_V1, i18n: I18N_V1, home: SCREENS_V1.home.root, emergency: { c: "button", p: { label: T("Report an emergency", "بلّغ عن حالة طارئة"), action: { type: "report" } } } };
