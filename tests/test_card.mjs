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
    { id: "main", name: "Salon", shelves: [{ id: "sh1", name: "Haut", style: "oak" }] },
    { id: "b2", name: "Cuisine", shelves: [{ id: "sh2", name: "Comptoir", style: "brass" }] },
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
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh_main", name: "Étagère principale", style: "oak" }] }],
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
      { id: "sh1", name: "Principale", style: "oak" },
      { id: "sh2", name: "Supérieure", style: "oak" },
      { id: "sh3", name: "Inférieure", style: "oak" },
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
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh1", name: "Haut", style: "oak" }] }],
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

// v1.5.3 Swipe-back (popstate) & Escape interception
const winListeners = new Map();
const histStack = [{ base: true }];
sandbox.window.location = { href: "http://ha.local/bar-spiritueux/bar" };
sandbox.window.addEventListener = (type, fn, capture) => {
  if (!winListeners.has(type)) winListeners.set(type, []);
  winListeners.get(type).push({ fn, capture: !!capture });
};
sandbox.window.removeEventListener = (type, fn, capture) => {
  const arr = winListeners.get(type) || [];
  winListeners.set(type, arr.filter((x) => x.fn !== fn || x.capture !== !!capture));
};
const fireWinEvent = (type, extra = {}) => {
  let stopped = false;
  const ev = { ...extra, stopImmediatePropagation() { stopped = true; }, preventDefault() {} };
  for (const h of [...(winListeners.get(type) || [])]) {
    if (stopped) break;
    h.fn(ev);
  }
  return stopped;
};
let backCalls = 0;
sandbox.window.history = {
  get state() { return histStack[histStack.length - 1]; },
  pushState(state) { histStack.push(state); },
  back() {
    backCalls += 1;
    if (histStack.length > 1) histStack.pop();
    fireWinEvent("popstate", { state: histStack[histStack.length - 1] });
  },
};

const navCard = new Card();
navCard.setConfig({ title: "Mon Bar" });
navCard._data = navCard._projectData(raw);
navCard.connectedCallback();

// 1. Open modal -> pushes 1 synthetic state; switching modal keeps depth at 1
navCard._openModal("detail", { spirit: raw.spirits[0] });
assert.strictEqual(histStack.length, 2, "Opening modal pushes 1 history entry");
navCard._openModal("barman", {});
assert.strictEqual(histStack.length, 2, "Re-opening/switching modal keeps single history entry");

// 2. Swipe back (browser popstate) closes modal and stops propagation without leaving dashboard
const stoppedOnModalBack = fireWinEvent("popstate", { state: histStack[0] });
if (histStack.length > 1) histStack.pop();
assert.strictEqual(stoppedOnModalBack, true, "Swipe-back stops popstate propagation when modal is open");
assert.strictEqual(navCard._modal, null, "Swipe-back closes active modal");
assert.strictEqual(navCard._navStack.length, 0, "Navigation stack emptied after modal back");

// 3. Explicit close button pops synthetic history and ignores its own popstate
navCard._openModal("journal", {});
const prevBackCalls = backCalls;
navCard._closeModal();
assert.strictEqual(navCard._modal, null, "Explicit close removes modal");
assert.strictEqual(backCalls, prevBackCalls + 1, "Explicit close calls history.back() to clean synthetic state");
assert.strictEqual(histStack.length, 1, "History depth restored after explicit close");

// 4. Nested Guest Mode + Detail modal -> 1st swipe back closes modal, 2nd exits guest mode, 3rd passes through
navCard._guestMode = true;
navCard._pushNavLayer("guest");
navCard._openModal("detail", { spirit: raw.spirits[0] });
assert.strictEqual(histStack.length, 3, "Guest + Modal pushes 2 synthetic layers");
assert.strictEqual(fireWinEvent("popstate"), true, "1st swipe back intercepted");
assert.strictEqual(navCard._modal, null, "1st swipe back closes detail modal");
assert.strictEqual(navCard._guestMode, true, "1st swipe back keeps Guest Mode active");
assert.strictEqual(fireWinEvent("popstate"), true, "2nd swipe back intercepted");
assert.strictEqual(navCard._guestMode, false, "2nd swipe back exits Guest Mode");
assert.strictEqual(fireWinEvent("popstate"), false, "3rd swipe back passes through to HA router");

