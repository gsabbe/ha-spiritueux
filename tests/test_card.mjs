import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert";

const cardPath = path.resolve("custom_components/spiritueux/spiritueux-card.js");
const src = fs.readFileSync(cardPath, "utf8");

const registry = new Map();
const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Set,
  Map,
  Array,
  Object,
  Number,
  String,
  Boolean,
  RegExp,
  Promise,
  setTimeout: () => 0,
  clearTimeout: () => {},
  localStorage: {
    _m: {},
    getItem(k) { return this._m[k] || null; },
    setItem(k, v) { this._m[k] = String(v); },
  },
  customElements: {
    define(name, cls) { registry.set(name, cls); },
    get(name) { return registry.get(name); },
  },
  window: { customCards: [] },
  document: {
    createElement(tag) {
      return {
        tag,
        innerHTML: "",
        style: {},
        classList: { add() {}, remove() {}, toggle() {} },
        querySelectorAll() { return []; },
        querySelector() { return null; },
        appendChild() {},
        remove() {},
        addEventListener() {},
      };
    },
    head: { appendChild() {} },
    body: { appendChild() {}, removeChild() {} },
  },
  HTMLElement: class {
    attachShadow() {
      this.shadowRoot = {
        innerHTML: "",
        querySelector() { return null; },
        querySelectorAll() { return []; },
        appendChild() {},
      };
      return this.shadowRoot;
    }
  },
};
sandbox.globalThis = sandbox;
sandbox.window.HTMLElement = sandbox.HTMLElement;
sandbox.window.customElements = sandbox.customElements;

vm.runInNewContext(src, sandbox);
const Card = registry.get("spiritueux-card");
assert.ok(Card, "spiritueux-card should register custom element");
assert.ok(sandbox.window.customCards.some((c) => c.type === "spiritueux-card"), "window.customCards registered");

const raw = {
  bars: [
    { id: "main", name: "Salon", shelves: [{ id: "sh1", name: "Haut", capacity: 12, style: "oak" }] },
    { id: "b2", name: "Cuisine", shelves: [{ id: "sh2", name: "Comptoir", capacity: 8, style: "brass" }] },
  ],
  spirits: [
    {
      id: "sp_laga",
      bar_id: "main",
      shelf_id: "sh1",
      position: 0,
      name: "Lagavulin 16 ans",
      category: "whisky",
      substyle: "Single Malt Islay",
      country: "Écosse",
      region: "Islay",
      age: "16 ans",
      abv: 43,
      price: 75,
      estimated_value: 82,
      status: "opened",
      fill_level: 10,
      opened_date: "2020-01-01",
      open_shelf_months: 24,
      bottle_shape: "whisky",
      liquid_color: "#c97b2b",
      aroma_profile: "Tourbé:45|Marin:25|Boisé:20|Épicé:10",
      serving_advice: "Pur dans un Glencairn",
      when_to_drink: "Digestif",
    },
    {
      id: "sp_gin",
      bar_id: "b2",
      shelf_id: "sh2",
      position: 0,
      name: "Monkey 47",
      category: "gin",
      substyle: "Dry Gin",
      abv: 47,
      price: 45,
      estimated_value: 45,
      status: "sealed",
      fill_level: 100,
      bottle_shape: "gin",
      liquid_color: "#5ea8a7",
    },
  ],
  tasting_log: [
    {
      id: "t1",
      spirit_id: "sp_laga",
      name: "Lagavulin 16 ans",
      date: "2026-12-10",
      my_rating: 0,
      serve_mode: "Pur",
      pending_review: true,
    },
  ],
  exit_log: [],
};

const card = new Card();
card.setConfig({ title: "Mon Bar Spiritueux" });
card._data = card._projectData(raw);
card._render();

const shadowHtml = card.shadowRoot.innerHTML;
assert.ok(shadowHtml.includes("Lagavulin 16 ans"), "Shelf view renders Salon spirit");
assert.ok(!shadowHtml.includes("Monkey 47"), "Salon bar filters out Cuisine spirit");
assert.ok(shadowHtml.includes("🔴10%"), "Low fill spirit shows compact urgent badge on shelf");
assert.ok(shadowHtml.includes("sp-shelf-grid") && shadowHtml.includes("sp-shelf--oak"), "Condensed multi-row tiered shelf grid rendered");
assert.ok(!shadowHtml.includes("overflow-x:auto"), "Shelf must not use horizontal scrolling");
assert.ok(shadowHtml.includes("⏳ 1"), "Journal button shows pending badge");
assert.ok(shadowHtml.includes('id="btn-inventory"'), "Action bar shows Inventaire button");
assert.ok(shadowHtml.includes("<b>8 €</b>") && shadowHtml.includes('title="Valeur pleine : 82 €"'), "Header KPI shows prorated value with full value tooltip");

