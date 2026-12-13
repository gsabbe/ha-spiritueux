/**
 * Spiritueux Card v1.6.1
 * Gestion de collection de spiritueux pour Home Assistant
 */

const DOMAIN = "spiritueux";
const CARD_VERSION = "1.6.1";

const CATEGORIES = {
  whisky:   { label: "Whisky",                emoji: "🥃", shape: "whisky",   color: "#c97b2b", open_months: 24, low_fill_months: 6 },
  rum:      { label: "Rhum",                  emoji: "🏴‍☠️", shape: "rum",      color: "#9e4f1e", open_months: 24, low_fill_months: 6 },
  gin:      { label: "Gin",                   emoji: "🌿", shape: "gin",      color: "#5ea8a7", open_months: 24, low_fill_months: 8 },
  vodka:    { label: "Vodka",                 emoji: "❄️", shape: "tall",     color: "#8cb8d6", open_months: 36, low_fill_months: 12 },
  cognac:   { label: "Cognac & Armagnac",     emoji: "🪵", shape: "decanter", color: "#a84a18", open_months: 24, low_fill_months: 6 },
  tequila:  { label: "Tequila & Mezcal",      emoji: "🌵", shape: "tequila",  color: "#c4a35a", open_months: 24, low_fill_months: 6 },
  liqueur:  { label: "Liqueur & Crème",       emoji: "🍯", shape: "liqueur",  color: "#b85c8a", open_months: 12, low_fill_months: 4 },
  vermouth: { label: "Vermouth & Apéritif",   emoji: "🫒", shape: "wine",     color: "#9b2335", open_months: 3,  low_fill_months: 1 },
  brandy:   { label: "Calvados & Eau-de-vie", emoji: "🍏", shape: "tall",     color: "#c4842b", open_months: 24, low_fill_months: 6 },
  other:    { label: "Autre spiritueux",      emoji: "🍾", shape: "whisky",   color: "#8c7b6b", open_months: 18, low_fill_months: 6 },
};

const AROMA_AXES = ["Tourbé", "Boisé", "Fruité", "Épicé", "Floral", "Gourmand", "Marin", "Agrumes"];
const FILL_LEVELS = [
  { v: 100, label: "100%" },
  { v: 75,  label: "75%" },
  { v: 50,  label: "50%" },
  { v: 25,  label: "25%" },
  { v: 10,  label: "Fond" },
];
const SHELF_STYLES = {
  oak:    "Chêne",
  walnut: "Noyer",
  brass:  "Laiton",
  slate:  "Ardoise",
};
const SERVE_MODES = ["Pur", "2 gouttes d'eau", "Sur glace", "Cocktail"];
const BARMAN_MOODS = [
  "Digestif",
  "Apéritif",
  "Au coin du feu",
  "Tourbé & intense",
  "Doux & gourmand",
  "Frais & fruité",
  "Avec chocolat noir",
  "Avec fromage",
  "Avec cigare",
];
const PANTRY_ITEMS = [
  ["citron_jaune", "Citron jaune"],
  ["citron_vert", "Citron vert"],
  ["orange", "Orange / zeste"],
  ["sucre_sirop", "Sirop de sucre"],
  ["miel", "Miel"],
  ["angostura", "Angostura Bitters"],
  ["orange_bitters", "Orange Bitters"],
  ["vermouth_rouge", "Vermouth rouge"],
  ["vermouth_sec", "Vermouth sec"],
  ["campari", "Campari / Aperol"],
  ["tonic", "Tonic"],
  ["ginger_beer", "Ginger Beer"],
  ["eau_gazeuse", "Eau gazeuse"],
  ["cola", "Cola"],
  ["menthe", "Menthe fraîche"],
  ["blanc_oeuf", "Blanc d'œuf"],
  ["cafe", "Espresso / Café"],
  ["grenadine", "Grenadine / Orgeat"],
];

const DEFAULT_DATA = () => ({
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh_main", name: "Étagère principale", capacity: 12, style: "oak" }] }],
  spirits: [],
  tasting_log: [],
  exit_log: [],
  ai_usage: {},
  last_inventory_date: "",
  wishlist: [],
  infinity_bottles: [],
  pantry: [],
  favorite_cocktails: [],
});

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtEur(v) {
  const n = Math.round((parseFloat(v) || 0) * 100) / 100;
  if (!n) return "";
  return Number.isInteger(n) ? `${n} €` : `${n.toFixed(2).replace(".", ",")} €`;
}

function fmtEurInt(v) {
  const n = Math.round(parseFloat(v) || 0);
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")} €`;
}

function remainingValue(s) {
  const full = parseFloat(s?.estimated_value || s?.price || 0) || 0;
  if (full <= 0) return 0;
  if (s?.status === "opened") {
    const rawFill = s?.fill_level;
    const fill = Math.max(0, Math.min(100, Number(rawFill ?? 100)));
    return Math.round(full * (Number.isFinite(fill) ? fill : 100)) / 100;
  }
  return Math.round(full * 100) / 100;
}