// 5. Escape key closes active modal; disconnectedCallback cleans up without calling history.back()
navCard._openModal("settings", {});
assert.ok(navCard._modal, "Settings modal opened");
fireWinEvent("keydown", { key: "Escape" });
assert.strictEqual(navCard._modal, null, "Escape closes active modal");

navCard._openModal("detail", { spirit: raw.spirits[0] });
const backBeforeDisconnect = backCalls;
navCard.disconnectedCallback();
assert.strictEqual(navCard._modal, null, "disconnectedCallback cleans up modal DOM");
assert.strictEqual(backCalls, backBeforeDisconnect, "disconnectedCallback never calls history.back()");

// v1.6.0 Styled touch-friendly camera/file upload dropzones & 2x2 add tabs
assert.ok(addHtml.includes('class="spm-tabs spm-tabs--grid"') && addHtml.includes('class="spm-upload"') && addHtml.includes("Appuyer pour"), "Add modal uses 2x2 grid tabs and custom French upload dropzones");
assert.ok(bmV13Html.includes('class="spm-upload spm-upload--compact"') && invHtml.includes('class="spm-upload"'), "Caviste and Inventory modals use styled upload dropzones instead of bare inputs");

// v1.6.1 Move bottle across shelves: detail selector, edit form selector & drag-and-drop
assert.ok(detOpened.includes('id="det-move-shelf"') && !guestCard._detailHTML(raw.spirits[0]).includes('id="det-move-shelf"'), "Detail modal shows quick-move shelf selector only when not in guest mode");
const editHtml = card._addModalHTML({ edit: raw.spirits[0] });
assert.ok(editHtml.includes('id="f-bar"') && editHtml.includes('id="f-shelf"') && !editHtml.includes('id="f-qty"'), "Edit modal exposes bar and shelf selectors without quantity");
assert.ok(shadowHtml.includes('draggable="true"') && shadowHtml.includes('data-shelf-id="sh1"'), "Shelf slots and shelves support drag-and-drop attributes");

// v1.7.0 Full English i18n mode (via hass.locale/language and explicit config.language)
const enCard = new Card();
enCard._hass = { language: "en" };
enCard.setConfig({ title: "Spiritueux" });
enCard._data = enCard._projectData(raw);
enCard._render();
const enShadow = enCard.shadowRoot.innerHTML;
assert.ok(
  enShadow.includes("Bottles") &&
  enShadow.includes("Opened") &&
  enShadow.includes("To finish") &&
  enShadow.includes("Value") &&
  enShadow.includes("AI Bartender") &&
  enShadow.includes("Shelves") &&
  enShadow.includes("List") &&
  enShadow.includes("btl."),
  "Main card renders English KPIs, action dock, view toggle, and shelf unit"
);

enCard._view = "list";
enCard._render();
assert.ok(
  enCard.shadowRoot.innerHTML.includes("All categories") && enCard.shadowRoot.innerHTML.includes("Value ↓"),
  "List view filters and sort dropdown render in English"
);

const enGuestCard = new Card();
enGuestCard.setConfig({ guest_mode: true, language: "en" });
enGuestCard._data = enGuestCard._projectData({
  ...raw,
  favorite_cocktails: [{ id: "fc1", name: "Old Fashioned", glass: "Rocks", bar_ingredients: "Bourbon", garnish: "Orange peel" }],
});
enGuestCard._render();
const enGuestHtml = enGuestCard.shadowRoot.innerHTML;
assert.ok(
  enGuestHtml.includes("Bar Menu —") &&
  enGuestHtml.includes("House Cocktails") &&
  enGuestHtml.includes("Garnish: Orange peel") &&
  enGuestHtml.includes("🔓 Open"),
  "Guest mode renders in English with house cocktails and garnish label"
);