// Switch to list view & filter
card._view = "list";
card._quickFilter = "urgent";
card._render();
assert.ok(card.shadowRoot.innerHTML.includes("Lagavulin 16 ans"));

// Detail modal on opened vs sealed bottle
const detOpened = card._detailHTML(raw.spirits[0]);
assert.ok(detOpened.includes('data-set-fill="25"'), "Opened bottle shows fill level controls");
assert.ok(detOpened.includes("spm-aroma-bar"), "Aroma bars rendered");
assert.ok(detOpened.includes("Valeur restante : 8,20 € (pleine : 82 €)"), "Opened bottle detail shows prorated remaining value");
const detHalf = card._detailHTML({ id: "sp_half", name: "Test 45", category: "whisky", price: 45, status: "opened", fill_level: 50 });
assert.ok(detHalf.includes("Valeur restante : 22,50 € (pleine : 45 €)"), "Price-only bottle at 50% shows half value");
const detSealed = card._detailHTML(raw.spirits[1]);
assert.ok(detSealed.includes('id="det-open"'), "Sealed bottle shows Ouvrir button");
assert.ok(detSealed.includes("Valeur : 45 €"), "Sealed bottle shows full value");

// Barman IA multi-bar scope defaults to all bars
assert.strictEqual(card._barmanIsAllBars(), true);
assert.strictEqual(card._barmanPool().length, 2);
const bmHtml = card._barmanHTML();
assert.ok(bmHtml.includes('id="bm-scope"'), "Multi-bar scope toggle rendered");
assert.ok(bmHtml.includes("Lagavulin 16 ans") && bmHtml.includes("Monkey 47"), "Finish tab sees all bars");

// Journal modal
const jHtml = card._journalHTML();
assert.ok(jHtml.includes("⏳ À noter (1)"), "Journal shows pending filter");

// Regression: _fetchData() while modal is open still re-renders shelf immediately
const modalCard = new Card();
modalCard.setConfig({ title: "Mon Bar" });
let serverRaw = {
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh_main", name: "Étagère principale", capacity: 12, style: "oak" }] }],
  spirits: [],
  tasting_log: [],
  exit_log: [],
};
modalCard._hass = {
  connection: {
    sendMessagePromise: async () => serverRaw,
  },
};
modalCard._modal = { remove() {} };
serverRaw = {
  ...serverRaw,
  spirits: [{ id: "sp_bow", bar_id: "main", shelf_id: "sh_main", position: 0, name: "Bowmore 12 Ans", category: "whisky", status: "opened", fill_level: 100 }],
};
await modalCard._fetchData();
assert.ok(modalCard.shadowRoot.innerHTML.includes("Bowmore 12 Ans"), "_fetchData must re-render shelf even while modal is open");

// Settings modal: shelf reorder controls shown when >1 shelf, hidden when 1 shelf
assert.ok(!modalCard._settingsHTML().includes("data-shup"), "Single shelf hides reorder buttons");
modalCard._data = modalCard._projectData({
  bars: [{
    id: "main",
    name: "Mon Bar",
    shelves: [
      { id: "sh1", name: "Principale", style: "oak", capacity: 12 },
      { id: "sh2", name: "Supérieure", style: "oak", capacity: 12 },
      { id: "sh3", name: "Inférieure", style: "oak", capacity: 12 },
    ],
  }],
  spirits: [],
});
const setHtml = modalCard._settingsHTML();
assert.ok(setHtml.includes('data-shup="sh1" disabled'), "First shelf ↑ button must be disabled");
assert.ok(setHtml.includes('data-shdown="sh3" disabled'), "Last shelf ↓ button must be disabled");
assert.ok(setHtml.includes('data-shup="sh2"') && !setHtml.includes('data-shup="sh2" disabled'), "Middle shelf ↑ enabled");