function parseDateIso(raw) {
  if (!raw || typeof raw !== "string") return null;
  const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function computeConservation(spirit, refDate = null) {
  const today = refDate || new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const cat = CATEGORIES[spirit?.category] || CATEGORIES.other;
  const status = spirit?.status || "sealed";

  if (status !== "opened") {
    const bb = parseDateIso(spirit?.best_before);
    if (bb) {
      const daysLeft = Math.round((bb.getTime() - todayUtc) / 86400000);
      const monthsLeft = Math.round((daysLeft / 30.4375) * 10) / 10;
      if (daysLeft <= 0) {
        return { state: "urgent", months_open: 0, effective_months: 0, remaining_months: monthsLeft, reason: `Fermée — DLUO dépassée (${spirit.best_before})` };
      }
      if (daysLeft <= 60) {
        return { state: "soon", months_open: 0, effective_months: 0, remaining_months: monthsLeft, reason: `Fermée — à boire avant ${spirit.best_before}` };
      }
    }
    const base = parseInt(spirit?.open_shelf_months, 10) || cat.open_months;
    return { state: "sealed", months_open: 0, effective_months: base, remaining_months: base, reason: "Fermée — conservation optimale" };
  }

  const base = Math.max(1, parseInt(spirit?.open_shelf_months, 10) || cat.open_months);
  const low = cat.low_fill_months;
  const fillRaw = parseInt(spirit?.fill_level ?? 100, 10);
  const fill = Number.isNaN(fillRaw) ? 100 : Math.max(0, Math.min(100, fillRaw));

  let effective = base;
  if (fill <= 15) effective = Math.min(base, Math.max(1, Math.floor(low / 2)));
  else if (fill <= 25) effective = Math.min(base, low);

  const opened = parseDateIso(spirit?.opened_date);
  const monthsOpen = opened ? Math.max(0, Math.round(((todayUtc - opened.getTime()) / 86400000 / 30.4375) * 10) / 10) : 0;
  const remaining = Math.round((effective - monthsOpen) * 10) / 10;
  const monthsLbl = monthsOpen >= 1 ? Math.round(monthsOpen) : monthsOpen;

  let state = "ok";
  let reason = `Ouverte depuis ${monthsLbl} mois · niveau ${fill}% (bonne tenue)`;
  if (remaining <= 0 || (fill <= 15 && monthsOpen >= 2)) {
    state = "urgent";
    reason = fill <= 15
      ? `Ouverte depuis ${monthsLbl} mois · fond de bouteille (${fill}%) — oxydation rapide`
      : `Ouverte depuis ${monthsLbl} mois (seuil conseillé : ${effective} mois)`;
  } else if (remaining <= Math.max(1, 0.25 * effective) || fill <= 25) {
    state = "soon";
    reason = fill <= 25
      ? `Niveau bas (${fill}%) · ouverte depuis ${monthsLbl} mois — à finir sous ${Math.max(0, Math.round(remaining))} mois`
      : `Ouverte depuis ${monthsLbl} mois · reste ~${Math.max(1, Math.round(remaining))} mois conseillés`;
  }
  return { state, months_open: monthsOpen, effective_months: effective, remaining_months: remaining, reason };
}

function parseAromaProfile(str) {
  if (!str || typeof str !== "string") return null;
  const norm = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const map = Object.fromEntries(AROMA_AXES.map((a) => [norm(a), a]));
  const out = {};
  for (const part of str.split(/[|,;]/)) {
    const m = part.match(/^\s*([^:%]+?)\s*[:\s]\s*(\d{1,3})\s*%?\s*$/);
    if (!m) continue;
    const axis = map[norm(m[1])];
    if (axis) out[axis] = Math.max(0, Math.min(100, parseInt(m[2], 10)));
  }
  return Object.keys(out).length ? out : null;
}

const SHAPE_PATHS = {
  whisky:   "M25,18 L39,18 L39,35 Q51,42 51,54 L51,118 Q51,124 44,124 L20,124 Q13,124 13,118 L13,54 Q13,42 25,35 Z",
  rum:      "M26,18 L38,18 L38,32 Q52,38 52,58 L49,117 Q49,124 42,124 L22,124 Q15,124 15,117 L12,58 Q12,38 26,32 Z",
  gin:      "M25,16 L39,16 L39,34 L50,45 L50,118 Q50,124 43,124 L21,124 Q14,124 14,118 L14,45 L25,34 Z",
  tall:     "M26,12 L38,12 L38,35 Q48,43 48,54 L48,118 Q48,124 42,124 L22,124 Q16,124 16,118 L16,54 Q16,43 26,35 Z",
  decanter: "M25,20 L39,20 L39,36 Q55,46 55,80 Q55,118 44,124 L20,124 Q9,118 9,80 Q9,46 25,36 Z",
  tequila:  "M26,16 L38,16 L38,33 L52,44 L52,118 Q52,124 44,124 L20,124 Q12,124 12,118 L12,44 L26,33 Z",
  liqueur:  "M25,20 L39,20 L39,36 Q53,48 53,74 L52,116 Q52,124 43,124 L21,124 Q12,124 12,116 L11,74 Q11,48 25,36 Z",
  wine:     "M26,12 L38,12 L38,44 Q48,54 48,68 L48,119 Q48,124 42,124 L22,124 Q16,124 16,119 L16,68 Q16,54 26,44 Z",
};

let _svgUid = 0;

function _bottleLabelVariant(spirit, shape) {
  const key = String(spirit?.name || spirit?.id || "").toLowerCase();
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  if (/jack|bourbon|bulleit|carolus|canadian|black|ardbeg|lagavulin|smoke|peat|bowmore/.test(key)) return "dark";
  if (shape === "decanter" || spirit?.category === "cognac" || spirit?.category === "liqueur" || spirit?.category === "tequila") return "crest";
  if (spirit?.category === "gin" || spirit?.category === "rum") return h % 2 === 0 ? "coastal" : "parchment";
  const mod = h % 4;
  return mod === 1 ? "dark" : mod === 2 ? "crest" : mod === 3 ? "coastal" : "parchment";
}

function _bottleLabelArt(variant, clipId) {
  if (variant === "dark") {
    return `
      <g clip-path="url(#${clipId})">
        <rect x="17" y="62" width="30" height="38" rx="3" fill="#221b17" stroke="#1e130c" stroke-width="1.35"/>
        <rect x="19.5" y="64.5" width="25" height="33" rx="2" fill="none" stroke="#d9a152" stroke-width="1"/>
        <line x1="23" y1="73" x2="41" y2="73" stroke="#f3e6cc" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="25" y1="80" x2="39" y2="80" stroke="#d9a152" stroke-width="1.3" stroke-linecap="round"/>
        <line x1="24" y1="87" x2="40" y2="87" stroke="rgba(243,230,204,0.65)" stroke-width="1.1" stroke-linecap="round"/>
        <circle cx="32" cy="92.5" r="1.6" fill="#d9a152"/>
      </g>`;
  }
  if (variant === "crest") {
    return `
      <g clip-path="url(#${clipId})">
        <path d="M17,67 Q32,59 47,67 L47,96 Q32,102 17,96 Z" fill="#f5ead4" stroke="#22150c" stroke-width="1.35"/>
        <path d="M19,68 Q32,62 45,68 L45,76 L19,76 Z" fill="#963c27"/>
        <circle cx="32" cy="71.5" r="2.1" fill="#e5b35d"/>
        <line x1="23" y1="83" x2="41" y2="83" stroke="#22150c" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="25" y1="89" x2="39" y2="89" stroke="#7d5333" stroke-width="1.2" stroke-linecap="round"/>
      </g>`;
  }
  if (variant === "coastal") {
    return `
      <g clip-path="url(#${clipId})">
        <rect x="17" y="62" width="30" height="38" rx="3" fill="#f2e5cb" stroke="#22150c" stroke-width="1.35"/>
        <rect x="17.8" y="75" width="28.4" height="12" fill="#2f7d82"/>
        <line x1="18" y1="74.5" x2="46" y2="74.5" stroke="#d9a152" stroke-width="1.2"/>
        <line x1="18" y1="87.5" x2="46" y2="87.5" stroke="#d9a152" stroke-width="1.2"/>
        <line x1="23" y1="69" x2="41" y2="69" stroke="#22150c" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="23" y1="81" x2="41" y2="81" stroke="#f5ead4" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="26" y1="93" x2="38" y2="93" stroke="#6f4d34" stroke-width="1.1" stroke-linecap="round"/>
      </g>`;
  }
  return `
    <g clip-path="url(#${clipId})">
      <rect x="17" y="62" width="30" height="38" rx="3" fill="#f3e6cc" stroke="#22150c" stroke-width="1.35"/>
      <rect x="18" y="63" width="28" height="6.5" rx="1.2" fill="#d9a152"/>
      <line x1="22" y1="76" x2="42" y2="76" stroke="#22150c" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="24" y1="82.5" x2="40" y2="82.5" stroke="#7a5131" stroke-width="1.3" stroke-linecap="round"/>
      <line x1="25" y1="89" x2="39" y2="89" stroke="rgba(34,21,12,0.45)" stroke-width="1.1" stroke-linecap="round"/>
      <rect x="28" y="93" width="8" height="2.4" rx="1" fill="#963c27"/>
    </g>`;
}

function bottleSVG(spirit, { large = false, compact = false } = {}) {
  const cat = CATEGORIES[spirit?.category] || CATEGORIES.other;
  const shape = SHAPE_PATHS[spirit?.bottle_shape] ? spirit.bottle_shape : cat.shape;
  const pathD = SHAPE_PATHS[shape] || SHAPE_PATHS.whisky;
  const liqColor = /^#[0-9a-fA-F]{6}$/.test(spirit?.liquid_color || "") ? spirit.liquid_color : cat.color;
  const isOpen = spirit?.status === "opened";
  const fill = isOpen ? Math.max(0, Math.min(100, parseInt(spirit?.fill_level ?? 100, 10) || 0)) : 100;
  // Zone utile du liquide de y=44 (épaule) à y=124 (base), hauteur 80px
  const liqH = Math.round((80 * fill) / 100);
  const liqY = 124 - liqH;
  const clipId = `spclip_${++_svgUid}`;
  const variant = _bottleLabelVariant(spirit, shape);
  const glassFill = variant === "dark" ? "rgba(42,30,20,0.28)" : "rgba(255,232,198,0.16)";
  const w = large ? 86 : (compact ? 42 : 42);
  const h = large ? 176 : (compact ? 84 : 84);
  const capFill = isOpen ? "#9c6638" : (variant === "dark" ? "#2b1f18" : "#c88f3d");
  const foilFill = isOpen ? "#7a4d28" : "#e0ad58";
  return `
    <svg class="sp-svg${large ? " sp-svg--lg" : ""}" viewBox="0 0 64 134" width="${w}" height="${h}" aria-hidden="true">
      <defs>
        <clipPath id="${clipId}"><path d="${pathD}"/></clipPath>
      </defs>
      <ellipse cx="32" cy="127" rx="19" ry="3.8" fill="rgba(18,10,4,0.48)"/>
      <path d="${pathD}" fill="${glassFill}"/>
      ${liqH > 0 ? `
        <g clip-path="url(#${clipId})">
          <rect x="8" y="${liqY}" width="48" height="${liqH + 3}" fill="${esc(liqColor)}" fill-opacity="0.96"/>
          <rect x="8" y="${liqY}" width="15" height="${liqH + 3}" fill="rgba(36,14,4,0.28)"/>
          <rect x="40" y="${liqY}" width="6" height="${liqH + 3}" fill="rgba(255,238,188,0.28)"/>
          ${liqH > 3 && fill < 98 ? `<ellipse cx="32" cy="${liqY}" rx="20" ry="2.6" fill="rgba(255,244,212,0.52)" stroke="rgba(42,20,8,0.32)" stroke-width="0.9"/>` : ""}
        </g>` : ""}
      <g clip-path="url(#${clipId})">
        <rect x="8" y="117" width="48" height="9" fill="rgba(26,12,4,0.34)"/>
        <line x1="14" y1="118.5" x2="50" y2="118.5" stroke="rgba(255,220,164,0.26)" stroke-width="1"/>
      </g>
      ${_bottleLabelArt(variant, clipId)}
      <path d="M20,46 Q18,52 18,112" fill="none" stroke="rgba(255,250,240,0.42)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="20" cy="40" r="1.6" fill="rgba(255,250,240,0.52)"/>
      <path d="${pathD}" fill="none" stroke="#1e130c" stroke-width="2.3" stroke-linejoin="round"/>
      <rect x="25" y="6" width="14" height="10" rx="2.5" fill="${capFill}" stroke="#1e130c" stroke-width="1.8"/>
      <line x1="27.5" y1="8.8" x2="36.5" y2="8.8" stroke="rgba(255,240,210,0.42)" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="24" y="15" width="16" height="5" rx="1.5" fill="${foilFill}" stroke="#1e130c" stroke-width="1.7"/>
    </svg>`;
}

const CARD_CSS = `
:host {
  display:block;
  --sp-bg:#17120e;
  --sp-panel:#130e0b;
  --sp-surface:#1f1915;
  --sp-surface2:#28211b;
  --sp-border:rgba(212,155,75,0.16);
  --sp-border-soft:rgba(212,155,75,0.10);
  --sp-text:#f3ebe1;
  --sp-muted:#a99886;
  --sp-gold:#d9a152;
  --sp-red:#e05656;
  --sp-orange:#e89b3c;
  --sp-green:#4eb57c;
  font-family:'Inter',system-ui,-apple-system,sans-serif;
  color:var(--sp-text);
}
* { box-sizing:border-box; }
.sp-card {
  background:radial-gradient(circle at top right, rgba(217,161,82,0.06), transparent 52%), var(--sp-bg);
  border:1px solid var(--sp-border);
  border-radius:18px;
  padding:14px;
  box-shadow:0 12px 30px rgba(0,0,0,0.34);
}
.sp-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px; flex-wrap:nowrap; }
.sp-head--guest { flex-wrap:wrap; }
.sp-brand { display:flex; align-items:center; gap:10px; min-width:0; }
.sp-brand-icon { font-size:1.6rem; line-height:1; flex-shrink:0; }
.sp-brand-text { display:flex; flex-direction:column; gap:2px; min-width:0; }
.sp-title { font-family:'Playfair Display',Georgia,serif; font-size:1.3rem; font-weight:700; color:var(--sp-gold); letter-spacing:0.2px; line-height:1.1; }
.sp-subtitle { font-size:0.8rem; color:var(--sp-muted); line-height:1.15; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sp-barsel {
  background:var(--sp-surface2); color:var(--sp-text); border:1px solid var(--sp-border);
  border-radius:8px; padding:3px 8px; font-size:0.78rem; font-family:inherit; cursor:pointer; max-width:100%;
}
.sp-head-utils { display:flex; align-items:center; gap:8px; flex-shrink:0; }
.sp-icon-btn {
  width:36px; height:36px; border-radius:50%; border:1px solid var(--sp-border);
  background:rgba(255,255,255,0.03); color:var(--sp-muted);
  display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0;
  transition:border-color .15s, color .15s, background .15s;
}
.sp-icon-btn:hover { border-color:var(--sp-gold); color:var(--sp-gold); background:rgba(217,161,82,0.08); }
.sp-stat-strip {
  display:grid; grid-template-columns:repeat(4, 1fr);
  background:var(--sp-panel); border:1px solid var(--sp-border); border-radius:14px;
  padding:10px 4px; margin-bottom:12px;
}
.sp-stat-cell {
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px;
  padding:2px 4px; border:none; background:transparent; font-family:inherit; color:inherit;
  cursor:pointer; min-width:0; border-radius:8px; transition:background .15s;
}
.sp-stat-cell + .sp-stat-cell { border-left:1px solid var(--sp-border-soft); border-radius:0; }
.sp-stat-cell--static { cursor:default; }
.sp-stat-cell:not(.sp-stat-cell--static):hover { background:rgba(217,161,82,0.06); }
.sp-stat-val {
  display:inline-flex; align-items:center; gap:5px; font-size:1.05rem; line-height:1.15;
  color:var(--sp-text); white-space:nowrap;
}
.sp-stat-val b { font-weight:700; }
.sp-stat-val--gold b { color:var(--sp-gold); }
.sp-stat-val--soon b { color:var(--sp-orange); }
.sp-stat-val--urgent b { color:var(--sp-red); }
.sp-stat-lbl { font-size:0.7rem; color:var(--sp-muted); line-height:1.1; white-space:nowrap; }
.sp-dot { width:7px; height:7px; border-radius:50%; display:inline-block; flex-shrink:0; }
.sp-dot--soon { background:var(--sp-orange); }
.sp-dot--urgent { background:var(--sp-red); }
.sp-action-dock { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:14px; }
.sp-dock-btn {
  position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px;
  padding:10px 4px; min-height:58px; border-radius:12px; border:1px solid var(--sp-border);
  background:rgba(255,255,255,0.03); color:var(--sp-text); cursor:pointer; font-family:inherit;
  transition:transform .12s, border-color .15s, background .15s;
}
.sp-dock-btn:hover { border-color:rgba(217,161,82,0.45); background:rgba(217,161,82,0.07); }
.sp-dock-btn:active { transform:scale(0.98); }
.sp-dock-ico { display:inline-flex; align-items:center; justify-content:center; color:var(--sp-gold); }
.sp-dock-lbl { font-size:0.74rem; font-weight:600; line-height:1.1; white-space:nowrap; }
.sp-dock-btn--gold { background:linear-gradient(180deg,#e0a856,#c98f3c); color:#19120b; border-color:#ecc078; }
.sp-dock-btn--gold:hover { background:linear-gradient(180deg,#e7b262,#d19743); border-color:#f3cb88; }
.sp-dock-btn--gold .sp-dock-ico { color:#19120b; }
.sp-dock-badge {
  position:absolute; top:4px; right:4px; background:#e59a3c; color:#1a1206;
  border-radius:999px; padding:1px 5px; font-size:0.62rem; font-weight:700; line-height:1.2;
}
@media (min-width:640px) {
  .sp-dock-btn { flex-direction:row; min-height:42px; padding:9px 10px; gap:7px; }
  .sp-dock-lbl { font-size:0.82rem; }
}
.sp-divider { height:1px; background:var(--sp-border); margin:0 0 12px; }
.sp-collection-nav { display:flex; flex-direction:column; gap:10px; margin-bottom:12px; }
.sp-seg {
  display:inline-flex; align-self:flex-start; background:var(--sp-panel);
  border:1px solid var(--sp-border); border-radius:999px; padding:3px; gap:2px;
}
.sp-seg-btn {
  border:1px solid transparent; background:transparent; color:var(--sp-muted);
  padding:5px 14px; border-radius:999px; font-size:0.82rem; font-weight:600;
  cursor:pointer; font-family:inherit; transition:color .15s, background .15s;
}
.sp-seg-btn.active { background:rgba(217,161,82,0.22); color:#f7e6ce; border-color:rgba(217,161,82,0.32); }
.sp-filter-tabs {
  display:flex; align-items:center; flex-wrap:wrap; gap:6px 16px;
  border-bottom:1px solid var(--sp-border-soft);
}
.sp-ftab {
  border:none; background:transparent; color:var(--sp-muted); padding:5px 2px 9px;
  font-size:0.84rem; font-weight:500; cursor:pointer; font-family:inherit;
  position:relative; white-space:nowrap; display:inline-flex; align-items:center; gap:5px;
  transition:color .15s;
}
.sp-ftab:hover { color:var(--sp-text); }
.sp-ftab.active { color:var(--sp-text); font-weight:600; }
.sp-ftab.active::after {
  content:''; position:absolute; left:0; right:0; bottom:0; height:2px;
  border-radius:2px; background:var(--sp-gold);
}
@media (min-width:640px) {
  .sp-collection-nav { flex-direction:row; align-items:flex-end; justify-content:space-between; border-bottom:1px solid var(--sp-border-soft); padding-bottom:0; }
  .sp-seg { margin-bottom:6px; }
  .sp-filter-tabs { border-bottom:none; }
}
.sp-kpis { display:flex; gap:6px; flex-wrap:wrap; }
.sp-kpi {
  background:var(--sp-surface); border:1px solid var(--sp-border); border-radius:10px;
  padding:5px 10px; font-size:0.78rem; color:var(--sp-muted); display:flex; align-items:center; gap:5px;
}
.sp-kpi b { color:var(--sp-text); font-size:0.88rem; }
.sp-btn {
  display:inline-flex; align-items:center; justify-content:center; gap:5px;
  border-radius:10px; border:1px solid var(--sp-border); background:var(--sp-surface2);
  color:var(--sp-text); padding:6px 10px; font-size:0.82rem; font-weight:600; cursor:pointer; font-family:inherit;
  transition:transform .12s, border-color .15s, background .15s;
}
.sp-btn:hover { border-color:var(--sp-gold); }
.sp-btn:active { transform:scale(0.98); }
.sp-btn--ghost { background:transparent; }
.sp-chips { display:flex; gap:6px; flex-wrap:wrap; }
.sp-chip {
  border:1px solid var(--sp-border); background:var(--sp-surface); color:var(--sp-muted);
  border-radius:999px; padding:4px 10px; font-size:0.76rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.sp-chip.active { border-color:var(--sp-gold); background:rgba(217,161,82,0.16); color:var(--sp-gold); }
.sp-shelves { display:flex; flex-direction:column; gap:14px; }
.sp-shelf {
  background:#1f1712; border:1px solid var(--sp-border); border-radius:15px; padding:0; overflow:hidden;
}
.sp-shelf--oak {
  --cab-wall1:#4e311a; --cab-wall2:#422814; --cab-seam:rgba(24,12,4,0.42);
  --cab-frame:#6a4223; --cab-frame-in:#341d0d;
  --plank-top:#9d6a3a; --plank-bot:#7d5028; --plank-hi:#be8650;
  --apron-top:#59371c; --apron-bot:#3d2411;
}
.sp-shelf--walnut {
  --cab-wall1:#372317; --cab-wall2:#2d1c12; --cab-seam:rgba(16,8,4,0.46);
  --cab-frame:#4c3120; --cab-frame-in:#24140a;
  --plank-top:#6d482d; --plank-bot:#533520; --plank-hi:#8b5f3d;
  --apron-top:#3b2416; --apron-bot:#27170d;
}
.sp-shelf--brass {
  --cab-wall1:#432519; --cab-wall2:#371d13; --cab-seam:rgba(20,8,4,0.44);
  --cab-frame:#7a5b29; --cab-frame-in:#2d190f;
  --plank-top:#8d6334; --plank-bot:#6d4a23; --plank-hi:#d8a754;
  --apron-top:#4e2f1d; --apron-bot:#341e12;
}
.sp-shelf--slate {
  --cab-wall1:#2d3035; --cab-wall2:#25282c; --cab-seam:rgba(12,14,18,0.48);
  --cab-frame:#414850; --cab-frame-in:#1b1e22;
  --plank-top:#59616b; --plank-bot:#424952; --plank-hi:#7a8490;
  --apron-top:#31373e; --apron-bot:#22262b;
}
.sp-shelf-head {
  display:flex; justify-content:space-between; align-items:center;
  padding:9px 12px 8px; background:linear-gradient(180deg, rgba(255,255,255,0.03), transparent);
  border-bottom:1px solid var(--sp-border-soft); font-size:0.82rem; color:var(--sp-muted);
}
.sp-shelf-head b { color:var(--sp-text); font-size:0.9rem; }
.sp-cabinet {
  border-left:7px solid var(--cab-frame);
  border-right:7px solid var(--cab-frame);
  border-top:3px solid var(--cab-frame-in);
  border-bottom:6px solid var(--cab-frame);
  background:
    linear-gradient(to top,
      rgba(16,8,3,0.75) 0px, rgba(16,8,3,0.75) 2px,
      var(--apron-bot) 2px, var(--apron-top) 46px,
      var(--plank-hi) 46px, var(--plank-hi) 48px,
      var(--plank-bot) 48px, var(--plank-top) 61px,
      rgba(20,10,4,0.32) 61px, rgba(20,10,4,0.32) 62px,
      transparent 62px),
    repeating-linear-gradient(90deg, var(--cab-wall1) 0px, var(--cab-wall1) 26px, var(--cab-seam) 26px, var(--cab-seam) 28px, var(--cab-wall2) 28px, var(--cab-wall2) 54px, var(--cab-seam) 54px, var(--cab-seam) 56px);
  box-shadow:inset 0 10px 16px rgba(0,0,0,0.45), inset 8px 0 12px rgba(0,0,0,0.28), inset -8px 0 12px rgba(0,0,0,0.28);
}
.sp-shelf-grid {
  display:grid; grid-template-columns:repeat(auto-fill, minmax(50px, 1fr));
  gap:0; align-items:stretch;
}
@media (min-width:640px) { .sp-shelf-grid { grid-template-columns:repeat(auto-fill, minmax(70px, 1fr)); } }
.sp-bottle-slot, .sp-add-ghost {
  display:flex; flex-direction:column; justify-content:flex-end;
  padding:0; cursor:pointer; min-width:0; border-radius:0; position:relative; transition:filter .15s, opacity .15s;
}
.sp-bottle-slot[draggable="true"] { cursor:grab; }
.sp-bottle-slot--dragging { opacity:0.42; }
.sp-shelf--drop { outline:2px dashed var(--sp-gold); outline-offset:-2px; filter:brightness(1.07); }
.sp-slot-stage {
  position:relative; flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end;
  padding:14px 2px 5px;
  background:linear-gradient(180deg, rgba(0,0,0,0.22) 0%, transparent 18%, transparent calc(100% - 14px), rgba(20,10,4,0.32) calc(100% - 14px), var(--plank-top) calc(100% - 13px), var(--plank-bot) 100%);
}
.sp-bottle-slot .sp-svg { transition:transform .16s ease; }
.sp-bottle-slot:hover .sp-svg { transform:translateY(-3px); }
.sp-slot-apron {
  background:linear-gradient(180deg, var(--apron-top) 0%, var(--apron-bot) 100%);
  border-top:2px solid var(--plank-hi);
  border-bottom:2px solid rgba(16,8,3,0.75);
  box-shadow:inset 0 -5px 8px rgba(0,0,0,0.35);
  padding:4px 3px 4px; height:48px; flex-shrink:0; overflow:hidden;
  display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:1px;
}
.sp-bstat {
  font-size:0.58rem; font-weight:700; padding:1px 5px; border-radius:999px;
  background:var(--sp-surface2); border:1px solid var(--sp-border); color:var(--sp-muted); white-space:nowrap;
}
.sp-slot-stage .sp-bstat {
  position:absolute; top:4px; right:3px; z-index:2;
  box-shadow:0 2px 5px rgba(0,0,0,0.45);
}
.sp-bstat--ok     { background:rgba(45,108,66,0.92); border-color:rgba(114,212,155,0.48); color:#e2faeb; }
.sp-bstat--soon   { background:rgba(154,86,24,0.94); border-color:rgba(245,183,98,0.52); color:#ffedd4; }
.sp-bstat--urgent { background:rgba(152,42,42,0.95); border-color:rgba(255,136,136,0.55); color:#ffe3e3; }
.sp-bstat--sealed { background:rgba(88,60,28,0.92); border-color:rgba(217,161,82,0.55); color:#f7d99e; }
.sp-bname {
  font-size:0.62rem; text-align:center; line-height:1.12; color:#f7eee3;
  text-shadow:0 1px 2px rgba(0,0,0,0.65);
  display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; width:100%;
}
.sp-bmeta { font-size:0.56rem; color:rgba(240,218,192,0.72); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; }
.sp-add-card {
  width:36px; height:74px; border:1.5px dashed rgba(243,218,186,0.32); border-radius:9px;
  background:rgba(20,11,5,0.22);
  display:flex; align-items:center; justify-content:center;
  color:rgba(243,218,186,0.68); font-size:1.25rem; font-weight:600; margin-bottom:4px;
  transition:border-color .15s, color .15s, background .15s;
}
.sp-add-ghost:hover .sp-add-card { border-color:var(--sp-gold); color:var(--sp-gold); background:rgba(217,161,82,0.12); }
.sp-filters { display:grid; grid-template-columns:1fr auto auto; gap:8px; margin-bottom:10px; }
@media (max-width:600px) { .sp-filters { grid-template-columns:1fr; } }
.sp-input, .sp-select {
  background:var(--sp-surface); color:var(--sp-text); border:1px solid var(--sp-border);
  border-radius:9px; padding:7px 10px; font-size:0.84rem; font-family:inherit; width:100%;
}
.sp-list { display:flex; flex-direction:column; gap:8px; }
.sp-lrow {
  display:flex; align-items:center; gap:10px; background:var(--sp-surface); border:1px solid var(--sp-border);
  border-radius:12px; padding:8px 10px; cursor:pointer; transition:border-color .15s;
}
.sp-lrow:hover { border-color:var(--sp-gold); }
.sp-lrow-main { flex:1; min-width:0; }
.sp-lrow-title { font-weight:600; font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sp-lrow-sub { font-size:0.76rem; color:var(--sp-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px; }
.sp-lrow-right { display:flex; flex-direction:column; align-items:flex-end; gap:4px; }
.sp-empty { text-align:center; padding:26px 10px; color:var(--sp-muted); font-size:0.86rem; }
.sp-toast {
  position:fixed; bottom:18px; left:50%; transform:translateX(-50%); z-index:99999;
  background:#26201b; color:#f3ebe1; border:1px solid #d49b4b; border-radius:10px;
  padding:9px 14px; font-size:0.84rem; font-weight:600; box-shadow:0 8px 24px rgba(0,0,0,0.5);
}
.sp-toast--error { border-color:#e05656; color:#ffb4b4; }
`;

const MODAL_CSS = `
.spm-overlay {
  position:fixed; inset:0; z-index:9999; background:rgba(8,6,5,0.74); backdrop-filter:blur(4px);
  display:flex; align-items:center; justify-content:center; padding:14px;
  font-family:'Inter',system-ui,-apple-system,sans-serif; color:#f3ebe1;
}
.spm-box {
  width:100%; max-width:560px; max-height:90vh; display:flex; flex-direction:column;
  background:#1a1512; border:1px solid #3c3026; border-radius:16px; overflow:hidden;
  box-shadow:0 20px 50px rgba(0,0,0,0.6);
}
.spm-box--wide { max-width:700px; }
.spm-header {
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:13px 16px; border-bottom:1px solid #352b22; background:#211a16;
}
.spm-title { font-family:'Playfair Display',Georgia,serif; font-size:1.1rem; font-weight:700; color:#d49b4b; }
.spm-close {
  border:none; background:#2b221c; color:#d8c9b8; width:30px; height:30px; border-radius:8px;
  cursor:pointer; font-size:1rem; font-weight:700;
}
.spm-body { padding:14px 16px; overflow-y:auto; flex:1; }
.spm-footer {
  display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;
  padding:12px 16px; border-top:1px solid #352b22; background:#181310;
}
.spm-btn {
  display:inline-flex; align-items:center; justify-content:center; gap:6px;
  border-radius:10px; border:1px solid #44372c; background:#28211b; color:#f3ebe1;
  padding:8px 13px; font-size:0.84rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-btn:disabled { opacity:0.5; cursor:not-allowed; }
.spm-btn--gold { background:linear-gradient(135deg,#d49b4b,#b67d2e); color:#19120b; border-color:#e0ac61; }
.spm-btn--green { background:#2a5c41; border-color:#4eb57c; color:#eafff2; }
.spm-btn--danger { background:#592222; border-color:#c94d4d; color:#ffdcdc; }
.spm-btn--ghost { background:transparent; }
.spm-tabs { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px; }
.spm-tabs--grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:6px; margin-bottom:12px; }
@media (min-width:520px) { .spm-tabs--grid { grid-template-columns:repeat(4, 1fr); } }
.spm-tab {
  flex:1; min-width:90px; text-align:center; border:1px solid #3a2f26; background:#231c17;
  color:#b5a594; border-radius:9px; padding:7px 8px; font-size:0.8rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-tab.active { border-color:#d49b4b; background:rgba(212,155,75,0.16); color:#d49b4b; }
.spm-upload {
  position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px;
  width:100%; padding:16px 12px; border-radius:12px; text-align:center; cursor:pointer;
  border:1.5px dashed rgba(217,161,82,0.45); background:rgba(217,161,82,0.06);
  color:#f3ebe1; transition:border-color .15s, background .15s, transform .12s;
}
.spm-upload:hover { border-color:#d9a152; background:rgba(217,161,82,0.12); }
.spm-upload:active { transform:scale(0.99); }
.spm-upload input[type="file"] {
  position:absolute; width:1px; height:1px; opacity:0; overflow:hidden; pointer-events:none;
}
.spm-upload-ico { font-size:1.5rem; line-height:1; }
.spm-upload-title { font-size:0.86rem; font-weight:600; color:#f5e7d3; }
.spm-upload-sub { font-size:0.74rem; color:#b5a594; }
.spm-upload--compact {
  flex-direction:row; padding:9px 12px; gap:8px; width:auto; flex:1; min-width:165px;
}
.spm-upload--compact .spm-upload-ico { font-size:1.1rem; }
.spm-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
@media (max-width:540px) { .spm-grid { grid-template-columns:1fr; } }
.spm-field { display:flex; flex-direction:column; gap:4px; margin-bottom:10px; }
.spm-field--full { grid-column:1 / -1; }
.spm-label { font-size:0.74rem; color:#b5a594; font-weight:600; }
.spm-input, .spm-select, .spm-textarea {
  background:#241e19; color:#f3ebe1; border:1px solid #3d3128; border-radius:8px;
  padding:8px 10px; font-size:0.84rem; font-family:inherit; width:100%;
}
.spm-textarea { min-height:68px; resize:vertical; }
.spm-hero { display:flex; gap:14px; align-items:center; background:#221c17; border:1px solid #382e26; border-radius:12px; padding:12px; margin-bottom:12px; }
.spm-badges { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
.spm-badge { font-size:0.72rem; padding:2px 8px; border-radius:999px; background:#2c241d; border:1px solid #44382d; color:#e2d4c4; }
.spm-banner { border-radius:10px; padding:10px 12px; font-size:0.82rem; margin-bottom:12px; border:1px solid; line-height:1.4; }
.spm-banner--sealed { background:rgba(181,165,148,0.1); border-color:#504338; color:#d8c9b8; }
.spm-banner--ok     { background:rgba(78,181,124,0.12); border-color:#4eb57c; color:#b8f0cf; }
.spm-banner--soon   { background:rgba(229,154,60,0.14); border-color:#e59a3c; color:#ffd9a3; }
.spm-banner--urgent { background:rgba(224,86,86,0.15); border-color:#e05656; color:#ffbebe; }
.spm-fillbar { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px; }
.spm-fillbtn {
  flex:1; min-width:52px; border:1px solid #42352b; background:#241e19; color:#cbbba8;
  border-radius:8px; padding:7px 4px; font-size:0.78rem; font-weight:700; cursor:pointer; font-family:inherit;
}
.spm-fillbtn.active { border-color:#d49b4b; background:rgba(212,155,75,0.2); color:#f2c77d; }
.spm-card { background:#211b16; border:1px solid #372d25; border-radius:10px; padding:10px 12px; margin-bottom:10px; font-size:0.82rem; line-height:1.45; }
.spm-aroma-row { display:flex; align-items:center; gap:8px; margin-bottom:4px; font-size:0.75rem; }
.spm-aroma-lbl { width:72px; color:#cbbba8; }
.spm-aroma-track { flex:1; height:7px; background:#2e2620; border-radius:999px; overflow:hidden; }
.spm-aroma-bar { height:100%; background:linear-gradient(90deg,#b67d2e,#e4b468); border-radius:999px; }
.spm-stars { display:flex; gap:6px; font-size:1.5rem; cursor:pointer; }
.spm-star { color:#5d4f42; }
.spm-star.on { color:#d49b4b; }
.spm-chips { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
.spm-chip {
  border:1px solid #3f3329; background:#231c17; color:#cbbba8; border-radius:999px;
  padding:5px 10px; font-size:0.76rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-chip.active { border-color:#d49b4b; background:rgba(212,155,75,0.18); color:#d49b4b; }
.spm-jrow {
  display:flex; justify-content:space-between; align-items:flex-start; gap:8px;
  background:#221c17; border:1px solid #382e26; border-radius:10px; padding:9px 11px; margin-bottom:8px;
}
.spm-jrow--click { cursor:pointer; }
.spm-jrow--click:hover { border-color:#d49b4b; }
.spm-kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:12px; }
.spm-kpi { background:#221c17; border:1px solid #382e26; border-radius:10px; padding:8px; text-align:center; }
.spm-kpi b { display:block; font-size:1.05rem; color:#d49b4b; }
.spm-kpi span { font-size:0.72rem; color:#b5a594; }
.spm-muted { color:#b5a594; font-size:0.8rem; }
.spm-scope { display:flex; gap:6px; margin-bottom:10px; }
.spm-scope-btn {
  flex:1; padding:6px 8px; border-radius:8px; border:1px solid #3d3128; background:#241e19;
  color:#b5a594; font-size:0.78rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-scope-btn.active { border-color:#d49b4b; background:rgba(212,155,75,0.16); color:#d49b4b; }
.spm-scan-toolbar { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin:10px 0; }
.spm-scan-row { background:#221c17; border:1px solid #382e26; border-radius:10px; padding:9px 10px; margin-bottom:8px; transition:opacity .15s, border-color .15s; }
.spm-scan-row--medium { border-color:rgba(229,154,60,0.48); }
.spm-scan-row--low { border-color:rgba(224,86,86,0.52); background:rgba(224,86,86,0.06); }
.spm-scan-row--off { opacity:0.48; }
.spm-scan-top { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px; }
.spm-scan-grid { display:grid; grid-template-columns:2fr 1.1fr 0.7fr 0.7fr 0.9fr 0.7fr; gap:6px; }
@media (max-width:600px) {
  .spm-scan-grid { grid-template-columns:1fr 1fr; }
  .spm-scan-name { grid-column:1 / -1; }
}
.spm-scan-grid .spm-input, .spm-scan-grid .spm-select { padding:5px 7px; font-size:0.78rem; }
.spm-conf { font-size:0.7rem; font-weight:700; padding:2px 7px; border-radius:999px; border:1px solid; }
.spm-conf--high { background:rgba(78,181,124,0.14); border-color:#4eb57c; color:#b8f0cf; }
.spm-conf--medium { background:rgba(229,154,60,0.14); border-color:#e59a3c; color:#ffd9a3; }
.spm-conf--low { background:rgba(224,86,86,0.15); border-color:#e05656; color:#ffbebe; }
.spm-scan-warn { font-size:0.75rem; color:#ffd9a3; margin:0 0 6px; line-height:1.35; }
`;

class SpiritueuxCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._data = DEFAULT_DATA();
    this._barId = null;
    this._view = "shelves";
    this._quickFilter = "all";
    this._search = "";
    this._catFilter = "";
    this._sort = "name";
    this._modal = null;
    this._modalStyle = null;
    this._unsub = null;
    this._barmanTab = "recommend";
    this._barmanScope = "all";
    this._journalTab = "tasting";
    this._journalPendingOnly = false;
    this._addTab = "photo";
    this._photoMode = "single";
    this._guestMode = false;
    this._shopLast = null;
    this._navToken = `sp_nav_${++_svgUid}_${Math.random().toString(36).slice(2, 8)}`;
    this._navStack = [];
    this._ignoringPop = 0;
    this._navListenersAttached = false;
    this._boundPopState = (e) => this._onPopState(e);
    this._boundKeyDown = (e) => this._onKeyDown(e);
  }

  static getStubConfig() {
    return { title: "Spiritueux" };
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    if (this._config.bar_id) this._barId = this._config.bar_id;
    this._guestMode = !!this._config.guest_mode;
    this._render();
  }

  getCardSize() {
    return 6;
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first && hass) {
      this._fetchData();
      this._subscribe();
    }
  }

  connectedCallback() {
    this._attachNavListeners();
    if (this._hass) {
      this._fetchData();
      this._subscribe();
    }
  }

  disconnectedCallback() {
    this._detachNavListeners();
    this._navStack = [];
    this._ignoringPop = 0;
    if (this._unsub) {
      try { this._unsub(); } catch (e) {}
      this._unsub = null;
    }
    this._closeModal({ keepHistory: true });
  }

  _attachNavListeners() {
    if (this._navListenersAttached || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    window.addEventListener("popstate", this._boundPopState, true);
    window.addEventListener("keydown", this._boundKeyDown);
    this._navListenersAttached = true;
  }

  _detachNavListeners() {
    if (!this._navListenersAttached || typeof window === "undefined" || typeof window.removeEventListener !== "function") return;
    window.removeEventListener("popstate", this._boundPopState, true);
    window.removeEventListener("keydown", this._boundKeyDown);
    this._navListenersAttached = false;
  }

  _pushNavLayer(layer) {
    this._attachNavListeners();
    this._navStack.push(layer);
    if (typeof window !== "undefined" && window.history?.pushState) {
      try {
        const prev = (window.history.state && typeof window.history.state === "object") ? window.history.state : {};
        window.history.pushState(
          { ...prev, __spiritueuxCard: this._navToken, __spiritueuxLayer: layer },
          "",
          window.location?.href || ""
        );
      } catch (e) {}
    }
  }

  _popNavLayer(layer) {
    const idx = this._navStack.lastIndexOf(layer);
    if (idx < 0) return;
    this._navStack.splice(idx, 1);
    if (typeof window !== "undefined" && window.history?.back && window.history.state?.__spiritueuxCard === this._navToken) {
      this._ignoringPop += 1;
      try { window.history.back(); } catch (e) { this._ignoringPop = Math.max(0, this._ignoringPop - 1); }
    }
  }

  _onPopState(e) {
    if (this._ignoringPop > 0) {
      this._ignoringPop -= 1;
      e?.stopImmediatePropagation?.();
      if (this._navStack.length > 0 && typeof window !== "undefined" && window.history?.pushState && window.history.state?.__spiritueuxCard !== this._navToken) {
        try {
          const prev = (window.history.state && typeof window.history.state === "object") ? window.history.state : {};
          window.history.pushState(
            { ...prev, __spiritueuxCard: this._navToken, __spiritueuxLayer: this._navStack[this._navStack.length - 1] },
            "",
            window.location?.href || ""
          );
        } catch (err) {}
      }
      return;
    }
    if (!this._navStack.length) return;
    const layer = this._navStack.pop();
    e?.stopImmediatePropagation?.();
    if (layer === "modal") {
      this._closeModal({ fromPopstate: true });
    } else if (layer === "guest") {
      this._guestMode = false;
      this._render();
    }
  }

  _onKeyDown(e) {
    if (e?.key === "Escape" && this._modal) {
      e.preventDefault?.();
      this._closeModal();
    }
  }

  async _subscribe() {
    if (!this._hass?.connection || this._unsub) return;
    try {
      this._unsub = await this._hass.connection.subscribeEvents(
        () => this._fetchData(),
        `${DOMAIN}_updated`
      );
    } catch (e) {}
  }

  async _fetchData() {
    if (!this._hass?.connection) return;
    try {
      const raw = await this._hass.connection.sendMessagePromise({ type: `${DOMAIN}/get_data` });
      this._data = this._projectData(raw);
    } catch (e) {
      this._data = this._data || DEFAULT_DATA();
    }
    this._render();
  }

  _projectData(raw) {
    const bars = raw?.bars?.length ? raw.bars : DEFAULT_DATA().bars;
    let bid = this._config?.bar_id || this._barId;
    if (!bid) {
      try { bid = localStorage.getItem("spiritueux-bar"); } catch (e) {}
    }
    const bar = bars.find((b) => b.id === bid) || bars[0];
    this._barId = bar.id;
    const allSpirits = raw?.spirits || [];
    const barSpirits = allSpirits.filter((s) => (s.bar_id || "main") === bar.id);
    return {
      bar,
      bars,
      spirits: barSpirits,
      all_spirits: allSpirits,
      tasting_log: raw?.tasting_log || [],
      exit_log: raw?.exit_log || [],
      ai_usage: raw?.ai_usage || {},
      last_inventory_date: raw?.last_inventory_date || "",
      wishlist: raw?.wishlist || [],
      infinity_bottles: raw?.infinity_bottles || [],
      pantry: raw?.pantry || [],
      favorite_cocktails: raw?.favorite_cocktails || [],
    };
  }

  async _callService(service, data) {
    try {
      await this._hass.callService(DOMAIN, service, data);
      await this._fetchData();
      return true;
    } catch (err) {
      this._showToast("error", `Erreur : ${err?.message || err}`);
      return false;
    }
  }

  _showToast(kind, msg) {
    const old = this.shadowRoot.querySelector(".sp-toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = `sp-toast${kind === "error" ? " sp-toast--error" : ""}`;
    el.textContent = msg;
    this.shadowRoot.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  async _copyText(text, successMsg = "Copié dans le presse-papiers 📋") {
    const val = String(text || "").trim();
    if (!val) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(val);
        this._showToast("success", successMsg);
        return;
      }
    } catch (e) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = val;
      ta.style.cssText = "position:fixed;left:-9999px;top:-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      this._showToast("success", successMsg);
    } catch (err) {
      this._showToast("error", "Copie impossible sur ce navigateur.");
    }
  }

  _barNameOf(spirit) {
    const bar = (this._data?.bars || []).find((b) => b.id === (spirit?.bar_id || "main"));
    return bar?.name || "Bar";
  }

  _shelfNameOf(spirit) {
    for (const b of (this._data?.bars || [])) {
      const sh = (b.shelves || []).find((x) => x.id === spirit?.shelf_id);
      if (sh) return sh.name;
    }
    return "Étagère";
  }

  _nextShelfPos(barId, shelfId) {
    const onShelf = (this._data?.all_spirits || []).filter(
      (s) => (s.bar_id || "main") === (barId || "main") && s.shelf_id === shelfId
    );
    return onShelf.reduce((mx, s) => Math.max(mx, Number(s.position) || 0), -1) + 1;
  }

  _filteredSpirits(source = null) {
    let list = (source || this._data?.spirits || []).slice();
    if (this._quickFilter === "opened") list = list.filter((s) => s.status === "opened");
    else if (this._quickFilter === "sealed") list = list.filter((s) => s.status !== "opened");
    else if (this._quickFilter === "urgent") {
      list = list.filter((s) => {
        const st = computeConservation(s).state;
        return st === "urgent" || st === "soon";
      });
    }
    if (this._catFilter) list = list.filter((s) => s.category === this._catFilter);
    if (this._search) {
      const q = this._search.toLowerCase();
      list = list.filter((s) =>
        [s.name, s.brand, s.distillery, s.substyle, s.country, s.region, s.cask, s.notes]
          .some((f) => String(f || "").toLowerCase().includes(q))
      );
    }
    const valOf = (x) => remainingValue(x);
    list.sort((a, b) => {
      if (this._sort === "price_desc") return (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0);
      if (this._sort === "value_desc") return valOf(b) - valOf(a);
      if (this._sort === "abv_desc") return (parseFloat(b.abv) || 0) - (parseFloat(a.abv) || 0);
      if (this._sort === "fill_asc") return (parseInt(a.fill_level, 10) || 100) - (parseInt(b.fill_level, 10) || 100);
      if (this._sort === "open_asc") return String(a.opened_date || "9999").localeCompare(String(b.opened_date || "9999"));
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    return list;
  }

  _statusBadgeHTML(s, compact = false) {
    if (s.status !== "opened") {
      return `<span class="sp-bstat sp-bstat--sealed">${compact ? "🔒" : "🔒 Fermée"}</span>`;
    }
    const cons = computeConservation(s);
    const fill = parseInt(s.fill_level ?? 100, 10);
    const dot = cons.state === "urgent" ? "🔴" : cons.state === "soon" ? "🟠" : "🟢";
    const cls = cons.state === "urgent" ? "sp-bstat--urgent" : cons.state === "soon" ? "sp-bstat--soon" : "sp-bstat--ok";
    const txt = compact ? `${dot}${fill}%` : `${dot} ${fill}%`;
    return `<span class="sp-bstat ${cls}" title="${esc(cons.reason)}">${txt}</span>`;
  }

  _render() {
    const data = this._data || DEFAULT_DATA();
    const spirits = data.spirits || [];
    const bar = data.bar || data.bars[0];
    const openedCount = spirits.filter((s) => s.status === "opened").length;
    const urgentCount = spirits.filter((s) => computeConservation(s).state === "urgent").length;
    const soonCount = spirits.filter((s) => computeConservation(s).state === "soon").length;
    const toFinishCount = urgentCount + soonCount;
    const totalVal = spirits.reduce((sum, s) => sum + remainingValue(s), 0);
    const fullVal = spirits.reduce((sum, s) => sum + (parseFloat(s.estimated_value || s.price || 0) || 0), 0);
    const pendingReviews = (data.tasting_log || []).filter((t) => t.pending_review === true).length;
    const filtered = this._filteredSpirits(spirits);
    const hasFilter = this._quickFilter !== "all" || !!this._search || !!this._catFilter;

    let bodyHTML = "";
    if (this._view === "shelves") {
      const shelves = bar.shelves || [];
      bodyHTML = `<div class="sp-shelves">${shelves.map((sh) => {
        const onShelf = filtered
          .filter((s) => s.shelf_id === sh.id)
          .sort((a, b) => (a.position || 0) - (b.position || 0));
        if (hasFilter && !onShelf.length) return "";
        const styleKey = SHELF_STYLES[sh.style] ? sh.style : "oak";
        return `
          <div class="sp-shelf sp-shelf--${styleKey}" data-shelf-id="${esc(sh.id)}">
            <div class="sp-shelf-head">
              <b>${esc(sh.name)}</b>
              <span>${onShelf.length} / ${sh.capacity || 12} bout.</span>
            </div>
            <div class="sp-cabinet">
              <div class="sp-shelf-grid">
                ${onShelf.map((s) => `
                  <div class="sp-bottle-slot" draggable="true" data-open-id="${esc(s.id)}" data-shelf-id="${esc(sh.id)}" title="${esc(s.name)}">
                    <div class="sp-slot-stage">
                      ${this._statusBadgeHTML(s, true)}
                      ${bottleSVG(s, { compact: true })}
                    </div>
                    <div class="sp-slot-apron">
                      <div class="sp-bname">${esc(s.name)}</div>
                      <div class="sp-bmeta">${[s.age, s.abv ? `${s.abv}%` : ""].filter(Boolean).map(esc).join(" · ") || esc((CATEGORIES[s.category] || CATEGORIES.other).label)}</div>
                    </div>
                  </div>`).join("")}
                <div class="sp-add-ghost" data-add-shelf="${esc(sh.id)}" title="Ajouter sur ${esc(sh.name)}">
                  <div class="sp-slot-stage"><div class="sp-add-card">+</div></div>
                  <div class="sp-slot-apron"><div class="sp-bmeta" style="margin-top:6px">Ajouter</div></div>
                </div>
              </div>
            </div>
          </div>`;
      }).join("") || `<div class="sp-empty">Aucune bouteille ne correspond au filtre actif.</div>`}</div>`;
    } else {
      const catOpts = [`<option value="">Toutes catégories</option>`]
        .concat(Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${this._catFilter === k ? "selected" : ""}>${v.emoji} ${v.label}</option>`))
        .join("");
      bodyHTML = `
        <div class="sp-filters">
          <input class="sp-input" id="sp-search" type="text" placeholder="🔍 Rechercher un whisky, rhum, fût, pays..." value="${esc(this._search)}">
          <select class="sp-select" id="sp-cat">${catOpts}</select>
          <select class="sp-select" id="sp-sort">
            <option value="name" ${this._sort === "name" ? "selected" : ""}>Nom A→Z</option>
            <option value="value_desc" ${this._sort === "value_desc" ? "selected" : ""}>Valeur ↓</option>
            <option value="price_desc" ${this._sort === "price_desc" ? "selected" : ""}>Prix ↓</option>
            <option value="abv_desc" ${this._sort === "abv_desc" ? "selected" : ""}>Degré ↓</option>
            <option value="fill_asc" ${this._sort === "fill_asc" ? "selected" : ""}>Niveau ↑</option>
            <option value="open_asc" ${this._sort === "open_asc" ? "selected" : ""}>Ouverture ↑</option>
          </select>
        </div>
        <div class="sp-list">
          ${filtered.length ? filtered.map((s) => {
            const cat = CATEGORIES[s.category] || CATEGORIES.other;
            const sub = [cat.label, s.substyle, s.age, s.abv ? `${s.abv}%` : "", this._shelfNameOf(s)].filter(Boolean).map(esc).join(" · ");
            return `
              <div class="sp-lrow" data-open-id="${esc(s.id)}">
                ${bottleSVG(s)}
                <div class="sp-lrow-main">
                  <div class="sp-lrow-title">${esc(s.name)}</div>
                  <div class="sp-lrow-sub">${sub}</div>
                </div>
                <div class="sp-lrow-right">
                  ${this._statusBadgeHTML(s)}
                  <span class="sp-bmeta">${esc(fmtEur(remainingValue(s)))}</span>
                </div>
              </div>`;
          }).join("") : `<div class="sp-empty">Aucune bouteille trouvée.</div>`}
        </div>`;
    }

    const rawTitle = String(this._config?.title || "Spiritueux").trim();
    const titleText = rawTitle.replace(/^🥃\s*/, "") || "Spiritueux";
    const barSel = (!this._config?.bar_id && data.bars.length > 1)
      ? `<select class="sp-barsel" id="sp-barsel">${data.bars.map((b) => `<option value="${esc(b.id)}" ${b.id === bar.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select>`
      : `<span class="sp-subtitle">${esc(bar.name)}</span>`;

    if (this._guestMode) {
      const guestCats = Object.entries(CATEGORIES).filter(([k]) => spirits.some((s) => (s.category || "other") === k));
      const gList = spirits
        .filter((s) => !this._catFilter || (s.category || "other") === this._catFilter)
        .filter((s) => !this._search || [s.name, s.brand, s.distillery, s.substyle, s.country, s.region, s.tasting_notes].some((f) => String(f || "").toLowerCase().includes(this._search.toLowerCase())));
      const grouped = new Map();
      for (const s of gList) {
        const ck = s.category || "other";
        if (!grouped.has(ck)) grouped.set(ck, []);
        grouped.get(ck).push(s);
      }
      this.shadowRoot.innerHTML = `
        <style>${CARD_CSS}</style>
        <div class="sp-card">
          <div class="sp-head sp-head--guest">
            <div class="sp-brand">
              <span class="sp-title">📖 Carte du Bar — ${esc(bar.name)}</span>
            </div>
            <div class="sp-kpis">
              <span class="sp-kpi"><b>${spirits.length}</b> références</span>
              ${!this._config?.guest_mode ? `<button class="sp-btn sp-btn--ghost" id="btn-guest-exit" style="padding:5px 10px;font-size:0.78rem">Quitter mode invités</button>` : ""}
            </div>
          </div>
          <div class="sp-filters">
            <input class="sp-input" id="sp-search" type="text" placeholder="🔍 Chercher un whisky, rhum, arôme..." value="${esc(this._search)}">
          </div>
          <div class="sp-chips" style="margin-bottom:12px">
            <button class="sp-chip ${!this._catFilter ? "active" : ""}" data-gcat="">Tout (${spirits.length})</button>
            ${guestCats.map(([k, v]) => `<button class="sp-chip ${this._catFilter === k ? "active" : ""}" data-gcat="${esc(k)}">${v.emoji} ${esc(v.label)}</button>`).join("")}
          </div>
          <div class="sp-list">
            ${[...grouped.entries()].map(([ck, items]) => {
              const ci = CATEGORIES[ck] || CATEGORIES.other;
              return `
                <div style="font-size:0.78rem;font-weight:700;color:var(--sp-gold);margin:8px 0 4px">${ci.emoji} ${esc(ci.label)} (${items.length})</div>
                ${items.map((s) => `
                  <div class="sp-lrow" data-open-id="${esc(s.id)}">
                    ${bottleSVG(s)}
                    <div class="sp-lrow-main">
                      <div class="sp-lrow-title">${esc(s.name)}</div>
                      <div class="sp-lrow-sub">${[s.substyle, s.country, s.region, s.age, s.abv ? `${s.abv}%` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                      ${s.tasting_notes ? `<div class="sp-lrow-sub" style="white-space:normal;color:#cfc2b3">${esc(s.tasting_notes)}</div>` : ""}
                    </div>
                    <div class="sp-lrow-right">
                      <span class="sp-bstat ${s.status === "opened" ? "sp-bstat--ok" : ""}">${s.status === "opened" ? "🔓 Ouverte" : "🔒 Sur demande"}</span>
                    </div>
                  </div>`).join("")}`;
            }).join("") || `<div class="sp-empty">Aucune bouteille ne correspond à cette recherche.</div>`}
          </div>
          ${(data.favorite_cocktails || []).length ? `
            <div style="font-size:0.86rem;font-weight:700;color:var(--sp-gold);margin:14px 0 6px">🍸 Cocktails de la maison (${data.favorite_cocktails.length})</div>
            <div class="sp-list">
              ${data.favorite_cocktails.map((c) => `
                <div class="sp-lrow" style="cursor:default">
                  <div class="sp-lrow-main">
                    <div class="sp-lrow-title">${esc(c.name)} ${c.glass ? `<span class="sp-bstat">${esc(c.glass)}</span>` : ""}</div>
                    <div class="sp-lrow-sub">${[c.bar_ingredients, c.garnish ? `Décor : ${c.garnish}` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                  </div>
                </div>`).join("")}
            </div>` : ""}
        </div>`;
      this._bindMainEvents();
      return;
    }

    const icoBook = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14a1.5 1.5 0 0 0-1.5-1.5H4a2 2 0 0 1-2-2V6z"/><path d="M22 6a2 2 0 0 0-2-2h-6a2 2 0 0 0-2 2v14a1.5 1.5 0 0 1 1.5-1.5H20a2 2 0 0 0 2-2V6z"/></svg>`;
    const icoGear = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
    const icoPlus = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
    const icoCam = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;
    const icoGlass = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 22h8"/><path d="M12 11v11"/><path d="M4 3h16l-8 8z"/></svg>`;
    const icoJournal = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="3" x2="8" y2="21"/><line x1="12" y1="8" x2="17" y2="8"/><line x1="12" y1="12" x2="17" y2="12"/></svg>`;
    const finishStateCls = urgentCount > 0 ? "sp-stat-val--urgent" : toFinishCount > 0 ? "sp-stat-val--soon" : "";
    const finishDotCls = urgentCount > 0 ? "sp-dot--urgent" : "sp-dot--soon";

    this.shadowRoot.innerHTML = `
      <style>${CARD_CSS}</style>
      <div class="sp-card">
        <div class="sp-head">
          <div class="sp-brand">
            <span class="sp-brand-icon" aria-hidden="true">🥃</span>
            <div class="sp-brand-text">
              <span class="sp-title">${esc(titleText)}</span>
              ${barSel}
            </div>
          </div>
          <div class="sp-head-utils">
            ${!this._config?.guest_mode ? `<button class="sp-icon-btn" id="btn-guest" title="Mode Carte Invités" aria-label="Carte des invités">${icoBook}</button>` : ""}
            <button class="sp-icon-btn" id="btn-settings" title="Paramètres du bar" aria-label="Paramètres du bar">${icoGear}</button>
          </div>
        </div>
        <div class="sp-stat-strip">
          <button class="sp-stat-cell" data-qf="all" title="Afficher toutes les bouteilles">
            <span class="sp-stat-val"><b>${spirits.length}</b></span>
            <span class="sp-stat-lbl">Bouteilles</span>
          </button>
          <button class="sp-stat-cell" data-qf="opened" title="Filtrer les bouteilles ouvertes">
            <span class="sp-stat-val"><b>${openedCount}</b></span>
            <span class="sp-stat-lbl">Ouvertes</span>
          </button>
          <button class="sp-stat-cell" data-qf="urgent" title="${urgentCount} urgente(s) · ${soonCount} bientôt">
            <span class="sp-stat-val ${finishStateCls}"><b>${toFinishCount}</b>${toFinishCount > 0 ? `<span class="sp-dot ${finishDotCls}"></span>` : ""}</span>
            <span class="sp-stat-lbl">À finir</span>
          </button>
          <div class="sp-stat-cell sp-stat-cell--static" title="Valeur pleine : ${Math.round(fullVal)} €">
            <span class="sp-stat-val sp-stat-val--gold"><b>${fmtEurInt(totalVal)}</b></span>
            <span class="sp-stat-lbl">Valeur</span>
          </div>
        </div>
        <div class="sp-action-dock">
          <button class="sp-dock-btn sp-dock-btn--gold" id="btn-add">
            <span class="sp-dock-ico">${icoPlus}</span>
            <span class="sp-dock-lbl">Ajouter</span>
          </button>
          <button class="sp-dock-btn" id="btn-inventory">
            <span class="sp-dock-ico">${icoCam}</span>
            <span class="sp-dock-lbl">Inventaire</span>
          </button>
          <button class="sp-dock-btn" id="btn-barman">
            <span class="sp-dock-ico">${icoGlass}</span>
            <span class="sp-dock-lbl">Barman IA</span>
          </button>
          <button class="sp-dock-btn" id="btn-journal">
            ${pendingReviews > 0 ? `<span class="sp-dock-badge">⏳ ${pendingReviews}</span>` : ""}
            <span class="sp-dock-ico">${icoJournal}</span>
            <span class="sp-dock-lbl">Journal</span>
          </button>
        </div>
        <div class="sp-divider"></div>
        <div class="sp-collection-nav">
          <div class="sp-seg">
            <button class="sp-seg-btn ${this._view === "shelves" ? "active" : ""}" data-view="shelves">Étagères</button>
            <button class="sp-seg-btn ${this._view === "list" ? "active" : ""}" data-view="list">Liste</button>
          </div>
          <div class="sp-filter-tabs">
            <button class="sp-ftab ${this._quickFilter === "all" ? "active" : ""}" data-qf="all">Toutes</button>
            <button class="sp-ftab ${this._quickFilter === "opened" ? "active" : ""}" data-qf="opened">Ouvertes</button>
            <button class="sp-ftab ${this._quickFilter === "sealed" ? "active" : ""}" data-qf="sealed">Fermées</button>
            <button class="sp-ftab ${this._quickFilter === "urgent" ? "active" : ""}" data-qf="urgent">${toFinishCount > 0 ? `<span class="sp-dot ${finishDotCls}"></span>` : ""}À finir${toFinishCount > 0 ? ` (${toFinishCount})` : ""}</button>
          </div>
        </div>
        ${bodyHTML}
      </div>`;

    this._bindMainEvents();
  }

  _bindMainEvents() {
    const r = this.shadowRoot;
    r.querySelector("#sp-barsel")?.addEventListener("change", (e) => {
      this._barId = e.target.value;
      try { localStorage.setItem("spiritueux-bar", this._barId); } catch (err) {}
      this._data = this._projectData({ ...this._data, spirits: this._data.all_spirits });
      this._render();
    });
    r.querySelector("#btn-add")?.addEventListener("click", () => this._openModal("add", {}));
    r.querySelector("#btn-inventory")?.addEventListener("click", () => this._openModal("inventory", {}));
    r.querySelector("#btn-barman")?.addEventListener("click", () => this._openModal("barman", {}));
    r.querySelector("#btn-journal")?.addEventListener("click", () => this._openModal("journal", {}));
    r.querySelector("#btn-guest")?.addEventListener("click", () => {
      if (!this._guestMode) {
        this._guestMode = true;
        this._pushNavLayer("guest");
        this._render();
      }
    });
    r.querySelector("#btn-guest-exit")?.addEventListener("click", () => {
      if (this._guestMode) {
        this._guestMode = false;
        this._popNavLayer("guest");
        this._render();
      }
    });
    r.querySelector("#btn-settings")?.addEventListener("click", () => this._openModal("settings", {}));
    r.querySelectorAll("[data-gcat]").forEach((b) =>
      b.addEventListener("click", () => { this._catFilter = b.dataset.gcat; this._render(); })
    );

    r.querySelectorAll("[data-view]").forEach((b) =>
      b.addEventListener("click", () => { this._view = b.dataset.view; this._render(); })
    );
    r.querySelectorAll("[data-qf]").forEach((b) =>
      b.addEventListener("click", () => { this._quickFilter = b.dataset.qf; this._render(); })
    );
    r.querySelectorAll("[data-open-id]").forEach((el) =>
      el.addEventListener("click", () => {
        const sp = (this._data?.all_spirits || []).find((x) => x.id === el.dataset.openId);
        if (sp) this._openModal("detail", { spirit: sp });
      })
    );
    r.querySelectorAll("[data-add-shelf]").forEach((el) =>
      el.addEventListener("click", () => this._openModal("add", { shelf_id: el.dataset.addShelf }))
    );

    r.querySelectorAll(".sp-bottle-slot[draggable='true']").forEach((el) => {
      el.addEventListener("dragstart", (e) => {
        this._dragSpiritId = el.dataset.openId;
        el.classList.add("sp-bottle-slot--dragging");
        try {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", el.dataset.openId);
        } catch (err) {}
      });
      el.addEventListener("dragend", () => {
        this._dragSpiritId = null;
        el.classList.remove("sp-bottle-slot--dragging");
        r.querySelectorAll(".sp-shelf--drop").forEach((s) => s.classList.remove("sp-shelf--drop"));
      });
    });
    r.querySelectorAll(".sp-shelf[data-shelf-id]").forEach((shEl) => {
      shEl.addEventListener("dragover", (e) => {
        e.preventDefault();
        shEl.classList.add("sp-shelf--drop");
      });
      shEl.addEventListener("dragleave", (e) => {
        if (!e.relatedTarget || !shEl.contains(e.relatedTarget)) {
          shEl.classList.remove("sp-shelf--drop");
        }
      });
      shEl.addEventListener("drop", async (e) => {
        e.preventDefault();
        shEl.classList.remove("sp-shelf--drop");
        let sid = this._dragSpiritId || "";
        if (!sid) {
          try { sid = e.dataTransfer?.getData("text/plain") || ""; } catch (err) {}
        }
        const targetShelfId = shEl.dataset.shelfId;
        const sp = (this._data?.all_spirits || []).find((x) => x.id === sid);
        if (!sp || !targetShelfId || sp.shelf_id === targetShelfId) return;
        const targetBarId = sp.bar_id || this._barId || "main";
        const targetShelf = (this._data?.bar?.shelves || []).find((x) => x.id === targetShelfId);
        if (await this._callService("move_spirit", {
          spirit_id: sp.id,
          bar_id: targetBarId,
          shelf_id: targetShelfId,
          position: this._nextShelfPos(targetBarId, targetShelfId),
        })) {
          this._showToast("success", `📦 ${sp.name} déplacée vers ${targetShelf?.name || "l'étagère"}`);
        }
      });
    });

    r.querySelector("#sp-search")?.addEventListener("input", (e) => {
      this._search = e.target.value;
      this._render();
      const inp = this.shadowRoot.querySelector("#sp-search");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    r.querySelector("#sp-cat")?.addEventListener("change", (e) => { this._catFilter = e.target.value; this._render(); });
    r.querySelector("#sp-sort")?.addEventListener("change", (e) => { this._sort = e.target.value; this._render(); });
  }

  // ── Modales ────────────────────────────────────────────────────────────────

  _openModal(type, opts = {}) {
    const hadModal = !!this._modal;
    this._closeModal({ keepHistory: true });
    const style = document.createElement("style");
    style.textContent = MODAL_CSS;
    document.head.appendChild(style);
    this._modalStyle = style;

    const overlay = document.createElement("div");
    overlay.className = "spm-overlay";
    const box = document.createElement("div");
    const wideAdd = type === "add" && !opts.edit && (this._addTab || "photo") === "photo" && this._photoMode === "shelf";
    box.className = `spm-box${(type === "barman" || type === "journal" || type === "inventory" || wideAdd) ? " spm-box--wide" : ""}`;

    if (type === "add") box.innerHTML = this._addModalHTML(opts);
    else if (type === "inventory") box.innerHTML = this._inventoryModalHTML();
    else if (type === "detail") box.innerHTML = this._detailHTML(opts.spirit);
    else if (type === "tasting") box.innerHTML = this._tastingFormHTML(opts.spirit);
    else if (type === "tastingedit") box.innerHTML = this._tastingEditHTML(opts.entry);
    else if (type === "release") box.innerHTML = this._releaseHTML(opts.spirit);
    else if (type === "barman") box.innerHTML = this._barmanHTML();
    else if (type === "journal") box.innerHTML = this._journalHTML();
    else if (type === "settings") box.innerHTML = this._settingsHTML();

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    this._modal = overlay;
    if (!hadModal) this._pushNavLayer("modal");

    overlay.addEventListener("click", (e) => { if (e.target === overlay) this._closeModal(); });
    box.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => this._closeModal()));

    if (type === "add") this._bindAddModal(box, opts);
    else if (type === "inventory") this._bindInventoryModal(box);
    else if (type === "detail") this._bindDetailModal(box, opts.spirit);
    else if (type === "tasting") this._bindTastingForm(box, opts.spirit);
    else if (type === "tastingedit") this._bindTastingEdit(box, opts.entry);
    else if (type === "release") this._bindReleaseModal(box, opts.spirit);
    else if (type === "barman") this._bindBarmanModal(box);
    else if (type === "journal") this._bindJournalModal(box);
    else if (type === "settings") this._bindSettingsModal(box);
  }

  _closeModal({ fromPopstate = false, keepHistory = false } = {}) {
    const hadModal = !!this._modal;
    this._modal?.remove();
    this._modal = null;
    this._modalStyle?.remove();
    this._modalStyle = null;
    if (hadModal && !fromPopstate && !keepHistory) {
      this._popNavLayer("modal");
    }
  }

  // ── Ajout / Édition ────────────────────────────────────────────────────────

  _addModalHTML(opts = {}) {
    const edit = opts.edit || null;
    const dup = opts.duplicate || null;
    const seed = edit || dup || opts.draft || {};
    const isEdit = !!edit;
    const tab = isEdit ? "form" : (this._addTab || "photo");
    const today = new Date().toISOString().slice(0, 10);
    const bars = this._data?.bars || [];
    const targetBar = bars.find((b) => b.id === (seed.bar_id || this._barId)) || bars[0];
    const shelves = targetBar?.shelves || [];
    const targetShelf = seed.shelf_id || opts.shelf_id || shelves[0]?.id || "";
    const cat = seed.category || "whisky";
    const status = seed.status === "opened" ? "opened" : "sealed";
    const pmode = this._photoMode || "single";
    const photoHelp = pmode === "shelf"
      ? "Prenez en photo ou choisissez une photo d'étagère (idéalement 5 à 12 bouteilles) : Gemini détecte toutes les bouteilles et vous affiche une liste éditable avant l'import."
      : "Prenez en photo ou sélectionnez l'étiquette d'une bouteille : Gemini identifie automatiquement le spiritueux, son degré, son prix, ses arômes et ses conseils de service.";

    return `
      <div class="spm-header">
        <span class="spm-title">${isEdit ? "✏️ Modifier le spiritueux" : "🥃 Ajouter un spiritueux"}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        ${!isEdit ? `
        <div class="spm-tabs spm-tabs--grid" id="add-tabs">
          <button type="button" class="spm-tab ${tab === "photo" ? "active" : ""}" data-atab="photo">📷 Photo IA</button>
          <button type="button" class="spm-tab ${tab === "barcode" ? "active" : ""}" data-atab="barcode">🏷️ Code-barres</button>
          <button type="button" class="spm-tab ${tab === "search" ? "active" : ""}" data-atab="search">🔍 Recherche IA</button>
          <button type="button" class="spm-tab ${tab === "form" ? "active" : ""}" data-atab="form">✍️ Formulaire</button>
        </div>
        <div id="add-pane-photo" style="display:${tab === "photo" ? "block" : "none"}">
          <div class="spm-scope">
            <button type="button" class="spm-scope-btn ${pmode === "single" ? "active" : ""}" data-pmode="single">🍾 1 bouteille</button>
            <button type="button" class="spm-scope-btn ${pmode === "shelf" ? "active" : ""}" data-pmode="shelf">🥃 Étagère complète</button>
          </div>
          <div class="spm-card" id="sp-photo-help">${esc(photoHelp)}</div>
          <div class="spm-grid" id="sp-scan-target" style="display:${pmode === "shelf" ? "grid" : "none"}">
            <div class="spm-field">
              <label class="spm-label">Bar cible</label>
              <select class="spm-select" id="sp-scan-bar">
                ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === targetBar?.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">Étagère cible</label>
              <select class="spm-select" id="sp-scan-shelf">
                ${shelves.map((s) => `<option value="${esc(s.id)}" ${s.id === targetShelf ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="spm-field">
            <label class="spm-label">Photo de la bouteille / étagère</label>
            <label class="spm-upload" for="sp-photo-inp">
              <input type="file" id="sp-photo-inp" accept="image/*">
              <span class="spm-upload-ico">📷</span>
              <span class="spm-upload-title">Appuyer pour prendre une photo ou choisir un fichier</span>
              <span class="spm-upload-sub">Appareil photo · Galerie · JPG / PNG</span>
            </label>
          </div>
          <div id="sp-photo-status" class="spm-muted"></div>
          <div id="sp-shelf-review"></div>
        </div>
        <div id="add-pane-barcode" style="display:${tab === "barcode" ? "block" : "none"}">
          <div class="spm-card">Saisissez le code EAN (8 à 14 chiffres) ou photographiez-le : recherche vérifiée (Open Food Facts, UPCitemdb &amp; Web — sans invention).</div>
          <div class="spm-field">
            <label class="spm-label">Code EAN / UPC</label>
            <div style="display:flex;gap:8px">
              <input class="spm-input" type="text" inputmode="numeric" id="sp-ean-inp" value="${esc(seed.ean || "")}" placeholder="ex. 5000281005409">
              <button type="button" class="spm-btn spm-btn--gold" id="sp-ean-go">Chercher</button>
            </div>
          </div>
          <div class="spm-field">
            <label class="spm-label">Ou photo du code-barres</label>
            <label class="spm-upload" for="sp-ean-file">
              <input type="file" id="sp-ean-file" accept="image/*">
              <span class="spm-upload-ico">🏷️</span>
              <span class="spm-upload-title">Appuyer pour photographier le code-barres</span>
              <span class="spm-upload-sub">Détection navigateur + lecture IA des chiffres (iOS / Android)</span>
            </label>
          </div>
          <div id="sp-ean-status" class="spm-muted"></div>
        </div>
        <div id="add-pane-search" style="display:${tab === "search" ? "block" : "none"}">
          <div class="spm-field">
            <label class="spm-label">Nom du spiritueux à rechercher</label>
            <div style="display:flex;gap:8px">
              <input class="spm-input" type="text" id="sp-ai-query" placeholder="ex. Lagavulin 16, Diplomatico Reserva, Monkey 47...">
              <button type="button" class="spm-btn spm-btn--gold" id="sp-ai-go">Chercher</button>
            </div>
          </div>
          <div id="sp-ai-results"></div>
        </div>` : ""}

        <div id="add-pane-form" style="display:${tab === "form" ? "block" : "none"}">
          <div class="spm-grid">
            <div class="spm-field spm-field--full">
              <label class="spm-label">Nom complet *</label>
              <input class="spm-input" id="f-name" value="${esc(seed.name || "")}" placeholder="ex. Lagavulin 16 ans">
            </div>
            <div class="spm-field">
              <label class="spm-label">Catégorie</label>
              <select class="spm-select" id="f-category">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${cat === k ? "selected" : ""}>${v.emoji} ${v.label}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">Style / Appellation</label>
              <input class="spm-input" id="f-substyle" value="${esc(seed.substyle || "")}" placeholder="Single Malt Islay, Rhum Agricole...">
            </div>
            <div class="spm-field">
              <label class="spm-label">Marque / Maison</label>
              <input class="spm-input" id="f-brand" value="${esc(seed.brand || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Distillerie</label>
              <input class="spm-input" id="f-distillery" value="${esc(seed.distillery || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Pays</label>
              <input class="spm-input" id="f-country" value="${esc(seed.country || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Région</label>
              <input class="spm-input" id="f-region" value="${esc(seed.region || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Âge / Compte d'âge</label>
              <input class="spm-input" id="f-age" value="${esc(seed.age || "")}" placeholder="16 ans, XO, VSOP...">
            </div>
            <div class="spm-field">
              <label class="spm-label">Degré (% ABV)</label>
              <input class="spm-input" id="f-abv" type="number" step="0.1" value="${esc(seed.abv || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Contenance</label>
              <input class="spm-input" id="f-volume" value="${esc(seed.volume || "70cl")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Fût / Vieillissement</label>
              <input class="spm-input" id="f-cask" value="${esc(seed.cask || "")}" placeholder="Ex-Bourbon & Sherry">
            </div>
            <div class="spm-field">
              <label class="spm-label">Prix d'achat (€)</label>
              <input class="spm-input" id="f-price" type="number" step="0.5" value="${esc(seed.price || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Valeur estimée (€)</label>
              <input class="spm-input" id="f-estval" type="number" step="0.5" value="${esc(seed.estimated_value || seed.price || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Bar</label>
              <select class="spm-select" id="f-bar">
                ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === targetBar?.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">Étagère</label>
              <select class="spm-select" id="f-shelf">
                ${shelves.map((s) => `<option value="${esc(s.id)}" ${s.id === targetShelf ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
              </select>
            </div>
            ${!isEdit ? `
            <div class="spm-field">
              <label class="spm-label">Quantité</label>
              <input class="spm-input" id="f-qty" type="number" min="1" max="12" value="1">
            </div>` : ""}
            <div class="spm-field">
              <label class="spm-label">Statut d'ouverture</label>
              <select class="spm-select" id="f-status">
                <option value="sealed" ${status === "sealed" ? "selected" : ""}>🔒 Fermée</option>
                <option value="opened" ${status === "opened" ? "selected" : ""}>🔓 Ouverte</option>
              </select>
            </div>
            <div class="spm-field" id="f-fill-wrap" style="display:${status === "opened" ? "flex" : "none"}">
              <label class="spm-label">Niveau restant (%)</label>
              <select class="spm-select" id="f-fill">
                ${FILL_LEVELS.map((fl) => `<option value="${fl.v}" ${(parseInt(seed.fill_level ?? 100, 10) === fl.v) ? "selected" : ""}>${fl.label}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field" id="f-odate-wrap" style="display:${status === "opened" ? "flex" : "none"}">
              <label class="spm-label">Date d'ouverture</label>
              <input class="spm-input" id="f-odate" type="date" value="${esc(seed.opened_date || today)}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Tenue ouverte conseillée (mois)</label>
              <input class="spm-input" id="f-shelfmonths" type="number" min="1" max="120" value="${esc(seed.open_shelf_months || CATEGORIES[cat].open_months)}">
            </div>
            <div class="spm-field">
              <label class="spm-label">Forme de bouteille</label>
              <select class="spm-select" id="f-shape">
                ${Object.keys(SHAPE_PATHS).map((sh) => `<option value="${sh}" ${(seed.bottle_shape || CATEGORIES[cat].shape) === sh ? "selected" : ""}>${sh}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">Couleur liquide</label>
              <input class="spm-input" id="f-color" type="color" value="${esc(seed.liquid_color || CATEGORIES[cat].color)}" style="height:36px;padding:3px">
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">Notes de dégustation</label>
              <textarea class="spm-textarea" id="f-tasting">${esc(seed.tasting_notes || "")}</textarea>
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">Profil aromatique (Axe:NN|...)</label>
              <input class="spm-input" id="f-aromas" value="${esc(seed.aroma_profile || "")}" placeholder="Tourbé:40|Boisé:25|Marin:20|Épicé:15">
            </div>
            <div class="spm-field">
              <label class="spm-label">Conseil de service</label>
              <input class="spm-input" id="f-serving" value="${esc(seed.serving_advice || "")}" placeholder="Pur dans un verre tulipe...">
            </div>
            <div class="spm-field">
              <label class="spm-label">Quand la boire</label>
              <input class="spm-input" id="f-when" value="${esc(seed.when_to_drink || "")}" placeholder="Digestif, apéritif...">
            </div>
            <div class="spm-field">
              <label class="spm-label">Accords</label>
              <input class="spm-input" id="f-pairings" value="${esc(seed.pairings || "")}" placeholder="Chocolat noir 70%, Roquefort...">
            </div>
            <div class="spm-field">
              <label class="spm-label">Idées cocktails</label>
              <input class="spm-input" id="f-cocktails" value="${esc(seed.cocktails || "")}">
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">Notes personnelles</label>
              <input class="spm-input" id="f-notes" value="${esc(seed.notes || "")}">
            </div>
            <details class="spm-field spm-field--full" style="background:#211b16;border:1px solid #372d25;border-radius:10px;padding:8px 10px" ${(seed.bottler || seed.cask_number || seed.bottling_year || seed.outturn || seed.ean || seed.cask_strength || seed.natural_color) ? "open" : ""}>
              <summary style="cursor:pointer;font-size:0.8rem;font-weight:600;color:#d49b4b">🏷️ Embouteilleur indépendant (IB) &amp; Code-barres</summary>
              <div class="spm-grid" style="margin-top:8px">
                <div class="spm-field">
                  <label class="spm-label">Embouteilleur</label>
                  <input class="spm-input" id="f-bottler" value="${esc(seed.bottler || "")}" placeholder="Hunter Laing, Duncan Taylor...">
                </div>
                <div class="spm-field">
                  <label class="spm-label">N° de fût (Cask)</label>
                  <input class="spm-input" id="f-casknum" value="${esc(seed.cask_number || "")}" placeholder="ex. 2364">
                </div>
                <div class="spm-field">
                  <label class="spm-label">Année d'embouteillage</label>
                  <input class="spm-input" id="f-botyear" value="${esc(seed.bottling_year || "")}" placeholder="ex. 2024">
                </div>
                <div class="spm-field">
                  <label class="spm-label">Tirage (Outturn)</label>
                  <input class="spm-input" id="f-outturn" value="${esc(seed.outturn || "")}" placeholder="ex. 250 bouteilles">
                </div>
                <div class="spm-field">
                  <label class="spm-label">Code-barres EAN</label>
                  <input class="spm-input" id="f-ean" value="${esc(seed.ean || "")}">
                </div>
                <div class="spm-field" style="justify-content:center;gap:6px">
                  <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;cursor:pointer"><input type="checkbox" id="f-caskstr" ${seed.cask_strength ? "checked" : ""}> Brut de fût (Cask Strength)</label>
                  <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;cursor:pointer"><input type="checkbox" id="f-natcol" ${seed.natural_color ? "checked" : ""}> Non filtré / Couleur naturelle</label>
                </div>
              </div>
            </details>
          </div>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" data-close>Annuler</button>
        <button type="button" class="spm-btn spm-btn--gold" id="sp-shelf-import" style="display:none">💾 Ajouter (0)</button>
        <button class="spm-btn spm-btn--gold" id="f-save" style="display:${tab === "form" ? "inline-flex" : "none"}">💾 ${isEdit ? "Enregistrer" : "Ajouter au bar"}</button>
      </div>`;
  }

  _shelfReviewHTML(bottles, summary = "") {
    const list = bottles || [];
    if (!list.length) return "";
    const confMeta = {
      high: { cls: "high", label: "🟢 Haute" },
      medium: { cls: "medium", label: "🟠 À vérifier" },
      low: { cls: "low", label: "🔴 Incertaine" },
    };
    const checkedCount = list.filter((b) => !b.is_empty_box).length;
    return `
      ${summary ? `<div class="spm-banner spm-banner--ok">${esc(summary)}</div>` : ""}
      <div class="spm-scan-toolbar">
        <span class="spm-muted"><b>${list.length}</b> détectée(s) · <b>${checkedCount}</b> sélectionnée(s)</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="spm-chip" id="sp-scan-all">Tout cocher</button>
          <button type="button" class="spm-chip" id="sp-scan-sure">Masquer incertaines / boîtes</button>
        </div>
      </div>
      ${list.map((b, idx) => {
        const checked = !b.is_empty_box;
        const conf = confMeta[b.confidence] || confMeta.medium;
        const badgeCls = b.is_empty_box ? "low" : conf.cls;
        const badgeLbl = b.is_empty_box ? "📦 Boîte vide ?" : conf.label;
        const rowCls = [
          "spm-scan-row",
          conf.cls === "medium" ? "spm-scan-row--medium" : "",
          (conf.cls === "low" || b.is_empty_box) ? "spm-scan-row--low" : "",
          checked ? "" : "spm-scan-row--off",
        ].filter(Boolean).join(" ");
        const st = b.status === "opened" ? "opened" : "sealed";
        const fl = parseInt(b.fill_level ?? 100, 10);
        return `
          <div class="${rowCls}" data-sidx="${idx}">
            <div class="spm-scan-top">
              <input type="checkbox" class="sp-scan-chk" ${checked ? "checked" : ""}>
              <span class="spm-conf spm-conf--${badgeCls}">${badgeLbl}</span>
              ${b.position_hint ? `<span class="spm-muted">${esc(b.position_hint)}</span>` : ""}
            </div>
            ${b.warning ? `<div class="spm-scan-warn">⚠️ ${esc(b.warning)}</div>` : ""}
            <div class="spm-scan-grid">
              <input class="spm-input spm-scan-name" data-sf="name" value="${esc(b.name || "")}" placeholder="Nom de la bouteille">
              <select class="spm-select" data-sf="category">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${(b.category || "other") === k ? "selected" : ""}>${v.emoji} ${v.label}</option>`).join("")}
              </select>
              <input class="spm-input" data-sf="abv" type="number" step="0.1" value="${esc(b.abv || "")}" placeholder="% ABV">
              <input class="spm-input" data-sf="price" type="number" step="0.5" value="${esc(b.price || "")}" placeholder="Prix €">
              <select class="spm-select" data-sf="status">
                <option value="sealed" ${st === "sealed" ? "selected" : ""}>🔒 Fermée</option>
                <option value="opened" ${st === "opened" ? "selected" : ""}>🔓 Ouverte</option>
              </select>
              <select class="spm-select" data-sf="fill_level" ${st !== "opened" ? "disabled" : ""}>
                ${FILL_LEVELS.map((lv) => `<option value="${lv.v}" ${fl === lv.v ? "selected" : ""}>${lv.label}</option>`).join("")}
              </select>
            </div>
          </div>`;
      }).join("")}`;
  }

  _bindAddModal(box, opts = {}) {
    const isEdit = !!opts.edit;
    let shelfScan = [];
    const syncModalWidth = () => {
      const wide = !isEdit && (this._addTab || "photo") === "photo" && (this._photoMode || "single") === "shelf";
      box.classList.toggle("spm-box--wide", wide);
    };
    const syncShelfImportBtn = () => {
      const impBtn = box.querySelector("#sp-shelf-import");
      if (!impBtn) return;
      const show = !isEdit && (this._addTab || "photo") === "photo" && (this._photoMode || "single") === "shelf" && shelfScan.length > 0;
      impBtn.style.display = show ? "inline-flex" : "none";
      if (show) {
        const cnt = box.querySelectorAll("#sp-shelf-review .sp-scan-chk:checked").length;
        impBtn.textContent = `💾 Ajouter ${cnt} bouteille${cnt > 1 ? "s" : ""}`;
        impBtn.disabled = cnt === 0;
      }
    };
    const switchTab = (tab) => {
      this._addTab = tab;
      box.querySelectorAll("[data-atab]").forEach((b) => b.classList.toggle("active", b.dataset.atab === tab));
      ["photo", "barcode", "search", "form"].forEach((p) => {
        const el = box.querySelector(`#add-pane-${p}`);
        if (el) el.style.display = p === tab ? "block" : "none";
      });
      const saveBtn = box.querySelector("#f-save");
      if (saveBtn) saveBtn.style.display = tab === "form" ? "inline-flex" : "none";
      syncModalWidth();
      syncShelfImportBtn();
    };
    syncModalWidth();
    box.querySelectorAll("[data-atab]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.atab)));

    box.querySelectorAll("[data-pmode]").forEach((btn) => btn.addEventListener("click", () => {
      this._photoMode = btn.dataset.pmode;
      box.querySelectorAll("[data-pmode]").forEach((b) => b.classList.toggle("active", b.dataset.pmode === this._photoMode));
      const help = box.querySelector("#sp-photo-help");
      if (help) {
        help.textContent = this._photoMode === "shelf"
          ? "Prenez en photo ou choisissez une photo d'étagère (idéalement 5 à 12 bouteilles) : Gemini détecte toutes les bouteilles et vous affiche une liste éditable avant l'import."
          : "Prenez en photo ou sélectionnez l'étiquette d'une bouteille : Gemini identifie automatiquement le spiritueux, son degré, son prix, ses arômes et ses conseils de service.";
      }
      const tgt = box.querySelector("#sp-scan-target");
      if (tgt) tgt.style.display = this._photoMode === "shelf" ? "grid" : "none";
      const st = box.querySelector("#sp-photo-status");
      if (st) st.textContent = "";
      syncModalWidth();
      syncShelfImportBtn();
    }));

    box.querySelector("#sp-scan-bar")?.addEventListener("change", (e) => {
      const bar = (this._data?.bars || []).find((b) => b.id === e.target.value);
      const shSel = box.querySelector("#sp-scan-shelf");
      if (bar && shSel) {
        shSel.innerHTML = (bar.shelves || []).map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
      }
    });

    const fillFormFromAI = (sp) => {
      const set = (id, val) => { const el = box.querySelector(id); if (el && val != null && val !== "") el.value = String(val); };
      set("#f-name", sp.name);
      set("#f-category", sp.category);
      set("#f-substyle", sp.substyle);
      set("#f-brand", sp.brand);
      set("#f-distillery", sp.distillery);
      set("#f-country", sp.country);
      set("#f-region", sp.region);
      set("#f-age", sp.age);
      set("#f-abv", sp.abv);
      set("#f-volume", sp.volume);
      set("#f-cask", sp.cask);
      set("#f-price", sp.price);
      set("#f-estval", sp.estimated_value || sp.price);
      set("#f-shelfmonths", sp.open_shelf_months);
      set("#f-shape", sp.bottle_shape);
      set("#f-color", sp.liquid_color);
      set("#f-tasting", sp.tasting_notes);
      set("#f-aromas", sp.aroma_profile);
      set("#f-serving", sp.serving_advice);
      set("#f-when", sp.when_to_drink);
      set("#f-pairings", sp.pairings);
      set("#f-cocktails", sp.cocktails);
      set("#f-bottler", sp.bottler);
      set("#f-casknum", sp.cask_number);
      set("#f-botyear", sp.bottling_year);
      set("#f-outturn", sp.outturn);
      set("#f-ean", sp.ean);
      if (sp.cask_strength != null) { const el = box.querySelector("#f-caskstr"); if (el) el.checked = !!sp.cask_strength; }
      if (sp.natural_color != null) { const el = box.querySelector("#f-natcol"); if (el) el.checked = !!sp.natural_color; }
      switchTab("form");
    };

    const doLookupBarcode = async (rawCode, statusEl, extraPayload = null) => {
      const code = String(rawCode || "").replace(/\D/g, "");
      if (!extraPayload && (code.length < 8 || code.length > 14)) {
        if (statusEl) statusEl.textContent = "❌ Code EAN invalide (8 à 14 chiffres requis).";
        return;
      }
      if (statusEl) {
        statusEl.textContent = extraPayload
          ? "⏳ Lecture du code-barres et recherche vérifiée..."
          : `⏳ Recherche vérifiée EAN ${code}...`;
      }
      try {
        const msg = extraPayload
          ? { type: `${DOMAIN}/lookup_barcode`, ...extraPayload }
          : { type: `${DOMAIN}/lookup_barcode`, ean: code };
        const res = await this._hass.connection.sendMessagePromise(msg);
        if (res?.ean) {
          const inp = box.querySelector("#sp-ean-inp");
          if (inp) inp.value = res.ean;
        }
        if (res?.error === "no_barcode") {
          if (statusEl) statusEl.textContent = "❌ Aucun code-barres lisible sur cette photo — saisissez les chiffres ou utilisez 📷 Photo IA.";
          return;
        }
        if (res?.error === "not_found" || (!res?.error && !res?.spirit)) {
          const shownCode = res?.ean || code;
          if (statusEl) {
            statusEl.innerHTML = `
              <div class="spm-card" style="margin-top:8px;border-color:rgba(229,154,60,0.45)">
                <div>ℹ️ Code-barres <b>${esc(shownCode)}</b> introuvable dans les bases produits (fréquent pour les distilleries artisanales ou embouteilleurs indépendants).</div>
                <button type="button" class="spm-btn spm-btn--gold" id="sp-ean-fallback-photo" style="margin-top:8px">📷 Identifier par photo de l'étiquette</button>
              </div>`;
            statusEl.querySelector("#sp-ean-fallback-photo")?.addEventListener("click", () => switchTab("photo"));
          }
          return;
        }
        if (res?.error || !res?.spirit) {
          if (statusEl) statusEl.textContent = `❌ Code-barres non reconnu (${res?.error || "inconnu"}).`;
          return;
        }
        const srcBadge = res.source ? ` (${res.source})` : "";
        if (statusEl) statusEl.textContent = `✅ Identifié${srcBadge} : ${res.spirit.name}`;
        this._showToast("success", `✅ Trouvé${srcBadge} : ${res.spirit.name}`);
        fillFormFromAI(res.spirit);
      } catch (err) {
        if (statusEl) statusEl.textContent = "❌ Erreur lors de la recherche code-barres.";
      }
    };
    box.querySelector("#sp-ean-go")?.addEventListener("click", () =>
      doLookupBarcode(box.querySelector("#sp-ean-inp")?.value, box.querySelector("#sp-ean-status"))
    );
    box.querySelector("#sp-ean-inp")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") doLookupBarcode(e.target.value, box.querySelector("#sp-ean-status"));
    });
    box.querySelector("#sp-ean-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      const st = box.querySelector("#sp-ean-status");
      if (!file) return;
      try {
        let detected = "";
        if (typeof window !== "undefined" && "BarcodeDetector" in window) {
          try {
            const detector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
            const bmp = await createImageBitmap(file);
            const found = await detector.detect(bmp);
            detected = String(found?.[0]?.rawValue || "").replace(/\D/g, "");
          } catch (detErr) {
            detected = "";
          }
        }
        if (detected.length >= 8 && detected.length <= 14) {
          const inp = box.querySelector("#sp-ean-inp");
          if (inp) inp.value = detected;
          await doLookupBarcode(detected, st);
          return;
        }
        if (st) st.textContent = "⏳ Lecture des chiffres du code-barres par IA...";
        const b64 = await this._resizeImageBase64(file, 1600, 0.85);
        await doLookupBarcode("", st, { image_base64: b64, mime_type: "image/jpeg" });
      } catch (err) {
        if (st) st.textContent = "❌ Impossible de lire le code-barres sur l'image.";
      } finally {
        e.target.value = "";
      }
    });

    const bindShelfReview = () => {
      const reviewEl = box.querySelector("#sp-shelf-review");
      if (!reviewEl) return;
      reviewEl.querySelectorAll(".sp-scan-chk").forEach((chk) => chk.addEventListener("change", (ev) => {
        ev.target.closest(".spm-scan-row")?.classList.toggle("spm-scan-row--off", !ev.target.checked);
        syncShelfImportBtn();
      }));
      reviewEl.querySelectorAll('[data-sf="status"]').forEach((sel) => sel.addEventListener("change", (ev) => {
        const fl = ev.target.closest(".spm-scan-row")?.querySelector('[data-sf="fill_level"]');
        if (fl) fl.disabled = ev.target.value !== "opened";
      }));
      reviewEl.querySelector("#sp-scan-all")?.addEventListener("click", () => {
        reviewEl.querySelectorAll(".sp-scan-chk").forEach((c) => {
          c.checked = true;
          c.closest(".spm-scan-row")?.classList.remove("spm-scan-row--off");
        });
        syncShelfImportBtn();
      });
      reviewEl.querySelector("#sp-scan-sure")?.addEventListener("click", () => {
        reviewEl.querySelectorAll("[data-sidx]").forEach((row) => {
          const item = shelfScan[parseInt(row.dataset.sidx, 10)];
          const ok = !!item && !item.is_empty_box && item.confidence !== "low";
          const c = row.querySelector(".sp-scan-chk");
          if (c) c.checked = ok;
          row.classList.toggle("spm-scan-row--off", !ok);
        });
        syncShelfImportBtn();
      });
      syncShelfImportBtn();
    };

    box.querySelector("#sp-photo-inp")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const st = box.querySelector("#sp-photo-status");
      const reviewEl = box.querySelector("#sp-shelf-review");
      const mode = this._photoMode || "single";
      try {
        if (mode === "shelf") {
          shelfScan = [];
          if (reviewEl) reviewEl.innerHTML = "";
          syncShelfImportBtn();
          if (st) st.textContent = "⏳ Analyse Gemini de l'étagère en cours (~10–25 s)...";
          const b64 = await this._resizeImageBase64(file, 2048, 0.85);
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/analyze_shelf_photo`, image_base64: b64, mime_type: "image/jpeg",
          });
          if (res?.error) {
            if (st) st.textContent = `❌ Analyse impossible (${res.error}).`;
            return;
          }
          const list = res?.bottles || [];
          if (!list.length) {
            if (st) st.textContent = "❌ Aucune bouteille détectée sur cette photo.";
            return;
          }
          shelfScan = list;
          if (st) st.textContent = "✅ Vérifiez, corrigez ou décochez les éléments ci-dessous avant d'ajouter.";
          if (reviewEl) {
            reviewEl.innerHTML = this._shelfReviewHTML(shelfScan, res.summary || "");
            bindShelfReview();
          }
        } else {
          if (st) st.textContent = "⏳ Analyse Gemini de l'étiquette en cours...";
          const b64 = await this._resizeImageBase64(file, 1280, 0.82);
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/analyze_photo`, image_base64: b64, mime_type: "image/jpeg",
          });
          if (res?.error || !res?.spirit) {
            if (st) st.textContent = `❌ Analyse impossible (${res?.error || "inconnu"}).`;
            return;
          }
          if (st) st.textContent = "✅ Bouteille reconnue ! Vérifiez les champs ci-dessous.";
          fillFormFromAI(res.spirit);
        }
      } catch (err) {
        if (st) st.textContent = "❌ Erreur lors de l'analyse photo.";
      } finally {
        e.target.value = "";
      }
    });

    box.querySelector("#sp-shelf-import")?.addEventListener("click", async () => {
      const impBtn = box.querySelector("#sp-shelf-import");
      const today = new Date().toISOString().slice(0, 10);
      const rows = [...box.querySelectorAll("#sp-shelf-review [data-sidx]")];
      const spirits = [];
      for (const row of rows) {
        if (!row.querySelector(".sp-scan-chk")?.checked) continue;
        const base = { ...(shelfScan[parseInt(row.dataset.sidx, 10)] || {}) };
        delete base.confidence;
        delete base.position_hint;
        delete base.warning;
        delete base.is_empty_box;
        const getVal = (f) => (row.querySelector(`[data-sf="${f}"]`)?.value || "").trim();
        const name = getVal("name");
        if (!name) continue;
        const status = getVal("status") === "opened" ? "opened" : "sealed";
        const newPrice = parseFloat(getVal("price")) || 0;
        const estVal = newPrice !== (parseFloat(base.price) || 0)
          ? newPrice
          : (parseFloat(base.estimated_value) || newPrice);
        spirits.push({
          ...base,
          name,
          category: getVal("category") || base.category || "other",
          abv: parseFloat(getVal("abv")) || 0,
          price: newPrice,
          estimated_value: estVal,
          status,
          fill_level: status === "opened" ? (parseInt(getVal("fill_level"), 10) || 100) : 100,
          opened_date: status === "opened" ? today : "",
        });
      }
      if (!spirits.length) {
        this._showToast("error", "Sélectionnez au moins une bouteille nommée.");
        return;
      }
      if (impBtn) impBtn.disabled = true;
      const bar_id = box.querySelector("#sp-scan-bar")?.value || this._barId;
      const shelf_id = box.querySelector("#sp-scan-shelf")?.value || "";
      const ok = await this._callService("add_spirits_batch", { bar_id, shelf_id, spirits });
      if (ok) {
        this._closeModal();
        this._showToast("success", `✅ ${spirits.length} bouteille${spirits.length > 1 ? "s" : ""} ajoutée${spirits.length > 1 ? "s" : ""} au bar 🥃`);
      } else if (impBtn) {
        impBtn.disabled = false;
      }
    });

    const doAiSearch = async () => {
      const q = (box.querySelector("#sp-ai-query")?.value || "").trim();
      const out = box.querySelector("#sp-ai-results");
      if (!q || !out) return;
      out.innerHTML = `<div class="spm-muted">⏳ Recherche Gemini...</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({ type: `${DOMAIN}/search_spirit`, query: q });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">❌ IA indisponible (${esc(res.error)}).</div>`; return; }
        const list = res?.results || [];
        if (!list.length) { out.innerHTML = `<div class="spm-muted">Aucun résultat trouvé.</div>`; return; }
        out.innerHTML = list.map((it, idx) => `
          <div class="spm-jrow spm-jrow--click" data-pick-ai="${idx}">
            <div>
              <b>${esc(it.name)}</b>
              <div class="spm-muted">${[CATEGORIES[it.category]?.label, it.substyle, it.abv ? `${it.abv}%` : "", fmtEur(it.price)].filter(Boolean).map(esc).join(" · ")}</div>
            </div>
            <span class="spm-badge">Choisir</span>
          </div>`).join("");
        out.querySelectorAll("[data-pick-ai]").forEach((row) =>
          row.addEventListener("click", () => fillFormFromAI(list[parseInt(row.dataset.pickAi, 10)]))
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">❌ Erreur réseau.</div>`;
      }
    };
    box.querySelector("#sp-ai-go")?.addEventListener("click", doAiSearch);
    box.querySelector("#sp-ai-query")?.addEventListener("keydown", (e) => { if (e.key === "Enter") doAiSearch(); });

    box.querySelector("#f-bar")?.addEventListener("change", (e) => {
      const bar = (this._data?.bars || []).find((b) => b.id === e.target.value);
      const shSel = box.querySelector("#f-shelf");
      if (bar && shSel) {
        shSel.innerHTML = (bar.shelves || []).map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
      }
    });

    box.querySelector("#f-status")?.addEventListener("change", (e) => {
      const open = e.target.value === "opened";
      box.querySelector("#f-fill-wrap").style.display = open ? "flex" : "none";
      box.querySelector("#f-odate-wrap").style.display = open ? "flex" : "none";
    });

    box.querySelector("#f-save")?.addEventListener("click", async () => {
      const val = (id) => (box.querySelector(id)?.value || "").trim();
      const name = val("#f-name");
      if (!name) { this._showToast("error", "Le nom est obligatoire."); return; }
      const payload = {
        name,
        category: val("#f-category"),
        substyle: val("#f-substyle"),
        brand: val("#f-brand"),
        distillery: val("#f-distillery"),
        country: val("#f-country"),
        region: val("#f-region"),
        age: val("#f-age"),
        abv: parseFloat(val("#f-abv")) || 0,
        volume: val("#f-volume") || "70cl",
        cask: val("#f-cask"),
        price: parseFloat(val("#f-price")) || 0,
        estimated_value: parseFloat(val("#f-estval")) || parseFloat(val("#f-price")) || 0,
        status: val("#f-status"),
        fill_level: parseInt(val("#f-fill"), 10) || 100,
        opened_date: val("#f-status") === "opened" ? val("#f-odate") : "",
        open_shelf_months: parseInt(val("#f-shelfmonths"), 10) || 24,
        bottle_shape: val("#f-shape"),
        liquid_color: val("#f-color"),
        tasting_notes: val("#f-tasting"),
        aroma_profile: val("#f-aromas"),
        serving_advice: val("#f-serving"),
        when_to_drink: val("#f-when"),
        pairings: val("#f-pairings"),
        cocktails: val("#f-cocktails"),
        notes: val("#f-notes"),
        bottler: val("#f-bottler"),
        cask_number: val("#f-casknum"),
        bottling_year: val("#f-botyear"),
        outturn: val("#f-outturn"),
        ean: val("#f-ean"),
        cask_strength: !!box.querySelector("#f-caskstr")?.checked,
        natural_color: !!box.querySelector("#f-natcol")?.checked,
      };
      if (isEdit) {
        payload.spirit_id = opts.edit.id;
        const newBarId = val("#f-bar") || opts.edit.bar_id || this._barId;
        const newShelfId = val("#f-shelf") || opts.edit.shelf_id;
        if (await this._callService("update_spirit", payload)) {
          if (newBarId !== (opts.edit.bar_id || "main") || (newShelfId && newShelfId !== opts.edit.shelf_id)) {
            await this._callService("move_spirit", {
              spirit_id: opts.edit.id,
              bar_id: newBarId,
              shelf_id: newShelfId,
              position: this._nextShelfPos(newBarId, newShelfId),
            });
          }
          this._closeModal();
          this._showToast("success", "Spiritueux mis à jour ✓");
        }
      } else {
        payload.bar_id = val("#f-bar") || this._barId;
        payload.shelf_id = val("#f-shelf");
        payload.quantity = parseInt(val("#f-qty"), 10) || 1;
        if (await this._callService("add_spirit", payload)) {
          this._closeModal();
          this._showToast("success", "Ajouté au bar 🥃");
        }
      }
    });
  }

  _resizeImageBase64(file, maxDim = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(dataUrl.split(",")[1]);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ── Fiche détail ───────────────────────────────────────────────────────────

  _detailHTML(s) {
    const cat = CATEGORIES[s.category] || CATEGORIES.other;
    const cons = computeConservation(s);
    const isOpen = s.status === "opened";
    const fill = parseInt(s.fill_level ?? 100, 10);
    const fullVal = parseFloat(s.estimated_value || s.price || 0) || 0;
    const remVal = remainingValue(s);
    const valBadge = fullVal > 0
      ? (isOpen && fill < 100
          ? `<span class="spm-badge">Valeur restante : ${esc(fmtEur(remVal))} (pleine : ${esc(fmtEur(fullVal))})</span>`
          : (s.estimated_value ? `<span class="spm-badge">Valeur : ${esc(fmtEur(fullVal))}</span>` : ""))
      : "";
    const aromas = parseAromaProfile(s.aroma_profile);
    const bannerCls = isOpen ? `spm-banner--${cons.state}` : `spm-banner--${cons.state === "sealed" ? "sealed" : cons.state}`;
    const infoRows = [
      ["🥃 Service", s.serving_advice],
      ["⏰ Quand la boire", s.when_to_drink],
      ["🍫 Accords", s.pairings],
      ["🍸 Cocktails", s.cocktails],
      ["📝 Dégustation", s.tasting_notes],
      ["📌 Notes perso", s.notes],
    ].filter((x) => x[1]);

    const bars = this._data?.bars || [];
    const curBar = bars.find((b) => b.id === (s.bar_id || "main")) || bars[0];
    const curShelves = curBar?.shelves || [];

    return `
      <div class="spm-header">
        <span class="spm-title">${cat.emoji} ${esc(s.name)}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-hero">
          ${bottleSVG(s, { large: true })}
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:1.05rem">${esc(s.name)}</div>
            <div class="spm-muted">${[s.brand, s.distillery, s.substyle, s.country, s.region].filter(Boolean).map(esc).join(" · ")}</div>
            <div class="spm-badges">
              ${s.age ? `<span class="spm-badge">${esc(s.age)}</span>` : ""}
              ${s.abv ? `<span class="spm-badge">${s.abv}% ABV</span>` : ""}
              ${s.volume ? `<span class="spm-badge">${esc(s.volume)}</span>` : ""}
              ${s.cask ? `<span class="spm-badge">🪵 ${esc(s.cask)}</span>` : ""}
              ${s.bottler ? `<span class="spm-badge">🏷️ ${esc(s.bottler)}</span>` : ""}
              ${s.cask_number ? `<span class="spm-badge">Fût #${esc(s.cask_number)}</span>` : ""}
              ${s.bottling_year ? `<span class="spm-badge">Emb. ${esc(s.bottling_year)}</span>` : ""}
              ${s.outturn ? `<span class="spm-badge">${esc(s.outturn)}</span>` : ""}
              ${s.cask_strength ? `<span class="spm-badge">🔥 Brut de fût</span>` : ""}
              ${s.natural_color ? `<span class="spm-badge">Non filtré</span>` : ""}
              ${(!this._guestMode && s.price) ? `<span class="spm-badge">Achat : ${esc(fmtEur(s.price))}</span>` : ""}
              ${!this._guestMode ? valBadge : ""}
              <span class="spm-badge">📍 ${esc(this._barNameOf(s))} · ${esc(this._shelfNameOf(s))}</span>
            </div>
          </div>
        </div>

        <div class="spm-banner ${bannerCls}">
          <b>${isOpen ? "🔓 Bouteille ouverte" : "🔒 Bouteille fermée"}</b> — ${esc(cons.reason)}
        </div>

        ${this._guestMode ? "" : (isOpen ? `
        <div class="spm-field">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span class="spm-label">Niveau restant (${fill}%)</span>
            <button type="button" class="spm-btn spm-btn--ghost" id="det-seal" style="padding:3px 8px;font-size:0.75rem">🔒 Marquer fermée</button>
          </div>
          <div class="spm-fillbar">
            ${FILL_LEVELS.map((fl) => `<button type="button" class="spm-fillbtn ${fill === fl.v ? "active" : ""}" data-set-fill="${fl.v}">${fl.label}</button>`).join("")}
          </div>
        </div>` : `
        <div style="margin-bottom:12px">
          <button type="button" class="spm-btn spm-btn--green" id="det-open" style="width:100%">🔓 Ouvrir cette bouteille (100% · aujourd'hui)</button>
        </div>`)}

        ${this._guestMode ? "" : `
        <div class="spm-field">
          <label class="spm-label">📍 Emplacement (déplacer vers)</label>
          <div style="display:grid;grid-template-columns:${bars.length > 1 ? "1fr 1fr" : "1fr"};gap:8px">
            ${bars.length > 1 ? `
            <select class="spm-select" id="det-move-bar">
              ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === curBar?.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
            </select>` : ""}
            <select class="spm-select" id="det-move-shelf">
              ${curShelves.map((sh) => `<option value="${esc(sh.id)}" ${sh.id === s.shelf_id ? "selected" : ""}>${esc(sh.name)}</option>`).join("")}
            </select>
          </div>
        </div>`}

        ${aromas ? `
        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:8px">Profil aromatique</div>
          ${AROMA_AXES.filter((a) => aromas[a] > 0).map((a) => `
            <div class="spm-aroma-row">
              <span class="spm-aroma-lbl">${a}</span>
              <div class="spm-aroma-track"><div class="spm-aroma-bar" style="width:${aromas[a]}%"></div></div>
              <span>${aromas[a]}</span>
            </div>`).join("")}
        </div>` : ""}

        ${infoRows.map(([lbl, txt]) => `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:3px">${lbl}</div>
            <div>${esc(txt)}</div>
          </div>`).join("")}
      </div>
      <div class="spm-footer">
        ${this._guestMode ? `<button class="spm-btn spm-btn--ghost" data-close>Fermer</button>` : `
        <button class="spm-btn spm-btn--gold" id="det-taste">🥃 Déguster / Noter</button>
        <button class="spm-btn" id="det-enrich">✨ Enrichir IA</button>
        <button class="spm-btn" id="det-edit">✏️ Modifier</button>
        <button class="spm-btn" id="det-dup">📋 Dupliquer</button>
        <button class="spm-btn" id="det-release">🤝 Vendre / Offrir</button>
        <button class="spm-btn spm-btn--danger" id="det-del">🗑️</button>`}
      </div>`;
  }

  _bindDetailModal(box, spirit) {
    box.querySelector("#det-open")?.addEventListener("click", async () => {
      if (await this._callService("set_bottle_status", { spirit_id: spirit.id, status: "opened", fill_level: 100 })) {
        const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id);
        if (refreshed) this._openModal("detail", { spirit: refreshed });
        this._showToast("success", "Bouteille marquée ouverte 🔓");
      }
    });
    box.querySelector("#det-seal")?.addEventListener("click", async () => {
      if (await this._callService("set_bottle_status", { spirit_id: spirit.id, status: "sealed", fill_level: 100 })) {
        const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id);
        if (refreshed) this._openModal("detail", { spirit: refreshed });
      }
    });
    box.querySelectorAll("[data-set-fill]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const lv = parseInt(btn.dataset.setFill, 10);
        if (await this._callService("set_bottle_status", { spirit_id: spirit.id, status: "opened", fill_level: lv })) {
          const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id);
          if (refreshed) this._openModal("detail", { spirit: refreshed });
        }
      })
    );
    const applyQuickMove = async (barId, shelfId) => {
      if (!shelfId) return;
      if (await this._callService("move_spirit", {
        spirit_id: spirit.id,
        bar_id: barId,
        shelf_id: shelfId,
        position: this._nextShelfPos(barId, shelfId),
      })) {
        const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id);
        if (refreshed) this._openModal("detail", { spirit: refreshed });
        this._showToast("success", `📦 Déplacée vers ${this._shelfNameOf({ ...spirit, bar_id: barId, shelf_id: shelfId })}`);
      }
    };
    box.querySelector("#det-move-bar")?.addEventListener("change", async (e) => {
      const newBarId = e.target.value;
      const bar = (this._data?.bars || []).find((b) => b.id === newBarId);
      const shSel = box.querySelector("#det-move-shelf");
      const firstShelfId = bar?.shelves?.[0]?.id || "";
      if (bar && shSel) {
        shSel.innerHTML = (bar.shelves || []).map((sh) => `<option value="${esc(sh.id)}">${esc(sh.name)}</option>`).join("");
      }
      if (firstShelfId) await applyQuickMove(newBarId, firstShelfId);
    });
    box.querySelector("#det-move-shelf")?.addEventListener("change", async (e) => {
      const barId = box.querySelector("#det-move-bar")?.value || spirit.bar_id || this._barId || "main";
      await applyQuickMove(barId, e.target.value);
    });
    box.querySelector("#det-taste")?.addEventListener("click", () => this._openModal("tasting", { spirit }));
    box.querySelector("#det-edit")?.addEventListener("click", () => this._openModal("add", { edit: spirit }));
    box.querySelector("#det-dup")?.addEventListener("click", () => this._openModal("add", { duplicate: spirit }));
    box.querySelector("#det-release")?.addEventListener("click", () => this._openModal("release", { spirit }));
    box.querySelector("#det-del")?.addEventListener("click", async () => {
      if (await this._callService("remove_spirit", { spirit_id: spirit.id, reason: "remove" })) {
        this._closeModal();
        this._showToast("success", "Bouteille retirée.");
      }
    });
    box.querySelector("#det-enrich")?.addEventListener("click", async () => {
      const b = box.querySelector("#det-enrich");
      if (b) { b.disabled = true; b.textContent = "⏳ Gemini..."; }
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/enrich_spirit`, spirit_id: spirit.id,
        });
        if (res?.error) { this._showToast("error", `IA indisponible (${res.error})`); if (b) { b.disabled = false; b.textContent = "✨ Enrichir IA"; } return; }
        await this._fetchData();
        const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id) || res.spirit;
        if (refreshed) this._openModal("detail", { spirit: refreshed });
        this._showToast("success", "Fiche & estimation enrichies ✨");
      } catch (err) {
        if (b) { b.disabled = false; b.textContent = "✨ Enrichir IA"; }
      }
    });
  }

  // ── Dégustation ────────────────────────────────────────────────────────────

  _tastingFormHTML(spirit) {
    const today = new Date().toISOString().slice(0, 10);
    return `
      <div class="spm-header">
        <span class="spm-title">🥃 Dégustation — ${esc(spirit.name)}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-field">
          <label class="spm-label">Ma note</label>
          <div class="spm-stars" id="t-stars">${[1,2,3,4,5].map((n) => `<span class="spm-star" data-star="${n}">☆</span>`).join("")}</div>
          <input type="hidden" id="t-rating" value="0">
        </div>
        <div class="spm-field">
          <label class="spm-label">Mode de service</label>
          <div class="spm-chips" id="t-modes">
            ${SERVE_MODES.map((m, i) => `<button type="button" class="spm-chip ${i === 0 ? "active" : ""}" data-smode="${esc(m)}">${esc(m)}</button>`).join("")}
          </div>
        </div>
        <div class="spm-grid">
          <div class="spm-field">
            <label class="spm-label">Date</label>
            <input class="spm-input" id="t-date" type="date" value="${today}">
          </div>
          <div class="spm-field">
            <label class="spm-label">Niveau après dégustation</label>
            <select class="spm-select" id="t-nextfill">
              <option value="keep">Inchangé (${spirit.status === "opened" ? `${spirit.fill_level}%` : "ouvrira à 100%"})</option>
              ${FILL_LEVELS.map((fl) => `<option value="${fl.v}">${fl.label}</option>`).join("")}
              <option value="finish">🏁 Bouteille terminée (retirer du bar)</option>
            </select>
          </div>
        </div>
        <div class="spm-field">
          <label class="spm-label">Commentaire de dégustation</label>
          <textarea class="spm-textarea" id="t-comment" placeholder="Arômes perçus, avec ou sans eau, accord..."></textarea>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" data-close>Annuler</button>
        <button class="spm-btn" id="t-later">⏳ Noter plus tard</button>
        <button class="spm-btn spm-btn--gold" id="t-submit">🥃 Valider</button>
      </div>`;
  }

  _bindStarPicker(box, starsId, hiddenId, initial = 0) {
    const stars = [...box.querySelectorAll(`#${starsId} .spm-star`)];
    const hidden = box.querySelector(`#${hiddenId}`);
    const paint = (v) => {
      if (hidden) hidden.value = String(v);
      stars.forEach((el) => {
        const n = parseInt(el.dataset.star, 10);
        el.textContent = n <= v ? "★" : "☆";
        el.classList.toggle("on", n <= v);
      });
    };
    stars.forEach((el) =>
      el.addEventListener("click", () => {
        const n = parseInt(el.dataset.star, 10);
        paint(n === parseInt(hidden?.value || "0", 10) ? 0 : n);
      })
    );
    paint(initial);
  }

  _bindTastingForm(box, spirit) {
    this._bindStarPicker(box, "t-stars", "t-rating", 0);
    let serveMode = SERVE_MODES[0];
    box.querySelectorAll("[data-smode]").forEach((b) =>
      b.addEventListener("click", () => {
        serveMode = b.dataset.smode;
        box.querySelectorAll("[data-smode]").forEach((x) => x.classList.toggle("active", x === b));
      })
    );
    const submit = async (pending) => {
      const nf = box.querySelector("#t-nextfill")?.value || "keep";
      const payload = {
        spirit_id: spirit.id,
        rating: parseFloat(box.querySelector("#t-rating")?.value || "0") || 0,
        serve_mode: serveMode,
        date: box.querySelector("#t-date")?.value || "",
        comment: (box.querySelector("#t-comment")?.value || "").trim(),
        pending_review: pending,
        finish_bottle: nf === "finish",
      };
      if (nf !== "keep" && nf !== "finish") payload.new_fill_level = parseInt(nf, 10);
      if (await this._callService("log_tasting", payload)) {
        this._closeModal();
        this._showToast("success", pending ? "À noter plus tard dans le journal ⏳" : "Dégustation enregistrée 🥃");
      }
    };
    box.querySelector("#t-later")?.addEventListener("click", () => submit(true));
    box.querySelector("#t-submit")?.addEventListener("click", () => submit(false));
  }

  _tastingEditHTML(entry) {
    return `
      <div class="spm-header">
        <span class="spm-title">✏️ ${esc(entry.name)}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-field">
          <label class="spm-label">Ma note</label>
          <div class="spm-stars" id="te-stars">${[1,2,3,4,5].map((n) => `<span class="spm-star" data-star="${n}">☆</span>`).join("")}</div>
          <input type="hidden" id="te-rating" value="${Math.round(parseFloat(entry.my_rating) || 0)}">
        </div>
        <div class="spm-grid">
          <div class="spm-field">
            <label class="spm-label">Service</label>
            <select class="spm-select" id="te-mode">
              ${SERVE_MODES.map((m) => `<option value="${esc(m)}" ${entry.serve_mode === m ? "selected" : ""}>${esc(m)}</option>`).join("")}
            </select>
          </div>
          <div class="spm-field">
            <label class="spm-label">Date</label>
            <input class="spm-input" id="te-date" type="date" value="${esc(entry.date || "")}">
          </div>
        </div>
        <div class="spm-field">
          <label class="spm-label">Commentaire</label>
          <textarea class="spm-textarea" id="te-comment">${esc(entry.my_comment || "")}</textarea>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" id="te-back">← Journal</button>
        <button class="spm-btn spm-btn--gold" id="te-save">💾 Enregistrer</button>
      </div>`;
  }

  _bindTastingEdit(box, entry) {
    this._bindStarPicker(box, "te-stars", "te-rating", Math.round(parseFloat(entry.my_rating) || 0));
    box.querySelector("#te-back")?.addEventListener("click", () => this._openModal("journal", {}));
    box.querySelector("#te-save")?.addEventListener("click", async () => {
      const ok = await this._callService("update_tasting", {
        tasting_id: entry.id,
        rating: parseFloat(box.querySelector("#te-rating")?.value || "0") || 0,
        serve_mode: box.querySelector("#te-mode")?.value || "Pur",
        date: box.querySelector("#te-date")?.value || "",
        comment: (box.querySelector("#te-comment")?.value || "").trim(),
        pending_review: false,
      });
      if (ok) {
        this._openModal("journal", {});
        this._showToast("success", "Dégustation mise à jour ✓");
      }
    });
  }

  // ── Vendre / Offrir ────────────────────────────────────────────────────────

  _releaseHTML(spirit) {
    const today = new Date().toISOString().slice(0, 10);
    return `
      <div class="spm-header">
        <span class="spm-title">🤝 Vendre / Offrir — ${esc(spirit.name)}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-grid">
          <div class="spm-field">
            <label class="spm-label">Motif</label>
            <select class="spm-select" id="rel-reason">
              <option value="gift">🎁 Offrir (cadeau)</option>
              <option value="sell">💰 Vendre</option>
            </select>
          </div>
          <div class="spm-field">
            <label class="spm-label">Date</label>
            <input class="spm-input" id="rel-date" type="date" value="${today}">
          </div>
          <div class="spm-field">
            <label class="spm-label">Destinataire / Acheteur</label>
            <input class="spm-input" id="rel-recipient" placeholder="Prénom...">
          </div>
          <div class="spm-field" id="rel-price-wrap" style="display:none">
            <label class="spm-label">Prix de vente (€)</label>
            <input class="spm-input" id="rel-price" type="number" step="0.5" value="${esc(spirit.estimated_value || spirit.price || "")}">
          </div>
          <div class="spm-field spm-field--full">
            <label class="spm-label">Commentaire</label>
            <input class="spm-input" id="rel-comment">
          </div>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" data-close>Annuler</button>
        <button class="spm-btn spm-btn--gold" id="rel-submit">Valider la sortie</button>
      </div>`;
  }

  _bindReleaseModal(box, spirit) {
    box.querySelector("#rel-reason")?.addEventListener("change", (e) => {
      box.querySelector("#rel-price-wrap").style.display = e.target.value === "sell" ? "flex" : "none";
    });
    box.querySelector("#rel-submit")?.addEventListener("click", async () => {
      const reason = box.querySelector("#rel-reason")?.value || "gift";
      const payload = {
        spirit_id: spirit.id,
        reason,
        date: box.querySelector("#rel-date")?.value || "",
        recipient: (box.querySelector("#rel-recipient")?.value || "").trim(),
        comment: (box.querySelector("#rel-comment")?.value || "").trim(),
      };
      if (reason === "sell") payload.sale_price = parseFloat(box.querySelector("#rel-price")?.value || "0") || 0;
      if (await this._callService("remove_spirit", payload)) {
        this._closeModal();
        this._showToast("success", reason === "sell" ? "Vente enregistrée 💰" : "Cadeau enregistré 🎁");
      }
    });
  }

  // ── Barman IA ──────────────────────────────────────────────────────────────

  _barmanIsAllBars() {
    return (this._data?.bars || []).length > 1 && (this._barmanScope || "all") === "all";
  }

  _barmanPool() {
    return this._barmanIsAllBars() ? (this._data?.all_spirits || []) : (this._data?.spirits || []);
  }

  _barmanBarParam() {
    return this._barmanIsAllBars() ? "*" : (this._barId || "main");
  }

  _barmanHTML() {
    const tab = this._barmanTab || "recommend";
    const bars = this._data?.bars || [];
    const hasMulti = bars.length > 1;
    const scope = this._barmanScope || "all";
    const pool = this._barmanPool();

    const groups = { urgent: [], soon: [], ok: [], sealed: [] };
    for (const s of pool) groups[computeConservation(s).state].push(s);

    const renderGroup = (title, items) => items.length ? `
      <div class="spm-label" style="margin:10px 0 6px">${title} (${items.length})</div>
      ${items.map((s) => {
        const c = computeConservation(s);
        return `
          <div class="spm-jrow spm-jrow--click" data-bopen="${esc(s.id)}">
            <div>
              <b>${esc(s.name)}</b> ${s.status === "opened" ? `<span class="spm-badge">${s.fill_level}%</span>` : ""}
              <div class="spm-muted">${esc(c.reason)}</div>
            </div>
            <span class="spm-badge">${esc(this._barNameOf(s))}</span>
          </div>`;
      }).join("")}` : "";

    return `
      <div class="spm-header">
        <span class="spm-title">🍸 Barman IA & Conseils</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        ${hasMulti ? `
        <div class="spm-scope" id="bm-scope">
          <button type="button" class="spm-scope-btn ${scope === "all" ? "active" : ""}" data-bmscope="all">🏛️ Tous les bars</button>
          <button type="button" class="spm-scope-btn ${scope === "bar" ? "active" : ""}" data-bmscope="bar">📍 ${esc(this._data?.bar?.name || "Ce bar")}</button>
        </div>` : ""}

        <div class="spm-tabs">
          <button type="button" class="spm-tab ${tab === "recommend" ? "active" : ""}" data-bmtab="recommend">🥃 Que boire ?</button>
          <button type="button" class="spm-tab ${tab === "cocktails" ? "active" : ""}" data-bmtab="cocktails">🍹 Cocktails</button>
          <button type="button" class="spm-tab ${tab === "finish" ? "active" : ""}" data-bmtab="finish">⏰ À finir (${groups.urgent.length + groups.soon.length})</button>
          <button type="button" class="spm-tab ${tab === "shop" ? "active" : ""}" data-bmtab="shop">🛒 Caviste</button>
          <button type="button" class="spm-tab ${tab === "audit" ? "active" : ""}" data-bmtab="audit">🎯 Audit</button>
        </div>

        <div id="bm-pane-recommend" style="display:${tab === "recommend" ? "block" : "none"}">
          <div class="spm-card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <span style="font-size:0.82rem;font-weight:600">🎲 Pour Picker</span>
            <select class="spm-select" id="bm-pick-filter" style="flex:1;min-width:130px;padding:5px 8px;font-size:0.78rem">
              <option value="opened">Ouvertes</option>
              <option value="urgent">À finir / À surveiller</option>
              <option value="all">Toutes</option>
            </select>
            <button type="button" class="spm-btn spm-btn--gold" id="bm-pick-go" style="padding:6px 10px;font-size:0.78rem">Choisis pour moi</button>
          </div>
          <div id="bm-pick-out"></div>
          <div class="spm-chips" id="bm-moods">
            ${BARMAN_MOODS.map((m) => `<button type="button" class="spm-chip" data-mood="${esc(m)}">${esc(m)}</button>`).join("")}
          </div>
          <div class="spm-field">
            <input class="spm-input" id="bm-notes" placeholder="Précision libre (ex. envie de rhum épicé, dessert aux pommes...)">
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin-bottom:10px;cursor:pointer">
            <input type="checkbox" id="bm-opened-only"> Privilégier uniquement les bouteilles déjà ouvertes
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <button type="button" class="spm-btn spm-btn--gold" id="bm-go" style="flex:1">✨ Demander au Barman</button>
            <button type="button" class="spm-btn" id="bm-flight-go" style="flex:1">🥃 Flight (3 verres)</button>
          </div>
          <div id="bm-rec-out"></div>
        </div>

        <div id="bm-pane-cocktails" style="display:${tab === "cocktails" ? "block" : "none"}">
          <details class="spm-card" style="padding:8px 10px">
            <summary style="cursor:pointer;font-size:0.8rem;font-weight:600;color:#d49b4b">🍋 Mon garde-manger (${(this._data?.pantry || []).length} sélectionné(s))</summary>
            <div class="spm-chips" style="margin-top:8px;margin-bottom:2px">
              ${PANTRY_ITEMS.map(([k, lbl]) => {
                const on = (this._data?.pantry || []).includes(k);
                return `<button type="button" class="spm-chip ${on ? "active" : ""}" data-pantry="${esc(k)}">${esc(lbl)}</button>`;
              }).join("")}
            </div>
          </details>
          <div class="spm-field">
            <input class="spm-input" id="bm-ck-pref" placeholder="Style souhaité (ex. frais et citronné, Old Fashioned, tiki...)">
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin-bottom:10px;cursor:pointer">
            <input type="checkbox" id="bm-ck-opened"> Utiliser uniquement des bouteilles déjà ouvertes
          </label>
          <button type="button" class="spm-btn spm-btn--gold" id="bm-ck-go" style="width:100%;margin-bottom:10px">🍹 Proposer des cocktails</button>
          <div id="bm-ck-out"></div>
          <div id="bm-fav-cocktails">${this._favCocktailsHTML()}</div>
        </div>

        <div id="bm-pane-finish" style="display:${tab === "finish" ? "block" : "none"}">
          ${renderGroup("🔴 À finir rapidement", groups.urgent)}
          ${renderGroup("🟠 À surveiller", groups.soon)}
          ${renderGroup("🟢 Ouvertes — bonne tenue", groups.ok)}
          ${renderGroup("🔒 Fermées", groups.sealed)}
          ${!pool.length ? `<div class="spm-muted">Aucune bouteille dans ce périmètre.</div>` : ""}
        </div>

        <div id="bm-pane-shop" style="display:${tab === "shop" ? "block" : "none"}">
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">🛒 Mode Caviste — vérifier avant d'acheter</div>
            <div class="spm-grid">
              <div class="spm-field">
                <input class="spm-input" id="bm-shop-q" placeholder="Nom de la bouteille (ou photo ci-dessous)">
              </div>
              <div class="spm-field">
                <input class="spm-input" id="bm-shop-price" type="number" step="0.5" placeholder="Prix en rayon (€)">
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <label class="spm-upload spm-upload--compact" for="bm-shop-photo">
                <input type="file" id="bm-shop-photo" accept="image/*">
                <span class="spm-upload-ico">📷</span>
                <span class="spm-upload-title">Appuyer pour photo / fichier</span>
              </label>
              <button type="button" class="spm-btn spm-btn--gold" id="bm-shop-go">🔍 Vérifier</button>
            </div>
          </div>
          <div id="bm-shop-out"></div>
          <div class="spm-card" style="margin-top:10px">
            <div class="spm-label" style="margin-bottom:6px">⭐ Ma Wishlist (${(this._data?.wishlist || []).length})</div>
            <div style="display:flex;gap:6px;margin-bottom:8px">
              <input class="spm-input" id="wl-name" placeholder="Ajouter une bouteille à surveiller...">
              <input class="spm-input" id="wl-price" type="number" step="1" placeholder="Prix €" style="width:90px">
              <button type="button" class="spm-btn spm-btn--gold" id="wl-add">+</button>
            </div>
            ${(this._data?.wishlist || []).length ? (this._data.wishlist || []).map((w) => `
              <div class="spm-jrow">
                <div>
                  <b>${esc(w.name)}</b> ${w.target_price > 0 ? `<span class="spm-badge">Cible : ${esc(fmtEur(w.target_price))}</span>` : ""}
                  <div class="spm-muted">${[w.substyle, w.region, w.age, w.abv ? `${w.abv}%` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                </div>
                <div style="display:flex;gap:4px">
                  <button type="button" class="spm-btn spm-btn--green" data-wladd="${esc(w.id)}" style="padding:4px 8px;font-size:0.74rem">+ Bar</button>
                  <button type="button" class="spm-btn spm-btn--ghost" data-wldel="${esc(w.id)}" style="padding:4px 8px;font-size:0.74rem">✕</button>
                </div>
              </div>`).join("") : `<div class="spm-muted">Aucun souhait enregistré.</div>`}
          </div>
        </div>

        <div id="bm-pane-audit" style="display:${tab === "audit" ? "block" : "none"}">
          <div class="spm-field">
            <label class="spm-label">Budget indicatif par nouvelle bouteille (€)</label>
            <input class="spm-input" id="bm-budget" type="number" value="70" min="15" max="1000">
          </div>
          <button type="button" class="spm-btn spm-btn--gold" id="bm-audit-go" style="width:100%;margin-bottom:10px">🎯 Analyser ma collection</button>
          <div id="bm-audit-out"></div>
        </div>
      </div>`;
  }

  _renderCocktailCard(c, opts = {}) {
    const missing = Array.isArray(c?.missing_ingredients)
      ? c.missing_ingredients.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const ready = !missing.length && c?.ready_now !== false;
    const badge = ready
      ? `<span class="spm-conf spm-conf--high" title="Tous les ingrédients sont dans votre bar et garde-manger">✅ Prêt à faire</span>`
      : (missing.length ? `<span class="spm-conf spm-conf--medium">🛒 Manque ${missing.length}</span>` : "");
    const copyTxt = missing.map((m) => `- ${m}`).join("\n");
    return `
      <div class="spm-card" ${missing.length ? 'style="border-color:rgba(229,154,60,0.42)"' : ""}>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <div>
            <b>🍸 ${esc(c.name)}</b> ${badge}
            ${c.glass ? `<span class="spm-badge">${esc(c.glass)}</span>` : ""}
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            ${missing.length ? `<button type="button" class="spm-btn" data-ckcopy="${esc(copyTxt)}" style="padding:3px 8px;font-size:0.74rem">📋 Copier manquants</button>` : ""}
            ${opts.mode === "ai" ? `<button type="button" class="spm-btn" data-ckfav="${opts.idx}" style="padding:3px 8px;font-size:0.74rem">${opts.isFav ? "★ Favori" : "☆ Favori"}</button>` : ""}
            ${opts.mode === "fav" ? `<button type="button" class="spm-btn spm-btn--ghost" data-favdel="${esc(c.id)}" style="padding:3px 8px;font-size:0.74rem">✕</button>` : ""}
          </div>
        </div>
        ${missing.length ? `
          <div class="spm-banner spm-banner--soon" style="margin:6px 0;padding:7px 9px">
            <b>⚠️ Il vous manque :</b>
            ${missing.map((m) => `<span class="spm-badge" style="border-color:#e59a3c;color:#ffd9a3;margin-left:4px">${esc(m)}</span>`).join("")}
          </div>` : ""}
        <div class="spm-muted" style="margin-top:4px">🥃 Bar : ${esc(c.bar_ingredients)}</div>
        ${c.extra_ingredients ? `<div class="spm-muted">🍋 Compléments : ${esc(c.extra_ingredients)}</div>` : ""}
        <div style="margin-top:4px">${esc(c.recipe)}</div>
        ${c.garnish ? `<div class="spm-muted" style="margin-top:3px">✨ Décor : ${esc(c.garnish)}</div>` : ""}
      </div>`;
  }

  _favCocktailsHTML() {
    const favs = this._data?.favorite_cocktails || [];
    return `
      <div style="margin-top:12px">
        <div class="spm-label" style="margin-bottom:6px">⭐ Mes recettes favorites (${favs.length})</div>
        ${favs.length
          ? favs.map((f) => this._renderCocktailCard(f, { mode: "fav" })).join("")
          : `<div class="spm-muted">Aucune recette favorite — enregistrez-en depuis les propositions ci-dessus.</div>`}
      </div>`;
  }

  _bindBarmanModal(box) {
    box.querySelectorAll("[data-bmscope]").forEach((b) =>
      b.addEventListener("click", () => {
        this._barmanScope = b.dataset.bmscope;
        this._openModal("barman", {});
      })
    );
    box.querySelectorAll("[data-bmtab]").forEach((b) =>
      b.addEventListener("click", () => {
        this._barmanTab = b.dataset.bmtab;
        box.querySelectorAll("[data-bmtab]").forEach((x) => x.classList.toggle("active", x === b));
        ["recommend", "cocktails", "finish", "shop", "audit"].forEach((p) => {
          const el = box.querySelector(`#bm-pane-${p}`);
          if (el) el.style.display = p === this._barmanTab ? "block" : "none";
        });
      })
    );
    box.querySelectorAll("[data-bopen]").forEach((el) =>
      el.addEventListener("click", () => {
        const sp = (this._data?.all_spirits || []).find((x) => x.id === el.dataset.bopen);
        if (sp) this._openModal("detail", { spirit: sp });
      })
    );

    box.querySelector("#bm-pick-go")?.addEventListener("click", () => {
      const mode = box.querySelector("#bm-pick-filter")?.value || "opened";
      const out = box.querySelector("#bm-pick-out");
      if (!out) return;
      let pool = this._barmanPool();
      if (mode === "opened") pool = pool.filter((s) => s.status === "opened");
      else if (mode === "urgent") pool = pool.filter((s) => ["urgent", "soon"].includes(computeConservation(s).state));
      if (!pool.length) {
        out.innerHTML = `<div class="spm-muted" style="margin-bottom:8px">Aucune bouteille dans ce filtre.</div>`;
        return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      out.innerHTML = `
        <div class="spm-jrow spm-jrow--click" data-pick-open="${esc(pick.id)}" style="border-color:#d49b4b">
          <div>
            <b>🎲 ${esc(pick.name)}</b> ${pick.status === "opened" ? `<span class="spm-badge">${pick.fill_level}%</span>` : `<span class="spm-badge">🔒</span>`}
            <div class="spm-muted">${[pick.substyle, pick.age, pick.abv ? `${pick.abv}%` : "", this._barNameOf(pick)].filter(Boolean).map(esc).join(" · ")}</div>
            ${pick.serving_advice ? `<div class="spm-muted">🥃 ${esc(pick.serving_advice)}</div>` : ""}
          </div>
          <span class="spm-badge">Ouvrir →</span>
        </div>`;
      out.querySelector("[data-pick-open]")?.addEventListener("click", () => this._openModal("detail", { spirit: pick }));
    });

    let mood = "";
    box.querySelectorAll("[data-mood]").forEach((b) =>
      b.addEventListener("click", () => {
        mood = mood === b.dataset.mood ? "" : b.dataset.mood;
        box.querySelectorAll("[data-mood]").forEach((x) => x.classList.toggle("active", x.dataset.mood === mood));
      })
    );

    box.querySelector("#bm-go")?.addEventListener("click", async () => {
      const out = box.querySelector("#bm-rec-out");
      const notes = (box.querySelector("#bm-notes")?.value || "").trim();
      const onlyOpened = !!box.querySelector("#bm-opened-only")?.checked;
      const pool = this._barmanPool();
      if (!pool.length) { out.innerHTML = `<div class="spm-muted">Aucune bouteille disponible.</div>`; return; }
      out.innerHTML = `<div class="spm-muted">⏳ Le Barman IA sélectionne les meilleures bouteilles...</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/recommend`, mood, notes, only_opened: onlyOpened, bar_id: this._barmanBarParam(),
        });
        if (res?.error) {
          // Repli local sans clé Gemini : priorise ouvertes + urgentes
          const local = pool
            .filter((s) => !onlyOpened || s.status === "opened")
            .sort((a, b) => {
              const rank = { urgent: 0, soon: 1, ok: 2, sealed: 3 };
              return rank[computeConservation(a).state] - rank[computeConservation(b).state];
            })
            .slice(0, 5);
          out.innerHTML = `<div class="spm-card">ℹ️ Recommandation locale (IA : ${esc(res.error)}) — priorité aux bouteilles ouvertes / à finir.</div>` +
            local.map((s) => `
              <div class="spm-jrow spm-jrow--click" data-rec-open="${esc(s.id)}">
                <div><b>${esc(s.name)}</b><div class="spm-muted">${esc(computeConservation(s).reason)}</div></div>
                <span class="spm-badge">${esc(this._barNameOf(s))}</span>
              </div>`).join("");
        } else {
          const r = res.result || {};
          const items = (r.results || []).map((x) => ({ rec: x, sp: pool.find((s) => s.id === x.id) })).filter((x) => x.sp);
          out.innerHTML = (r.summary ? `<div class="spm-card">🍸 ${esc(r.summary)}</div>` : "") +
            (items.length ? items.map(({ rec, sp }) => `
              <div class="spm-jrow spm-jrow--click" data-rec-open="${esc(sp.id)}">
                <div>
                  <b>${esc(sp.name)}</b> ${sp.status === "opened" ? `<span class="spm-badge">${sp.fill_level}%</span>` : `<span class="spm-badge">🔒</span>`}
                  ${rec.reason ? `<div class="spm-muted" style="margin-top:3px">${esc(rec.reason)}</div>` : ""}
                  ${rec.serving ? `<div class="spm-muted">🥃 ${esc(rec.serving)}</div>` : ""}
                  ${rec.pairing ? `<div class="spm-muted">🍫 ${esc(rec.pairing)}</div>` : ""}
                </div>
                <span class="spm-badge">${esc(this._barNameOf(sp))}</span>
              </div>`).join("") : `<div class="spm-muted">Aucune proposition trouvée.</div>`);
        }
        out.querySelectorAll("[data-rec-open]").forEach((row) =>
          row.addEventListener("click", () => {
            const sp = pool.find((s) => s.id === row.dataset.recOpen);
            if (sp) this._openModal("detail", { spirit: sp });
          })
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">❌ Erreur réseau.</div>`;
      }
    });

    box.querySelector("#bm-flight-go")?.addEventListener("click", async () => {
      const out = box.querySelector("#bm-rec-out");
      const theme = (box.querySelector("#bm-notes")?.value || mood || "").trim();
      const onlyOpened = !!box.querySelector("#bm-opened-only")?.checked;
      const pool = this._barmanPool();
      if (pool.length < 2) { out.innerHTML = `<div class="spm-muted">Il faut au moins 2 bouteilles pour un flight.</div>`; return; }
      out.innerHTML = `<div class="spm-muted">⏳ Création du flight comparatif (3 verres)...</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/flight`, theme, only_opened: onlyOpened, bar_id: this._barmanBarParam(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">❌ IA indisponible (${esc(res.error)}).</div>`; return; }
        const fl = res.result || {};
        const steps = (fl.steps || []).map((st) => ({ st, sp: pool.find((s) => s.id === st.id) })).filter((x) => x.sp);
        out.innerHTML = `
          <div class="spm-card"><b>🥃 ${esc(fl.title || "Flight comparatif")}</b><div class="spm-muted" style="margin-top:3px">${esc(fl.intro || "")}</div></div>
          ${steps.map(({ st, sp }) => `
            <div class="spm-jrow spm-jrow--click" data-rec-open="${esc(sp.id)}">
              <div>
                <b>Verre ${st.order} · ${esc(sp.name)}</b> ${sp.abv ? `<span class="spm-badge">${sp.abv}%</span>` : ""}
                <div class="spm-muted">${esc(st.why || "")}</div>
                ${st.focus ? `<div class="spm-muted">👃 À comparer : ${esc(st.focus)}</div>` : ""}
              </div>
              <span class="spm-badge">${esc(this._barNameOf(sp))}</span>
            </div>`).join("")}`;
        out.querySelectorAll("[data-rec-open]").forEach((row) =>
          row.addEventListener("click", () => {
            const sp = pool.find((s) => s.id === row.dataset.recOpen);
            if (sp) this._openModal("detail", { spirit: sp });
          })
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">❌ Erreur réseau.</div>`;
      }
    });

    box.querySelectorAll("[data-pantry]").forEach((b) =>
      b.addEventListener("click", async () => {
        const key = b.dataset.pantry;
        const cur = new Set(this._data?.pantry || []);
        if (cur.has(key)) cur.delete(key);
        else cur.add(key);
        const items = [...cur];
        if (this._data) this._data.pantry = items;
        b.classList.toggle("active", cur.has(key));
        await this._hass.callService(DOMAIN, "set_pantry", { items });
      })
    );

    const bindFavCocktails = () => {
      const favBox = box.querySelector("#bm-fav-cocktails");
      if (!favBox) return;
      favBox.querySelectorAll("[data-ckcopy]").forEach((btn) =>
        btn.addEventListener("click", () => this._copyText(btn.dataset.ckcopy, "Ingrédients manquants copiés 📋"))
      );
      favBox.querySelectorAll("[data-favdel]").forEach((btn) =>
        btn.addEventListener("click", async () => {
          if (await this._callService("remove_favorite_cocktail", { cocktail_id: btn.dataset.favdel })) {
            favBox.innerHTML = this._favCocktailsHTML();
            bindFavCocktails();
            this._showToast("success", "Recette retirée des favoris.");
          }
        })
      );
    };
    bindFavCocktails();

    box.querySelector("#bm-ck-go")?.addEventListener("click", async () => {
      const out = box.querySelector("#bm-ck-out");
      const pref = (box.querySelector("#bm-ck-pref")?.value || "").trim();
      const onlyOpened = !!box.querySelector("#bm-ck-opened")?.checked;
      out.innerHTML = `<div class="spm-muted">⏳ Création de recettes sur mesure...</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/cocktail_ideas`, preference: pref, only_opened: onlyOpened, bar_id: this._barmanBarParam(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">❌ IA indisponible (${esc(res.error)}).</div>`; return; }
        const list = res.result?.cocktails || [];
        const nextBuy = res.result?.next_buy || [];
        const favMap = new Map(
          (this._data?.favorite_cocktails || []).map((f) => [String(f.name || "").trim().toLowerCase(), f.id])
        );
        const missingSet = new Map();
        for (const c of list) {
          for (const m of (c.missing_ingredients || [])) {
            const k = String(m || "").trim().toLowerCase();
            if (k && !missingSet.has(k)) missingSet.set(k, String(m).trim());
          }
        }
        const allMissing = [...missingSet.values()];
        const missingExportText = allMissing.map((m) => `- ${m}`).join("\n");

        out.innerHTML =
          (allMissing.length ? `
            <div class="spm-scan-toolbar">
              <span class="spm-muted">🛒 <b>${allMissing.length}</b> ingrédient(s) manquant(s) au total</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="spm-chip" id="bm-ck-copy-all">📋 Copier tous les manquants</button>
                <button type="button" class="spm-chip" id="bm-ck-export-txt">📥 Exporter (.txt)</button>
              </div>
            </div>` : "") +
          (list.length ? list.map((c, idx) =>
            this._renderCocktailCard(c, {
              mode: "ai",
              idx,
              isFav: favMap.has(String(c.name || "").trim().toLowerCase()),
            })
          ).join("") : `<div class="spm-muted">Aucun cocktail trouvé.</div>`) +
          (nextBuy.length ? `
            <div class="spm-card" style="border-color:rgba(212,155,75,0.45)">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                <span class="spm-label">🎯 Prochain achat utile (débloque le plus de cocktails)</span>
                <button type="button" class="spm-btn" id="bm-ck-copy-next" style="padding:3px 8px;font-size:0.74rem">📋 Copier</button>
              </div>
              ${nextBuy.map((nb) => `<div style="margin-top:4px;font-size:0.8rem"><b>${esc(nb.ingredient)}</b> — <span class="spm-muted">débloque ${esc(nb.unlocks)}</span>${nb.why ? `<div class="spm-muted">${esc(nb.why)}</div>` : ""}</div>`).join("")}
            </div>` : "");

        out.querySelectorAll("[data-ckcopy]").forEach((btn) =>
          btn.addEventListener("click", () => this._copyText(btn.dataset.ckcopy, "Ingrédients manquants copiés 📋"))
        );
        out.querySelector("#bm-ck-copy-all")?.addEventListener("click", () =>
          this._copyText(missingExportText, `${allMissing.length} ingrédient(s) copié(s) 📋`)
        );
        out.querySelector("#bm-ck-export-txt")?.addEventListener("click", () => {
          const content = "Liste de courses cocktails (Spiritueux)\n\n" + missingExportText + "\n";
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
          a.download = `courses-cocktails-${new Date().toISOString().slice(0, 10)}.txt`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        });
        out.querySelector("#bm-ck-copy-next")?.addEventListener("click", () =>
          this._copyText(nextBuy.map((n) => `- ${n.ingredient} (${n.unlocks})`).join("\n"), "Suggestions copiées 📋")
        );
        out.querySelectorAll("[data-ckfav]").forEach((btn) =>
          btn.addEventListener("click", async () => {
            const c = list[parseInt(btn.dataset.ckfav, 10)];
            if (!c) return;
            const key = String(c.name || "").trim().toLowerCase();
            const existing = (this._data?.favorite_cocktails || []).find(
              (f) => String(f.name || "").trim().toLowerCase() === key
            );
            if (existing) {
              if (await this._callService("remove_favorite_cocktail", { cocktail_id: existing.id })) {
                btn.textContent = "☆ Favori";
                this._showToast("success", "Retiré des favoris.");
              }
            } else {
              if (await this._callService("add_favorite_cocktail", c)) {
                btn.textContent = "★ Favori";
                this._showToast("success", "Cocktail ajouté aux favoris ⭐");
              }
            }
            const favBox = box.querySelector("#bm-fav-cocktails");
            if (favBox) {
              favBox.innerHTML = this._favCocktailsHTML();
              bindFavCocktails();
            }
          })
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">❌ Erreur réseau.</div>`;
      }
    });

    const runShopCheck = async (b64 = "") => {
      const out = box.querySelector("#bm-shop-out");
      const query = (box.querySelector("#bm-shop-q")?.value || "").trim();
      const shop_price = parseFloat(box.querySelector("#bm-shop-price")?.value || "0") || 0;
      if (!b64 && !query) {
        out.innerHTML = `<div class="spm-muted">Saisissez un nom ou choisissez une photo.</div>`;
        return;
      }
      out.innerHTML = `<div class="spm-muted">⏳ Vérification prix &amp; doublons en cours...</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/shop_check`, image_base64: b64, query, shop_price, bar_id: this._barmanBarParam(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">❌ IA indisponible (${esc(res.error)}).</div>`; return; }
        const r = res.result || {};
        this._shopLast = r;
        const b = r.bottle || {};
        const verdictMap = {
          deal: { cls: "high", txt: "🟢 Bonne affaire" },
          fair: { cls: "medium", txt: "🟠 Prix correct" },
          overpriced: { cls: "low", txt: "🔴 Trop cher" },
          unknown: { cls: "medium", txt: "ℹ️ Prix à confirmer" },
        };
        const dupMap = {
          owned: { cls: "low", txt: "🔴 Déjà dans votre bar !" },
          similar: { cls: "medium", txt: "🟠 Profil proche de vos bouteilles" },
          new_style: { cls: "high", txt: "🟢 Nouveau style pour le bar" },
        };
        const pv = verdictMap[r.price_verdict] || verdictMap.unknown;
        const dv = dupMap[r.duplicate_status] || dupMap.new_style;
        const sims = (r.similar_ids || []).map((id) => (this._data?.all_spirits || []).find((s) => s.id === id)).filter(Boolean);
        out.innerHTML = `
          <div class="spm-card" style="border-color:rgba(212,155,75,0.5)">
            <b>${esc(b.name)}</b>
            <div class="spm-muted">${[b.substyle, b.region, b.age, b.abv ? `${b.abv}%` : ""].filter(Boolean).map(esc).join(" · ")}</div>
            <div class="spm-badges" style="margin:8px 0">
              <span class="spm-conf spm-conf--${pv.cls}">${pv.txt}</span>
              ${(r.fair_price_min || r.fair_price_max) ? `<span class="spm-badge">Juste prix : ${r.fair_price_min || "?"}–${r.fair_price_max || "?"} €</span>` : ""}
              <span class="spm-conf spm-conf--${dv.cls}">${dv.txt}</span>
            </div>
            ${r.advice ? `<div style="margin:6px 0">${esc(r.advice)}</div>` : ""}
            ${sims.length ? `<div class="spm-muted">Proche de : ${sims.map((s) => `<b>${esc(s.name)}</b>`).join(", ")}</div>` : ""}
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <button type="button" class="spm-btn" id="bm-shop-wl">⭐ + Wishlist</button>
              <button type="button" class="spm-btn spm-btn--gold" id="bm-shop-add">+ Ajouter au bar</button>
            </div>
          </div>`;
        out.querySelector("#bm-shop-wl")?.addEventListener("click", async () => {
          await this._callService("add_wishlist", {
            ...b,
            target_price: shop_price || r.fair_price_max || b.price || 0,
          });
          this._openModal("barman", {});
          this._showToast("success", "Ajoutée à la wishlist ⭐");
        });
        out.querySelector("#bm-shop-add")?.addEventListener("click", () => {
          this._addTab = "form";
          this._openModal("add", { draft: { ...b, price: shop_price || b.price || 0 } });
        });
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">❌ Erreur réseau.</div>`;
      }
    };
    box.querySelector("#bm-shop-go")?.addEventListener("click", () => runShopCheck(""));
    box.querySelector("#bm-shop-photo")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const b64 = await this._resizeImageBase64(file, 1280, 0.82);
        await runShopCheck(b64);
      } finally {
        e.target.value = "";
      }
    });

    box.querySelector("#wl-add")?.addEventListener("click", async () => {
      const name = (box.querySelector("#wl-name")?.value || "").trim();
      const target_price = parseFloat(box.querySelector("#wl-price")?.value || "0") || 0;
      if (!name) return;
      if (await this._callService("add_wishlist", { name, target_price })) this._openModal("barman", {});
    });
    box.querySelectorAll("[data-wladd]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("wishlist_to_bar", { wishlist_id: b.dataset.wladd, bar_id: this._barId })) {
          this._openModal("barman", {});
          this._showToast("success", "Transférée au bar 🥃");
        }
      })
    );
    box.querySelectorAll("[data-wldel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("remove_wishlist", { wishlist_id: b.dataset.wldel })) this._openModal("barman", {});
      })
    );

    box.querySelector("#bm-audit-go")?.addEventListener("click", async () => {
      const out = box.querySelector("#bm-audit-out");
      const budget = parseFloat(box.querySelector("#bm-budget")?.value || "70") || 70;
      out.innerHTML = `<div class="spm-muted">⏳ Audit du bar en cours...</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/audit_bar`, budget, bar_id: this._barmanBarParam(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">❌ IA indisponible (${esc(res.error)}).</div>`; return; }
        const r = res.result || {};
        const suggs = r.suggestions || [];
        out.innerHTML = `
          ${r.strengths?.length ? `<div class="spm-card"><b>✅ Points forts</b><ul>${r.strengths.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
          ${r.gaps?.length ? `<div class="spm-card"><b>🔍 Styles à compléter</b><ul>${r.gaps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
          ${suggs.map((s, idx) => `
            <div class="spm-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span><b>🛒 ${esc(s.name)}</b> ${s.est_price ? `<span class="spm-badge">~${s.est_price} €</span>` : ""}</span>
                <button type="button" class="spm-btn" data-audwl="${idx}" style="padding:3px 8px;font-size:0.74rem">⭐ + Wishlist</button>
              </div>
              <div class="spm-muted">${esc(s.style || s.category || "")}</div>
              <div style="margin-top:4px">${esc(s.why || "")}</div>
            </div>`).join("")}`;
        out.querySelectorAll("[data-audwl]").forEach((btn) =>
          btn.addEventListener("click", async () => {
            const it = suggs[parseInt(btn.dataset.audwl, 10)];
            if (!it) return;
            await this._callService("add_wishlist", {
              name: it.name,
              category: it.category || "whisky",
              substyle: it.style || "",
              target_price: it.est_price || 0,
              notes: it.why || "",
            });
            btn.disabled = true;
            btn.textContent = "✓ Wishlist";
          })
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">❌ Erreur réseau.</div>`;
      }
    });
  }

  // ── Journal, Infinity & Statistiques Palais ────────────────────────────────

  _journalHTML() {
    const tab = ["tasting", "exits", "infinity", "stats"].includes(this._journalTab) ? this._journalTab : "tasting";
    const tastings = (this._data?.tasting_log || []).slice().reverse();
    const exits = (this._data?.exit_log || []).slice().reverse();
    const pending = tastings.filter((t) => t.pending_review === true);
    if (!pending.length) this._journalPendingOnly = false;
    const shown = this._journalPendingOnly ? pending : tastings;
    const rated = tastings.filter((t) => (t.my_rating || 0) > 0);
    const avg = rated.length ? (rated.reduce((s, t) => s + t.my_rating, 0) / rated.length).toFixed(1) : "—";
    const finishedCount = tastings.filter((t) => t.finished_bottle).length;

    const soldCount = exits.filter((e) => e.reason === "sell").length;
    const giftCount = exits.filter((e) => e.reason === "gift").length;
    const cashIn = exits.filter((e) => e.reason === "sell").reduce((s, e) => s + (parseFloat(e.sale_price) || 0), 0);

    const infinities = this._data?.infinity_bottles || [];
    const allSpirits = this._data?.all_spirits || [];
    const calcInf = (b) => {
      const target = Math.max(100, parseInt(b.target_volume_ml || 700, 10));
      let total = 0; let wAbv = 0; const byNm = {};
      for (const p of (b.pours || [])) {
        const ml = Math.max(0, parseInt(p.volume_ml || 0, 10));
        if (!ml) continue;
        const abv = parseFloat(p.abv || 0) || 0;
        const nm = p.spirit_name || "Inconnu";
        total += ml; wAbv += ml * abv;
        byNm[nm] = (byNm[nm] || 0) + ml;
      }
      const comp = Object.entries(byNm).sort((a, b2) => b2[1] - a[1]).map(([nm, ml]) => ({
        name: nm, ml, pct: total ? Math.round((1000 * ml) / total) / 10 : 0,
      }));
      return { total, target, pct: Math.min(100, Math.round((100 * total) / target)), avgAbv: total ? (Math.round((10 * wAbv) / total) / 10) : 0, comp };
    };

    const byCat = {}; const byCountry = {}; const byRegion = {};
    const aromaAcc = {}; const abvs = []; const vals = [];
    const byId = new Map(allSpirits.map((s) => [s.id, s]));
    for (const s of allSpirits) {
      const cl = (CATEGORIES[s.category] || CATEGORIES.other).label;
      byCat[cl] = (byCat[cl] || 0) + 1;
      if (s.country) byCountry[s.country] = (byCountry[s.country] || 0) + 1;
      if (s.region) byRegion[s.region] = (byRegion[s.region] || 0) + 1;
      if (s.abv > 0) abvs.push(parseFloat(s.abv));
      const rv = remainingValue(s);
      if (rv > 0) vals.push(rv);
    }
    const topRated = tastings.filter((t) => (t.my_rating || 0) >= 4);
    for (const t of topRated) {
      const sp = byId.get(t.spirit_id);
      const ar = sp ? parseAromaProfile(sp.aroma_profile) : null;
      if (!ar) continue;
      for (const [ax, v] of Object.entries(ar)) aromaAcc[ax] = (aromaAcc[ax] || 0) + v * t.my_rating;
    }
    if (!Object.keys(aromaAcc).length) {
      for (const s of allSpirits.filter((x) => x.status === "opened")) {
        const ar = parseAromaProfile(s.aroma_profile);
        if (!ar) continue;
        for (const [ax, v] of Object.entries(ar)) aromaAcc[ax] = (aromaAcc[ax] || 0) + v;
      }
    }
    const totalAr = Object.values(aromaAcc).reduce((a, b2) => a + b2, 0);
    const aromaBars = totalAr > 0
      ? Object.entries(aromaAcc).sort((a, b2) => b2[1] - a[1]).map(([k, v]) => [k, Math.round((100 * v) / totalAr)])
      : [];
    const barRows = (entries, maxLen = 6) => {
      const sorted = Object.entries(entries).sort((a, b2) => b2[1] - a[1]).slice(0, maxLen);
      const maxV = sorted[0]?.[1] || 1;
      return sorted.map(([lbl, cnt]) => `
        <div class="spm-aroma-row">
          <span class="spm-aroma-lbl" style="width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(lbl)}</span>
          <div class="spm-aroma-track"><div class="spm-aroma-bar" style="width:${Math.round((100 * cnt) / maxV)}%"></div></div>
          <span>${cnt}</span>
        </div>`).join("");
    };

    return `
      <div class="spm-header">
        <span class="spm-title">📓 Journal, Infinity & Palais</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-tabs">
          <button type="button" class="spm-tab ${tab === "tasting" ? "active" : ""}" data-jtab="tasting">🥃 Notes (${tastings.length})</button>
          <button type="button" class="spm-tab ${tab === "exits" ? "active" : ""}" data-jtab="exits">📦 Sorties (${exits.length})</button>
          <button type="button" class="spm-tab ${tab === "infinity" ? "active" : ""}" data-jtab="infinity">♾️ Infinity (${infinities.length})</button>
          <button type="button" class="spm-tab ${tab === "stats" ? "active" : ""}" data-jtab="stats">📊 Palais</button>
        </div>

        ${tab === "tasting" ? `
          <div class="spm-kpis">
            <div class="spm-kpi"><b>${tastings.length}</b><span>Dégustations</span></div>
            <div class="spm-kpi"><b>${finishedCount}</b><span>Terminées</span></div>
            <div class="spm-kpi"><b>${avg}</b><span>Note moy.</span></div>
          </div>
          ${pending.length ? `
          <div class="spm-chips">
            <button type="button" class="spm-chip ${!this._journalPendingOnly ? "active" : ""}" data-jp="0">Toutes (${tastings.length})</button>
            <button type="button" class="spm-chip ${this._journalPendingOnly ? "active" : ""}" data-jp="1">⏳ À noter (${pending.length})</button>
          </div>` : ""}
          ${shown.length ? shown.map((t) => `
            <div class="spm-jrow spm-jrow--click" data-tedit="${esc(t.id)}">
              <div style="flex:1;min-width:0">
                <b>${esc(t.name)}</b> ${t.finished_bottle ? `<span class="spm-badge">🏁 Terminée</span>` : ""}
                <div class="spm-muted">${[t.serve_mode, t.date].filter(Boolean).map(esc).join(" · ")}</div>
                ${t.my_comment ? `<div style="margin-top:3px;font-size:0.8rem">« ${esc(t.my_comment)} »</div>` : ""}
                <div style="margin-top:3px;color:#d49b4b;font-size:0.82rem">${t.pending_review && !(t.my_rating > 0) ? "⏳ À noter" : (t.my_rating > 0 ? "★".repeat(Math.round(t.my_rating)) + "☆".repeat(5 - Math.round(t.my_rating)) : "—")}</div>
              </div>
              <button type="button" class="spm-btn spm-btn--ghost" data-tdel="${esc(t.id)}" style="padding:4px 8px">✕</button>
            </div>`).join("") : `<div class="spm-muted">Aucune dégustation enregistrée.</div>`}
        ` : tab === "exits" ? `
          <div class="spm-kpis">
            <div class="spm-kpi"><b>${soldCount}</b><span>Vendues</span></div>
            <div class="spm-kpi"><b>${giftCount}</b><span>Offertes</span></div>
            <div class="spm-kpi"><b>${Math.round(cashIn)} €</b><span>Encaissé</span></div>
          </div>
          ${exits.length ? exits.map((e) => `
            <div class="spm-jrow">
              <div>
                <b>${e.reason === "sell" ? "💰 Vente" : (e.reason === "finished" ? "🏁 Terminée" : "🎁 Cadeau")} · ${esc(e.name)}</b>
                <div class="spm-muted">${[e.recipient ? `→ ${e.recipient}` : "", e.date, e.sale_price != null ? `${e.sale_price} €` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                ${e.comment ? `<div style="font-size:0.8rem">« ${esc(e.comment)} »</div>` : ""}
              </div>
              <button type="button" class="spm-btn spm-btn--ghost" data-edel="${esc(e.id)}" style="padding:4px 8px">✕</button>
            </div>`).join("") : `<div class="spm-muted">Aucune sortie enregistrée.</div>`}
        ` : tab === "infinity" ? `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">♾️ Nouvelle Infinity Bottle (carafe perpétuelle)</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <input class="spm-input" id="inf-name" placeholder="ex. Mon Blend Tourbé" style="flex:2;min-width:140px">
              <select class="spm-select" id="inf-cat" style="width:120px">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.emoji} ${v.label}</option>`).join("")}
              </select>
              <input class="spm-input" id="inf-vol" type="number" value="700" style="width:80px" title="Contenance (ml)">
              <button type="button" class="spm-btn spm-btn--gold" id="inf-create">+</button>
            </div>
          </div>
          ${infinities.length ? infinities.map((inf) => {
            const st = calcInf(inf);
            return `
              <div class="spm-card" data-infcard="${esc(inf.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                  <div>
                    <b>♾️ ${esc(inf.name)}</b>
                    <span class="spm-badge">${st.total} / ${st.target} ml (${st.pct}%)</span>
                    <span class="spm-badge">${st.avgAbv}% ABV moy.</span>
                  </div>
                  <button type="button" class="spm-btn spm-btn--ghost" data-infdel="${esc(inf.id)}" style="padding:3px 8px">✕</button>
                </div>
                <div class="spm-aroma-track" style="margin-bottom:8px"><div class="spm-aroma-bar" style="width:${st.pct}%"></div></div>
                ${st.comp.slice(0, 5).map((c) => `
                  <div class="spm-aroma-row">
                    <span class="spm-aroma-lbl" style="width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.name)}</span>
                    <div class="spm-aroma-track"><div class="spm-aroma-bar" style="width:${c.pct}%"></div></div>
                    <span>${c.pct}% (${c.ml}ml)</span>
                  </div>`).join("")}
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">
                  <select class="spm-select" data-inf-src style="flex:2;min-width:140px;padding:5px 7px;font-size:0.78rem">
                    <option value="">-- Choisir une bouteille du bar --</option>
                    ${allSpirits.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.abv || 40}%)</option>`).join("")}
                  </select>
                  <input class="spm-input" data-inf-ml type="number" value="50" min="5" max="700" style="width:72px;padding:5px 7px;font-size:0.78rem" title="ml versés">
                  <input class="spm-input" data-inf-abv type="number" step="0.1" placeholder="% ABV" style="width:72px;padding:5px 7px;font-size:0.78rem">
                  <label style="font-size:0.75rem;display:flex;align-items:center;gap:4px"><input type="checkbox" data-inf-fin> Terminer</label>
                  <button type="button" class="spm-btn spm-btn--gold" data-inf-pour="${esc(inf.id)}" style="padding:5px 10px;font-size:0.78rem">+ Verser</button>
                </div>
              </div>`;
          }).join("") : `<div class="spm-muted">Aucune Infinity Bottle pour le moment — créez-en une pour recycler vos fonds de bouteilles !</div>`}
        ` : `
          <div class="spm-kpis" style="grid-template-columns:repeat(4,1fr)">
            <div class="spm-kpi"><b>${allSpirits.length}</b><span>Bouteilles</span></div>
            <div class="spm-kpi"><b>${abvs.length ? (abvs.reduce((a, b2) => a + b2, 0) / abvs.length).toFixed(1) : "—"}%</b><span>Degré moy.</span></div>
            <div class="spm-kpi"><b>${vals.length ? Math.round(vals.reduce((a, b2) => a + b2, 0) / vals.length) : 0} €</b><span>Valeur moy.</span></div>
            <div class="spm-kpi"><b>${avg}</b><span>Note moy.</span></div>
          </div>
          ${aromaBars.length ? `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">👅 Mon Profil de Palais (${topRated.length ? `d'après ${topRated.length} notes ≥ 4★` : "d'après bouteilles ouvertes"})</div>
            ${aromaBars.map(([ax, pct]) => `
              <div class="spm-aroma-row">
                <span class="spm-aroma-lbl">${esc(ax)}</span>
                <div class="spm-aroma-track"><div class="spm-aroma-bar" style="width:${pct}%"></div></div>
                <span>${pct}%</span>
              </div>`).join("")}
          </div>` : ""}
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">🥃 Répartition par catégorie</div>
            ${barRows(byCat, 8) || `<div class="spm-muted">Aucune donnée.</div>`}
          </div>
          ${Object.keys(byCountry).length ? `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">🌍 Origines &amp; Régions</div>
            ${barRows(byCountry, 5)}
            ${Object.keys(byRegion).length ? `<div class="spm-label" style="margin:8px 0 4px">Régions</div>${barRows(byRegion, 5)}` : ""}
          </div>` : ""}
        `}
      </div>`;
  }

  _bindJournalModal(box) {
    box.querySelectorAll("[data-jtab]").forEach((b) =>
      b.addEventListener("click", () => { this._journalTab = b.dataset.jtab; this._openModal("journal", {}); })
    );
    box.querySelectorAll("[data-jp]").forEach((b) =>
      b.addEventListener("click", () => { this._journalPendingOnly = b.dataset.jp === "1"; this._openModal("journal", {}); })
    );
    box.querySelectorAll("[data-tdel]").forEach((b) =>
      b.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        if (await this._callService("delete_tasting", { tasting_id: b.dataset.tdel })) this._openModal("journal", {});
      })
    );
    box.querySelectorAll("[data-edel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("delete_exit", { exit_id: b.dataset.edel })) this._openModal("journal", {});
      })
    );
    box.querySelectorAll("[data-tedit]").forEach((row) =>
      row.addEventListener("click", (ev) => {
        if (ev.target?.closest?.("[data-tdel]")) return;
        const entry = (this._data?.tasting_log || []).find((t) => t.id === row.dataset.tedit);
        if (entry) this._openModal("tastingedit", { entry });
      })
    );
    box.querySelector("#inf-create")?.addEventListener("click", async () => {
      const name = (box.querySelector("#inf-name")?.value || "").trim();
      if (!name) return;
      const category = box.querySelector("#inf-cat")?.value || "whisky";
      const target_volume_ml = parseInt(box.querySelector("#inf-vol")?.value || "700", 10) || 700;
      if (await this._callService("add_infinity", { name, category, target_volume_ml })) this._openModal("journal", {});
    });
    box.querySelectorAll("[data-infdel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("remove_infinity", { infinity_id: b.dataset.infdel })) this._openModal("journal", {});
      })
    );
    box.querySelectorAll("[data-inf-src]").forEach((sel) =>
      sel.addEventListener("change", () => {
        const sp = (this._data?.all_spirits || []).find((s) => s.id === sel.value);
        const abvInp = sel.closest("[data-infcard]")?.querySelector("[data-inf-abv]");
        if (sp && abvInp) abvInp.value = String(sp.abv || 40);
      })
    );
    box.querySelectorAll("[data-inf-pour]").forEach((b) =>
      b.addEventListener("click", async () => {
        const card = b.closest("[data-infcard]");
        const spirit_id = card?.querySelector("[data-inf-src]")?.value || "";
        const sp = (this._data?.all_spirits || []).find((s) => s.id === spirit_id);
        const volume_ml = parseInt(card?.querySelector("[data-inf-ml]")?.value || "50", 10) || 50;
        const abv = parseFloat(card?.querySelector("[data-inf-abv]")?.value || (sp?.abv || 40)) || 40;
        const finish_source = !!card?.querySelector("[data-inf-fin]")?.checked;
        if (!spirit_id) { this._showToast("error", "Sélectionnez une bouteille source."); return; }
        if (await this._callService("add_infinity_pour", {
          infinity_id: b.dataset.infPour,
          spirit_id,
          spirit_name: sp?.name || "",
          volume_ml,
          abv,
          finish_source,
        })) {
          this._openModal("journal", {});
          this._showToast("success", "Versé dans l'Infinity Bottle ♾️");
        }
      })
    );
  }

  // ── Inventaire visuel multi-photos ────────────────────────────────────────

  _inventoryModalHTML() {
    const bars = this._data?.bars || [];
    const curBar = bars.find((b) => b.id === this._barId) || bars[0];
    const lastInv = this._data?.last_inventory_date || "";
    const count = (this._data?.all_spirits || []).filter((s) => (s.bar_id || "main") === curBar.id).length;
    return `
      <div class="spm-header">
        <span class="spm-title">📸 Inventaire visuel du bar</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <b>Contrôle multi-photos</b>
            <span class="spm-badge">Dernier inventaire : ${esc(lastInv || "jamais effectué")}</span>
          </div>
          <div class="spm-muted">Sélectionnez <b>1 à 6 photos</b> de votre bar (ex. 1–2 photos par étagère). Gemini compare avec vos <b id="inv-bar-count">${count}</b> bouteilles enregistrées pour repérer ouvertures, baisses de niveau, nouvelles bouteilles et absentes.</div>
        </div>
        ${bars.length > 1 ? `
        <div class="spm-field">
          <label class="spm-label">Bar contrôlé</label>
          <select class="spm-select" id="inv-bar">
            ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === curBar.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
          </select>
        </div>` : ""}
        <div class="spm-field">
          <label class="spm-label">Photos du bar (jusqu'à 6 images)</label>
          <label class="spm-upload" for="inv-files">
            <input type="file" id="inv-files" accept="image/*" multiple>
            <span class="spm-upload-ico">📸</span>
            <span class="spm-upload-title">Appuyer pour choisir 1 à 6 photos du bar</span>
            <span class="spm-upload-sub">Appareil photo ou galerie · sélection multiple</span>
          </label>
        </div>
        <div id="inv-status" class="spm-muted"></div>
        <div id="inv-log" class="spm-chips" style="margin-top:8px"></div>
        <div id="inv-diff"></div>
      </div>
      <div class="spm-footer">
        <button type="button" class="spm-btn spm-btn--ghost" data-close>Fermer</button>
        <button type="button" class="spm-btn spm-btn--gold" id="inv-apply" style="display:none">💾 Appliquer l'inventaire</button>
      </div>`;
  }

  _inventoryDiffHTML(diff, shelves = []) {
    const changes = diff?.changes || [];
    const newBottles = diff?.new_bottles || [];
    const missing = diff?.missing || [];
    const unchanged = diff?.unchanged_count || 0;
    const confMeta = {
      high: { cls: "high", label: "🟢 Haute" },
      medium: { cls: "medium", label: "🟠 À vérifier" },
      low: { cls: "low", label: "🔴 Incertaine" },
    };
    const emptyDiff = !changes.length && !newBottles.length && !missing.length;

    return `
      <div class="spm-kpis" style="grid-template-columns:repeat(4,1fr);margin-top:8px">
        <div class="spm-kpi"><b>${changes.length}</b><span>📉 Niveau(x)</span></div>
        <div class="spm-kpi"><b>${newBottles.length}</b><span>🆕 Nouvelle(s)</span></div>
        <div class="spm-kpi"><b>${missing.length}</b><span>❓ Non repérée(s)</span></div>
        <div class="spm-kpi"><b>${unchanged}</b><span>✅ Inchangée(s)</span></div>
      </div>

      ${emptyDiff ? `<div class="spm-banner spm-banner--ok">✅ Aucun écart détecté — votre inventaire est parfaitement à jour !</div>` : ""}

      ${changes.length ? `
      <div class="spm-label" style="margin:10px 0 6px">📉 Ouvertures &amp; niveaux modifiés (${changes.length})</div>
      ${changes.map((c, idx) => {
        const checked = !!c.suggested_checked;
        const conf = confMeta[c.confidence] || confMeta.medium;
        const oldLbl = c.old_status === "opened" ? `🔓 ${c.old_fill}%` : "🔒 Fermée";
        const newSt = c.new_status === "opened" ? "opened" : "sealed";
        const newFl = parseInt(c.new_fill ?? 100, 10);
        return `
          <div class="spm-scan-row ${conf.cls === "low" ? "spm-scan-row--low" : conf.cls === "medium" ? "spm-scan-row--medium" : ""} ${checked ? "" : "spm-scan-row--off"}" data-ichg="${idx}">
            <div class="spm-scan-top">
              <input type="checkbox" class="inv-chk" ${checked ? "checked" : ""}>
              <b>${esc(c.name)}</b>
              <span class="spm-badge">${esc(c.shelf_name || "")}</span>
              <span class="spm-conf spm-conf--${conf.cls}">${conf.label}</span>
            </div>
            ${c.note ? `<div class="spm-scan-warn">ℹ️ ${esc(c.note)}</div>` : ""}
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="spm-muted">Avant : <b>${oldLbl}</b> →</span>
              <select class="spm-select" data-if="status" style="width:auto;padding:4px 8px;font-size:0.78rem">
                <option value="sealed" ${newSt === "sealed" ? "selected" : ""}>🔒 Fermée</option>
                <option value="opened" ${newSt === "opened" ? "selected" : ""}>🔓 Ouverte</option>
              </select>
              <select class="spm-select" data-if="fill_level" ${newSt !== "opened" ? "disabled" : ""} style="width:auto;padding:4px 8px;font-size:0.78rem">
                ${FILL_LEVELS.map((lv) => `<option value="${lv.v}" ${newFl === lv.v ? "selected" : ""}>${lv.label}</option>`).join("")}
              </select>
            </div>
          </div>`;
      }).join("")}` : ""}

      ${newBottles.length ? `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0 6px">
        <span class="spm-label">🆕 Nouvelles bouteilles détectées (${newBottles.length})</span>
        <select class="spm-select" id="inv-new-shelf" style="width:auto;padding:4px 8px;font-size:0.78rem">
          ${(shelves || []).map((sh) => `<option value="${esc(sh.id)}">→ ${esc(sh.name)}</option>`).join("")}
        </select>
      </div>
      ${newBottles.map((b, idx) => {
        const conf = confMeta[b.confidence] || confMeta.medium;
        const st = b.status === "opened" ? "opened" : "sealed";
        const fl = parseInt(b.fill_level ?? 100, 10);
        return `
          <div class="spm-scan-row ${conf.cls === "low" ? "spm-scan-row--low" : conf.cls === "medium" ? "spm-scan-row--medium" : ""}" data-inew="${idx}">
            <div class="spm-scan-top">
              <input type="checkbox" class="inv-chk" checked>
              <span class="spm-conf spm-conf--${conf.cls}">${conf.label}</span>
              ${b.position_hint ? `<span class="spm-muted">${esc(b.position_hint)}</span>` : ""}
            </div>
            ${b.warning ? `<div class="spm-scan-warn">⚠️ ${esc(b.warning)}</div>` : ""}
            <div class="spm-scan-grid">
              <input class="spm-input spm-scan-name" data-sf="name" value="${esc(b.name || "")}" placeholder="Nom de la bouteille">
              <select class="spm-select" data-sf="category">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${(b.category || "other") === k ? "selected" : ""}>${v.emoji} ${v.label}</option>`).join("")}
              </select>
              <input class="spm-input" data-sf="abv" type="number" step="0.1" value="${esc(b.abv || "")}" placeholder="% ABV">
              <input class="spm-input" data-sf="price" type="number" step="0.5" value="${esc(b.price || "")}" placeholder="Prix €">
              <select class="spm-select" data-sf="status">
                <option value="sealed" ${st === "sealed" ? "selected" : ""}>🔒 Fermée</option>
                <option value="opened" ${st === "opened" ? "selected" : ""}>🔓 Ouverte</option>
              </select>
              <select class="spm-select" data-sf="fill_level" ${st !== "opened" ? "disabled" : ""}>
                ${FILL_LEVELS.map((lv) => `<option value="${lv.v}" ${fl === lv.v ? "selected" : ""}>${lv.label}</option>`).join("")}
              </select>
            </div>
          </div>`;
      }).join("")}` : ""}

      ${missing.length ? `
      <div class="spm-label" style="margin:12px 0 4px">❓ Non repérées sur les photos (${missing.length})</div>
      <div class="spm-muted" style="margin-bottom:6px">Peuvent simplement être cachées au 2e rang — cochez uniquement les bouteilles terminées.</div>
      ${missing.map((m) => `
        <div class="spm-scan-row spm-scan-row--off" data-imiss="${esc(m.spirit_id)}">
          <div class="spm-scan-top" style="margin-bottom:0;justify-content:space-between">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <input type="checkbox" class="inv-chk">
              <b>${esc(m.name)}</b>
              <span class="spm-badge">${esc(m.shelf_name || "")}</span>
              <span class="spm-muted">${m.status === "opened" ? `🔓 ${m.fill_level}%` : "🔒 Fermée"}</span>
            </div>
            <span class="spm-conf spm-conf--low">Marquer terminée</span>
          </div>
        </div>`).join("")}` : ""}`;
  }

  _bindInventoryModal(box) {
    let lastDiff = null;
    let activeBarId = box.querySelector("#inv-bar")?.value || this._barId || "main";

    const syncApplyBtn = () => {
      const btn = box.querySelector("#inv-apply");
      if (!btn || !lastDiff) return;
      btn.style.display = "inline-flex";
      btn.disabled = false;
      const cnt = box.querySelectorAll("#inv-diff .inv-chk:checked").length;
      btn.textContent = cnt > 0
        ? `💾 Appliquer (${cnt} changement${cnt > 1 ? "s" : ""})`
        : "✅ Valider l'inventaire (aucun changement)";
    };

    box.querySelector("#inv-bar")?.addEventListener("change", (e) => {
      activeBarId = e.target.value;
      const count = (this._data?.all_spirits || []).filter((s) => (s.bar_id || "main") === activeBarId).length;
      const cntEl = box.querySelector("#inv-bar-count");
      if (cntEl) cntEl.textContent = String(count);
    });

    box.querySelector("#inv-files")?.addEventListener("change", async (e) => {
      const files = [...(e.target.files || [])].slice(0, 6);
      if (!files.length) return;
      const st = box.querySelector("#inv-status");
      const logEl = box.querySelector("#inv-log");
      const diffEl = box.querySelector("#inv-diff");
      const applyBtn = box.querySelector("#inv-apply");
      lastDiff = null;
      if (applyBtn) applyBtn.style.display = "none";
      if (logEl) logEl.innerHTML = "";
      if (diffEl) diffEl.innerHTML = "";

      const okResults = [];
      try {
        for (let i = 0; i < files.length; i++) {
          if (st) st.textContent = `⏳ Analyse photo ${i + 1} / ${files.length} en cours...`;
          try {
            const b64 = await this._resizeImageBase64(files[i], 2048, 0.85);
            const res = await this._hass.connection.sendMessagePromise({
              type: `${DOMAIN}/inventory_scan_photo`,
              image_base64: b64,
              mime_type: "image/jpeg",
              bar_id: activeBarId,
            });
            if (res?.error) {
              if (logEl) logEl.innerHTML += `<span class="spm-conf spm-conf--low">⚠️ Photo ${i + 1} : ${esc(res.error)}</span>`;
            } else {
              okResults.push(res);
              const nMatched = (res.matched || []).length;
              const nNew = (res.new_bottles || []).length;
              if (logEl) logEl.innerHTML += `<span class="spm-conf spm-conf--high">✅ Photo ${i + 1} : ${nMatched} reconnue(s)${nNew ? ` + ${nNew} nouv.` : ""}</span>`;
            }
          } catch (err) {
            if (logEl) logEl.innerHTML += `<span class="spm-conf spm-conf--low">⚠️ Photo ${i + 1} : erreur</span>`;
          }
        }

        if (!okResults.length) {
          if (st) st.textContent = "❌ Aucune photo n'a pu être analysée.";
          return;
        }
        if (st) st.textContent = "🔄 Fusion des observations avec votre bar...";
        const diff = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/inventory_merge`,
          bar_id: activeBarId,
          results: okResults,
        });
        lastDiff = diff;
        const bar = (this._data?.bars || []).find((b) => b.id === activeBarId) || this._data?.bar;
        if (st) st.textContent = `✅ Analyse terminée (${diff.matched_count} / ${diff.total_existing} bouteilles identifiées sur ${okResults.length} photo(s)).`;
        if (diffEl) {
          diffEl.innerHTML = this._inventoryDiffHTML(diff, bar?.shelves || []);
          diffEl.querySelectorAll(".inv-chk").forEach((chk) => chk.addEventListener("change", (ev) => {
            ev.target.closest(".spm-scan-row")?.classList.toggle("spm-scan-row--off", !ev.target.checked);
            syncApplyBtn();
          }));
          diffEl.querySelectorAll('[data-if="status"], [data-sf="status"]').forEach((sel) => sel.addEventListener("change", (ev) => {
            const row = ev.target.closest(".spm-scan-row");
            const fl = row?.querySelector('[data-if="fill_level"], [data-sf="fill_level"]');
            if (fl) fl.disabled = ev.target.value !== "opened";
          }));
        }
        syncApplyBtn();
      } finally {
        e.target.value = "";
      }
    });

    box.querySelector("#inv-apply")?.addEventListener("click", async () => {
      if (!lastDiff) return;
      const btn = box.querySelector("#inv-apply");
      const today = new Date().toISOString().slice(0, 10);
      const updates = [];
      box.querySelectorAll("#inv-diff [data-ichg]").forEach((row) => {
        if (!row.querySelector(".inv-chk")?.checked) return;
        const item = lastDiff.changes[parseInt(row.dataset.ichg, 10)];
        if (!item) return;
        const status = row.querySelector('[data-if="status"]')?.value === "opened" ? "opened" : "sealed";
        const fill_level = status === "opened" ? (parseInt(row.querySelector('[data-if="fill_level"]')?.value, 10) || 100) : 100;
        updates.push({ spirit_id: item.spirit_id, status, fill_level });
      });

      const new_bottles = [];
      box.querySelectorAll("#inv-diff [data-inew]").forEach((row) => {
        if (!row.querySelector(".inv-chk")?.checked) return;
        const base = { ...(lastDiff.new_bottles[parseInt(row.dataset.inew, 10)] || {}) };
        delete base.confidence;
        delete base.position_hint;
        delete base.warning;
        delete base.is_empty_box;
        const getVal = (f) => (row.querySelector(`[data-sf="${f}"]`)?.value || "").trim();
        const name = getVal("name");
        if (!name) return;
        const status = getVal("status") === "opened" ? "opened" : "sealed";
        const newPrice = parseFloat(getVal("price")) || 0;
        const estVal = newPrice !== (parseFloat(base.price) || 0) ? newPrice : (parseFloat(base.estimated_value) || newPrice);
        new_bottles.push({
          ...base,
          name,
          category: getVal("category") || base.category || "other",
          abv: parseFloat(getVal("abv")) || 0,
          price: newPrice,
          estimated_value: estVal,
          status,
          fill_level: status === "opened" ? (parseInt(getVal("fill_level"), 10) || 100) : 100,
          opened_date: status === "opened" ? today : "",
        });
      });

      const finished_ids = [];
      box.querySelectorAll("#inv-diff [data-imiss]").forEach((row) => {
        if (row.querySelector(".inv-chk")?.checked) finished_ids.push(row.dataset.imiss);
      });

      const shelf_id = box.querySelector("#inv-new-shelf")?.value || "";
      if (btn) btn.disabled = true;
      const ok = await this._callService("apply_inventory", {
        bar_id: activeBarId,
        shelf_id,
        updates,
        new_bottles,
        finished_ids,
      });
      if (ok) {
        this._closeModal();
        this._showToast(
          "success",
          `✅ Inventaire mis à jour (${updates.length} modifiée(s), ${new_bottles.length} ajoutée(s), ${finished_ids.length} terminée(s))`
        );
      } else if (btn) {
        btn.disabled = false;
      }
    });
  }

  // ── Paramètres Bar & Étagères ──────────────────────────────────────────────

  _settingsHTML() {
    const bar = this._data?.bar || this._data?.bars?.[0];
    const bars = this._data?.bars || [];
    const shelves = bar.shelves || [];
    const au = this._data?.ai_usage || {};
    const incompleteCount = (this._data?.all_spirits || []).filter(
      (s) => !String(s.tasting_notes || "").trim() || !String(s.aroma_profile || "").trim()
    ).length;
    return `
      <div class="spm-header">
        <span class="spm-title">⚙️ Gérer le bar</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:6px">Étagères de « ${esc(bar.name)} »</div>
          ${shelves.map((sh, idx) => `
            <div class="spm-jrow">
              <div><b>${esc(sh.name)}</b> <span class="spm-muted">(${SHELF_STYLES[sh.style] || sh.style} · cap. ${sh.capacity || 12})</span></div>
              ${shelves.length > 1 ? `
              <div style="display:flex;gap:4px;flex-shrink:0">
                <button type="button" class="spm-btn spm-btn--ghost" data-shup="${esc(sh.id)}" ${idx === 0 ? "disabled" : ""} style="padding:3px 7px" title="Monter">↑</button>
                <button type="button" class="spm-btn spm-btn--ghost" data-shdown="${esc(sh.id)}" ${idx === shelves.length - 1 ? "disabled" : ""} style="padding:3px 7px" title="Descendre">↓</button>
                <button type="button" class="spm-btn spm-btn--ghost" data-shdel="${esc(sh.id)}" style="padding:3px 7px" title="Supprimer">✕</button>
              </div>` : ""}
            </div>`).join("")}
          <div style="display:flex;gap:6px;margin-top:8px">
            <input class="spm-input" id="st-shname" placeholder="Nouvelle étagère...">
            <select class="spm-select" id="st-shstyle" style="width:120px">
              ${Object.entries(SHELF_STYLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}
            </select>
            <button type="button" class="spm-btn spm-btn--gold" id="st-shadd">+</button>
          </div>
        </div>

        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:6px">Espaces Bar (${bars.length})</div>
          ${bars.map((b) => `<div class="spm-jrow"><span><b>${esc(b.name)}</b></span>${bars.length > 1 ? `<button type="button" class="spm-btn spm-btn--ghost" data-bdel="${esc(b.id)}" style="padding:3px 8px">✕</button>` : ""}</div>`).join("")}
          <div style="display:flex;gap:6px;margin-top:8px">
            <input class="spm-input" id="st-barname" placeholder="Nouveau bar (ex. Cave à cigares, Salon)...">
            <button type="button" class="spm-btn spm-btn--gold" id="st-baradd">+</button>
          </div>
        </div>

        <div class="spm-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="spm-muted">
            <div>IA aujourd'hui : ${au.calls || 0} appel(s) · ${(au.prompt || 0) + (au.output || 0)} tokens</div>
            <div>Dernier inventaire photo : <b>${esc(this._data?.last_inventory_date || "jamais")}</b></div>
            <div id="st-enrich-status"></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${incompleteCount > 0 ? `<button type="button" class="spm-btn spm-btn--gold" id="st-enrich-all">✨ Enrichir IA (${incompleteCount})</button>` : ""}
            <button type="button" class="spm-btn" id="st-csv">📥 Export CSV</button>
          </div>
        </div>
      </div>`;
  }

  _bindSettingsModal(box) {
    box.querySelector("#st-shadd")?.addEventListener("click", async () => {
      const name = (box.querySelector("#st-shname")?.value || "").trim();
      const style = box.querySelector("#st-shstyle")?.value || "oak";
      if (!name) return;
      if (await this._callService("add_shelf", { bar_id: this._barId, name, style })) this._openModal("settings", {});
    });
    box.querySelectorAll("[data-shup]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("reorder_shelves", { bar_id: this._barId, shelf_id: b.dataset.shup, direction: "up" })) this._openModal("settings", {});
      })
    );
    box.querySelectorAll("[data-shdown]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("reorder_shelves", { bar_id: this._barId, shelf_id: b.dataset.shdown, direction: "down" })) this._openModal("settings", {});
      })
    );
    box.querySelectorAll("[data-shdel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("remove_shelf", { bar_id: this._barId, shelf_id: b.dataset.shdel })) this._openModal("settings", {});
      })
    );
    box.querySelector("#st-baradd")?.addEventListener("click", async () => {
      const name = (box.querySelector("#st-barname")?.value || "").trim();
      if (!name) return;
      if (await this._callService("add_bar", { name })) this._openModal("settings", {});
    });
    box.querySelectorAll("[data-bdel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("remove_bar", { bar_id: b.dataset.bdel })) this._openModal("settings", {});
      })
    );
    box.querySelector("#st-enrich-all")?.addEventListener("click", async () => {
      const btn = box.querySelector("#st-enrich-all");
      const st = box.querySelector("#st-enrich-status");
      if (btn) btn.disabled = true;
      let done = 0;
      let total = 0;
      try {
        for (let loop = 0; loop < 15; loop++) {
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/enrich_incomplete`, bar_id: "*", limit: 5,
          });
          if (res?.error) {
            if (st) st.textContent = `❌ IA indisponible (${res.error})`;
            break;
          }
          if (!total) total = res.total_incomplete || 0;
          done += res.enriched || 0;
          if (st) st.textContent = `⏳ Enrichissement : ${done} / ${total || done} complétée(s)...`;
          if (!res.remaining || !(res.enriched > 0)) break;
        }
        await this._fetchData();
        if (st) st.textContent = `✅ ${done} fiche(s) enrichie(s).`;
        this._showToast("success", `✨ ${done} fiche(s) enrichie(s)`);
      } catch (err) {
        if (st) st.textContent = "❌ Erreur réseau.";
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    box.querySelector("#st-csv")?.addEventListener("click", () => {
      const rows = [["Nom", "Catégorie", "Style", "Pays", "Âge", "ABV", "Statut", "Niveau%", "Ouverture", "Prix", "Valeur"]];
      for (const s of (this._data?.all_spirits || [])) {
        rows.push([s.name, s.category, s.substyle, s.country, s.age, s.abv, s.status, s.fill_level, s.opened_date, s.price, s.estimated_value]);
      }
      const csv = "\ufeff" + rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = `spiritueux-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  }
}

if (!customElements.get("spiritueux-card")) {
  customElements.define("spiritueux-card", SpiritueuxCard);
}
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "spiritueux-card")) {
  window.customCards.push({
    type: "spiritueux-card",
    name: "Spiritueux — Bar & Collection",
    description: "Gestion visuelle de vos whiskys, rhums et spiritueux avec reconnaissance IA, niveaux et conseils.",
    preview: true,
  });
}
console.info(` 🥃 SPIRITUEUX-CARD v${CARD_VERSION} `);