enGuestCard._guestMode = false;
enGuestCard.setConfig({ language: "en" });
const enAddHtml = enGuestCard._addModalHTML({});
assert.ok(
  enAddHtml.includes("🥃 Add Spirit") &&
  enAddHtml.includes("📷 Photo AI") &&
  enAddHtml.includes("🏷️ Barcode") &&
  enAddHtml.includes("✍️ Form") &&
  enAddHtml.includes("Full name *"),
  "Add modal renders tabs and form fields in English"
);

const enSpirit = {
  ...raw.spirits[0],
  status: "opened",
  fill_level: 50,
  price: 80,
  estimated_value: 80,
  aroma_profile: "Peaty:50|Woody:30|Maritime:20",
};
const enDetHtml = enCard._detailHTML(enSpirit);
assert.ok(
  enDetHtml.includes("Remaining value:") &&
  enDetHtml.includes("Flavor Profile") &&
  enDetHtml.includes("Peaty") &&
  enDetHtml.includes("Woody") &&
  enDetHtml.includes("Maritime") &&
  enDetHtml.includes("Open —") || enDetHtml.includes("Opened bottle"),
  "Detail modal translates headers, value badge, conservation banner, and English aroma profile"
);
assert.ok(enDetHtml.includes("Opened bottle"), "Detail modal shows Opened bottle header in English");
assert.ok(enDetHtml.includes("Flavor Profile") && enDetHtml.includes("Peaty") && enDetHtml.includes("Maritime"), "Detail modal maps English aroma axes");

const enTasteHtml = enCard._tastingFormHTML(enSpirit);
assert.ok(enTasteHtml.includes("Tasting —") && enTasteHtml.includes("Serve mode") && enTasteHtml.includes("⏳ Rate later"), "Tasting modal renders in English");

const enRelHtml = enCard._releaseHTML(enSpirit);
assert.ok(enRelHtml.includes("🤝 Sell / Gift") && enRelHtml.includes("Confirm removal"), "Release modal renders in English");

const enBmHtml = enCard._barmanHTML();
assert.ok(
  enBmHtml.includes("AI Bartender &amp; Advice") || enBmHtml.includes("AI Bartender & Advice"),
  "Barman modal header renders in English"
);
assert.ok(enBmHtml.includes("🥃 What to drink?") && enBmHtml.includes("🛒 Bottle Shop") && enBmHtml.includes("🎯 Audit my collection"), "Barman modal tabs/sections render in English");

const enCkReady = enCard._renderCocktailCard({ name: "Sazerac", bar_ingredients: "Rye", recipe: "Stir", missing_ingredients: [] }, { mode: "ai", idx: 0, isFav: false });
const enCkMiss = enCard._renderCocktailCard({ name: "Daiquiri", bar_ingredients: "Rum", recipe: "Shake", missing_ingredients: ["Fresh lime juice"] }, { mode: "ai", idx: 1, isFav: true });
assert.ok(enCkReady.includes("✅ Ready to make") && enCkMiss.includes("🛒 Missing 1") && enCkMiss.includes("⚠️ You are missing:") && enCkMiss.includes("★ Favorite"), "Cocktail cards render ready/missing/favorite badges in English");

const enJrnHtml = enCard._journalHTML();
assert.ok(enJrnHtml.includes("Journal, Infinity &amp; Palate") && enJrnHtml.includes("♾️ Infinity"), "Journal modal renders in English");

const enInvHtml = enCard._inventoryModalHTML();
assert.ok(enInvHtml.includes("Visual Bar Inventory") && enInvHtml.includes("never completed"), "Inventory modal renders in English");

const enSetHtml = enCard._settingsHTML();
assert.ok(enSetHtml.includes("Bar Settings") || enSetHtml.includes("Manage Bar"), "Settings modal renders in English");
assert.ok(!enSetHtml.includes("cap."), "Settings modal no longer displays static shelf capacity");
assert.ok(enSetHtml.includes("btl."), "Settings modal displays live bottle count per shelf in English");