// Multi-bottle photo scan UI in Add modal
const addHtml = modalCard._addModalHTML();
assert.ok(addHtml.includes('data-pmode="single"') && addHtml.includes('data-pmode="shelf"'), "Add modal renders single/shelf photo mode switch");
assert.ok(addHtml.includes('id="sp-shelf-import"'), "Add modal includes batch import button");
const reviewHtml = modalCard._shelfReviewHTML([
  { name: "Lagavulin 16", category: "whisky", abv: 43, price: 78, status: "opened", fill_level: 50, confidence: "high", position_hint: "gauche", warning: "", is_empty_box: false },
  { name: "Coffret inconnu", category: "whisky", abv: 0, price: 0, status: "sealed", fill_level: 100, confidence: "low", position_hint: "centre", warning: "Préciser distillerie et âge", is_empty_box: false },
  { name: "Boîte Bowmore 12", category: "whisky", abv: 40, price: 45, status: "sealed", fill_level: 100, confidence: "medium", position_hint: "fond gauche", warning: "Semble être la boîte vide de la bouteille devant", is_empty_box: true },
], "3 éléments détectés, 1 boîte vide probable");
assert.ok(reviewHtml.includes("🟢 Haute") && reviewHtml.includes("🔴 Incertaine") && reviewHtml.includes("📦 Boîte vide ?"), "Confidence and empty-box badges rendered");
assert.ok(reviewHtml.includes("Préciser distillerie et âge"), "Warning rendered in shelf review");
assert.ok(reviewHtml.includes('<b>2</b> sélectionnée(s)'), "Empty box unchecked by default so 2 of 3 selected");