// Dynamic shelf counters: unfiltered shows "N bout." without "/ 12", filtered shows "k / N bout."
assert.ok(soonHtml.includes("<span>2 bout.</span>") && !soonHtml.includes("/ 12"), "Unfiltered shelf shows dynamic bottle count without fixed capacity");
soonCard._quickFilter = "urgent";
soonCard._render();
assert.ok(soonCard.shadowRoot.innerHTML.includes("<span>1 / 2 bout.</span>"), "Filtered shelf shows matched / total bottles on shelf");
assert.ok(soonCard._settingsHTML().includes("2 bout.") && !soonCard._settingsHTML().includes("cap."), "Settings modal shows dynamic bottle count per shelf in French");

// Inline bar & shelf rename UI (works even with a single bar / single shelf, FR & EN)
const singleSetHtml = soonCard._settingsHTML();
assert.ok(singleSetHtml.includes('data-shedit="sh1"') && singleSetHtml.includes('data-bedit="main"'), "Single shelf and single bar still expose inline rename buttons");
const editShelfHtml = soonCard._settingsHTML({ editShelfId: "sh1" });
assert.ok(
  editShelfHtml.includes('id="st-shedit-name"')
    && editShelfHtml.includes('value="Haut"')
    && editShelfHtml.includes('id="st-shedit-style"')
    && editShelfHtml.includes('id="st-shedit-save"')
    && editShelfHtml.includes('id="st-shedit-cancel"'),
  "Shelf inline edit renders name input, style selector, save and cancel buttons"
);
const editBarHtml = soonCard._settingsHTML({ editBarId: "main" });
assert.ok(
  editBarHtml.includes('id="st-bedit-name"')
    && editBarHtml.includes('value="Mon Bar"')
    && editBarHtml.includes('id="st-bedit-save"')
    && editBarHtml.includes('id="st-bedit-cancel"'),
  "Bar inline edit renders name input, save and cancel buttons"
);
assert.ok(enCard._settingsHTML().includes('title="Rename"') && enCard._settingsHTML({ editBarId: "main" }).includes('title="Save"'), "Inline rename buttons translate in English");

// Bind test: saving shelf edit invokes update_shelf, saving bar edit invokes rename_bar
const calledServices = [];
const mockRenameCard = new Card();
mockRenameCard.setConfig({ title: "Mon Bar" });
mockRenameCard._data = soonCard._data;
mockRenameCard._openModal = () => {};
mockRenameCard._showToast = () => {};
mockRenameCard._callService = async (svc, payload) => { calledServices.push({ svc, payload }); return true; };

const makeMockBox = (values) => {
  const listeners = {};
  return {
    querySelector(sel) {
      if (sel in values) return { value: values[sel], addEventListener(ev, fn) { listeners[sel + ":" + ev] = fn; }, focus() {}, select() {} };
      return { addEventListener(ev, fn) { listeners[sel + ":" + ev] = fn; } };
    },
    querySelectorAll() { return []; },
    async trigger(sel, ev = "click") { if (listeners[sel + ":" + ev]) await listeners[sel + ":" + ev]({ key: "Enter", preventDefault() {}, stopPropagation() {} }); },
  };
};

const shelfBox = makeMockBox({ "#st-shedit-name": "Étagère Haute", "#st-shedit-style": "walnut" });
mockRenameCard._bindSettingsModal(shelfBox, { editShelfId: "sh1" });
await shelfBox.trigger("#st-shedit-save");
assert.deepEqual(calledServices[0], {
  svc: "update_shelf",
  payload: { bar_id: "main", shelf_id: "sh1", name: "Étagère Haute", style: "walnut" },
}, "Saving shelf rename calls update_shelf with bar_id, shelf_id, name, style");

const barBox = makeMockBox({ "#st-bedit-name": "Bar du Salon" });
mockRenameCard._bindSettingsModal(barBox, { editBarId: "main" });
await barBox.trigger("#st-bedit-save");
assert.deepEqual(calledServices[1], {
  svc: "rename_bar",
  payload: { bar_id: "main", name: "Bar du Salon" },
}, "Saving bar rename calls rename_bar with bar_id and name");

// Anti-XSS regression: HTML metacharacters in spirit fields must be escaped everywhere
const xssPayload = '<img src=x onerror="alert(1)">';
const xssSpirit = {
  id: "sp_xss",
  bar_id: "main",
  shelf_id: "sh1",
  position: 0,
  name: `Whisky ${xssPayload}`,
  category: "whisky",
  substyle: `Single Malt ${xssPayload}`,
  region: `Islay ${xssPayload}`,
  age: `12 ${xssPayload}`,
  abv: 46,
  tasting_notes: `Notes ${xssPayload}`,
  status: "opened",
  fill_level: 75,
};
const xssCard = new Card();
xssCard.setConfig({ title: "Mon Bar" });
xssCard._data = xssCard._projectData({
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh1", name: "Haut", style: "oak" }] }],
  spirits: [xssSpirit],
  tasting_log: [],
  exit_log: [],
});
xssCard._render();
const xssShelfHtml = xssCard.shadowRoot.innerHTML;
xssCard._view = "list";
xssCard._render();
const xssListHtml = xssCard.shadowRoot.innerHTML;
xssCard._guestMode = true;
xssCard._render();
const xssGuestHtml = xssCard.shadowRoot.innerHTML;
const xssDetailHtml = xssCard._detailHTML(xssSpirit);
for (const [label, html] of [
  ["shelf", xssShelfHtml],
  ["list", xssListHtml],
  ["guest", xssGuestHtml],
  ["detail", xssDetailHtml],
]) {
  assert.ok(!html.includes("<img src=x"), `XSS payload must be escaped in ${label} view`);
  assert.ok(html.includes("&lt;img src=x"), `Escaped entity must appear in ${label} view`);
}

// v1.10.0 Guest Mode layout: badge sits under bottle inside .sp-lrow-left, no .sp-lrow-right
assert.ok(
  xssGuestHtml.includes('class="sp-lrow sp-lrow--guest"')
    && xssGuestHtml.includes('class="sp-lrow-left"')
    && !xssGuestHtml.includes('class="sp-lrow-right"')
    && xssGuestHtml.includes('class="sp-lrow-notes"'),
  "Guest Mode stacks bottle and status badge on the left and removes right column"
);
const gCardOpts = new Card();
gCardOpts.setConfig({ title: "Bar", guest_mode: true, guest_show_status: false, guest_only_opened: true });
gCardOpts._guestMode = true;
gCardOpts._data = gCardOpts._projectData({
  bars: [{ id: "main", name: "Salon", shelves: [{ id: "sh1", name: "Haut", style: "oak" }] }],
  spirits: [
    { id: "o1", bar_id: "main", shelf_id: "sh1", name: "Open Bottle", category: "whisky", status: "opened", fill_level: 60 },
    { id: "s1", bar_id: "main", shelf_id: "sh1", name: "Sealed Bottle", category: "whisky", status: "sealed", fill_level: 100 },
  ],
  tasting_log: [],
  exit_log: [],
});
gCardOpts._render();
const gOptHtml = gCardOpts.shadowRoot.innerHTML;
assert.ok(gOptHtml.includes("Open Bottle") && !gOptHtml.includes("Sealed Bottle"), "guest_only_opened filters out sealed bottles");
assert.ok(!gOptHtml.includes("guest_open_badge") && !gOptHtml.includes("Ouverte</span>"), "guest_show_status: false hides status badge");
assert.ok(gOptHtml.includes("sp-lrow-left--nobadge"), "guest_show_status: false shrinks left bottle column");