// Multi-photo visual inventory modal + diff UI
const invHtml = modalCard._inventoryModalHTML();
assert.ok(invHtml.includes('id="inv-files"') && invHtml.includes("multiple"), "Inventory modal renders multi-file picker");
assert.ok(invHtml.includes('id="inv-apply"'), "Inventory modal renders apply button");
const diffHtml = modalCard._inventoryDiffHTML({
  matched_count: 3,
  unchanged_count: 2,
  changes: [{ spirit_id: "sp1", name: "Bowmore 12 Ans", shelf_name: "Principale", old_status: "opened", old_fill: 50, new_status: "opened", new_fill: 25, confidence: "high", note: "Baissé", suggested_checked: true }],
  new_bottles: [{ name: "Ardbeg 10", category: "whisky", abv: 46, price: 55, status: "sealed", fill_level: 100, confidence: "high", position_hint: "droite", warning: "" }],
  missing: [{ spirit_id: "sp2", name: "Cardhu 12 Ans", shelf_name: "Principale", status: "opened", fill_level: 25 }],
}, modalCard._data.bar.shelves);
assert.ok(diffHtml.includes('data-ichg="0"') && diffHtml.includes('data-inew="0"') && diffHtml.includes('data-imiss="sp2"'), "Inventory diff renders changes, new bottles, and missing bottles");
assert.ok(!diffHtml.match(/data-imiss="sp2"[\s\S]*?inv-chk" checked/), "Missing bottle must remain unchecked by default");

// v1.3.0 UI assertions
assert.ok(addHtml.includes('data-atab="barcode"') && addHtml.includes('id="f-bottler"') && addHtml.includes('id="f-casknum"'), "Add modal renders barcode tab and IB fields");
const bmV13Html = card._barmanHTML();
assert.ok(bmV13Html.includes('id="bm-pick-go"') && bmV13Html.includes('id="bm-flight-go"'), "Barman renders Pour Picker and Flight buttons");
assert.ok(bmV13Html.includes('data-bmtab="shop"') && bmV13Html.includes('data-pantry="citron_vert"'), "Barman renders Caviste/Wishlist tab and Pantry chips");

card._journalTab = "infinity";
card._data.infinity_bottles = [{ id: "inf1", name: "Blend Islay", target_volume_ml: 700, pours: [{ spirit_name: "Lagavulin", volume_ml: 100, abv: 43 }] }];
const infHtml = card._journalHTML();
assert.ok(infHtml.includes('data-jtab="infinity"') && infHtml.includes("43% ABV moy."), "Journal Infinity tab calculates weighted ABV");

card._journalTab = "stats";
const statsHtml = card._journalHTML();
assert.ok(statsHtml.includes('data-jtab="stats"') && statsHtml.includes("Mon Profil de Palais"), "Journal Palais & Stats tab renders");

assert.ok(card._settingsHTML().includes('id="st-enrich-all"') && !modalCard._settingsHTML().includes('id="st-enrich-all"'), "Settings modal renders batch enrich button when incomplete spirits exist");

const guestCard = new Card();
guestCard.setConfig({ title: "Bar Invités", guest_mode: true });
guestCard._data = guestCard._projectData(raw);
guestCard._render();
const guestHtml = guestCard.shadowRoot.innerHTML;
assert.ok(guestHtml.includes("Carte du Bar") && !guestHtml.includes('id="btn-add"') && !guestHtml.includes("75 €"), "Guest mode hides edit controls and prices");
assert.ok(!guestCard._detailHTML(raw.spirits[0]).includes('id="det-del"') && !guestCard._detailHTML(raw.spirits[0]).includes("Achat :"), "Guest mode detail hides prices and delete button");

// v1.4.0 Cocktails missing highlight, copy, favorites & guest house cocktails
const ckMissingHtml = card._renderCocktailCard({
  name: "Penicillin",
  bar_ingredients: "5cl Blended Scotch, 1cl Lagavulin",
  extra_ingredients: "2cl citron, miel, gingembre",
  missing_ingredients: ["Jus de citron vert", "Sirop de sucre"],
  ready_now: false,
  recipe: "Shaker avec glace et filtrer.",
  glass: "Rocks",
}, { mode: "ai", idx: 0, isFav: false });
assert.ok(ckMissingHtml.includes("🛒 Manque 2") && ckMissingHtml.includes("Il vous manque") && ckMissingHtml.includes("data-ckcopy") && ckMissingHtml.includes("data-ckfav"), "Cocktail with missing ingredients shows highlighted banner, copy button, and fav toggle");

const ckReadyHtml = card._renderCocktailCard({
  name: "Old Fashioned",
  bar_ingredients: "6cl Bourbon",
  missing_ingredients: [],
  ready_now: true,
  recipe: "Remuer sur glace.",
}, { mode: "ai", idx: 1, isFav: true });
assert.ok(ckReadyHtml.includes("✅ Prêt à faire") && !ckReadyHtml.includes("Il vous manque") && ckReadyHtml.includes("★ Favori"), "Ready cocktail shows ready badge and active fav label");

card._data.favorite_cocktails = [{ id: "fc1", name: "Old Fashioned", bar_ingredients: "6cl Bourbon", glass: "Rocks", garnish: "Zeste d'orange", missing_ingredients: [], recipe: "Remuer." }];
assert.ok(card._barmanHTML().includes("Mes recettes favorites (1)"), "Barman cocktails tab shows saved favorite recipes");
guestCard._data.favorite_cocktails = card._data.favorite_cocktails;
guestCard._render();
assert.ok(guestCard.shadowRoot.innerHTML.includes("Cocktails de la maison (1)"), "Guest mode displays house favorite cocktails");

// v1.5.0 4-zone header layout & À finir = urgent + soon
assert.ok(shadowHtml.includes("sp-head-utils") && shadowHtml.includes("sp-stat-strip") && shadowHtml.includes("sp-action-dock") && shadowHtml.includes("sp-divider") && shadowHtml.includes("sp-filter-tabs"), "v1.5.0 4-zone header structure rendered");
const soonCard = new Card();
soonCard.setConfig({ title: "Mon Bar" });
soonCard._data = soonCard._projectData({
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh1", name: "Haut", capacity: 12, style: "oak" }] }],
  spirits: [
    { id: "s1", bar_id: "main", shelf_id: "sh1", position: 0, name: "Gouden Carolus", category: "whisky", status: "opened", fill_level: 25, opened_date: new Date().toISOString().slice(0, 10), price: 45 },
    { id: "s2", bar_id: "main", shelf_id: "sh1", position: 1, name: "Bowmore 12", category: "whisky", status: "opened", fill_level: 75, opened_date: new Date().toISOString().slice(0, 10), price: 45 },
  ],
  tasting_log: [],
  exit_log: [],
});
soonCard._render();
const soonHtml = soonCard.shadowRoot.innerHTML;
assert.ok(soonHtml.includes("sp-stat-val--soon") && soonHtml.includes("À finir (1)"), "Soon (25%) bottle increments À finir KPI and filter tab");

// v1.5.1 Japanese cartoon cel-shaded bottles & 3D wooden cabinet shelves
assert.ok(
  shadowHtml.includes("sp-cabinet")
    && shadowHtml.includes("sp-slot-stage")
    && shadowHtml.includes("sp-slot-apron")
    && shadowHtml.includes('stroke="#1e130c"')
    && shadowHtml.includes("<ellipse"),
  "v1.5.1 renders cel-shaded cartoon bottles and 3D wooden cabinet shelves"
);

console.log("ALL SPIRITUEUX JS CARD TESTS PASSED");