// v1.10.0 Visual shape picker (14 silhouettes, FR & EN labels, no <select id="f-shape">)
const formAddHtml = modalCard._addModalHTML({ edit: { id: "x", name: "Nikka FTB", category: "whisky", bottle_shape: "square", liquid_color: "#b86a1f" } });
assert.ok(!formAddHtml.includes('<select class="spm-select" id="f-shape">'), "Shape field replaced select dropdown with visual picker");
assert.ok(formAddHtml.includes('id="f-shape" value="square"') && formAddHtml.includes('data-shape="square"') && formAddHtml.includes('data-shape="potstill"'), "Visual shape picker renders all 14 shapes including square and potstill");
assert.ok(formAddHtml.includes("Carrée") && formAddHtml.includes("Alambic") && formAddHtml.includes("Apothicaire"), "Shape labels render in French");
assert.equal((formAddHtml.match(/data-shape="/g) || []).length, 14, "Visual shape picker renders exactly 14 bottle silhouettes");
const enFormAddHtml = enCard._addModalHTML({ edit: { id: "x", name: "Nikka FTB", category: "whisky", bottle_shape: "potstill" } });
assert.ok(enFormAddHtml.includes("Square") && enFormAddHtml.includes("Pot Still") && enFormAddHtml.includes("Apothecary"), "Shape labels render in English");

// v1.10.0 Color themes: _projectData preserves theme, data.theme default, YAML override, Guest Mode, and Settings swatch click
const thCard = new Card();
thCard.setConfig({ title: "Bar" });
thCard._data = thCard._projectData({ bars: [{ id: "main", name: "Bar", shelves: [{ id: "sh1", name: "H", style: "oak" }] }], spirits: [], theme: "emerald" });
assert.equal(thCard._data.theme, "emerald", "_projectData must preserve backend theme");
thCard._render();
assert.ok(thCard.shadowRoot.innerHTML.includes('<div class="sp-card" data-theme="emerald">'), "Card root applies persisted backend theme");
thCard._guestMode = true;
thCard._render();
assert.ok(thCard.shadowRoot.innerHTML.includes('<div class="sp-card" data-theme="emerald">'), "Guest Mode applies persisted backend theme");
thCard._guestMode = false;
thCard.setConfig({ title: "Bar", theme: "cream" });
thCard._render();
assert.ok(thCard.shadowRoot.innerHTML.includes('<div class="sp-card" data-theme="cream">'), "Card YAML theme overrides persisted backend theme");
const thSetHtml = thCard._settingsHTML();
assert.equal((thSetHtml.match(/data-theme-pick="/g) || []).length, 5, "Settings modal renders 5 theme swatches");
assert.ok(thSetHtml.includes("Surchargé par la configuration YAML"), "Settings modal hints when YAML overrides theme");

// Click binding test: picking midnight calls set_theme, persists via _projectData, shows toast on body, reopens Settings with midnight active
const thCalls = [];
let reopenedSettings = false;
const thClickCard = new Card();
thClickCard.setConfig({ title: "Bar" });
thClickCard._data = thClickCard._projectData({ bars: [{ id: "main", name: "Bar", shelves: [{ id: "sh1", name: "H", style: "oak" }] }], spirits: [], theme: "speyside" });
const bodyAppended = [];
const origAppend = sandbox.document.body.appendChild;
sandbox.document.body.appendChild = (el) => { bodyAppended.push(el); };
thClickCard._callService = async (svc, payload) => {
  thCalls.push({ svc, payload });
  thClickCard._data = thClickCard._projectData({ bars: thClickCard._data.bars, spirits: [], theme: payload.theme });
  return true;
};
thClickCard._openModal = (t) => { if (t === "settings") reopenedSettings = true; };
let midnightClick = null;
const thBox = {
  querySelector() { return null; },
  querySelectorAll(sel) {
    if (sel === "[data-theme-pick]") {
      return [{ dataset: { themePick: "midnight" }, addEventListener(ev, fn) { if (ev === "click") midnightClick = fn; } }];
    }
    return [];
  },
};
thClickCard._bindSettingsModal(thBox, {});
assert.ok(midnightClick, "Theme swatch click listener bound");
await midnightClick();
sandbox.document.body.appendChild = origAppend;
assert.deepEqual(thCalls[0], { svc: "set_theme", payload: { theme: "midnight" } }, "Clicking swatch calls set_theme");
assert.equal(thClickCard._themeId(), "midnight", "Card theme updates to midnight after _projectData");
assert.ok(reopenedSettings, "Settings modal reopens after saving theme");
assert.ok(bodyAppended.some((el) => el.id === "sp-global-toast"), "Toast renders on document.body above modal overlay");
assert.ok(thClickCard._settingsHTML().includes('class="spm-theme-btn active" data-theme-pick="midnight"'), "Active theme swatch highlights midnight");

// v1.10.0 Guest Mode options persisted in Bar Settings (with optional YAML overrides)
const gSetCard = new Card();
gSetCard.setConfig({ title: "Bar", guest_mode: true });
gSetCard._data = gSetCard._projectData({
  bars: [{ id: "main", name: "Salon", shelves: [{ id: "sh1", name: "Haut", style: "oak" }] }],
  spirits: [
    { id: "o1", bar_id: "main", shelf_id: "sh1", name: "Open Bottle", category: "whisky", status: "opened", fill_level: 60 },
    { id: "s1", bar_id: "main", shelf_id: "sh1", name: "Sealed Bottle", category: "whisky", status: "sealed", fill_level: 100 },
  ],
  guest_show_status: false,
  guest_only_opened: true,
});
assert.equal(gSetCard._data.guest_show_status, false, "_projectData preserves guest_show_status: false");
assert.equal(gSetCard._data.guest_only_opened, true, "_projectData preserves guest_only_opened: true");
gSetCard._render();
const gBackendHtml = gSetCard.shadowRoot.innerHTML;
assert.ok(gBackendHtml.includes("Open Bottle") && !gBackendHtml.includes("Sealed Bottle"), "Backend guest_only_opened filters sealed bottles without YAML");
assert.ok(gBackendHtml.includes('class="sp-lrow-left sp-lrow-left--nobadge"') && !gBackendHtml.includes("Ouverte</span>"), "Backend guest_show_status: false hides status badge without YAML");
const gSetHtmlFr = gSetCard._settingsHTML();
assert.ok(gSetHtmlFr.includes("Mode invité (carte du bar)") && gSetHtmlFr.includes('id="st-guest-status"') && gSetHtmlFr.includes('id="st-guest-opened"'), "Settings modal renders Guest Mode toggles in French");
assert.ok(!gSetHtmlFr.includes('id="st-guest-status" checked') && gSetHtmlFr.includes('id="st-guest-opened" checked'), "Toggle states reflect persisted backend flags");
const gSetHtmlEn = enCard._settingsHTML();
assert.ok(gSetHtmlEn.includes("Guest Mode (Bar Menu)") && gSetHtmlEn.includes("Show status badge (Open / On request)") && gSetHtmlEn.includes("Show only opened bottles"), "Settings modal renders Guest Mode toggles in English");
// YAML override wins over backend
gSetCard.setConfig({ title: "Bar", guest_mode: true, guest_show_status: true, guest_only_opened: false });
gSetCard._render();
assert.ok(gSetCard.shadowRoot.innerHTML.includes("Sealed Bottle") && !gSetCard.shadowRoot.innerHTML.includes('class="sp-lrow-left sp-lrow-left--nobadge"'), "YAML guest options override persisted backend options");
assert.ok(gSetCard._settingsHTML().includes("Surchargé par la configuration YAML"), "Settings hints when YAML overrides Guest Mode options");
// Bind test: toggling #st-guest-status and #st-guest-opened calls set_guest_options and shows toast
const gOptCalls = [];
const gToasts = [];
const gBindCard = new Card();
gBindCard.setConfig({ title: "Bar" });
gBindCard._data = gSetCard._data;
gBindCard._callService = async (svc, payload) => { gOptCalls.push({ svc, payload }); return true; };
gBindCard._showToast = (kind, msg) => gToasts.push({ kind, msg });
gBindCard._openModal = () => {};
const gListeners = {};
const gBox = {
  querySelector(sel) {
    if (sel === "#st-guest-status" || sel === "#st-guest-opened") {
      return { addEventListener(ev, fn) { gListeners[sel + ":" + ev] = fn; } };
    }
    return null;
  },
  querySelectorAll() { return []; },
};
gBindCard._bindSettingsModal(gBox, {});
await gListeners["#st-guest-status:change"]({ target: { checked: false } });
await gListeners["#st-guest-opened:change"]({ target: { checked: true } });
assert.deepEqual(gOptCalls, [
  { svc: "set_guest_options", payload: { guest_show_status: false } },
  { svc: "set_guest_options", payload: { guest_only_opened: true } },
], "Toggling Guest Mode switches calls set_guest_options");
assert.equal(gToasts.length, 2, "Guest Mode toggle shows confirmation toast");

console.log("ALL SPIRITUEUX JS CARD TESTS PASSED");
