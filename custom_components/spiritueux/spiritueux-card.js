/**
 * Spiritueux Card v1.11.1
 * Spirits collection manager for Home Assistant (FR / EN)
 */

const DOMAIN = "spiritueux";
const CARD_VERSION = "1.11.1";

const CATEGORIES = {
  whisky:   { label: "Whisky",                label_en: "Whisky",             emoji: "🥃", shape: "whisky",   color: "#c97b2b", open_months: 24, low_fill_months: 6 },
  rum:      { label: "Rhum",                  label_en: "Rum",                emoji: "🏴‍☠️", shape: "rum",      color: "#9e4f1e", open_months: 24, low_fill_months: 6 },
  gin:      { label: "Gin",                   label_en: "Gin",                emoji: "🌿", shape: "gin",      color: "#5ea8a7", open_months: 24, low_fill_months: 8 },
  vodka:    { label: "Vodka",                 label_en: "Vodka",              emoji: "❄️", shape: "tall",     color: "#8cb8d6", open_months: 36, low_fill_months: 12 },
  cognac:   { label: "Cognac & Armagnac",     label_en: "Cognac & Armagnac",  emoji: "🪵", shape: "decanter", color: "#a84a18", open_months: 24, low_fill_months: 6 },
  tequila:  { label: "Tequila & Mezcal",      label_en: "Tequila & Mezcal",   emoji: "🌵", shape: "tequila",  color: "#c4a35a", open_months: 24, low_fill_months: 6 },
  liqueur:  { label: "Liqueur & Crème",       label_en: "Liqueur & Cream",    emoji: "🍯", shape: "liqueur",  color: "#b85c8a", open_months: 12, low_fill_months: 4 },
  vermouth: { label: "Vermouth & Apéritif",   label_en: "Vermouth & Aperitif",emoji: "🫒", shape: "wine",     color: "#9b2335", open_months: 3,  low_fill_months: 1 },
  brandy:   { label: "Calvados & Eau-de-vie", label_en: "Brandy & Eau-de-vie",emoji: "🍏", shape: "tall",     color: "#c4842b", open_months: 24, low_fill_months: 6 },
  other:    { label: "Autre spiritueux",      label_en: "Other Spirit",       emoji: "🍾", shape: "whisky",   color: "#8c7b6b", open_months: 18, low_fill_months: 6 },
};

const AROMA_AXES = ["Tourbé", "Boisé", "Fruité", "Épicé", "Floral", "Gourmand", "Marin", "Agrumes"];
const AROMA_LABELS_EN = {
  Tourbé: "Peaty",
  Boisé: "Woody",
  Fruité: "Fruity",
  Épicé: "Spicy",
  Floral: "Floral",
  Gourmand: "Rich & Sweet",
  Marin: "Maritime",
  Agrumes: "Citrus",
};
const COUNTRY_CANON = {
  be: { fr: "Belgique", en: "Belgium", aliases: ["belgique", "belgium", "belgie"] },
  gb_sct: { fr: "Écosse", en: "Scotland", aliases: ["ecosse", "scotland"] },
  ie: { fr: "Irlande", en: "Ireland", aliases: ["irlande", "ireland"] },
  gb_eng: { fr: "Angleterre", en: "England", aliases: ["angleterre", "england"] },
  gb: { fr: "Royaume-Uni", en: "United Kingdom", aliases: ["royaume-uni", "royaume uni", "united kingdom", "uk", "great britain", "grande-bretagne"] },
  fr: { fr: "France", en: "France", aliases: ["france"] },
  jp: { fr: "Japon", en: "Japan", aliases: ["japon", "japan"] },
  us: { fr: "États-Unis", en: "United States", aliases: ["etats-unis", "etats unis", "usa", "us", "u.s.", "u.s.a.", "united states", "united states of america"] },
  ca: { fr: "Canada", en: "Canada", aliases: ["canada"] },
  es: { fr: "Espagne", en: "Spain", aliases: ["espagne", "spain"] },
  it: { fr: "Italie", en: "Italy", aliases: ["italie", "italy"] },
  de: { fr: "Allemagne", en: "Germany", aliases: ["allemagne", "germany", "deutschland"] },
  hr: { fr: "Croatie", en: "Croatia", aliases: ["croatie", "croatia"] },
  pl: { fr: "Pologne", en: "Poland", aliases: ["pologne", "poland"] },
  fi: { fr: "Finlande", en: "Finland", aliases: ["finlande", "finland"] },
  se: { fr: "Suède", en: "Sweden", aliases: ["suede", "sweden"] },
  no: { fr: "Norvège", en: "Norway", aliases: ["norvege", "norway"] },
  dk: { fr: "Danemark", en: "Denmark", aliases: ["danemark", "denmark"] },
  nl: { fr: "Pays-Bas", en: "Netherlands", aliases: ["pays-bas", "pays bas", "netherlands", "holland", "hollande"] },
  ch: { fr: "Suisse", en: "Switzerland", aliases: ["suisse", "switzerland"] },
  at: { fr: "Autriche", en: "Austria", aliases: ["autriche", "austria"] },
  pt: { fr: "Portugal", en: "Portugal", aliases: ["portugal"] },
  gr: { fr: "Grèce", en: "Greece", aliases: ["grece", "greece"] },
  ru: { fr: "Russie", en: "Russia", aliases: ["russie", "russia"] },
  do: { fr: "République dominicaine", en: "Dominican Republic", aliases: ["republique dominicaine", "dominican republic", "dom. rep."] },
  pr: { fr: "Porto Rico", en: "Puerto Rico", aliases: ["porto rico", "puerto rico"] },
  jm: { fr: "Jamaïque", en: "Jamaica", aliases: ["jamaique", "jamaica"] },
  bb: { fr: "Barbade", en: "Barbados", aliases: ["barbade", "barbados"] },
  cu: { fr: "Cuba", en: "Cuba", aliases: ["cuba"] },
  mq: { fr: "Martinique", en: "Martinique", aliases: ["martinique"] },
  gp: { fr: "Guadeloupe", en: "Guadeloupe", aliases: ["guadeloupe"] },
  mu: { fr: "Île Maurice", en: "Mauritius", aliases: ["ile maurice", "mauritius", "maurice"] },
  mx: { fr: "Mexique", en: "Mexico", aliases: ["mexique", "mexico"] },
  gt: { fr: "Guatemala", en: "Guatemala", aliases: ["guatemala"] },
  pa: { fr: "Panama", en: "Panama", aliases: ["panama"] },
  ve: { fr: "Venezuela", en: "Venezuela", aliases: ["venezuela"] },
  co: { fr: "Colombie", en: "Colombia", aliases: ["colombie", "colombia"] },
  pe: { fr: "Pérou", en: "Peru", aliases: ["perou", "peru"] },
  br: { fr: "Brésil", en: "Brazil", aliases: ["bresil", "brazil"] },
  tt: { fr: "Trinité-et-Tobago", en: "Trinidad and Tobago", aliases: ["trinite-et-tobago", "trinite et tobago", "trinidad and tobago", "trinidad & tobago", "trinidad"] },
  tw: { fr: "Taïwan", en: "Taiwan", aliases: ["taiwan"] },
  in: { fr: "Inde", en: "India", aliases: ["inde", "india"] },
  au: { fr: "Australie", en: "Australia", aliases: ["australie", "australia"] },
  za: { fr: "Afrique du Sud", en: "South Africa", aliases: ["afrique du sud", "south africa"] },
};
const COUNTRY_ALIAS_MAP = {};
for (const [ck, meta] of Object.entries(COUNTRY_CANON)) {
  for (const a of meta.aliases) COUNTRY_ALIAS_MAP[a] = ck;
}
const FILL_LEVELS = [
  { v: 100, label: "100%", label_en: "100%" },
  { v: 75,  label: "75%",  label_en: "75%" },
  { v: 50,  label: "50%",  label_en: "50%" },
  { v: 25,  label: "25%",  label_en: "25%" },
  { v: 10,  label: "Fond", label_en: "Heel" },
];
const SHELF_STYLES = {
  oak:    "Chêne",
  walnut: "Noyer",
  brass:  "Laiton",
  slate:  "Ardoise",
};
const SHELF_STYLES_EN = {
  oak:    "Oak",
  walnut: "Walnut",
  brass:  "Brass",
  slate:  "Slate",
};
const SERVE_MODES = ["Pur", "2 gouttes d'eau", "Sur glace", "Cocktail"];
const SERVE_MODES_EN = {
  "Pur": "Neat",
  "2 gouttes d'eau": "2 drops of water",
  "Sur glace": "On the rocks",
  "Cocktail": "Cocktail",
};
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
const BARMAN_MOODS_EN = {
  "Digestif": "After-dinner sipper",
  "Apéritif": "Aperitif",
  "Au coin du feu": "By the fireside",
  "Tourbé & intense": "Peaty & bold",
  "Doux & gourmand": "Smooth & sweet",
  "Frais & fruité": "Fresh & fruity",
  "Avec chocolat noir": "With dark chocolate",
  "Avec fromage": "With cheese",
  "Avec cigare": "With a cigar",
};
const PANTRY_ITEMS = [
  ["citron_jaune", "Citron jaune", "Lemon"],
  ["citron_vert", "Citron vert", "Lime"],
  ["orange", "Orange / zeste", "Orange / peel"],
  ["sucre_sirop", "Sirop de sucre", "Simple syrup"],
  ["miel", "Miel", "Honey"],
  ["angostura", "Angostura Bitters", "Angostura Bitters"],
  ["orange_bitters", "Orange Bitters", "Orange Bitters"],
  ["vermouth_rouge", "Vermouth rouge", "Sweet Vermouth"],
  ["vermouth_sec", "Vermouth sec", "Dry Vermouth"],
  ["campari", "Campari / Aperol", "Campari / Aperol"],
  ["tonic", "Tonic", "Tonic water"],
  ["ginger_beer", "Ginger Beer", "Ginger Beer"],
  ["eau_gazeuse", "Eau gazeuse", "Club Soda"],
  ["cola", "Cola", "Cola"],
  ["menthe", "Menthe fraîche", "Fresh mint"],
  ["blanc_oeuf", "Blanc d'œuf", "Egg white"],
  ["cafe", "Espresso / Café", "Espresso / Coffee"],
  ["grenadine", "Grenadine / Orgeat", "Grenadine / Orgeat"],
];

const I18N = {
  fr: {
    shelf_default: "Étagère",
    btl_short: "bout.",
    bottles_lbl: "Bouteilles",
    opened_lbl: "Ouvertes",
    to_finish_lbl: "À finir",
    value_lbl: "Valeur",
    full_value_title: "Valeur pleine : {v} €",
    show_all_title: "Afficher toutes les bouteilles",
    filter_opened_title: "Filtrer les bouteilles ouvertes",
    finish_count_title: "{u} urgente(s) · {s} bientôt",
    guest_menu_title: "Mode Carte Invités",
    bar_settings_title: "Paramètres du bar",
    add_btn: "Ajouter",
    inventory_btn: "Inventaire",
    barman_btn: "Barman IA",
    journal_btn: "Journal",
    view_shelves: "Étagères",
    view_list: "Liste",
    filter_all: "Toutes",
    filter_opened: "Ouvertes",
    filter_sealed: "Fermées",
    filter_finish: "À finir",
    add_on_shelf_title: "Ajouter sur {name}",
    no_filter_match: "Aucune bouteille ne correspond au filtre actif.",
    all_categories: "Toutes catégories",
    search_placeholder: "🔍 Rechercher un whisky, rhum, fût, pays...",
    sort_name: "Nom A→Z",
    sort_value: "Valeur ↓",
    sort_price: "Prix ↓",
    sort_abv: "Degré ↓",
    sort_fill: "Niveau ↑",
    sort_open: "Ouverture ↑",
    no_bottles_found: "Aucune bouteille trouvée.",
    sealed_badge: "🔒 Fermée",
    guest_title: "📖 Carte du Bar — {name}",
    guest_refs: "références",
    guest_exit: "Quitter mode invités",
    guest_search: "🔍 Chercher un whisky, rhum, arôme...",
    guest_all: "Tout ({n})",
    guest_none: "Aucune bouteille ne correspond à cette recherche.",
    guest_open_badge: "🔓 Ouverte",
    guest_req_badge: "🔒 Sur demande",
    guest_house_cocktails: "🍸 Cocktails de la maison ({n})",
    guest_garnish: "Décor : {g}",
    moved_toast: "📦 {name} déplacée vers {shelf}",
    moved_short_toast: "📦 Déplacée vers {shelf}",
    err_prefix: "Erreur : {msg}",
    copied_default: "Copié dans le presse-papiers 📋",
    copy_failed: "Copie impossible sur ce navigateur.",
    edit_spirit_title: "✏️ Modifier le spiritueux",
    add_spirit_title: "🥃 Ajouter un spiritueux",
    tab_photo: "📷 Photo IA",
    tab_barcode: "🏷️ Code-barres",
    tab_search: "🔍 Recherche IA",
    tab_form: "✍️ Formulaire",
    pmode_single: "🍾 1 bouteille",
    pmode_shelf: "🥃 Étagère complète",
    photo_help_shelf: "Prenez en photo ou choisissez une photo d'étagère (idéalement 5 à 12 bouteilles) : Gemini détecte toutes les bouteilles et vous affiche une liste éditable avant l'import.",
    photo_help_single: "Prenez en photo ou sélectionnez l'étiquette d'une bouteille : Gemini identifie automatiquement le spiritueux, son degré, son prix, ses arômes et ses conseils de service.",
    target_bar: "Bar cible",
    target_shelf: "Étagère cible",
    photo_label: "Photo de la bouteille / étagère",
    upload_title: "Appuyer pour prendre une photo ou choisir un fichier",
    upload_sub: "Appareil photo · Galerie · JPG / PNG",
    barcode_help: "Saisissez le code EAN (8 à 14 chiffres) ou photographiez-le : recherche vérifiée (Open Food Facts, UPCitemdb &amp; Web — sans invention).",
    barcode_code_lbl: "Code EAN / UPC",
    search_btn: "Chercher",
    barcode_photo_lbl: "Ou photo du code-barres",
    barcode_upload_title: "Appuyer pour photographier le code-barres",
    barcode_upload_sub: "Détection navigateur + lecture IA des chiffres (iOS / Android)",
    search_query_lbl: "Nom du spiritueux à rechercher",
    search_query_ph: "ex. Lagavulin 16, Diplomatico Reserva, Monkey 47...",
    f_name: "Nom complet *",
    f_name_ph: "ex. Lagavulin 16 ans",
    f_category: "Catégorie",
    f_substyle: "Style précis",
    f_substyle_ph: "Single Malt Islay, Rhum Vieux...",
    f_brand: "Marque / Maison",
    f_distillery: "Distillerie / Producteur",
    f_country: "Pays",
    f_region: "Région",
    f_age: "Âge / Compte d'âge",
    f_age_ph: "16 ans, XO, VSOP...",
    f_abv: "Degré (% ABV)",
    f_volume: "Contenance",
    f_cask: "Fût / Vieillissement",
    f_cask_ph: "Ex-Bourbon & Sherry",
    f_price: "Prix d'achat (€)",
    f_estval: "Valeur estimée (€)",
    f_bar: "Bar",
    f_shelf: "Étagère",
    f_qty: "Quantité",
    f_status: "Statut d'ouverture",
    f_opened_opt: "🔓 Ouverte",
    f_fill: "Niveau restant (%)",
    f_odate: "Date d'ouverture",
    f_shelfmonths: "Tenue ouverte conseillée (mois)",
    f_shape: "Forme de bouteille",
    f_color: "Couleur liquide",
    f_tasting: "Notes de dégustation",
    f_aromas: "Profil aromatique (Axe:NN|...)",
    f_aromas_ph: "Tourbé:40|Boisé:25|Marin:20|Épicé:15",
    f_serving: "Conseil de service",
    f_serving_ph: "Pur dans un verre tulipe...",
    f_when: "Quand la boire",
    f_when_ph: "Digestif, apéritif...",
    f_pairings: "Accords",
    f_pairings_ph: "Chocolat noir 70%, Roquefort...",
    f_cocktails: "Idées cocktails",
    f_notes: "Notes personnelles",
    ib_summary: "🏷️ Embouteilleur indépendant (IB) &amp; Code-barres",
    f_bottler: "Embouteilleur",
    f_bottler_ph: "Hunter Laing, Duncan Taylor...",
    f_casknum: "N° de fût (Cask)",
    f_casknum_ph: "ex. 2364",
    f_botyear: "Année d'embouteillage",
    f_botyear_ph: "ex. 2024",
    f_outturn: "Tirage (Outturn)",
    f_outturn_ph: "ex. 250 bouteilles",
    f_ean: "Code-barres EAN",
    f_caskstr: "Brut de fût (Cask Strength)",
    f_natcol: "Non filtré / Couleur naturelle",
    cancel: "Annuler",
    save: "Enregistrer",
    add_to_bar: "Ajouter au bar",
    conf_high: "🟢 Haute",
    conf_medium: "🟠 À vérifier",
    conf_low: "🔴 Incertaine",
    empty_box_badge: "📦 Boîte vide ?",
    detected_selected: "<b>{total}</b> détectée(s) · <b>{checked}</b> sélectionnée(s)",
    check_all: "Tout cocher",
    hide_uncertain: "Masquer incertaines / boîtes",
    bottle_name_ph: "Nom de la bouteille",
    price_eur_ph: "Prix €",
    add_n_bottles: "💾 Ajouter {n} bouteille{s}",
    ean_invalid: "❌ Code EAN invalide (8 à 14 chiffres requis).",
    ean_reading: "⏳ Lecture du code-barres et recherche vérifiée...",
    ean_searching: "⏳ Recherche vérifiée EAN {code}...",
    ean_none: "❌ Aucun code-barres lisible sur cette photo — saisissez les chiffres ou utilisez 📷 Photo IA.",
    ean_not_found_html: "ℹ️ Code-barres <b>{code}</b> introuvable dans les bases produits (fréquent pour les distilleries artisanales ou embouteilleurs indépendants).",
    ean_fallback_photo: "📷 Identifier par photo de l'étiquette",
    ean_unknown: "❌ Code-barres non reconnu ({err}).",
    ean_found: "✅ Identifié{src} : {name}",
    ean_found_toast: "✅ Trouvé{src} : {name}",
    ean_err: "❌ Erreur lors de la recherche code-barres.",
    ean_ai_ocr: "⏳ Lecture des chiffres du code-barres par IA...",
    ean_img_err: "❌ Impossible de lire le code-barres sur l'image.",
    shelf_analyzing: "⏳ Analyse Gemini de l'étagère en cours (~10–25 s)...",
    analysis_failed: "❌ Analyse impossible ({err}).",
    shelf_none: "❌ Aucune bouteille détectée sur cette photo.",
    shelf_ready: "✅ Vérifiez, corrigez ou décochez les éléments ci-dessous avant d'ajouter.",
    single_analyzing: "⏳ Analyse Gemini de l'étiquette en cours...",
    single_ready: "✅ Bouteille reconnue ! Vérifiez les champs ci-dessous.",
    photo_err: "❌ Erreur lors de l'analyse photo.",
    select_one_named: "Sélectionnez au moins une bouteille nommée.",
    batch_added: "✅ {n} bouteille{s} ajoutée{s} au bar 🥃",
    ai_searching: "⏳ Recherche Gemini...",
    ai_unavailable: "❌ IA indisponible ({err}).",
    ai_no_results: "Aucun résultat trouvé.",
    choose_btn: "Choisir",
    network_err: "❌ Erreur réseau.",
    name_required: "Le nom est obligatoire.",
    spirit_updated: "Spiritueux mis à jour ✓",
    spirit_added: "Ajouté au bar 🥃",
    val_remaining: "Valeur restante : {rem} (pleine : {full})",
    val_full: "Valeur : {full}",
    buy_price: "Achat : {p}",
    cask_strength_badge: "🔥 Brut de fût",
    non_chill_badge: "Non filtré",
    det_service: "🥃 Service",
    det_when: "⏰ Quand la boire",
    det_pairings: "🍫 Accords",
    det_cocktails: "🍸 Cocktails",
    det_tasting: "📝 Dégustation",
    det_notes: "📌 Notes perso",
    det_opened_hdr: "🔓 Bouteille ouverte",
    det_sealed_hdr: "🔒 Bouteille fermée",
    det_fill_lbl: "Niveau restant ({fill}%)",
    det_mark_sealed: "🔒 Marquer fermée",
    det_open_now: "🔓 Ouvrir cette bouteille (100% · aujourd'hui)",
    det_move_lbl: "📍 Emplacement (déplacer vers)",
    det_aroma_profile: "Profil aromatique",
    close: "Fermer",
    det_taste_btn: "🥃 Déguster / Noter",
    det_enrich_btn: "✨ Enrichir IA",
    det_edit_btn: "✏️ Modifier",
    det_dup_btn: "📋 Dupliquer",
    det_release_btn: "🤝 Vendre / Offrir",
    opened_toast: "Bouteille marquée ouverte 🔓",
    removed_toast: "Bouteille retirée.",
    enriched_toast: "Fiche & estimation enrichies ✨",
    taste_title: "🥃 Dégustation — {name}",
    my_rating: "Ma note",
    serve_mode: "Mode de service",
    date_lbl: "Date",
    fill_after: "Niveau après dégustation",
    unchanged_opened: "Inchangé ({fill}%)",
    unchanged_sealed: "Inchangé (ouvrira à 100%)",
    finish_bottle_opt: "🏁 Bouteille terminée (retirer du bar)",
    taste_comment: "Commentaire de dégustation",
    taste_comment_ph: "Arômes perçus, avec ou sans eau, accord...",
    rate_later: "⏳ Noter plus tard",
    validate_btn: "🥃 Valider",
    taste_later_toast: "À noter plus tard dans le journal ⏳",
    taste_saved_toast: "Dégustation enregistrée 🥃",
    service_lbl: "Service",
    comment_lbl: "Commentaire",
    back_journal: "← Journal",
    taste_updated_toast: "Dégustation mise à jour ✓",
    release_title: "🤝 Vendre / Offrir — {name}",
    reason_lbl: "Motif",
    gift_opt: "🎁 Offrir (cadeau)",
    sell_opt: "💰 Vendre",
    recipient_lbl: "Destinataire / Acheteur",
    recipient_ph: "Prénom...",
    sale_price_lbl: "Prix de vente (€)",
    release_validate: "Valider la sortie",
    sale_saved_toast: "Vente enregistrée 💰",
    gift_saved_toast: "Cadeau enregistré 🎁",
    barman_title: "🍸 Barman IA & Conseils",
    all_bars: "🏛️ Tous les bars",
    this_bar_fallback: "Ce bar",
    bm_tab_rec: "🥃 Que boire ?",
    bm_tab_cocktails: "🍹 Cocktails",
    bm_tab_finish: "⏰ À finir ({n})",
    bm_tab_shop: "🛒 Caviste",
    bm_tab_audit: "🎯 Audit",
    pour_picker_title: "🎲 Pour Picker",
    pour_urgent: "À finir / À surveiller",
    pick_for_me: "Choisis pour moi",
    bm_notes_ph: "Précision libre (ex. envie de rhum épicé, dessert aux pommes...)",
    bm_opened_only: "Privilégier uniquement les bouteilles déjà ouvertes",
    bm_ask_btn: "✨ Demander au Barman",
    bm_flight_btn: "🥃 Flight (3 verres)",
    pantry_summary: "🍋 Mon garde-manger ({n} sélectionné(s))",
    ck_pref_ph: "Style souhaité (ex. frais et citronné, Old Fashioned, tiki...)",
    ck_opened_only: "Utiliser uniquement des bouteilles déjà ouvertes",
    ck_go_btn: "🍹 Proposer des cocktails",
    grp_urgent: "🔴 À finir rapidement",
    grp_soon: "🟠 À surveiller",
    grp_ok: "🟢 Ouvertes — bonne tenue",
    grp_sealed: "🔒 Fermées",
    no_bottles_scope: "Aucune bouteille dans ce périmètre.",
    shop_card_title: "🛒 Mode Caviste — vérifier avant d'acheter",
    shop_q_ph: "Nom de la bouteille (ou photo ci-dessous)",
    shop_price_ph: "Prix en rayon (€)",
    shop_upload_compact: "Appuyer pour photo / fichier",
    verify_btn: "🔍 Vérifier",
    wishlist_title: "⭐ Ma Wishlist ({n})",
    wl_ph: "Ajouter une bouteille à surveiller...",
    wl_target: "Cible : {p}",
    wl_add_bar: "+ Bar",
    wl_empty: "Aucun souhait enregistré.",
    audit_budget_lbl: "Budget indicatif par nouvelle bouteille (€)",
    audit_go_btn: "🎯 Analyser ma collection",
    ck_ready_title: "Tous les ingrédients sont dans votre bar et garde-manger",
    ck_ready_badge: "✅ Prêt à faire",
    ck_missing_badge: "🛒 Manque {n}",
    ck_copy_missing: "📋 Copier manquants",
    ck_fav_on: "★ Favori",
    ck_fav_off: "☆ Favori",
    ck_you_miss: "⚠️ Il vous manque :",
    ck_bar_lbl: "🥃 Bar :",
    ck_extra_lbl: "🍋 Compléments :",
    ck_garnish_lbl: "✨ Décor :",
    fav_cocktails_title: "⭐ Mes recettes favorites ({n})",
    fav_cocktails_empty: "Aucune recette favorite — enregistrez-en depuis les propositions ci-dessus.",
    no_bottle_filter: "Aucune bouteille dans ce filtre.",
    open_arrow: "Ouvrir →",
    no_bottle_avail: "Aucune bouteille disponible.",
    bm_thinking: "⏳ Le Barman IA sélectionne les meilleures bouteilles...",
    bm_local_fallback: "ℹ️ Recommandation locale (IA : {err}) — priorité aux bouteilles ouvertes / à finir.",
    no_rec_found: "Aucune proposition trouvée.",
    flight_min_2: "Il faut au moins 2 bouteilles pour un flight.",
    flight_creating: "⏳ Création du flight comparatif (3 verres)...",
    flight_default_title: "Flight comparatif",
    flight_glass: "Verre {n}",
    flight_focus: "👃 À comparer : {txt}",
    copied_missing_toast: "Ingrédients manquants copiés 📋",
    fav_removed_toast: "Recette retirée des favoris.",
    ck_creating: "⏳ Création de recettes sur mesure...",
    ck_total_missing: "🛒 <b>{n}</b> ingrédient(s) manquant(s) au total",
    ck_copy_all: "📋 Copier tous les manquants",
    ck_export_txt: "📥 Exporter (.txt)",
    ck_none_found: "Aucun cocktail trouvé.",
    ck_next_buy: "🎯 Prochain achat utile (débloque le plus de cocktails)",
    copy_btn: "📋 Copier",
    ck_unlocks: "débloque {u}",
    ck_copied_n: "{n} ingrédient(s) copié(s) 📋",
    ck_txt_header: "Liste de courses cocktails (Spiritueux)\n\n",
    ck_txt_filename: "courses-cocktails-",
    ck_sugg_copied: "Suggestions copiées 📋",
    fav_added_toast: "Cocktail ajouté aux favoris ⭐",
    shop_need_input: "Saisissez un nom ou choisissez une photo.",
    shop_checking: "⏳ Vérification prix &amp; doublons en cours...",
    v_deal: "🟢 Bonne affaire",
    v_fair: "🟠 Prix correct",
    v_overpriced: "🔴 Trop cher",
    v_unknown: "ℹ️ Prix à confirmer",
    d_owned: "🔴 Déjà dans votre bar !",
    d_similar: "🟠 Profil proche de vos bouteilles",
    d_new: "🟢 Nouveau style pour le bar",
    fair_price_badge: "Juste prix : {min}–{max} €",
    similar_to: "Proche de :",
    add_wishlist_btn: "⭐ + Wishlist",
    wishlist_added_toast: "Ajoutée à la wishlist ⭐",
    wishlist_moved_toast: "Transférée au bar 🥃",
    audit_running: "⏳ Audit du bar en cours...",
    audit_strengths: "✅ Points forts",
    audit_gaps: "🔍 Styles à compléter",
    journal_title: "📓 Journal, Infinity & Palais",
    j_tab_tasting: "🥃 Notes ({n})",
    j_tab_exits: "📦 Sorties ({n})",
    j_tab_infinity: "♾️ Infinity ({n})",
    j_tab_stats: "📊 Palais",
    j_tastings_cnt: "Dégustations",
    j_finished_cnt: "Terminées",
    j_avg_rating: "Note moy.",
    j_all_tastings: "Toutes ({n})",
    j_pending: "⏳ À noter ({n})",
    j_pending_short: "⏳ À noter",
    j_finished_badge: "🏁 Terminée",
    j_no_tastings: "Aucune dégustation enregistrée.",
    j_sold: "Vendues",
    j_gifted: "Offertes",
    j_cash: "Encaissé",
    j_sale: "💰 Vente",
    j_gift: "🎁 Cadeau",
    j_no_exits: "Aucune sortie enregistrée.",
    inf_new: "♾️ Nouvelle Infinity Bottle (carafe perpétuelle)",
    inf_ph: "ex. Mon Blend Tourbé",
    inf_cap_title: "Contenance (ml)",
    inf_avg_abv: "{v}% ABV moy.",
    inf_pick_src: "-- Choisir une bouteille du bar --",
    inf_ml_title: "ml versés",
    inf_finish_lbl: "Terminer",
    inf_pour_btn: "+ Verser",
    inf_empty: "Aucune Infinity Bottle pour le moment — créez-en une pour recycler vos fonds de bouteilles !",
    inf_select_src: "Sélectionnez une bouteille source.",
    inf_poured_toast: "Versé dans l'Infinity Bottle ♾️",
    stat_avg_abv: "Degré moy.",
    stat_avg_val: "Valeur moy.",
    palate_title: "👅 Mon Profil de Palais ({sub})",
    palate_sub_rated: "d'après {n} notes ≥ 4★",
    palate_sub_opened: "d'après bouteilles ouvertes",
    stat_by_cat: "🥃 Répartition par catégorie",
    stat_no_data: "Aucune donnée.",
    stat_origins: "🌍 Origines &amp; Régions",
    stat_regions: "Régions",
    inv_title: "📸 Inventaire visuel du bar",
    inv_sub_title: "Contrôle multi-photos",
    inv_last_badge: "Dernier inventaire : {d}",
    inv_never: "jamais effectué",
    inv_desc: "Sélectionnez <b>1 à 6 photos</b> de votre bar (ex. 1–2 photos par étagère). Gemini compare avec vos <b id=\"inv-bar-count\">{n}</b> bouteilles enregistrées pour repérer ouvertures, baisses de niveau, nouvelles bouteilles et absentes.",
    inv_bar_lbl: "Bar contrôlé",
    inv_photos_lbl: "Photos du bar (jusqu'à 6 images)",
    inv_upload_title: "Appuyer pour choisir 1 à 6 photos du bar",
    inv_upload_sub: "Appareil photo ou galerie · sélection multiple",
    inv_apply_btn: "💾 Appliquer l'inventaire",
    inv_levels_kpi: "📉 Niveau(x)",
    inv_new_kpi: "🆕 Nouvelle(s)",
    inv_miss_kpi: "❓ Non repérée(s)",
    inv_unchanged_kpi: "✅ Inchangée(s)",
    inv_ok_banner: "✅ Aucun écart détecté — votre inventaire est parfaitement à jour !",
    inv_changes_hdr: "📉 Ouvertures &amp; niveaux modifiés ({n})",
    inv_before: "Avant :",
    inv_new_hdr: "🆕 Nouvelles bouteilles détectées ({n})",
    inv_miss_hdr: "❓ Non repérées sur les photos ({n})",
    inv_miss_hint: "Peuvent simplement être cachées au 2e rang — cochez uniquement les bouteilles terminées.",
    inv_mark_done: "Marquer terminée",
    inv_apply_n: "💾 Appliquer ({n} changement{s})",
    inv_apply_none: "✅ Valider l'inventaire (aucun changement)",
    inv_photo_step: "⏳ Analyse photo {i} / {n} en cours...",
    inv_photo_ok: "✅ Photo {i} : {m} reconnue(s){nw}",
    inv_photo_new: " + {n} nouv.",
    inv_photo_err: "⚠️ Photo {i} : erreur",
    inv_none_ok: "❌ Aucune photo n'a pu être analysée.",
    inv_merging: "🔄 Fusion des observations avec votre bar...",
    inv_done_status: "✅ Analyse terminée ({m} / {t} bouteilles identifiées sur {p} photo(s)).",
    inv_applied_toast: "✅ Inventaire mis à jour ({u} modifiée(s), {n} ajoutée(s), {f} terminée(s))",
    set_title: "⚙️ Gérer le bar",
    set_shelves_of: "Étagères de « {name} »",
    set_rename: "Renommer",
    set_save: "Enregistrer",
    set_cancel: "Annuler",
    set_shelf_updated_toast: "✅ Étagère mise à jour",
    set_bar_renamed_toast: "✅ Bar renommé",
    set_theme_hdr: "Thème visuel",
    set_theme_yaml_hint: "Surchargé par la configuration YAML de cette carte.",
    set_theme_saved_toast: "✅ Thème appliqué",
    set_guest_hdr: "Mode invité (carte du bar)",
    set_guest_show_status: "Afficher le statut (Ouverte / Sur demande)",
    set_guest_only_opened: "Afficher uniquement les bouteilles ouvertes",
    set_guest_saved_toast: "✅ Options du mode invité enregistrées",
    all_countries: "🌍 Tous pays",
    all_regions: "📍 Régions",
    all_aromas: "👃 Arômes",
    reset_filters: "✕ Réinitialiser",
    set_backup_hdr: "Sauvegarde & export",
    set_json_export: "💾 Sauvegarde JSON",
    set_json_import: "📥 Restaurer JSON",
    set_json_exported_toast: "✅ Sauvegarde JSON téléchargée",
    set_json_invalid: "❌ Fichier JSON invalide (bars / spirits requis)",
    set_json_confirm_msg: "Restaurer {b} bar(s), {s} bouteille(s), {t} dégustation(s) ? Une copie .bak est créée automatiquement avant remplacement.",
    set_json_confirm_btn: "Confirmer la restauration",
    set_json_restored_toast: "✅ Sauvegarde restaurée ({s} bout., {t} dégust.)",
    ed_title: "Titre de la carte",
    ed_bar: "Bar affiché",
    ed_bar_all: "Tous les bars (sélecteur libre)",
    ed_lang: "Langue",
    ed_lang_auto: "Automatique (Home Assistant)",
    ed_theme: "Thème visuel",
    ed_default_settings: "Suivre les paramètres du bar",
    ed_guest_mode: "Démarrer en mode Invités (lecture seule)",
    ed_guest_status: "Mode Invités — Badge de statut",
    ed_guest_status_show: "Toujours afficher",
    ed_guest_status_hide: "Toujours masquer",
    ed_guest_opened: "Mode Invités — Bouteilles affichées",
    ed_guest_opened_only: "Bouteilles ouvertes uniquement",
    ed_guest_opened_all: "Toutes les bouteilles",
    picker_search_ph: "Filtrer la liste...",
    theme_speyside: "Speyside",
    theme_midnight: "Minuit",
    theme_emerald: "Émeraude",
    theme_graphite: "Graphite",
    theme_cream: "Clair",
    shape_whisky: "Classique",
    shape_rum: "Rhum",
    shape_gin: "Gin",
    shape_tall: "Haute",
    shape_decanter: "Carafe",
    shape_tequila: "Tequila",
    shape_liqueur: "Liqueur",
    shape_wine: "Vin",
    shape_square: "Carrée",
    shape_flask: "Flasque",
    shape_bulbous: "Ventrue",
    shape_apothecary: "Apothicaire",
    shape_slim: "Élancée",
    shape_potstill: "Alambic",
    set_up: "Monter",
    set_down: "Descendre",
    set_del: "Supprimer",
    set_new_shelf_ph: "Nouvelle étagère...",
    set_bars_hdr: "Espaces Bar ({n})",
    set_new_bar_ph: "Nouveau bar (ex. Cave à cigares, Salon)...",
    set_ai_today: "IA aujourd'hui : {c} appel(s) · {t} tokens",
    set_last_inv: "Dernier inventaire photo :",
    set_never: "jamais",
    set_enrich_all: "✨ Enrichir IA ({n})",
    set_csv: "📥 Export CSV",
    set_enriching: "⏳ Enrichissement : {d} / {t} complétée(s)...",
    set_enriched_done: "✅ {n} fiche(s) enrichie(s).",
    set_enriched_toast: "✨ {n} fiche(s) enrichie(s)",
    csv_headers: ["Nom", "Catégorie", "Style", "Pays", "Âge", "ABV", "Statut", "Niveau%", "Ouverture", "Prix", "Valeur"],
    unknown_src: "Inconnu",
  },
  en: {
    shelf_default: "Shelf",
    btl_short: "btl.",
    bottles_lbl: "Bottles",
    opened_lbl: "Opened",
    to_finish_lbl: "To finish",
    value_lbl: "Value",
    full_value_title: "Full value: {v} €",
    show_all_title: "Show all bottles",
    filter_opened_title: "Filter opened bottles",
    finish_count_title: "{u} urgent · {s} soon",
    guest_menu_title: "Guest Menu mode",
    bar_settings_title: "Bar settings",
    add_btn: "Add",
    inventory_btn: "Inventory",
    barman_btn: "AI Bartender",
    journal_btn: "Journal",
    view_shelves: "Shelves",
    view_list: "List",
    filter_all: "All",
    filter_opened: "Opened",
    filter_sealed: "Sealed",
    filter_finish: "To finish",
    add_on_shelf_title: "Add to {name}",
    no_filter_match: "No bottles match the active filter.",
    all_categories: "All categories",
    search_placeholder: "🔍 Search whisky, rum, cask, country...",
    sort_name: "Name A→Z",
    sort_value: "Value ↓",
    sort_price: "Price ↓",
    sort_abv: "ABV ↓",
    sort_fill: "Fill ↑",
    sort_open: "Opened ↑",
    no_bottles_found: "No bottles found.",
    sealed_badge: "🔒 Sealed",
    guest_title: "📖 Bar Menu — {name}",
    guest_refs: "bottles",
    guest_exit: "Exit guest mode",
    guest_search: "🔍 Search whisky, rum, flavor...",
    guest_all: "All ({n})",
    guest_none: "No bottles match this search.",
    guest_open_badge: "🔓 Open",
    guest_req_badge: "🔒 On request",
    guest_house_cocktails: "🍸 House Cocktails ({n})",
    guest_garnish: "Garnish: {g}",
    moved_toast: "📦 {name} moved to {shelf}",
    moved_short_toast: "📦 Moved to {shelf}",
    err_prefix: "Error: {msg}",
    copied_default: "Copied to clipboard 📋",
    copy_failed: "Clipboard copy unavailable on this browser.",
    edit_spirit_title: "✏️ Edit Spirit",
    add_spirit_title: "🥃 Add Spirit",
    tab_photo: "📷 Photo AI",
    tab_barcode: "🏷️ Barcode",
    tab_search: "🔍 Search AI",
    tab_form: "✍️ Form",
    pmode_single: "🍾 1 bottle",
    pmode_shelf: "🥃 Full shelf",
    photo_help_shelf: "Take or choose a shelf photo (ideally 5–12 bottles): Gemini detects every bottle and shows an editable list before import.",
    photo_help_single: "Take or choose a bottle label photo: Gemini automatically identifies the spirit, ABV, price, flavors, and serving tips.",
    target_bar: "Target bar",
    target_shelf: "Target shelf",
    photo_label: "Bottle / shelf photo",
    upload_title: "Tap to take a photo or choose a file",
    upload_sub: "Camera · Photo library · JPG / PNG",
    barcode_help: "Enter the EAN/UPC barcode (8–14 digits) or snap a photo: verified lookup (Open Food Facts, UPCitemdb &amp; Web — zero guessing).",
    barcode_code_lbl: "EAN / UPC Code",
    search_btn: "Search",
    barcode_photo_lbl: "Or barcode photo",
    barcode_upload_title: "Tap to photograph the barcode",
    barcode_upload_sub: "Browser detector + AI digit OCR (iOS / Android)",
    search_query_lbl: "Spirit name to search",
    search_query_ph: "e.g. Lagavulin 16, Diplomatico Reserva, Monkey 47...",
    f_name: "Full name *",
    f_name_ph: "e.g. Lagavulin 16 Years Old",
    f_category: "Category",
    f_substyle: "Substyle",
    f_substyle_ph: "Islay Single Malt, Aged Rum...",
    f_brand: "Brand / House",
    f_distillery: "Distillery / Producer",
    f_country: "Country",
    f_region: "Region",
    f_age: "Age statement",
    f_age_ph: "16 Years, XO, VSOP...",
    f_abv: "ABV (%)",
    f_volume: "Volume",
    f_cask: "Cask / Maturation",
    f_cask_ph: "Ex-Bourbon & Sherry",
    f_price: "Purchase price (€)",
    f_estval: "Estimated value (€)",
    f_bar: "Bar",
    f_shelf: "Shelf",
    f_qty: "Quantity",
    f_status: "Status",
    f_opened_opt: "🔓 Opened",
    f_fill: "Remaining fill (%)",
    f_odate: "Opened date",
    f_shelfmonths: "Recommended opened shelf life (months)",
    f_shape: "Bottle shape",
    f_color: "Liquid color",
    f_tasting: "Tasting notes",
    f_aromas: "Flavor profile (Axis:NN|...)",
    f_aromas_ph: "Tourbé:40|Boisé:25|Marin:20|Épicé:15",
    f_serving: "Serving advice",
    f_serving_ph: "Neat in a Glencairn glass...",
    f_when: "When to drink",
    f_when_ph: "After-dinner sipper, aperitif...",
    f_pairings: "Pairings",
    f_pairings_ph: "70% dark chocolate, aged cheese...",
    f_cocktails: "Cocktail ideas",
    f_notes: "Personal notes",
    ib_summary: "🏷️ Independent Bottler (IB) &amp; Barcode",
    f_bottler: "Independent bottler",
    f_bottler_ph: "Hunter Laing, Duncan Taylor...",
    f_casknum: "Cask number",
    f_casknum_ph: "e.g. 2364",
    f_botyear: "Bottling year",
    f_botyear_ph: "e.g. 2024",
    f_outturn: "Outturn",
    f_outturn_ph: "e.g. 250 bottles",
    f_ean: "EAN Barcode",
    f_caskstr: "Cask Strength",
    f_natcol: "Non-chill filtered / Natural color",
    cancel: "Cancel",
    save: "Save",
    add_to_bar: "Add to bar",
    conf_high: "🟢 High",
    conf_medium: "🟠 Check",
    conf_low: "🔴 Uncertain",
    empty_box_badge: "📦 Empty box?",
    detected_selected: "<b>{total}</b> detected · <b>{checked}</b> selected",
    check_all: "Check all",
    hide_uncertain: "Hide uncertain / boxes",
    bottle_name_ph: "Bottle name",
    price_eur_ph: "Price €",
    add_n_bottles: "💾 Add {n} bottle{s}",
    ean_invalid: "❌ Invalid EAN code (8–14 digits required).",
    ean_reading: "⏳ Reading barcode and running verified lookup...",
    ean_searching: "⏳ Verified lookup for EAN {code}...",
    ean_none: "❌ No readable barcode on this photo — enter digits or use 📷 Photo AI.",
    ean_not_found_html: "ℹ️ Barcode <b>{code}</b> not found in product databases (common for craft distilleries or independent bottlers).",
    ean_fallback_photo: "📷 Identify via bottle label photo",
    ean_unknown: "❌ Barcode not recognized ({err}).",
    ean_found: "✅ Identified{src}: {name}",
    ean_found_toast: "✅ Found{src}: {name}",
    ean_err: "❌ Barcode lookup failed.",
    ean_ai_ocr: "⏳ Reading barcode digits with AI...",
    ean_img_err: "❌ Could not read barcode from image.",
    shelf_analyzing: "⏳ Gemini shelf scan in progress (~10–25s)...",
    analysis_failed: "❌ Analysis failed ({err}).",
    shelf_none: "❌ No bottles detected in this photo.",
    shelf_ready: "✅ Review, adjust, or uncheck items below before importing.",
    single_analyzing: "⏳ Gemini label analysis in progress...",
    single_ready: "✅ Bottle recognized! Review fields below.",
    photo_err: "❌ Photo analysis error.",
    select_one_named: "Select at least one named bottle.",
    batch_added: "✅ {n} bottle{s} added to bar 🥃",
    ai_searching: "⏳ Searching with Gemini...",
    ai_unavailable: "❌ AI unavailable ({err}).",
    ai_no_results: "No results found.",
    choose_btn: "Select",
    network_err: "❌ Network error.",
    name_required: "Name is required.",
    spirit_updated: "Spirit updated ✓",
    spirit_added: "Added to bar 🥃",
    val_remaining: "Remaining value: {rem} (full: {full})",
    val_full: "Value: {full}",
    buy_price: "Paid: {p}",
    cask_strength_badge: "🔥 Cask Strength",
    non_chill_badge: "Non-chill filtered",
    det_service: "🥃 Serving",
    det_when: "⏰ When to drink",
    det_pairings: "🍫 Pairings",
    det_cocktails: "🍸 Cocktails",
    det_tasting: "📝 Tasting notes",
    det_notes: "📌 Personal notes",
    det_opened_hdr: "🔓 Opened bottle",
    det_sealed_hdr: "🔒 Sealed bottle",
    det_fill_lbl: "Remaining fill ({fill}%)",
    det_mark_sealed: "🔒 Mark sealed",
    det_open_now: "🔓 Open this bottle (100% · today)",
    det_move_lbl: "📍 Location (move to)",
    det_aroma_profile: "Flavor Profile",
    close: "Close",
    det_taste_btn: "🥃 Taste / Rate",
    det_enrich_btn: "✨ Enrich AI",
    det_edit_btn: "✏️ Edit",
    det_dup_btn: "📋 Duplicate",
    det_release_btn: "🤝 Sell / Gift",
    opened_toast: "Bottle marked opened 🔓",
    removed_toast: "Bottle removed.",
    enriched_toast: "Details & valuation enriched ✨",
    taste_title: "🥃 Tasting — {name}",
    my_rating: "My rating",
    serve_mode: "Serve mode",
    date_lbl: "Date",
    fill_after: "Remaining fill after pour",
    unchanged_opened: "Unchanged ({fill}%)",
    unchanged_sealed: "Unchanged (will open at 100%)",
    finish_bottle_opt: "🏁 Bottle finished (remove from bar)",
    taste_comment: "Tasting notes",
    taste_comment_ph: "Aromas noticed, with water or ice, pairing...",
    rate_later: "⏳ Rate later",
    validate_btn: "🥃 Save tasting",
    taste_later_toast: "Saved to rate later in journal ⏳",
    taste_saved_toast: "Tasting logged 🥃",
    service_lbl: "Serve",
    comment_lbl: "Notes",
    back_journal: "← Journal",
    taste_updated_toast: "Tasting updated ✓",
    release_title: "🤝 Sell / Gift — {name}",
    reason_lbl: "Reason",
    gift_opt: "🎁 Gift",
    sell_opt: "💰 Sell",
    recipient_lbl: "Recipient / Buyer",
    recipient_ph: "Name...",
    sale_price_lbl: "Sale price (€)",
    release_validate: "Confirm removal",
    sale_saved_toast: "Sale logged 💰",
    gift_saved_toast: "Gift logged 🎁",
    barman_title: "🍸 AI Bartender & Advice",
    all_bars: "🏛️ All bars",
    this_bar_fallback: "This bar",
    bm_tab_rec: "🥃 What to drink?",
    bm_tab_cocktails: "🍹 Cocktails",
    bm_tab_finish: "⏰ To finish ({n})",
    bm_tab_shop: "🛒 Bottle Shop",
    bm_tab_audit: "🎯 Audit",
    pour_picker_title: "🎲 Pour Picker",
    pour_urgent: "To finish / Watch",
    pick_for_me: "Pick for me",
    bm_notes_ph: "Free request (e.g. spiced rum mood, apple dessert...)",
    bm_opened_only: "Only pick from already opened bottles",
    bm_ask_btn: "✨ Ask AI Bartender",
    bm_flight_btn: "🥃 Tasting Flight (3)",
    pantry_summary: "🍋 My Cocktail Pantry ({n} selected)",
    ck_pref_ph: "Desired style (e.g. crisp citrus, Old Fashioned, tiki...)",
    ck_opened_only: "Only use already opened bottles",
    ck_go_btn: "🍹 Suggest cocktails",
    grp_urgent: "🔴 Drink urgently",
    grp_soon: "🟠 Watch soon",
    grp_ok: "🟢 Opened — good condition",
    grp_sealed: "🔒 Sealed",
    no_bottles_scope: "No bottles in this bar scope.",
    shop_card_title: "🛒 Bottle Shop Mode — check before buying",
    shop_q_ph: "Bottle name (or snap label below)",
    shop_price_ph: "Shelf price (€)",
    shop_upload_compact: "Tap for photo / file",
    verify_btn: "🔍 Check",
    wishlist_title: "⭐ My Wishlist ({n})",
    wl_ph: "Add a bottle to watch for...",
    wl_target: "Target: {p}",
    wl_add_bar: "+ Bar",
    wl_empty: "No wishlist items yet.",
    audit_budget_lbl: "Target budget per bottle (€)",
    audit_go_btn: "🎯 Audit my collection",
    ck_ready_title: "All ingredients are in your bar and pantry",
    ck_ready_badge: "✅ Ready to make",
    ck_missing_badge: "🛒 Missing {n}",
    ck_copy_missing: "📋 Copy missing",
    ck_fav_on: "★ Favorite",
    ck_fav_off: "☆ Favorite",
    ck_you_miss: "⚠️ You are missing:",
    ck_bar_lbl: "🥃 Bar:",
    ck_extra_lbl: "🍋 Mixers & extras:",
    ck_garnish_lbl: "✨ Garnish:",
    fav_cocktails_title: "⭐ Favorite Cocktails ({n})",
    fav_cocktails_empty: "No favorite cocktails yet — save any recipe above.",
    no_bottle_filter: "No bottles in this filter.",
    open_arrow: "Open →",
    no_bottle_avail: "No bottles available.",
    bm_thinking: "⏳ AI Bartender is selecting the best pours...",
    bm_local_fallback: "ℹ️ Local fallback (AI: {err}) — prioritizing opened / low-fill bottles.",
    no_rec_found: "No suggestions found.",
    flight_min_2: "At least 2 bottles are required for a flight.",
    flight_creating: "⏳ Building a 3-glass tasting flight...",
    flight_default_title: "Tasting Flight",
    flight_glass: "Glass {n}",
    flight_focus: "👃 Compare: {txt}",
    copied_missing_toast: "Missing ingredients copied 📋",
    fav_removed_toast: "Removed from favorites.",
    ck_creating: "⏳ Crafting custom cocktail recipes...",
    ck_total_missing: "🛒 <b>{n}</b> missing ingredient(s) total",
    ck_copy_all: "📋 Copy all missing",
    ck_export_txt: "📥 Export (.txt)",
    ck_none_found: "No cocktails found.",
    ck_next_buy: "🎯 Best next buy (unlocks the most cocktails)",
    copy_btn: "📋 Copy",
    ck_unlocks: "unlocks {u}",
    ck_copied_n: "{n} ingredient(s) copied 📋",
    ck_txt_header: "Cocktail Shopping List (Spiritueux)\n\n",
    ck_txt_filename: "cocktail-shopping-list-",
    ck_sugg_copied: "Suggestions copied 📋",
    fav_added_toast: "Cocktail saved to favorites ⭐",
    shop_need_input: "Enter a name or choose a label photo.",
    shop_checking: "⏳ Checking price fairness &amp; duplicates...",
    v_deal: "🟢 Great deal",
    v_fair: "🟠 Fair price",
    v_overpriced: "🔴 Overpriced",
    v_unknown: "ℹ️ Price unverified",
    d_owned: "🔴 Already in your bar!",
    d_similar: "🟠 Similar to bottles you own",
    d_new: "🟢 New style for your bar",
    fair_price_badge: "Fair price: {min}–{max} €",
    similar_to: "Similar to:",
    add_wishlist_btn: "⭐ + Wishlist",
    wishlist_added_toast: "Added to wishlist ⭐",
    wishlist_moved_toast: "Moved to bar 🥃",
    audit_running: "⏳ Auditing your collection...",
    audit_strengths: "✅ Strengths",
    audit_gaps: "🔍 Missing styles",
    journal_title: "📓 Journal, Infinity & Palate",
    j_tab_tasting: "🥃 Notes ({n})",
    j_tab_exits: "📦 Exits ({n})",
    j_tab_infinity: "♾️ Infinity ({n})",
    j_tab_stats: "📊 Palate",
    j_tastings_cnt: "Tastings",
    j_finished_cnt: "Finished",
    j_avg_rating: "Avg. rating",
    j_all_tastings: "All ({n})",
    j_pending: "⏳ Rate later ({n})",
    j_pending_short: "⏳ Rate later",
    j_finished_badge: "🏁 Finished",
    j_no_tastings: "No tastings logged yet.",
    j_sold: "Sold",
    j_gifted: "Gifted",
    j_cash: "Revenue",
    j_sale: "💰 Sale",
    j_gift: "🎁 Gift",
    j_no_exits: "No exits logged yet.",
    inf_new: "♾️ New Infinity Bottle (perpetual decanter)",
    inf_ph: "e.g. My Peated Blend",
    inf_cap_title: "Capacity (ml)",
    inf_avg_abv: "{v}% avg. ABV",
    inf_pick_src: "-- Choose a bottle from your bar --",
    inf_ml_title: "ml poured",
    inf_finish_lbl: "Finish bottle",
    inf_pour_btn: "+ Pour",
    inf_empty: "No Infinity Bottles yet — create one to blend bottle heels!",
    inf_select_src: "Select a source bottle.",
    inf_poured_toast: "Poured into Infinity Bottle ♾️",
    stat_avg_abv: "Avg. ABV",
    stat_avg_val: "Avg. value",
    palate_title: "👅 My Palate Profile ({sub})",
    palate_sub_rated: "from {n} ratings ≥ 4★",
    palate_sub_opened: "from opened bottles",
    stat_by_cat: "🥃 Breakdown by Category",
    stat_no_data: "No data yet.",
    stat_origins: "🌍 Origins &amp; Regions",
    stat_regions: "Regions",
    inv_title: "📸 Visual Bar Inventory",
    inv_sub_title: "Multi-photo audit",
    inv_last_badge: "Last inventory: {d}",
    inv_never: "never completed",
    inv_desc: "Select <b>1 to 6 photos</b> of your bar (e.g. 1–2 per shelf). Gemini compares against your <b id=\"inv-bar-count\">{n}</b> recorded bottles to spot openings, lower levels, new bottles, and missing ones.",
    inv_bar_lbl: "Audited bar",
    inv_photos_lbl: "Bar photos (up to 6 images)",
    inv_upload_title: "Tap to choose 1 to 6 bar photos",
    inv_upload_sub: "Camera or photo library · multiple selection",
    inv_apply_btn: "💾 Apply inventory",
    inv_levels_kpi: "📉 Fill change(s)",
    inv_new_kpi: "🆕 New bottle(s)",
    inv_miss_kpi: "❓ Not spotted",
    inv_unchanged_kpi: "✅ Unchanged",
    inv_ok_banner: "✅ No discrepancies detected — your bar inventory is up to date!",
    inv_changes_hdr: "📉 Openings &amp; changed fill levels ({n})",
    inv_before: "Before:",
    inv_new_hdr: "🆕 New bottles detected ({n})",
    inv_miss_hdr: "❓ Not spotted in photos ({n})",
    inv_miss_hint: "They may simply be hidden in a back row — only check bottles that are actually finished.",
    inv_mark_done: "Mark finished",
    inv_apply_n: "💾 Apply ({n} change{s})",
    inv_apply_none: "✅ Confirm inventory (no changes)",
    inv_photo_step: "⏳ Analyzing photo {i} / {n}...",
    inv_photo_ok: "✅ Photo {i}: {m} matched{nw}",
    inv_photo_new: " + {n} new",
    inv_photo_err: "⚠️ Photo {i}: error",
    inv_none_ok: "❌ None of the photos could be analyzed.",
    inv_merging: "🔄 Merging observations with your bar...",
    inv_done_status: "✅ Audit complete ({m} / {t} bottles identified across {p} photo(s)).",
    inv_applied_toast: "✅ Inventory updated ({u} updated, {n} added, {f} finished)",
    set_title: "⚙️ Bar Settings",
    set_shelves_of: "Shelves in \"{name}\"",
    set_rename: "Rename",
    set_save: "Save",
    set_cancel: "Cancel",
    set_shelf_updated_toast: "✅ Shelf updated",
    set_bar_renamed_toast: "✅ Bar renamed",
    set_theme_hdr: "Color theme",
    set_theme_yaml_hint: "Overridden by this card's YAML config.",
    set_theme_saved_toast: "✅ Theme applied",
    set_guest_hdr: "Guest Mode (Bar Menu)",
    set_guest_show_status: "Show status badge (Open / On request)",
    set_guest_only_opened: "Show only opened bottles",
    set_guest_saved_toast: "✅ Guest mode options saved",
    all_countries: "🌍 Countries",
    all_regions: "📍 Regions",
    all_aromas: "👃 Flavors",
    reset_filters: "✕ Reset",
    set_backup_hdr: "Backup & export",
    set_json_export: "💾 Export JSON",
    set_json_import: "📥 Restore JSON",
    set_json_exported_toast: "✅ JSON backup downloaded",
    set_json_invalid: "❌ Invalid JSON backup (bars / spirits required)",
    set_json_confirm_msg: "Restore {b} bar(s), {s} bottle(s), {t} tasting(s)? An automatic .bak snapshot is created before replacing.",
    set_json_confirm_btn: "Confirm restore",
    set_json_restored_toast: "✅ Backup restored ({s} btl., {t} tastings)",
    ed_title: "Card title",
    ed_bar: "Pinned bar",
    ed_bar_all: "All bars (free switcher)",
    ed_lang: "Language",
    ed_lang_auto: "Automatic (Home Assistant)",
    ed_theme: "Color theme",
    ed_default_settings: "Follow Bar Settings",
    ed_guest_mode: "Start in read-only Guest Mode",
    ed_guest_status: "Guest Mode — Status badge",
    ed_guest_status_show: "Always show",
    ed_guest_status_hide: "Always hide",
    ed_guest_opened: "Guest Mode — Bottles shown",
    ed_guest_opened_only: "Opened bottles only",
    ed_guest_opened_all: "All bottles",
    picker_search_ph: "Filter options...",
    theme_speyside: "Speyside",
    theme_midnight: "Midnight",
    theme_emerald: "Emerald",
    theme_graphite: "Graphite",
    theme_cream: "Light",
    shape_whisky: "Classic",
    shape_rum: "Rum",
    shape_gin: "Gin",
    shape_tall: "Tall",
    shape_decanter: "Decanter",
    shape_tequila: "Tequila",
    shape_liqueur: "Liqueur",
    shape_wine: "Wine",
    shape_square: "Square",
    shape_flask: "Flask",
    shape_bulbous: "Bulbous",
    shape_apothecary: "Apothecary",
    shape_slim: "Slender",
    shape_potstill: "Pot Still",
    set_up: "Move up",
    set_down: "Move down",
    set_del: "Delete",
    set_new_shelf_ph: "New shelf...",
    set_bars_hdr: "Bar Spaces ({n})",
    set_new_bar_ph: "New bar (e.g. Cigar Room, Lounge)...",
    set_ai_today: "AI today: {c} call(s) · {t} tokens",
    set_last_inv: "Last photo inventory:",
    set_never: "never",
    set_enrich_all: "✨ Enrich AI ({n})",
    set_csv: "📥 Export CSV",
    set_enriching: "⏳ Enriching: {d} / {t} completed...",
    set_enriched_done: "✅ {n} bottle(s) enriched.",
    set_enriched_toast: "✨ {n} bottle(s) enriched",
    csv_headers: ["Name", "Category", "Style", "Country", "Age", "ABV", "Status", "Fill%", "Opened", "Price", "Value"],
    unknown_src: "Unknown",
  },
};

const DEFAULT_DATA = () => ({
  bars: [{ id: "main", name: "Mon Bar", shelves: [{ id: "sh_main", name: "Étagère principale", style: "oak" }] }],
  spirits: [],
  tasting_log: [],
  exit_log: [],
  ai_usage: {},
  last_inventory_date: "",
  wishlist: [],
  infinity_bottles: [],
  pantry: [],
  favorite_cocktails: [],
  theme: "speyside",
  guest_show_status: true,
  guest_only_opened: false,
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

function computeConservation(spirit, refDate = null, lang = "fr") {
  const isFr = String(lang || "fr").toLowerCase().startsWith("fr");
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
        return {
          state: "urgent", months_open: 0, effective_months: 0, remaining_months: monthsLeft,
          reason: isFr ? `Fermée — DLUO dépassée (${spirit.best_before})` : `Sealed — best before passed (${spirit.best_before})`,
        };
      }
      if (daysLeft <= 60) {
        return {
          state: "soon", months_open: 0, effective_months: 0, remaining_months: monthsLeft,
          reason: isFr ? `Fermée — à boire avant ${spirit.best_before}` : `Sealed — drink before ${spirit.best_before}`,
        };
      }
    }
    const base = parseInt(spirit?.open_shelf_months, 10) || cat.open_months;
    return {
      state: "sealed", months_open: 0, effective_months: base, remaining_months: base,
      reason: isFr ? "Fermée — conservation optimale" : "Sealed — optimal storage",
    };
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
  let reason = isFr
    ? `Ouverte depuis ${monthsLbl} mois · niveau ${fill}% (bonne tenue)`
    : `Open ${monthsLbl} mo · ${fill}% full (good condition)`;
  if (remaining <= 0 || (fill <= 15 && monthsOpen >= 2)) {
    state = "urgent";
    reason = fill <= 15
      ? (isFr ? `Ouverte depuis ${monthsLbl} mois · fond de bouteille (${fill}%) — oxydation rapide` : `Open ${monthsLbl} mo · heel (${fill}%) — rapid oxidation`)
      : (isFr ? `Ouverte depuis ${monthsLbl} mois (seuil conseillé : ${effective} mois)` : `Open ${monthsLbl} mo (recommended max: ${effective} mo)`);
  } else if (remaining <= Math.max(1, 0.25 * effective) || fill <= 25) {
    state = "soon";
    reason = fill <= 25
      ? (isFr ? `Niveau bas (${fill}%) · ouverte depuis ${monthsLbl} mois — à finir sous ${Math.max(0, Math.round(remaining))} mois` : `Low fill (${fill}%) · open ${monthsLbl} mo — finish within ${Math.max(0, Math.round(remaining))} mo`)
      : (isFr ? `Ouverte depuis ${monthsLbl} mois · reste ~${Math.max(1, Math.round(remaining))} mois conseillés` : `Open ${monthsLbl} mo · ~${Math.max(1, Math.round(remaining))} mo recommended left`);
  }
  return { state, months_open: monthsOpen, effective_months: effective, remaining_months: remaining, reason };
}

function parseAromaProfile(str) {
  if (!str || typeof str !== "string") return null;
  const norm = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const map = Object.fromEntries(AROMA_AXES.map((a) => [norm(a), a]));
  Object.assign(map, {
    peaty: "Tourbé", peat: "Tourbé", smoky: "Tourbé",
    woody: "Boisé", oaky: "Boisé", oak: "Boisé",
    fruity: "Fruité", fruit: "Fruité",
    spicy: "Épicé", spice: "Épicé",
    floral: "Floral",
    sweet: "Gourmand", rich: "Gourmand", "rich & sweet": "Gourmand",
    maritime: "Marin", briny: "Marin", coastal: "Marin",
    citrus: "Agrumes",
  });
  const out = {};
  for (const part of str.split(/[|,;]/)) {
    const m = part.match(/^\s*([^:%]+?)\s*[:\s]\s*(\d{1,3})\s*%?\s*$/);
    if (!m) continue;
    const axis = map[norm(m[1])];
    if (axis) out[axis] = Math.max(0, Math.min(100, parseInt(m[2], 10)));
  }
  return Object.keys(out).length ? out : null;
}

const THEMES = {
  speyside: { swatch: "linear-gradient(135deg,#17120e 55%,#d9a152 100%)" },
  midnight: { swatch: "linear-gradient(135deg,#0d1420 55%,#e0be78 100%)" },
  emerald:  { swatch: "linear-gradient(135deg,#0d1915 55%,#dfb45d 100%)" },
  graphite: { swatch: "linear-gradient(135deg,#1c1c1e 55%,#e3a052 100%)" },
  cream:    { swatch: "linear-gradient(135deg,#f7f3ec 55%,#a56218 100%)" },
};

const SHAPE_PATHS = {
  whisky:     "M25,18 L39,18 L39,35 Q51,42 51,54 L51,118 Q51,124 44,124 L20,124 Q13,124 13,118 L13,54 Q13,42 25,35 Z",
  rum:        "M26,18 L38,18 L38,32 Q52,38 52,58 L49,117 Q49,124 42,124 L22,124 Q15,124 15,117 L12,58 Q12,38 26,32 Z",
  gin:        "M25,16 L39,16 L39,34 L50,45 L50,118 Q50,124 43,124 L21,124 Q14,124 14,118 L14,45 L25,34 Z",
  tall:       "M26,12 L38,12 L38,35 Q48,43 48,54 L48,118 Q48,124 42,124 L22,124 Q16,124 16,118 L16,54 Q16,43 26,35 Z",
  decanter:   "M25,20 L39,20 L39,36 Q55,46 55,80 Q55,118 44,124 L20,124 Q9,118 9,80 Q9,46 25,36 Z",
  tequila:    "M26,16 L38,16 L38,33 L52,44 L52,118 Q52,124 44,124 L20,124 Q12,124 12,118 L12,44 L26,33 Z",
  liqueur:    "M25,20 L39,20 L39,36 Q53,48 53,74 L52,116 Q52,124 43,124 L21,124 Q12,124 12,116 L11,74 Q11,48 25,36 Z",
  wine:       "M26,12 L38,12 L38,44 Q48,54 48,68 L48,119 Q48,124 42,124 L22,124 Q16,124 16,119 L16,68 Q16,54 26,44 Z",
  square:     "M26,18 L38,18 L38,34 L50,42 L50,119 L46,124 L18,124 L14,119 L14,42 L26,34 Z",
  flask:      "M26,20 L38,20 L38,36 Q55,40 55,58 L54,114 Q54,124 42,124 L22,124 Q10,124 10,114 L9,58 Q9,40 26,36 Z",
  bulbous:    "M26,18 L38,18 L38,40 Q56,56 56,86 Q56,118 42,124 L22,124 Q8,118 8,86 Q8,56 26,40 Z",
  apothecary: "M25,22 L39,22 L39,34 Q52,37 52,52 L52,117 Q52,124 44,124 L20,124 Q12,124 12,117 L12,52 Q12,37 25,34 Z",
  slim:       "M27,10 L37,10 L37,46 Q45,54 45,66 L45,120 Q45,124 40,124 L24,124 Q19,124 19,120 L19,66 Q19,54 27,46 Z",
  potstill:   "M27,10 L37,10 L37,54 Q57,74 57,102 Q57,124 42,124 L22,124 Q7,124 7,102 Q7,74 27,54 Z",
};

const SHAPE_GLOSS = {
  whisky:     { d: "M21,45 Q17.5,50 17.5,57 L17.5,113", dot: [23.5, 40] },
  rum:        { d: "M20.5,43 Q16.5,50 16.8,60 L19.2,113", dot: [23.5, 38] },
  gin:        { d: "M21.5,43 L18.5,47 L18.5,113", dot: [24.5, 39] },
  tall:       { d: "M23,45 Q20.5,50 20.5,57 L20.5,113", dot: [25.5, 40.5] },
  decanter:   { d: "M20,48 Q13.5,60 13.5,80 Q13.5,103 19.5,115", dot: [23.5, 42.5] },
  tequila:    { d: "M20.5,42 L16.8,46.5 L16.8,113", dot: [24, 38] },
  liqueur:    { d: "M21,48 Q15.5,60 15.5,76 L16.5,112", dot: [24, 42.5] },
  wine:       { d: "M23,55 Q20.5,61 20.5,70 L20.5,114", dot: [25.5, 50] },
  square:     { d: "M21.5,41 L18.5,44.5 L18.5,114", dot: [24.5, 37.5] },
  flask:      { d: "M19,44 Q13.5,49 13.5,60 L14.5,111", dot: [23.5, 40.5] },
  bulbous:    { d: "M20,53 Q12.8,67 12.8,86 Q12.8,105 20,115", dot: [24, 47] },
  apothecary: { d: "M20,41 Q16.5,45 16.5,54 L16.5,113", dot: [23.5, 37.5] },
  slim:       { d: "M25,56 Q22.8,61 22.8,68 L22.8,114", dot: [27.2, 51] },
  potstill:   { d: "M21.5,68 Q12,84 12,102 Q12,114 19.5,118", dot: [25.5, 61] },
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

function bottleSVG(spirit, { large = false, compact = false, mini = false } = {}) {
  const cat = CATEGORIES[spirit?.category] || CATEGORIES.other;
  const shape = SHAPE_PATHS[spirit?.bottle_shape] ? spirit.bottle_shape : cat.shape;
  const pathD = SHAPE_PATHS[shape] || SHAPE_PATHS.whisky;
  const gloss = SHAPE_GLOSS[shape] || SHAPE_GLOSS.whisky;
  const liqColor = /^#[0-9a-fA-F]{6}$/.test(spirit?.liquid_color || "") ? spirit.liquid_color : cat.color;
  const isOpen = spirit?.status === "opened";
  const fill = isOpen ? Math.max(0, Math.min(100, parseInt(spirit?.fill_level ?? 100, 10) || 0)) : 100;
  // Zone utile du liquide de y=44 (épaule) à y=124 (base), hauteur 80px
  const liqH = Math.round((80 * fill) / 100);
  const liqY = 124 - liqH;
  const clipId = `spclip_${++_svgUid}`;
  const variant = _bottleLabelVariant(spirit, shape);
  const glassFill = variant === "dark" ? "rgba(42,30,20,0.28)" : "rgba(255,232,198,0.16)";
  const w = large ? 86 : (mini ? 28 : (compact ? 42 : 42));
  const h = large ? 176 : (mini ? 56 : (compact ? 84 : 84));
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
          <rect x="6" y="${liqY}" width="52" height="${liqH + 3}" fill="${esc(liqColor)}" fill-opacity="0.96"/>
          <rect x="6" y="${liqY}" width="17" height="${liqH + 3}" fill="rgba(36,14,4,0.28)"/>
          <rect x="40" y="${liqY}" width="6" height="${liqH + 3}" fill="rgba(255,238,188,0.28)"/>
          ${liqH > 3 && fill < 98 ? `<ellipse cx="32" cy="${liqY}" rx="24" ry="2.6" fill="rgba(255,244,212,0.52)" stroke="rgba(42,20,8,0.32)" stroke-width="0.9"/>` : ""}
        </g>` : ""}
      <g clip-path="url(#${clipId})">
        <rect x="6" y="117" width="52" height="9" fill="rgba(26,12,4,0.34)"/>
        <line x1="10" y1="118.5" x2="54" y2="118.5" stroke="rgba(255,220,164,0.26)" stroke-width="1"/>
      </g>
      ${_bottleLabelArt(variant, clipId)}
      <g clip-path="url(#${clipId})">
        <path d="${gloss.d}" fill="none" stroke="rgba(255,250,240,0.42)" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="${gloss.dot[0]}" cy="${gloss.dot[1]}" r="1.6" fill="rgba(255,250,240,0.52)"/>
      </g>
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
  --sp-accent-glow:rgba(217,161,82,0.06);
  --sp-gold-btn-bg:linear-gradient(180deg,#e0a856,#c98f3c);
  --sp-gold-btn-bg-hover:linear-gradient(180deg,#e7b262,#d19743);
  --sp-gold-btn-fg:#19120b;
  --sp-gold-btn-border:#ecc078;
  --sp-seg-active-bg:rgba(217,161,82,0.22);
  --sp-seg-active-fg:#f7e6ce;
  --sp-seg-active-border:rgba(217,161,82,0.32);
  --sp-shelf-bg:#1f1712;
  --sp-btn-subtle-bg:rgba(255,255,255,0.03);
  --sp-badge-bg:#e59a3c;
  --sp-badge-fg:#1a1206;
  --sp-notes-fg:#cfc2b3;
  --sp-card-shadow:0 12px 30px rgba(0,0,0,0.34);
  font-family:'Inter',system-ui,-apple-system,sans-serif;
  color:var(--sp-text);
}
* { box-sizing:border-box; }
.sp-card {
  background:radial-gradient(circle at top right, var(--sp-accent-glow), transparent 52%), var(--sp-bg);
  border:1px solid var(--sp-border);
  border-radius:18px;
  padding:14px;
  box-shadow:var(--sp-card-shadow);
  color:var(--sp-text);
}
.sp-card[data-theme="midnight"] {
  --sp-bg:#0d1420; --sp-panel:#090f19; --sp-surface:#131d2d; --sp-surface2:#1a273b;
  --sp-border:rgba(224,190,120,0.20); --sp-border-soft:rgba(224,190,120,0.11);
  --sp-text:#edf2f8; --sp-muted:#8fa3bd; --sp-gold:#e0be78;
  --sp-red:#e4636a; --sp-orange:#eba44d; --sp-green:#52bd88;
  --sp-accent-glow:rgba(224,190,120,0.08);
  --sp-gold-btn-bg:linear-gradient(180deg,#e6c684,#c8a056);
  --sp-gold-btn-bg-hover:linear-gradient(180deg,#edd196,#d2aa62);
  --sp-gold-btn-fg:#0c131f; --sp-gold-btn-border:#f0d69b;
  --sp-seg-active-bg:rgba(224,190,120,0.20); --sp-seg-active-fg:#f5e7c6; --sp-seg-active-border:rgba(224,190,120,0.34);
  --sp-shelf-bg:#111a28; --sp-notes-fg:#c9d6e6;
}
.sp-card[data-theme="emerald"] {
  --sp-bg:#0d1915; --sp-panel:#091310; --sp-surface:#13241e; --sp-surface2:#1a3129;
  --sp-border:rgba(223,180,93,0.22); --sp-border-soft:rgba(223,180,93,0.12);
  --sp-text:#eef4f0; --sp-muted:#90aba0; --sp-gold:#dfb45d;
  --sp-red:#e36363; --sp-orange:#eba44a; --sp-green:#59c28c;
  --sp-accent-glow:rgba(223,180,93,0.09);
  --sp-gold-btn-bg:linear-gradient(180deg,#e6be6c,#c6973f);
  --sp-gold-btn-bg-hover:linear-gradient(180deg,#edd082,#d1a24b);
  --sp-gold-btn-fg:#0a1511; --sp-gold-btn-border:#f0d08a;
  --sp-seg-active-bg:rgba(223,180,93,0.20); --sp-seg-active-fg:#f6e8c8; --sp-seg-active-border:rgba(223,180,93,0.36);
  --sp-shelf-bg:#10201a; --sp-notes-fg:#c9ddd3;
}
.sp-card[data-theme="graphite"] {
  --sp-bg:#1c1c1e; --sp-panel:#141416; --sp-surface:#252529; --sp-surface2:#303036;
  --sp-border:rgba(255,255,255,0.12); --sp-border-soft:rgba(255,255,255,0.07);
  --sp-text:#f2f2f5; --sp-muted:#9d9da8; --sp-gold:#e3a052;
  --sp-red:#e55d5d; --sp-orange:#eb9f44; --sp-green:#52bd82;
  --sp-accent-glow:rgba(227,160,82,0.06);
  --sp-gold-btn-bg:linear-gradient(180deg,#e9aa5e,#cc8839);
  --sp-gold-btn-bg-hover:linear-gradient(180deg,#f0b670,#d79344);
  --sp-gold-btn-fg:#17120c; --sp-gold-btn-border:#f0bc7d;
  --sp-seg-active-bg:rgba(227,160,82,0.22); --sp-seg-active-fg:#f7e5cd; --sp-seg-active-border:rgba(227,160,82,0.34);
  --sp-shelf-bg:#232327; --sp-notes-fg:#d1d1da;
}
.sp-card[data-theme="cream"] {
  --sp-bg:#f7f3ec; --sp-panel:#ede6da; --sp-surface:#ffffff; --sp-surface2:#f2ece1;
  --sp-border:rgba(128,88,42,0.20); --sp-border-soft:rgba(128,88,42,0.12);
  --sp-text:#241911; --sp-muted:#6f5b47; --sp-gold:#a56218;
  --sp-red:#c43c3c; --sp-orange:#c26d15; --sp-green:#2b8653;
  --sp-accent-glow:rgba(165,98,24,0.08);
  --sp-gold-btn-bg:linear-gradient(180deg,#be7624,#9a5a12);
  --sp-gold-btn-bg-hover:linear-gradient(180deg,#c97f2c,#a66318);
  --sp-gold-btn-fg:#ffffff; --sp-gold-btn-border:#8f5210;
  --sp-seg-active-bg:#ffffff; --sp-seg-active-fg:#7c470c; --sp-seg-active-border:rgba(165,98,24,0.34);
  --sp-shelf-bg:#efe7da; --sp-btn-subtle-bg:rgba(128,88,42,0.07);
  --sp-badge-bg:#c26d15; --sp-badge-fg:#ffffff; --sp-notes-fg:#3f3023;
  --sp-card-shadow:0 10px 28px rgba(72,46,20,0.14);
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
  background:var(--sp-btn-subtle-bg); color:var(--sp-muted);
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
  background:var(--sp-btn-subtle-bg); color:var(--sp-text); cursor:pointer; font-family:inherit;
  transition:transform .12s, border-color .15s, background .15s;
}
.sp-dock-btn:hover { border-color:rgba(217,161,82,0.45); background:rgba(217,161,82,0.07); }
.sp-dock-btn:active { transform:scale(0.98); }
.sp-dock-ico { display:inline-flex; align-items:center; justify-content:center; color:var(--sp-gold); }
.sp-dock-lbl { font-size:0.74rem; font-weight:600; line-height:1.1; white-space:nowrap; }
.sp-dock-btn--gold { background:var(--sp-gold-btn-bg); color:var(--sp-gold-btn-fg); border-color:var(--sp-gold-btn-border); }
.sp-dock-btn--gold:hover { background:var(--sp-gold-btn-bg-hover); border-color:var(--sp-gold-btn-border); }
.sp-dock-btn--gold .sp-dock-ico { color:var(--sp-gold-btn-fg); }
.sp-dock-badge {
  position:absolute; top:4px; right:4px; background:var(--sp-badge-bg); color:var(--sp-badge-fg);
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
.sp-seg-btn.active { background:var(--sp-seg-active-bg); color:var(--sp-seg-active-fg); border-color:var(--sp-seg-active-border); }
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
  background:var(--sp-shelf-bg); border:1px solid var(--sp-border); border-radius:15px; padding:0; overflow:hidden;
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
.sp-filters-extra { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; align-items:center; }
.sp-filters-extra .sp-select, .sp-filters-extra .sp-picker-btn { flex:1 1 112px; min-width:104px; width:auto; padding:6px 9px; font-size:0.78rem; }
.sp-filter-reset { padding:6px 10px; font-size:0.76rem; flex-shrink:0; }
.sp-input, .sp-select {
  background:var(--sp-surface); color:var(--sp-text); border:1px solid var(--sp-border);
  border-radius:9px; padding:7px 10px; font-size:0.84rem; font-family:inherit; width:100%;
}
.sp-picker-btn {
  display:inline-flex; align-items:center; justify-content:space-between; gap:6px;
  background:var(--sp-surface); color:var(--sp-text); border:1px solid var(--sp-border);
  border-radius:9px; padding:7px 10px; font-size:0.84rem; font-family:inherit; font-weight:500;
  cursor:pointer; text-align:left; min-width:0; transition:border-color .15s, background .15s, color .15s;
}
.sp-picker-btn:hover { border-color:var(--sp-gold); }
.sp-picker-btn--active { border-color:var(--sp-gold); background:var(--sp-seg-active-bg); color:var(--sp-seg-active-fg); font-weight:600; }
.sp-picker-lbl { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
.sp-picker-chev { opacity:0.72; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; line-height:1; }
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
.sp-lrow--guest { align-items:center; gap:8px; padding:10px 10px 10px 6px; }
.sp-lrow-left { display:flex; flex-direction:column; align-items:center; gap:4px; width:62px; flex-shrink:0; }
.sp-lrow-left--nobadge { width:44px; }
.sp-lrow-left .sp-svg { width:38px; height:76px; }
.sp-lrow--guest .sp-lrow-title { font-size:1.08rem; white-space:normal; line-height:1.25; }
.sp-lrow--guest .sp-lrow-sub { font-size:0.86rem; white-space:normal; line-height:1.35; }
.sp-lrow--guest .sp-lrow-notes { font-size:0.93rem; color:var(--sp-notes-fg); white-space:normal; line-height:1.48; margin-top:5px; }
.sp-lrow-left .sp-bstat { font-size:0.6rem; padding:2px 5px; text-align:center; white-space:normal; line-height:1.15; max-width:62px; }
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
  --spm-backdrop:rgba(8,6,5,0.74);
  --spm-bg:#1a1512;
  --spm-header:#211a16;
  --spm-footer:#181310;
  --spm-card:#211b16;
  --spm-surface:#221c17;
  --spm-input:#241e19;
  --spm-btn-bg:#28211b;
  --spm-btn-border:#44372c;
  --spm-border:#3c3026;
  --spm-border-soft:#352b22;
  --spm-text:#f3ebe1;
  --spm-muted:#b5a594;
  --spm-gold:#d49b4b;
  --spm-gold-soft:rgba(212,155,75,0.18);
  --spm-gold-btn-bg:linear-gradient(135deg,#d49b4b,#b67d2e);
  --spm-gold-btn-fg:#19120b;
  --spm-gold-btn-border:#e0ac61;
  --spm-close-bg:#2b221c;
  --spm-close-fg:#d8c9b8;
  --spm-active-fg:#f6d9a2;
  --spm-badge-bg:#2c241d;
  --spm-badge-border:#44382d;
  --spm-badge-fg:#e2d4c4;
  --spm-shadow:0 20px 50px rgba(0,0,0,0.6);
  position:fixed; inset:0; z-index:9999; background:var(--spm-backdrop); backdrop-filter:blur(4px);
  display:flex; align-items:center; justify-content:center; padding:14px;
  font-family:'Inter',system-ui,-apple-system,sans-serif; color:var(--spm-text); color-scheme:dark;
}
.spm-overlay[data-theme="midnight"] {
  --spm-backdrop:rgba(5,9,16,0.78);
  --spm-bg:#0d1420; --spm-header:#111a2a; --spm-footer:#0a101a;
  --spm-card:#131d2d; --spm-surface:#162234; --spm-input:#182438;
  --spm-btn-bg:#1a273b; --spm-btn-border:#2d3f5c;
  --spm-border:#283952; --spm-border-soft:#203048;
  --spm-text:#edf2f8; --spm-muted:#8fa3bd; --spm-gold:#e0be78;
  --spm-gold-soft:rgba(224,190,120,0.20);
  --spm-gold-btn-bg:linear-gradient(135deg,#e6c684,#c8a056);
  --spm-gold-btn-fg:#0c131f; --spm-gold-btn-border:#f0d69b;
  --spm-close-bg:#1a273b; --spm-close-fg:#c9d6e6; --spm-active-fg:#f5e7c6;
  --spm-badge-bg:#1c293e; --spm-badge-border:#314563; --spm-badge-fg:#d6e2f0;
}
.spm-overlay[data-theme="emerald"] {
  --spm-backdrop:rgba(4,12,9,0.78);
  --spm-bg:#0d1915; --spm-header:#11221c; --spm-footer:#091310;
  --spm-card:#13241e; --spm-surface:#162b24; --spm-input:#182f27;
  --spm-btn-bg:#1a3129; --spm-btn-border:#2b4b40;
  --spm-border:#26453a; --spm-border-soft:#1e382f;
  --spm-text:#eef4f0; --spm-muted:#90aba0; --spm-gold:#dfb45d;
  --spm-gold-soft:rgba(223,180,93,0.20);
  --spm-gold-btn-bg:linear-gradient(135deg,#e6be6c,#c6973f);
  --spm-gold-btn-fg:#0a1511; --spm-gold-btn-border:#f0d08a;
  --spm-close-bg:#1a3129; --spm-close-fg:#c9ddd3; --spm-active-fg:#f6e8c8;
  --spm-badge-bg:#1b332b; --spm-badge-border:#2f5246; --spm-badge-fg:#d7e7de;
}
.spm-overlay[data-theme="graphite"] {
  --spm-backdrop:rgba(10,10,12,0.78);
  --spm-bg:#1c1c1e; --spm-header:#232327; --spm-footer:#151517;
  --spm-card:#252529; --spm-surface:#29292e; --spm-input:#2c2c31;
  --spm-btn-bg:#303036; --spm-btn-border:#45454d;
  --spm-border:#3a3a42; --spm-border-soft:#303036;
  --spm-text:#f2f2f5; --spm-muted:#9d9da8; --spm-gold:#e3a052;
  --spm-gold-soft:rgba(227,160,82,0.20);
  --spm-gold-btn-bg:linear-gradient(135deg,#e9aa5e,#cc8839);
  --spm-gold-btn-fg:#17120c; --spm-gold-btn-border:#f0bc7d;
  --spm-close-bg:#303036; --spm-close-fg:#d1d1da; --spm-active-fg:#f7e5cd;
  --spm-badge-bg:#303036; --spm-badge-border:#484852; --spm-badge-fg:#dedee5;
}
.spm-overlay[data-theme="cream"] {
  --spm-backdrop:rgba(38,26,14,0.45);
  --spm-bg:#f7f3ec; --spm-header:#efe7da; --spm-footer:#ede6da;
  --spm-card:#ffffff; --spm-surface:#fbf8f3; --spm-input:#ffffff;
  --spm-btn-bg:#f2ece1; --spm-btn-border:rgba(128,88,42,0.28);
  --spm-border:rgba(128,88,42,0.24); --spm-border-soft:rgba(128,88,42,0.14);
  --spm-text:#241911; --spm-muted:#6f5b47; --spm-gold:#a56218;
  --spm-gold-soft:rgba(165,98,24,0.14);
  --spm-gold-btn-bg:linear-gradient(135deg,#be7624,#9a5a12);
  --spm-gold-btn-fg:#ffffff; --spm-gold-btn-border:#8f5210;
  --spm-close-bg:#e5dccd; --spm-close-fg:#3f3023; --spm-active-fg:#6e3d08;
  --spm-badge-bg:#efe7da; --spm-badge-border:rgba(128,88,42,0.26); --spm-badge-fg:#3f3023;
  --spm-shadow:0 18px 44px rgba(58,36,14,0.24);
  color-scheme:light;
}
.spm-box {
  width:100%; max-width:560px; max-height:90vh; display:flex; flex-direction:column;
  background:var(--spm-bg); border:1px solid var(--spm-border); border-radius:16px; overflow:hidden;
  box-shadow:var(--spm-shadow);
}
.spm-box--wide { max-width:700px; }
.spm-header {
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:13px 16px; border-bottom:1px solid var(--spm-border-soft); background:var(--spm-header);
}
.spm-title { font-family:'Playfair Display',Georgia,serif; font-size:1.1rem; font-weight:700; color:var(--spm-gold); }
.spm-close {
  border:none; background:var(--spm-close-bg); color:var(--spm-close-fg); width:30px; height:30px; border-radius:8px;
  cursor:pointer; font-size:1rem; font-weight:700;
}
.spm-body { padding:14px 16px; overflow-y:auto; flex:1; }
.spm-footer {
  display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;
  padding:12px 16px; border-top:1px solid var(--spm-border-soft); background:var(--spm-footer);
}
.spm-btn {
  display:inline-flex; align-items:center; justify-content:center; gap:6px;
  border-radius:10px; border:1px solid var(--spm-btn-border); background:var(--spm-btn-bg); color:var(--spm-text);
  padding:8px 13px; font-size:0.84rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-btn:disabled { opacity:0.5; cursor:not-allowed; }
.spm-btn--gold { background:var(--spm-gold-btn-bg); color:var(--spm-gold-btn-fg); border-color:var(--spm-gold-btn-border); }
.spm-btn--green { background:#2a5c41; border-color:#4eb57c; color:#eafff2; }
.spm-btn--danger { background:#592222; border-color:#c94d4d; color:#ffdcdc; }
.spm-btn--ghost { background:transparent; }
.spm-tabs { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px; }
.spm-tabs--grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:6px; margin-bottom:12px; }
@media (min-width:520px) { .spm-tabs--grid { grid-template-columns:repeat(4, 1fr); } }
.spm-tab {
  flex:1; min-width:90px; text-align:center; border:1px solid var(--spm-border); background:var(--spm-surface);
  color:var(--spm-muted); border-radius:9px; padding:7px 8px; font-size:0.8rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-tab.active { border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-gold); }
.spm-upload {
  position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px;
  width:100%; padding:16px 12px; border-radius:12px; text-align:center; cursor:pointer;
  border:1.5px dashed rgba(217,161,82,0.45); background:rgba(217,161,82,0.06);
  color:var(--spm-text); transition:border-color .15s, background .15s, transform .12s;
}
.spm-upload:hover { border-color:var(--spm-gold); background:var(--spm-gold-soft); }
.spm-upload:active { transform:scale(0.99); }
.spm-upload input[type="file"] {
  position:absolute; width:1px; height:1px; opacity:0; overflow:hidden; pointer-events:none;
}
.spm-upload-ico { font-size:1.5rem; line-height:1; }
.spm-upload-title { font-size:0.86rem; font-weight:600; color:var(--spm-text); }
.spm-upload-sub { font-size:0.74rem; color:var(--spm-muted); }
.spm-upload--compact {
  flex-direction:row; padding:9px 12px; gap:8px; width:auto; flex:1; min-width:165px;
}
.spm-upload--compact .spm-upload-ico { font-size:1.1rem; }
.spm-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
@media (max-width:540px) { .spm-grid { grid-template-columns:1fr; } }
.spm-field { display:flex; flex-direction:column; gap:4px; margin-bottom:10px; }
.spm-field--full { grid-column:1 / -1; }
.spm-label { font-size:0.74rem; color:var(--spm-muted); font-weight:600; }
.spm-input, .spm-select, .spm-textarea {
  background:var(--spm-input); color:var(--spm-text); border:1px solid var(--spm-border); border-radius:8px;
  padding:8px 10px; font-size:0.84rem; font-family:inherit; width:100%;
}
.spm-textarea { min-height:68px; resize:vertical; }
.spm-hero { display:flex; gap:14px; align-items:center; background:var(--spm-surface); border:1px solid var(--spm-border-soft); border-radius:12px; padding:12px; margin-bottom:12px; }
.spm-badges { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
.spm-badge { font-size:0.72rem; padding:2px 8px; border-radius:999px; background:var(--spm-badge-bg); border:1px solid var(--spm-badge-border); color:var(--spm-badge-fg); }
.spm-banner { border-radius:10px; padding:10px 12px; font-size:0.82rem; margin-bottom:12px; border:1px solid; line-height:1.4; }
.spm-banner--sealed { background:rgba(181,165,148,0.1); border-color:#504338; color:#d8c9b8; }
.spm-banner--ok     { background:rgba(78,181,124,0.12); border-color:#4eb57c; color:#b8f0cf; }
.spm-banner--soon   { background:rgba(229,154,60,0.14); border-color:#e59a3c; color:#ffd9a3; }
.spm-banner--urgent { background:rgba(224,86,86,0.15); border-color:#e05656; color:#ffbebe; }
.spm-overlay[data-theme="cream"] .spm-banner--sealed { background:rgba(128,88,42,0.08); border-color:rgba(128,88,42,0.32); color:#4c3824; }
.spm-overlay[data-theme="cream"] .spm-banner--ok     { background:rgba(43,134,83,0.11); border-color:#2b8653; color:#195935; }
.spm-overlay[data-theme="cream"] .spm-banner--soon   { background:rgba(194,109,21,0.12); border-color:#c26d15; color:#7a4107; }
.spm-overlay[data-theme="cream"] .spm-banner--urgent { background:rgba(196,60,60,0.11); border-color:#c43c3c; color:#841f1f; }
.spm-overlay[data-theme="cream"] .spm-btn--green { background:#2b8653; border-color:#226d43; color:#ffffff; }
.spm-overlay[data-theme="cream"] .spm-btn--danger { background:#c43c3c; border-color:#9e2c2c; color:#ffffff; }
.spm-overlay[data-theme="cream"] .spm-theme-swatch { border-color:rgba(80,52,24,0.28); }
.spm-overlay[data-theme="cream"] .spm-upload { border-color:rgba(165,98,24,0.45); background:rgba(165,98,24,0.06); }
.spm-fillbar { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px; }
.spm-fillbtn {
  flex:1; min-width:52px; border:1px solid var(--spm-border); background:var(--spm-input); color:var(--spm-muted);
  border-radius:8px; padding:7px 4px; font-size:0.78rem; font-weight:700; cursor:pointer; font-family:inherit;
}
.spm-fillbtn.active { border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-active-fg); }
.spm-card { background:var(--spm-card); border:1px solid var(--spm-border-soft); border-radius:10px; padding:10px 12px; margin-bottom:10px; font-size:0.82rem; line-height:1.45; }
.spm-aroma-row { display:flex; align-items:center; gap:8px; margin-bottom:4px; font-size:0.75rem; }
.spm-aroma-lbl { width:72px; color:var(--spm-muted); }
.spm-aroma-track { flex:1; height:7px; background:var(--spm-btn-bg); border-radius:999px; overflow:hidden; }
.spm-aroma-bar { height:100%; background:linear-gradient(90deg,#b67d2e,#e4b468); border-radius:999px; }
.spm-stars { display:flex; gap:6px; font-size:1.5rem; cursor:pointer; }
.spm-star { color:var(--spm-muted); opacity:0.55; }
.spm-star.on { color:var(--spm-gold); opacity:1; }
.spm-chips { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
.spm-chip {
  border:1px solid var(--spm-border); background:var(--spm-surface); color:var(--spm-muted); border-radius:999px;
  padding:5px 10px; font-size:0.76rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-chip.active { border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-gold); }
.spm-jrow {
  display:flex; justify-content:space-between; align-items:flex-start; gap:8px;
  background:var(--spm-surface); border:1px solid var(--spm-border-soft); border-radius:10px; padding:9px 11px; margin-bottom:8px;
}
.spm-jrow--click { cursor:pointer; }
.spm-jrow--click:hover { border-color:var(--spm-gold); }
.spm-kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:12px; }
.spm-kpi { background:var(--spm-surface); border:1px solid var(--spm-border-soft); border-radius:10px; padding:8px; text-align:center; }
.spm-kpi b { display:block; font-size:1.05rem; color:var(--spm-gold); }
.spm-kpi span { font-size:0.72rem; color:var(--spm-muted); }
.spm-muted { color:var(--spm-muted); font-size:0.8rem; }
.spm-scope { display:flex; gap:6px; margin-bottom:10px; }
.spm-scope-btn {
  flex:1; padding:6px 8px; border-radius:8px; border:1px solid var(--spm-border); background:var(--spm-input);
  color:var(--spm-muted); font-size:0.78rem; font-weight:600; cursor:pointer; font-family:inherit;
}
.spm-scope-btn.active { border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-gold); }
.spm-scan-toolbar { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin:10px 0; }
.spm-scan-row { background:var(--spm-surface); border:1px solid var(--spm-border-soft); border-radius:10px; padding:9px 10px; margin-bottom:8px; transition:opacity .15s, border-color .15s; }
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
.spm-shape-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(78px, 1fr)); gap:6px; margin-top:2px; }
.spm-shape-btn {
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;
  padding:6px 4px 5px; border-radius:10px; border:1px solid var(--spm-border); background:var(--spm-surface);
  color:var(--spm-muted); cursor:pointer; font-family:inherit; transition:border-color .15s, background .15s, color .15s;
}
.spm-shape-btn:hover { border-color:var(--spm-gold); color:var(--spm-text); }
.spm-shape-btn.active { border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-active-fg); box-shadow:0 0 0 1px var(--spm-gold); }
.spm-shape-btn span { font-size:0.65rem; font-weight:600; line-height:1.15; text-align:center; white-space:nowrap; }
.spm-theme-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(92px, 1fr)); gap:7px; }
.spm-theme-btn {
  display:flex; flex-direction:column; align-items:center; gap:5px; padding:8px 6px;
  border-radius:10px; border:1px solid var(--spm-border); background:var(--spm-surface); color:var(--spm-muted);
  cursor:pointer; font-family:inherit; font-size:0.74rem; font-weight:600; transition:border-color .15s, color .15s, box-shadow .15s;
}
.spm-theme-btn:hover { border-color:var(--spm-gold); color:var(--spm-text); }
.spm-theme-btn.active { border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-active-fg); box-shadow:0 0 0 1.5px var(--spm-gold); }
.spm-theme-swatch { width:100%; height:22px; border-radius:6px; border:1px solid rgba(255,255,255,0.18); }
.spm-toggle-row {
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:7px 2px; font-size:0.82rem; color:var(--spm-text); cursor:pointer;
}
.spm-toggle-row + .spm-toggle-row { border-top:1px solid var(--spm-border-soft); }
.spm-switch {
  position:relative; width:40px; height:22px; flex-shrink:0; appearance:none; -webkit-appearance:none;
  background:var(--spm-btn-bg); border:1px solid var(--spm-border); border-radius:999px;
  cursor:pointer; transition:background .16s, border-color .16s;
}
.spm-switch::after {
  content:""; position:absolute; top:2px; left:2px; width:16px; height:16px; border-radius:50%;
  background:var(--spm-muted); transition:transform .16s, background .16s;
}
.spm-switch:checked { background:var(--spm-gold); border-color:var(--spm-gold); }
.spm-switch:checked::after { transform:translateX(18px); background:var(--spm-gold-btn-fg); }
.spm-select option { background:var(--spm-input); color:var(--spm-text); }
.spm-overlay--picker .spm-box--picker { max-width:390px; max-height:76vh; }
.spm-picker-handle { display:none; width:38px; height:4px; border-radius:999px; background:var(--spm-border); margin:9px auto 0; flex-shrink:0; }
@media (max-width:600px) {
  .spm-overlay--picker { align-items:flex-end; padding:0; }
  .spm-overlay--picker .spm-box--picker { max-width:100%; border-radius:18px 18px 0 0; border-bottom:none; max-height:76vh; }
  .spm-picker-handle { display:block; }
}
.spm-pick-list { display:flex; flex-direction:column; gap:5px; padding-bottom:max(6px, env(safe-area-inset-bottom)); }
.spm-pick-item {
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  width:100%; min-height:44px; padding:9px 12px; border-radius:11px;
  border:1px solid var(--spm-border-soft); background:var(--spm-surface); color:var(--spm-text);
  font-family:inherit; font-size:0.9rem; font-weight:500; text-align:left; cursor:pointer;
  transition:border-color .14s, background .14s, color .14s;
}
.spm-pick-item:hover { border-color:var(--spm-gold); }
.spm-pick-item.active {
  border-color:var(--spm-gold); background:var(--spm-gold-soft); color:var(--spm-active-fg);
  font-weight:600; box-shadow:0 0 0 1px var(--spm-gold);
}
.spm-pick-lbl { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
.spm-pick-right { display:inline-flex; align-items:center; gap:8px; flex-shrink:0; }
.spm-pick-cnt {
  font-size:0.74rem; color:var(--spm-muted); background:var(--spm-btn-bg);
  border:1px solid var(--spm-border-soft); border-radius:999px; padding:1px 8px;
}
.spm-pick-chk { color:var(--spm-gold); font-weight:700; font-size:0.95rem; line-height:1; }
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
    this._countryFilter = "";
    this._regionFilter = "";
    this._aromaFilter = "";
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

  static getConfigElement() {
    return document.createElement("spiritueux-card-editor");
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
      theme: raw?.theme || "speyside",
      guest_show_status: raw?.guest_show_status !== false,
      guest_only_opened: raw?.guest_only_opened === true,
    };
  }

  _lang() {
    const raw =
      this._config?.language ||
      this._hass?.locale?.language ||
      this._hass?.language ||
      (typeof navigator !== "undefined" ? navigator.language : "") ||
      "fr";
    return String(raw).toLowerCase().startsWith("fr") ? "fr" : "en";
  }

  _t(key, vars = {}) {
    const lang = this._lang();
    let txt = I18N[lang]?.[key] ?? I18N.fr[key] ?? key;
    for (const [k, v] of Object.entries(vars)) {
      txt = txt.replaceAll(`{${k}}`, String(v ?? ""));
    }
    return txt;
  }

  _catLabel(catKey) {
    const c = CATEGORIES[catKey] || CATEGORIES.other;
    return this._lang() === "en" ? (c.label_en || c.label) : c.label;
  }

  _shelfStyleLabel(styleKey) {
    if (this._lang() === "en") return SHELF_STYLES_EN[styleKey] || SHELF_STYLES[styleKey] || styleKey;
    return SHELF_STYLES[styleKey] || styleKey;
  }

  _aromaLabel(axis) {
    return this._lang() === "en" ? (AROMA_LABELS_EN[axis] || axis) : axis;
  }

  _fillLabel(v) {
    const item = FILL_LEVELS.find((x) => x.v === v);
    if (!item) return `${v}%`;
    return this._lang() === "en" ? (item.label_en || item.label) : item.label;
  }

  _serveLabel(m) {
    return this._lang() === "en" ? (SERVE_MODES_EN[m] || m) : m;
  }

  _moodLabel(m) {
    return this._lang() === "en" ? (BARMAN_MOODS_EN[m] || m) : m;
  }

  _pantryLabel(row) {
    return this._lang() === "en" ? (row[2] || row[1]) : row[1];
  }

  _themeId() {
    const cfg = String(this._config?.theme || "").trim().toLowerCase();
    if (THEMES[cfg]) return cfg;
    const saved = String(this._data?.theme || "").trim().toLowerCase();
    if (THEMES[saved]) return saved;
    return "speyside";
  }

  _guestShowStatus() {
    if (typeof this._config?.guest_show_status === "boolean") return this._config.guest_show_status;
    return this._data?.guest_show_status !== false;
  }

  _guestOnlyOpened() {
    if (typeof this._config?.guest_only_opened === "boolean") return this._config.guest_only_opened;
    return this._data?.guest_only_opened === true;
  }

  _themeLabel(id) {
    return this._t(`theme_${THEMES[id] ? id : "speyside"}`);
  }

  _shapeLabel(sh) {
    return this._t(`shape_${SHAPE_PATHS[sh] ? sh : "whisky"}`);
  }

  async _callService(service, data) {
    try {
      await this._hass.callService(DOMAIN, service, data);
      await this._fetchData();
      return true;
    } catch (err) {
      this._showToast("error", this._t("err_prefix", { msg: err?.message || err }));
      return false;
    }
  }

  _showToast(kind, msg) {
    if (this._toastTimer) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
    this._toastEl?.remove?.();
    this._toastEl = null;
    document.querySelector?.("#sp-global-toast")?.remove?.();
    this.shadowRoot.querySelector?.(".sp-toast")?.remove?.();
    const el = document.createElement("div");
    el.id = "sp-global-toast";
    el.className = `sp-toast${kind === "error" ? " sp-toast--error" : ""}`;
    el.textContent = msg;
    const isErr = kind === "error";
    el.style.cssText = [
      "position:fixed",
      "bottom:20px",
      "left:50%",
      "transform:translateX(-50%)",
      "z-index:100005",
      "pointer-events:none",
      "max-width:92vw",
      "text-align:center",
      `background:${isErr ? "#3a1b1b" : "#26201b"}`,
      `color:${isErr ? "#ffb4b4" : "#f3ebe1"}`,
      `border:1px solid ${isErr ? "#e05656" : "#d49b4b"}`,
      "border-radius:10px",
      "padding:9px 15px",
      "font-family:'Inter',system-ui,-apple-system,sans-serif",
      "font-size:0.84rem",
      "font-weight:600",
      "box-shadow:0 10px 28px rgba(0,0,0,0.55)",
    ].join(";");
    const host = document.body || this.shadowRoot;
    host.appendChild(el);
    this._toastEl = el;
    this._toastTimer = setTimeout(() => {
      el.remove?.();
      if (this._toastEl === el) this._toastEl = null;
      this._toastTimer = null;
    }, 3200);
  }

  async _copyText(text, successMsg = null) {
    const okMsg = successMsg || this._t("copied_default");
    const val = String(text || "").trim();
    if (!val) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(val);
        this._showToast("success", okMsg);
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
      this._showToast("success", okMsg);
    } catch (err) {
      this._showToast("error", this._t("copy_failed"));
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
    return this._t("shelf_default");
  }

  _nextShelfPos(barId, shelfId) {
    const onShelf = (this._data?.all_spirits || []).filter(
      (s) => (s.bar_id || "main") === (barId || "main") && s.shelf_id === shelfId
    );
    return onShelf.reduce((mx, s) => Math.max(mx, Number(s.position) || 0), -1) + 1;
  }

  _normKey(v) {
    return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }

  _aromaScore(spirit, axis) {
    const ar = parseAromaProfile(spirit?.aroma_profile);
    if (!ar) return 0;
    return Number(ar[axis]) || 0;
  }

  _spiritMatchesAroma(spirit, axis) {
    const ar = parseAromaProfile(spirit?.aroma_profile);
    if (!ar) return false;
    const val = Number(ar[axis]) || 0;
    if (val <= 0) return false;
    const maxVal = Math.max(...Object.values(ar).map((x) => Number(x) || 0));
    return val >= 15 || val === maxVal;
  }

  _canonicalCountry(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return { key: "", label: "" };
    const nk = this._normKey(clean);
    const ck = COUNTRY_ALIAS_MAP[nk];
    if (ck && COUNTRY_CANON[ck]) {
      const meta = COUNTRY_CANON[ck];
      return { key: ck, label: this._lang() === "en" ? meta.en : meta.fr };
    }
    return { key: nk, label: clean };
  }

  _sortOptions() {
    return [
      { value: "name", label: this._t("sort_name") },
      { value: "value_desc", label: this._t("sort_value") },
      { value: "price_desc", label: this._t("sort_price") },
      { value: "abv_desc", label: this._t("sort_abv") },
      { value: "fill_asc", label: this._t("sort_fill") },
      { value: "open_asc", label: this._t("sort_open") },
    ];
  }

  _facetPool(basePool, { omit = null, includeQuick = false } = {}) {
    let list = (basePool || []).slice();
    if (includeQuick) {
      if (this._quickFilter === "opened") list = list.filter((s) => s.status === "opened");
      else if (this._quickFilter === "sealed") list = list.filter((s) => s.status !== "opened");
      else if (this._quickFilter === "urgent") {
        const lang = this._lang();
        list = list.filter((s) => {
          const st = computeConservation(s, null, lang).state;
          return st === "urgent" || st === "soon";
        });
      }
    }
    if (this._search) {
      const q = this._search.toLowerCase();
      list = list.filter((s) =>
        [s.name, s.brand, s.distillery, s.substyle, s.country, s.region, s.cask, s.notes, s.tasting_notes]
          .some((f) => String(f || "").toLowerCase().includes(q))
      );
    }
    if (omit !== "cat" && this._catFilter) list = list.filter((s) => (s.category || "other") === this._catFilter);
    if (omit !== "country" && this._countryFilter) list = list.filter((s) => this._canonicalCountry(s.country).key === this._countryFilter);
    if (omit !== "region" && omit !== "country" && this._regionFilter) list = list.filter((s) => this._normKey(s.region) === this._regionFilter);
    if (omit !== "aroma" && this._aromaFilter) list = list.filter((s) => this._spiritMatchesAroma(s, this._aromaFilter));
    return list;
  }

  _filterOptions(pool, { includeQuick = false } = {}) {
    const countryPool = this._facetPool(pool, { omit: "country", includeQuick });
    const countryMap = new Map();
    for (const s of countryPool) {
      const cc = this._canonicalCountry(s.country);
      if (!cc.key) continue;
      if (!countryMap.has(cc.key)) countryMap.set(cc.key, { key: cc.key, label: cc.label, count: 0 });
      countryMap.get(cc.key).count += 1;
    }
    const countries = [...countryMap.values()].sort((a, b) => a.label.localeCompare(b.label));

    const regionPool = this._facetPool(pool, { omit: "region", includeQuick });
    const regionMap = new Map();
    for (const s of regionPool) {
      const cc = this._canonicalCountry(s.country);
      const raw = String(s.region || "").trim();
      if (!raw) continue;
      const rk = this._normKey(raw);
      if (rk === this._normKey(s.country) || (cc.key && rk === this._normKey(cc.label))) continue;
      if (cc.key && COUNTRY_ALIAS_MAP[rk] === cc.key) continue;
      if (!regionMap.has(rk)) regionMap.set(rk, { key: rk, label: raw, count: 0 });
      regionMap.get(rk).count += 1;
    }
    const regions = [...regionMap.values()].sort((a, b) => a.label.localeCompare(b.label));

    const aromaPool = this._facetPool(pool, { omit: "aroma", includeQuick });
    const aromas = AROMA_AXES.map((ax) => ({
      key: ax,
      label: this._aromaLabel(ax),
      count: aromaPool.filter((s) => this._spiritMatchesAroma(s, ax)).length,
    })).filter((a) => a.count > 0);
    return { countries, regions, aromas };
  }

  _pruneStaleFilters(basePool, { includeQuick = false } = {}) {
    let opts = this._filterOptions(basePool, { includeQuick });
    if (this._countryFilter && !opts.countries.some((c) => c.key === this._countryFilter)) {
      this._countryFilter = "";
      this._regionFilter = "";
      opts = this._filterOptions(basePool, { includeQuick });
    }
    if (this._regionFilter && !opts.regions.some((rg) => rg.key === this._regionFilter)) {
      this._regionFilter = "";
      opts = this._filterOptions(basePool, { includeQuick });
    }
    if (this._aromaFilter && !opts.aromas.some((a) => a.key === this._aromaFilter)) {
      this._aromaFilter = "";
    }
  }

  _pickerTriggerHTML(id, label, active = false) {
    const chev = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
    return `<button type="button" class="sp-picker-btn${active ? " sp-picker-btn--active" : ""}" id="${esc(id)}" aria-haspopup="listbox"><span class="sp-picker-lbl">${esc(label)}</span><span class="sp-picker-chev" aria-hidden="true">${chev}</span></button>`;
  }

  _enrichedFilterBarHTML(pool, extraClass = "", { includeQuick = false } = {}) {
    const { countries, regions, aromas } = this._filterOptions(pool, { includeQuick });
    const hasActive = !!(this._search || this._catFilter || this._countryFilter || this._regionFilter || this._aromaFilter);
    if (!countries.length && !regions.length && !aromas.length && !hasActive) return "";
    const cls = extraClass ? `sp-filters-extra ${esc(extraClass)}` : "sp-filters-extra";
    const curCountry = countries.find((c) => c.key === this._countryFilter);
    const curRegion = regions.find((rg) => rg.key === this._regionFilter);
    const countryLbl = curCountry ? `🌍 ${curCountry.label}` : this._t("all_countries");
    const regionLbl = curRegion ? `📍 ${curRegion.label}` : this._t("all_regions");
    const aromaLbl = this._aromaFilter ? `👃 ${this._aromaLabel(this._aromaFilter)}` : this._t("all_aromas");
    const countrySel = countries.length ? this._pickerTriggerHTML("sp-country", countryLbl, !!curCountry) : "";
    const regionSel = regions.length ? this._pickerTriggerHTML("sp-region", regionLbl, !!curRegion) : "";
    const aromaSel = aromas.length ? this._pickerTriggerHTML("sp-aroma", aromaLbl, !!this._aromaFilter) : "";
    const resetBtn = hasActive
      ? `<button type="button" class="sp-btn sp-btn--ghost sp-filter-reset" id="sp-filter-reset">${esc(this._t("reset_filters"))}</button>`
      : "";
    return `<div class="${cls}">${countrySel}${regionSel}${aromaSel}${resetBtn}</div>`;
  }

  _filteredSpirits(source = null) {
    let list = (source || this._data?.spirits || []).slice();
    if (this._quickFilter === "opened") list = list.filter((s) => s.status === "opened");
    else if (this._quickFilter === "sealed") list = list.filter((s) => s.status !== "opened");
    else if (this._quickFilter === "urgent") {
      const lang = this._lang();
      list = list.filter((s) => {
        const st = computeConservation(s, null, lang).state;
        return st === "urgent" || st === "soon";
      });
    }
    if (this._catFilter) list = list.filter((s) => s.category === this._catFilter);
    if (this._countryFilter) list = list.filter((s) => this._canonicalCountry(s.country).key === this._countryFilter);
    if (this._regionFilter) list = list.filter((s) => this._normKey(s.region) === this._regionFilter);
    if (this._aromaFilter) list = list.filter((s) => this._spiritMatchesAroma(s, this._aromaFilter));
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
      if (this._aromaFilter) {
        const diff = this._aromaScore(b, this._aromaFilter) - this._aromaScore(a, this._aromaFilter);
        if (diff !== 0) return diff;
      }
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    return list;
  }

  _statusBadgeHTML(s, compact = false) {
    if (s.status !== "opened") {
      return `<span class="sp-bstat sp-bstat--sealed">${compact ? "🔒" : this._t("sealed_badge")}</span>`;
    }
    const cons = computeConservation(s, null, this._lang());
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
    const lang = this._lang();
    const openedCount = spirits.filter((s) => s.status === "opened").length;
    const urgentCount = spirits.filter((s) => computeConservation(s, null, lang).state === "urgent").length;
    const soonCount = spirits.filter((s) => computeConservation(s, null, lang).state === "soon").length;
    const toFinishCount = urgentCount + soonCount;
    const totalVal = spirits.reduce((sum, s) => sum + remainingValue(s), 0);
    const fullVal = spirits.reduce((sum, s) => sum + (parseFloat(s.estimated_value || s.price || 0) || 0), 0);
    const pendingReviews = (data.tasting_log || []).filter((t) => t.pending_review === true).length;
    const filtered = this._filteredSpirits(spirits);
    const hasFilter = this._quickFilter !== "all" || !!this._search || !!this._catFilter || !!this._countryFilter || !!this._regionFilter || !!this._aromaFilter;

    let bodyHTML = "";
    if (this._view === "shelves") {
      const shelves = bar.shelves || [];
      bodyHTML = `<div class="sp-shelves">${shelves.map((sh) => {
        const totalOnShelf = spirits.filter((s) => s.shelf_id === sh.id).length;
        const onShelf = filtered
          .filter((s) => s.shelf_id === sh.id)
          .sort((a, b) => (a.position || 0) - (b.position || 0));
        if (hasFilter && !onShelf.length) return "";
        const styleKey = SHELF_STYLES[sh.style] ? sh.style : "oak";
        const countLabel = hasFilter
          ? `${onShelf.length} / ${totalOnShelf} ${esc(this._t("btl_short"))}`
          : `${onShelf.length} ${esc(this._t("btl_short"))}`;
        return `
          <div class="sp-shelf sp-shelf--${styleKey}" data-shelf-id="${esc(sh.id)}">
            <div class="sp-shelf-head">
              <b>${esc(sh.name)}</b>
              <span>${countLabel}</span>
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
                      <div class="sp-bmeta">${[s.age, s.abv ? `${s.abv}%` : ""].filter(Boolean).map(esc).join(" · ") || esc(this._catLabel(s.category))}</div>
                    </div>
                  </div>`).join("")}
                <div class="sp-add-ghost" data-add-shelf="${esc(sh.id)}" title="${esc(this._t("add_on_shelf_title", { name: sh.name }))}">
                  <div class="sp-slot-stage"><div class="sp-add-card">+</div></div>
                  <div class="sp-slot-apron"><div class="sp-bmeta" style="margin-top:6px">${esc(this._t("add_btn"))}</div></div>
                </div>
              </div>
            </div>
          </div>`;
      }).join("") || `<div class="sp-empty">${esc(this._t("no_filter_match"))}</div>`}</div>`;
    } else {
      const curCat = this._catFilter ? CATEGORIES[this._catFilter] : null;
      const catLbl = curCat ? `${curCat.emoji} ${this._catLabel(this._catFilter)}` : this._t("all_categories");
      const curSort = this._sortOptions().find((o) => o.value === this._sort) || this._sortOptions()[0];
      bodyHTML = `
        <div class="sp-filters">
          <input class="sp-input" id="sp-search" type="text" placeholder="${esc(this._t("search_placeholder"))}" value="${esc(this._search)}">
          ${this._pickerTriggerHTML("sp-cat", catLbl, !!this._catFilter)}
          ${this._pickerTriggerHTML("sp-sort", curSort.label, this._sort !== "name")}
        </div>
        ${this._enrichedFilterBarHTML(spirits, "", { includeQuick: true })}
        <div class="sp-list">
          ${filtered.length ? filtered.map((s) => {
            const sub = [this._catLabel(s.category), s.substyle, s.age, s.abv ? `${s.abv}%` : "", this._shelfNameOf(s)].filter(Boolean).map(esc).join(" · ");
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
          }).join("") : `<div class="sp-empty">${esc(this._t("no_bottles_found"))}</div>`}
        </div>`;
    }

    const rawTitle = String(this._config?.title || "Spiritueux").trim();
    const titleText = rawTitle.replace(/^🥃\s*/, "") || "Spiritueux";
    const barSel = (!this._config?.bar_id && data.bars.length > 1)
      ? `<select class="sp-barsel" id="sp-barsel">${data.bars.map((b) => `<option value="${esc(b.id)}" ${b.id === bar.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select>`
      : `<span class="sp-subtitle">${esc(bar.name)}</span>`;

    if (this._guestMode) {
      const showGuestStatus = this._guestShowStatus();
      const onlyGuestOpened = this._guestOnlyOpened();
      const guestPool = onlyGuestOpened ? spirits.filter((s) => s.status === "opened") : spirits;
      const guestCats = Object.entries(CATEGORIES).filter(([k]) => guestPool.some((s) => (s.category || "other") === k));
      const gList = guestPool
        .filter((s) => !this._catFilter || (s.category || "other") === this._catFilter)
        .filter((s) => !this._countryFilter || this._canonicalCountry(s.country).key === this._countryFilter)
        .filter((s) => !this._regionFilter || this._normKey(s.region) === this._regionFilter)
        .filter((s) => !this._aromaFilter || this._spiritMatchesAroma(s, this._aromaFilter))
        .filter((s) => !this._search || [s.name, s.brand, s.distillery, s.substyle, s.country, s.region, s.tasting_notes].some((f) => String(f || "").toLowerCase().includes(this._search.toLowerCase())));
      if (this._aromaFilter) {
        gList.sort((a, b) => {
          const diff = this._aromaScore(b, this._aromaFilter) - this._aromaScore(a, this._aromaFilter);
          return diff !== 0 ? diff : String(a.name || "").localeCompare(String(b.name || ""));
        });
      }
      const grouped = new Map();
      for (const s of gList) {
        const ck = s.category || "other";
        if (!grouped.has(ck)) grouped.set(ck, []);
        grouped.get(ck).push(s);
      }
      const themeId = this._themeId();
      this.shadowRoot.innerHTML = `
        <style>${CARD_CSS}</style>
        <div class="sp-card" data-theme="${esc(themeId)}">
          <div class="sp-head sp-head--guest">
            <div class="sp-brand">
              <span class="sp-title">${esc(this._t("guest_title", { name: bar.name }))}</span>
            </div>
            <div class="sp-kpis">
              <span class="sp-kpi"><b>${guestPool.length}</b> ${esc(this._t("guest_refs"))}</span>
              ${!this._config?.guest_mode ? `<button class="sp-btn sp-btn--ghost" id="btn-guest-exit" style="padding:5px 10px;font-size:0.78rem">${esc(this._t("guest_exit"))}</button>` : ""}
            </div>
          </div>
          <div class="sp-filters">
            <input class="sp-input" id="sp-search" type="text" placeholder="${esc(this._t("guest_search"))}" value="${esc(this._search)}">
          </div>
          <div class="sp-chips" style="margin-bottom:12px">
            <button class="sp-chip ${!this._catFilter ? "active" : ""}" data-gcat="">${esc(this._t("guest_all", { n: guestPool.length }))}</button>
            ${guestCats.map(([k, v]) => `<button class="sp-chip ${this._catFilter === k ? "active" : ""}" data-gcat="${esc(k)}">${v.emoji} ${esc(this._catLabel(k))}</button>`).join("")}
          </div>
          ${this._enrichedFilterBarHTML(guestPool, "sp-filters-extra--guest", { includeQuick: false })}
          <div class="sp-list">
            ${[...grouped.entries()].map(([ck, items]) => {
              const ci = CATEGORIES[ck] || CATEGORIES.other;
              return `
                <div style="font-size:0.78rem;font-weight:700;color:var(--sp-gold);margin:8px 0 4px">${ci.emoji} ${esc(this._catLabel(ck))} (${items.length})</div>
                ${items.map((s) => `
                  <div class="sp-lrow sp-lrow--guest" data-open-id="${esc(s.id)}">
                    <div class="sp-lrow-left${showGuestStatus ? "" : " sp-lrow-left--nobadge"}">
                      ${bottleSVG(s)}
                      ${showGuestStatus ? `<span class="sp-bstat ${s.status === "opened" ? "sp-bstat--ok" : ""}">${s.status === "opened" ? esc(this._t("guest_open_badge")) : esc(this._t("guest_req_badge"))}</span>` : ""}
                    </div>
                    <div class="sp-lrow-main">
                      <div class="sp-lrow-title">${esc(s.name)}</div>
                      <div class="sp-lrow-sub">${[s.substyle, s.country, s.region, s.age, s.abv ? `${s.abv}%` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                      ${s.tasting_notes ? `<div class="sp-lrow-notes">${esc(s.tasting_notes)}</div>` : ""}
                    </div>
                  </div>`).join("")}`;
            }).join("") || `<div class="sp-empty">${esc(this._t("guest_none"))}</div>`}
          </div>
          ${(data.favorite_cocktails || []).length ? `
            <div style="font-size:0.86rem;font-weight:700;color:var(--sp-gold);margin:14px 0 6px">${esc(this._t("guest_house_cocktails", { n: data.favorite_cocktails.length }))}</div>
            <div class="sp-list">
              ${data.favorite_cocktails.map((c) => `
                <div class="sp-lrow" style="cursor:default">
                  <div class="sp-lrow-main">
                    <div class="sp-lrow-title">${esc(c.name)} ${c.glass ? `<span class="sp-bstat">${esc(c.glass)}</span>` : ""}</div>
                    <div class="sp-lrow-sub">${[c.bar_ingredients, c.garnish ? this._t("guest_garnish", { g: c.garnish }) : ""].filter(Boolean).map(esc).join(" · ")}</div>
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

    const themeId = this._themeId();
    this.shadowRoot.innerHTML = `
      <style>${CARD_CSS}</style>
      <div class="sp-card" data-theme="${esc(themeId)}">
        <div class="sp-head">
          <div class="sp-brand">
            <span class="sp-brand-icon" aria-hidden="true">🥃</span>
            <div class="sp-brand-text">
              <span class="sp-title">${esc(titleText)}</span>
              ${barSel}
            </div>
          </div>
          <div class="sp-head-utils">
            ${!this._config?.guest_mode ? `<button class="sp-icon-btn" id="btn-guest" title="${esc(this._t("guest_menu_title"))}" aria-label="${esc(this._t("guest_menu_title"))}">${icoBook}</button>` : ""}
            <button class="sp-icon-btn" id="btn-settings" title="${esc(this._t("bar_settings_title"))}" aria-label="${esc(this._t("bar_settings_title"))}">${icoGear}</button>
          </div>
        </div>
        <div class="sp-stat-strip">
          <button class="sp-stat-cell" data-qf="all" title="${esc(this._t("show_all_title"))}">
            <span class="sp-stat-val"><b>${spirits.length}</b></span>
            <span class="sp-stat-lbl">${esc(this._t("bottles_lbl"))}</span>
          </button>
          <button class="sp-stat-cell" data-qf="opened" title="${esc(this._t("filter_opened_title"))}">
            <span class="sp-stat-val"><b>${openedCount}</b></span>
            <span class="sp-stat-lbl">${esc(this._t("opened_lbl"))}</span>
          </button>
          <button class="sp-stat-cell" data-qf="urgent" title="${esc(this._t("finish_count_title", { u: urgentCount, s: soonCount }))}">
            <span class="sp-stat-val ${finishStateCls}"><b>${toFinishCount}</b>${toFinishCount > 0 ? `<span class="sp-dot ${finishDotCls}"></span>` : ""}</span>
            <span class="sp-stat-lbl">${esc(this._t("to_finish_lbl"))}</span>
          </button>
          <div class="sp-stat-cell sp-stat-cell--static" title="${esc(this._t("full_value_title", { v: Math.round(fullVal) }))}">
            <span class="sp-stat-val sp-stat-val--gold"><b>${fmtEurInt(totalVal)}</b></span>
            <span class="sp-stat-lbl">${esc(this._t("value_lbl"))}</span>
          </div>
        </div>
        <div class="sp-action-dock">
          <button class="sp-dock-btn sp-dock-btn--gold" id="btn-add">
            <span class="sp-dock-ico">${icoPlus}</span>
            <span class="sp-dock-lbl">${esc(this._t("add_btn"))}</span>
          </button>
          <button class="sp-dock-btn" id="btn-inventory">
            <span class="sp-dock-ico">${icoCam}</span>
            <span class="sp-dock-lbl">${esc(this._t("inventory_btn"))}</span>
          </button>
          <button class="sp-dock-btn" id="btn-barman">
            <span class="sp-dock-ico">${icoGlass}</span>
            <span class="sp-dock-lbl">${esc(this._t("barman_btn"))}</span>
          </button>
          <button class="sp-dock-btn" id="btn-journal">
            ${pendingReviews > 0 ? `<span class="sp-dock-badge">⏳ ${pendingReviews}</span>` : ""}
            <span class="sp-dock-ico">${icoJournal}</span>
            <span class="sp-dock-lbl">${esc(this._t("journal_btn"))}</span>
          </button>
        </div>
        <div class="sp-divider"></div>
        <div class="sp-collection-nav">
          <div class="sp-seg">
            <button class="sp-seg-btn ${this._view === "shelves" ? "active" : ""}" data-view="shelves">${esc(this._t("view_shelves"))}</button>
            <button class="sp-seg-btn ${this._view === "list" ? "active" : ""}" data-view="list">${esc(this._t("view_list"))}</button>
          </div>
          <div class="sp-filter-tabs">
            <button class="sp-ftab ${this._quickFilter === "all" ? "active" : ""}" data-qf="all">${esc(this._t("filter_all"))}</button>
            <button class="sp-ftab ${this._quickFilter === "opened" ? "active" : ""}" data-qf="opened">${esc(this._t("filter_opened"))}</button>
            <button class="sp-ftab ${this._quickFilter === "sealed" ? "active" : ""}" data-qf="sealed">${esc(this._t("filter_sealed"))}</button>
            <button class="sp-ftab ${this._quickFilter === "urgent" ? "active" : ""}" data-qf="urgent">${toFinishCount > 0 ? `<span class="sp-dot ${finishDotCls}"></span>` : ""}${esc(this._t("filter_finish"))}${toFinishCount > 0 ? ` (${toFinishCount})` : ""}</button>
          </div>
        </div>
        ${bodyHTML}
      </div>`;

    this._bindMainEvents();
  }

  _bindMainEvents() {
    const r = this.shadowRoot;
    const curFilterCtx = () => {
      const sp = this._data?.spirits || [];
      if (this._guestMode) {
        return {
          pool: this._guestOnlyOpened() ? sp.filter((s) => s.status === "opened") : sp,
          includeQuick: false,
        };
      }
      return { pool: sp, includeQuick: true };
    };
    r.querySelector("#sp-barsel")?.addEventListener("change", (e) => {
      this._barId = e.target.value;
      try { localStorage.setItem("spiritueux-bar", this._barId); } catch (err) {}
      this._data = this._projectData({ ...this._data, spirits: this._data.all_spirits });
      const ctx = curFilterCtx();
      this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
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
      b.addEventListener("click", () => {
        this._catFilter = b.dataset.gcat;
        const ctx = curFilterCtx();
        this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
        this._render();
      })
    );

    r.querySelectorAll("[data-view]").forEach((b) =>
      b.addEventListener("click", () => { this._view = b.dataset.view; this._render(); })
    );
    r.querySelectorAll("[data-qf]").forEach((b) =>
      b.addEventListener("click", () => {
        this._quickFilter = b.dataset.qf;
        const ctx = curFilterCtx();
        this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
        this._render();
      })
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
          this._showToast("success", this._t("moved_toast", { name: sp.name, shelf: targetShelf?.name || this._t("shelf_default") }));
        }
      });
    });

    r.querySelector("#sp-search")?.addEventListener("input", (e) => {
      this._search = e.target.value;
      this._render();
      const inp = this.shadowRoot.querySelector("#sp-search");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    r.querySelector("#sp-cat")?.addEventListener("click", () => {
      const ctx = curFilterCtx();
      const catPool = this._facetPool(ctx.pool, { omit: "cat", includeQuick: ctx.includeQuick });
      const catCounts = new Map();
      for (const s of catPool) {
        const ck = s.category || "other";
        catCounts.set(ck, (catCounts.get(ck) || 0) + 1);
      }
      const opts = [{ value: "", label: this._t("all_categories"), count: catPool.length }].concat(
        Object.entries(CATEGORIES)
          .filter(([k]) => catCounts.has(k) || k === this._catFilter)
          .map(([k, v]) => ({ value: k, label: `${v.emoji} ${this._catLabel(k)}`, count: catCounts.get(k) || 0 }))
      );
      this._openModal("picker", {
        title: this._t("all_categories"),
        value: this._catFilter,
        options: opts,
        onSelect: (val) => {
          this._catFilter = val;
          this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
          this._render();
        },
      });
    });
    r.querySelector("#sp-sort")?.addEventListener("click", () => {
      this._openModal("picker", {
        title: this._t("sort_name"),
        value: this._sort,
        options: this._sortOptions(),
        onSelect: (val) => { this._sort = val; this._render(); },
      });
    });
    r.querySelector("#sp-country")?.addEventListener("click", () => {
      const ctx = curFilterCtx();
      const { countries } = this._filterOptions(ctx.pool, { includeQuick: ctx.includeQuick });
      const opts = [{ value: "", label: this._t("all_countries") }].concat(
        countries.map((c) => ({ value: c.key, label: c.label, count: c.count }))
      );
      this._openModal("picker", {
        title: this._t("all_countries"),
        value: this._countryFilter,
        options: opts,
        onSelect: (val) => {
          this._countryFilter = val;
          this._regionFilter = "";
          this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
          this._render();
        },
      });
    });
    r.querySelector("#sp-region")?.addEventListener("click", () => {
      const ctx = curFilterCtx();
      const { regions } = this._filterOptions(ctx.pool, { includeQuick: ctx.includeQuick });
      const opts = [{ value: "", label: this._t("all_regions") }].concat(
        regions.map((rg) => ({ value: rg.key, label: rg.label, count: rg.count }))
      );
      this._openModal("picker", {
        title: this._t("all_regions"),
        value: this._regionFilter,
        options: opts,
        onSelect: (val) => {
          this._regionFilter = val;
          this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
          this._render();
        },
      });
    });
    r.querySelector("#sp-aroma")?.addEventListener("click", () => {
      const ctx = curFilterCtx();
      const { aromas } = this._filterOptions(ctx.pool, { includeQuick: ctx.includeQuick });
      const opts = [{ value: "", label: this._t("all_aromas") }].concat(
        aromas.map((a) => ({ value: a.key, label: a.label, count: a.count }))
      );
      this._openModal("picker", {
        title: this._t("all_aromas"),
        value: this._aromaFilter,
        options: opts,
        onSelect: (val) => {
          this._aromaFilter = val;
          this._pruneStaleFilters(ctx.pool, { includeQuick: ctx.includeQuick });
          this._render();
        },
      });
    });
    r.querySelector("#sp-filter-reset")?.addEventListener("click", () => {
      this._search = "";
      this._catFilter = "";
      this._countryFilter = "";
      this._regionFilter = "";
      this._aromaFilter = "";
      this._render();
    });
  }

  _pickerModalHTML(opts = {}) {
    const items = opts.options || [];
    const cur = String(opts.value ?? "");
    const showSearch = items.length > 8;
    const chkSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
    const closeSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
    const rows = items.map((o, idx) => {
      const active = String(o.value ?? "") === cur;
      const cnt = typeof o.count === "number" ? `<span class="spm-pick-cnt">${esc(o.count)}</span>` : "";
      const chk = active ? `<span class="spm-pick-chk" aria-hidden="true">${chkSvg}</span>` : "";
      return `<button type="button" class="spm-pick-item${active ? " active" : ""}" role="option" aria-selected="${active ? "true" : "false"}" data-pick-idx="${idx}" data-pick-search="${esc(this._normKey(o.label))}"><span class="spm-pick-lbl">${esc(o.label)}</span><span class="spm-pick-right">${cnt}${chk}</span></button>`;
    }).join("");
    return `
      <div class="spm-picker-handle" aria-hidden="true"></div>
      <div class="spm-header">
        <div class="spm-title">${esc(opts.title || "")}</div>
        <button type="button" class="spm-close" data-close aria-label="Close">${closeSvg}</button>
      </div>
      <div class="spm-body">
        ${showSearch ? `<input class="spm-input" id="spm-picker-search" type="search" placeholder="${esc(this._t("picker_search_ph"))}" style="margin-bottom:10px">` : ""}
        <div class="spm-pick-list" role="listbox">${rows}</div>
      </div>`;
  }

  _bindPickerModal(box, opts = {}) {
    const items = opts.options || [];
    const searchInp = box.querySelector("#spm-picker-search");
    searchInp?.addEventListener("input", () => {
      const q = this._normKey(searchInp.value);
      box.querySelectorAll("[data-pick-idx]").forEach((btn) => {
        const hay = btn.dataset?.pickSearch || "";
        btn.style.display = (!q || hay.includes(q)) ? "" : "none";
      });
    });
    if (searchInp && typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)")?.matches) {
      searchInp.focus?.();
    }
    box.querySelectorAll("[data-pick-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.pickIdx, 10);
        const opt = items[idx];
        if (!opt) return;
        this._closeModal();
        if (typeof opts.onSelect === "function") opts.onSelect(opt.value);
      });
    });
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
    overlay.className = `spm-overlay${type === "picker" ? " spm-overlay--picker" : ""}`;
    overlay.setAttribute?.("data-theme", this._themeId());
    const box = document.createElement("div");
    const wideAdd = type === "add" && !opts.edit && (this._addTab || "photo") === "photo" && this._photoMode === "shelf";
    box.className = `spm-box${type === "picker" ? " spm-box--picker" : ((type === "barman" || type === "journal" || type === "inventory" || wideAdd) ? " spm-box--wide" : "")}`;

    if (type === "add") box.innerHTML = this._addModalHTML(opts);
    else if (type === "inventory") box.innerHTML = this._inventoryModalHTML();
    else if (type === "detail") box.innerHTML = this._detailHTML(opts.spirit);
    else if (type === "tasting") box.innerHTML = this._tastingFormHTML(opts.spirit);
    else if (type === "tastingedit") box.innerHTML = this._tastingEditHTML(opts.entry);
    else if (type === "release") box.innerHTML = this._releaseHTML(opts.spirit);
    else if (type === "barman") box.innerHTML = this._barmanHTML();
    else if (type === "journal") box.innerHTML = this._journalHTML();
    else if (type === "settings") box.innerHTML = this._settingsHTML(opts);
    else if (type === "picker") box.innerHTML = this._pickerModalHTML(opts);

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
    else if (type === "settings") this._bindSettingsModal(box, opts);
    else if (type === "picker") this._bindPickerModal(box, opts);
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
      ? this._t("photo_help_shelf")
      : this._t("photo_help_single");

    return `
      <div class="spm-header">
        <span class="spm-title">${esc(isEdit ? this._t("edit_spirit_title") : this._t("add_spirit_title"))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        ${!isEdit ? `
        <div class="spm-tabs spm-tabs--grid" id="add-tabs">
          <button type="button" class="spm-tab ${tab === "photo" ? "active" : ""}" data-atab="photo">${esc(this._t("tab_photo"))}</button>
          <button type="button" class="spm-tab ${tab === "barcode" ? "active" : ""}" data-atab="barcode">${esc(this._t("tab_barcode"))}</button>
          <button type="button" class="spm-tab ${tab === "search" ? "active" : ""}" data-atab="search">${esc(this._t("tab_search"))}</button>
          <button type="button" class="spm-tab ${tab === "form" ? "active" : ""}" data-atab="form">${esc(this._t("tab_form"))}</button>
        </div>
        <div id="add-pane-photo" style="display:${tab === "photo" ? "block" : "none"}">
          <div class="spm-scope">
            <button type="button" class="spm-scope-btn ${pmode === "single" ? "active" : ""}" data-pmode="single">${esc(this._t("pmode_single"))}</button>
            <button type="button" class="spm-scope-btn ${pmode === "shelf" ? "active" : ""}" data-pmode="shelf">${esc(this._t("pmode_shelf"))}</button>
          </div>
          <div class="spm-card" id="sp-photo-help">${esc(photoHelp)}</div>
          <div class="spm-grid" id="sp-scan-target" style="display:${pmode === "shelf" ? "grid" : "none"}">
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("target_bar"))}</label>
              <select class="spm-select" id="sp-scan-bar">
                ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === targetBar?.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("target_shelf"))}</label>
              <select class="spm-select" id="sp-scan-shelf">
                ${shelves.map((s) => `<option value="${esc(s.id)}" ${s.id === targetShelf ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("photo_label"))}</label>
            <label class="spm-upload" for="sp-photo-inp">
              <input type="file" id="sp-photo-inp" accept="image/*">
              <span class="spm-upload-ico">📷</span>
              <span class="spm-upload-title">${esc(this._t("upload_title"))}</span>
              <span class="spm-upload-sub">${esc(this._t("upload_sub"))}</span>
            </label>
          </div>
          <div id="sp-photo-status" class="spm-muted"></div>
          <div id="sp-shelf-review"></div>
        </div>
        <div id="add-pane-barcode" style="display:${tab === "barcode" ? "block" : "none"}">
          <div class="spm-card">${this._t("barcode_help")}</div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("barcode_code_lbl"))}</label>
            <div style="display:flex;gap:8px">
              <input class="spm-input" type="text" inputmode="numeric" id="sp-ean-inp" value="${esc(seed.ean || "")}" placeholder="ex. 5000281005409">
              <button type="button" class="spm-btn spm-btn--gold" id="sp-ean-go">${esc(this._t("search_btn"))}</button>
            </div>
          </div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("barcode_photo_lbl"))}</label>
            <label class="spm-upload" for="sp-ean-file">
              <input type="file" id="sp-ean-file" accept="image/*">
              <span class="spm-upload-ico">🏷️</span>
              <span class="spm-upload-title">${esc(this._t("barcode_upload_title"))}</span>
              <span class="spm-upload-sub">${esc(this._t("barcode_upload_sub"))}</span>
            </label>
          </div>
          <div id="sp-ean-status" class="spm-muted"></div>
        </div>
        <div id="add-pane-search" style="display:${tab === "search" ? "block" : "none"}">
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("search_query_lbl"))}</label>
            <div style="display:flex;gap:8px">
              <input class="spm-input" type="text" id="sp-ai-query" placeholder="${esc(this._t("search_query_ph"))}">
              <button type="button" class="spm-btn spm-btn--gold" id="sp-ai-go">${esc(this._t("search_btn"))}</button>
            </div>
          </div>
          <div id="sp-ai-results"></div>
        </div>` : ""}

        <div id="add-pane-form" style="display:${tab === "form" ? "block" : "none"}">
          <div class="spm-grid">
            <div class="spm-field spm-field--full">
              <label class="spm-label">${esc(this._t("f_name"))}</label>
              <input class="spm-input" id="f-name" value="${esc(seed.name || "")}" placeholder="${esc(this._t("f_name_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_category"))}</label>
              <select class="spm-select" id="f-category">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${cat === k ? "selected" : ""}>${v.emoji} ${esc(this._catLabel(k))}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_substyle"))}</label>
              <input class="spm-input" id="f-substyle" value="${esc(seed.substyle || "")}" placeholder="${esc(this._t("f_substyle_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_brand"))}</label>
              <input class="spm-input" id="f-brand" value="${esc(seed.brand || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_distillery"))}</label>
              <input class="spm-input" id="f-distillery" value="${esc(seed.distillery || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_country"))}</label>
              <input class="spm-input" id="f-country" value="${esc(seed.country || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_region"))}</label>
              <input class="spm-input" id="f-region" value="${esc(seed.region || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_age"))}</label>
              <input class="spm-input" id="f-age" value="${esc(seed.age || "")}" placeholder="${esc(this._t("f_age_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_abv"))}</label>
              <input class="spm-input" id="f-abv" type="number" step="0.1" value="${esc(seed.abv || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_volume"))}</label>
              <input class="spm-input" id="f-volume" value="${esc(seed.volume || "70cl")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_cask"))}</label>
              <input class="spm-input" id="f-cask" value="${esc(seed.cask || "")}" placeholder="${esc(this._t("f_cask_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_price"))}</label>
              <input class="spm-input" id="f-price" type="number" step="0.5" value="${esc(seed.price || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_estval"))}</label>
              <input class="spm-input" id="f-estval" type="number" step="0.5" value="${esc(seed.estimated_value || seed.price || "")}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_bar"))}</label>
              <select class="spm-select" id="f-bar">
                ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === targetBar?.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_shelf"))}</label>
              <select class="spm-select" id="f-shelf">
                ${shelves.map((s) => `<option value="${esc(s.id)}" ${s.id === targetShelf ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
              </select>
            </div>
            ${!isEdit ? `
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_qty"))}</label>
              <input class="spm-input" id="f-qty" type="number" min="1" max="12" value="1">
            </div>` : ""}
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_status"))}</label>
              <select class="spm-select" id="f-status">
                <option value="sealed" ${status === "sealed" ? "selected" : ""}>${esc(this._t("sealed_badge"))}</option>
                <option value="opened" ${status === "opened" ? "selected" : ""}>${esc(this._t("f_opened_opt"))}</option>
              </select>
            </div>
            <div class="spm-field" id="f-fill-wrap" style="display:${status === "opened" ? "flex" : "none"}">
              <label class="spm-label">${esc(this._t("f_fill"))}</label>
              <select class="spm-select" id="f-fill">
                ${FILL_LEVELS.map((fl) => `<option value="${fl.v}" ${(parseInt(seed.fill_level ?? 100, 10) === fl.v) ? "selected" : ""}>${esc(this._fillLabel(fl.v))}</option>`).join("")}
              </select>
            </div>
            <div class="spm-field" id="f-odate-wrap" style="display:${status === "opened" ? "flex" : "none"}">
              <label class="spm-label">${esc(this._t("f_odate"))}</label>
              <input class="spm-input" id="f-odate" type="date" value="${esc(seed.opened_date || today)}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_shelfmonths"))}</label>
              <input class="spm-input" id="f-shelfmonths" type="number" min="1" max="120" value="${esc(seed.open_shelf_months || CATEGORIES[cat].open_months)}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_color"))}</label>
              <input class="spm-input" id="f-color" type="color" value="${esc(seed.liquid_color || CATEGORIES[cat].color)}" style="height:36px;padding:3px">
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">${esc(this._t("f_shape"))}</label>
              <input type="hidden" id="f-shape" value="${esc(seed.bottle_shape || CATEGORIES[cat].shape)}">
              <div class="spm-shape-grid" id="f-shape-grid">
                ${Object.keys(SHAPE_PATHS).map((sh) => {
                  const sel = (seed.bottle_shape || CATEGORIES[cat].shape) === sh;
                  return `<button type="button" class="spm-shape-btn${sel ? " active" : ""}" data-shape="${sh}" title="${esc(this._shapeLabel(sh))}">${bottleSVG({ category: cat, bottle_shape: sh, liquid_color: seed.liquid_color || CATEGORIES[cat].color, status: "sealed", fill_level: 100 }, { mini: true })}<span>${esc(this._shapeLabel(sh))}</span></button>`;
                }).join("")}
              </div>
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">${esc(this._t("f_tasting"))}</label>
              <textarea class="spm-textarea" id="f-tasting">${esc(seed.tasting_notes || "")}</textarea>
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">${esc(this._t("f_aromas"))}</label>
              <input class="spm-input" id="f-aromas" value="${esc(seed.aroma_profile || "")}" placeholder="${esc(this._t("f_aromas_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_serving"))}</label>
              <input class="spm-input" id="f-serving" value="${esc(seed.serving_advice || "")}" placeholder="${esc(this._t("f_serving_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_when"))}</label>
              <input class="spm-input" id="f-when" value="${esc(seed.when_to_drink || "")}" placeholder="${esc(this._t("f_when_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_pairings"))}</label>
              <input class="spm-input" id="f-pairings" value="${esc(seed.pairings || "")}" placeholder="${esc(this._t("f_pairings_ph"))}">
            </div>
            <div class="spm-field">
              <label class="spm-label">${esc(this._t("f_cocktails"))}</label>
              <input class="spm-input" id="f-cocktails" value="${esc(seed.cocktails || "")}">
            </div>
            <div class="spm-field spm-field--full">
              <label class="spm-label">${esc(this._t("f_notes"))}</label>
              <input class="spm-input" id="f-notes" value="${esc(seed.notes || "")}">
            </div>
            <details class="spm-field spm-field--full" style="background:#211b16;border:1px solid #372d25;border-radius:10px;padding:8px 10px" ${(seed.bottler || seed.cask_number || seed.bottling_year || seed.outturn || seed.ean || seed.cask_strength || seed.natural_color) ? "open" : ""}>
              <summary style="cursor:pointer;font-size:0.8rem;font-weight:600;color:#d49b4b">${this._t("ib_summary")}</summary>
              <div class="spm-grid" style="margin-top:8px">
                <div class="spm-field">
                  <label class="spm-label">${esc(this._t("f_bottler"))}</label>
                  <input class="spm-input" id="f-bottler" value="${esc(seed.bottler || "")}" placeholder="${esc(this._t("f_bottler_ph"))}">
                </div>
                <div class="spm-field">
                  <label class="spm-label">${esc(this._t("f_casknum"))}</label>
                  <input class="spm-input" id="f-casknum" value="${esc(seed.cask_number || "")}" placeholder="${esc(this._t("f_casknum_ph"))}">
                </div>
                <div class="spm-field">
                  <label class="spm-label">${esc(this._t("f_botyear"))}</label>
                  <input class="spm-input" id="f-botyear" value="${esc(seed.bottling_year || "")}" placeholder="${esc(this._t("f_botyear_ph"))}">
                </div>
                <div class="spm-field">
                  <label class="spm-label">${esc(this._t("f_outturn"))}</label>
                  <input class="spm-input" id="f-outturn" value="${esc(seed.outturn || "")}" placeholder="${esc(this._t("f_outturn_ph"))}">
                </div>
                <div class="spm-field">
                  <label class="spm-label">${esc(this._t("f_ean"))}</label>
                  <input class="spm-input" id="f-ean" value="${esc(seed.ean || "")}">
                </div>
                <div class="spm-field" style="justify-content:center;gap:6px">
                  <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;cursor:pointer"><input type="checkbox" id="f-caskstr" ${seed.cask_strength ? "checked" : ""}> ${esc(this._t("f_caskstr"))}</label>
                  <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;cursor:pointer"><input type="checkbox" id="f-natcol" ${seed.natural_color ? "checked" : ""}> ${esc(this._t("f_natcol"))}</label>
                </div>
              </div>
            </details>
          </div>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" data-close>${esc(this._t("cancel"))}</button>
        <button type="button" class="spm-btn spm-btn--gold" id="sp-shelf-import" style="display:none">${esc(this._t("add_n_bottles", { n: 0, s: "" }))}</button>
        <button class="spm-btn spm-btn--gold" id="f-save" style="display:${tab === "form" ? "inline-flex" : "none"}">💾 ${esc(isEdit ? this._t("save") : this._t("add_to_bar"))}</button>
      </div>`;
  }

  _shelfReviewHTML(bottles, summary = "") {
    const list = bottles || [];
    if (!list.length) return "";
    const confMeta = {
      high: { cls: "high", label: this._t("conf_high") },
      medium: { cls: "medium", label: this._t("conf_medium") },
      low: { cls: "low", label: this._t("conf_low") },
    };
    const checkedCount = list.filter((b) => !b.is_empty_box).length;
    return `
      ${summary ? `<div class="spm-banner spm-banner--ok">${esc(summary)}</div>` : ""}
      <div class="spm-scan-toolbar">
        <span class="spm-muted">${this._t("detected_selected", { total: list.length, checked: checkedCount })}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="spm-chip" id="sp-scan-all">${esc(this._t("check_all"))}</button>
          <button type="button" class="spm-chip" id="sp-scan-sure">${esc(this._t("hide_uncertain"))}</button>
        </div>
      </div>
      ${list.map((b, idx) => {
        const checked = !b.is_empty_box;
        const conf = confMeta[b.confidence] || confMeta.medium;
        const badgeCls = b.is_empty_box ? "low" : conf.cls;
        const badgeLbl = b.is_empty_box ? this._t("empty_box_badge") : conf.label;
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
              <input class="spm-input spm-scan-name" data-sf="name" value="${esc(b.name || "")}" placeholder="${esc(this._t("bottle_name_ph"))}">
              <select class="spm-select" data-sf="category">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${(b.category || "other") === k ? "selected" : ""}>${v.emoji} ${esc(this._catLabel(k))}</option>`).join("")}
              </select>
              <input class="spm-input" data-sf="abv" type="number" step="0.1" value="${esc(b.abv || "")}" placeholder="% ABV">
              <input class="spm-input" data-sf="price" type="number" step="0.5" value="${esc(b.price || "")}" placeholder="${esc(this._t("price_eur_ph"))}">
              <select class="spm-select" data-sf="status">
                <option value="sealed" ${st === "sealed" ? "selected" : ""}>${esc(this._t("sealed_badge"))}</option>
                <option value="opened" ${st === "opened" ? "selected" : ""}>${esc(this._t("f_opened_opt"))}</option>
              </select>
              <select class="spm-select" data-sf="fill_level" ${st !== "opened" ? "disabled" : ""}>
                ${FILL_LEVELS.map((lv) => `<option value="${lv.v}" ${fl === lv.v ? "selected" : ""}>${esc(this._fillLabel(lv.v))}</option>`).join("")}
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
        impBtn.textContent = this._t("add_n_bottles", { n: cnt, s: cnt > 1 ? "s" : "" });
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
          ? this._t("photo_help_shelf")
          : this._t("photo_help_single");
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
      syncShapePicker(sp.bottle_shape, sp.liquid_color);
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
        if (statusEl) statusEl.textContent = this._t("ean_invalid");
        return;
      }
      if (statusEl) {
        statusEl.textContent = extraPayload
          ? this._t("ean_reading")
          : this._t("ean_searching", { code });
      }
      try {
        const msg = extraPayload
          ? { type: `${DOMAIN}/lookup_barcode`, language: this._lang(), ...extraPayload }
          : { type: `${DOMAIN}/lookup_barcode`, ean: code, language: this._lang() };
        const res = await this._hass.connection.sendMessagePromise(msg);
        if (res?.ean) {
          const inp = box.querySelector("#sp-ean-inp");
          if (inp) inp.value = res.ean;
        }
        if (res?.error === "no_barcode") {
          if (statusEl) statusEl.textContent = this._t("ean_none");
          return;
        }
        if (res?.error === "not_found" || (!res?.error && !res?.spirit)) {
          const shownCode = res?.ean || code;
          if (statusEl) {
            statusEl.innerHTML = `
              <div class="spm-card" style="margin-top:8px;border-color:rgba(229,154,60,0.45)">
                <div>${this._t("ean_not_found_html", { code: esc(shownCode) })}</div>
                <button type="button" class="spm-btn spm-btn--gold" id="sp-ean-fallback-photo" style="margin-top:8px">${esc(this._t("ean_fallback_photo"))}</button>
              </div>`;
            statusEl.querySelector("#sp-ean-fallback-photo")?.addEventListener("click", () => switchTab("photo"));
          }
          return;
        }
        if (res?.error || !res?.spirit) {
          if (statusEl) statusEl.textContent = this._t("ean_unknown", { err: res?.error || this._t("unknown_src") });
          return;
        }
        const srcBadge = res.source ? ` (${res.source})` : "";
        if (statusEl) statusEl.textContent = this._t("ean_found", { src: srcBadge, name: res.spirit.name });
        this._showToast("success", this._t("ean_found_toast", { src: srcBadge, name: res.spirit.name }));
        fillFormFromAI(res.spirit);
      } catch (err) {
        if (statusEl) statusEl.textContent = this._t("ean_err");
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
        if (st) st.textContent = this._t("ean_ai_ocr");
        const b64 = await this._resizeImageBase64(file, 1600, 0.85);
        await doLookupBarcode("", st, { image_base64: b64, mime_type: "image/jpeg" });
      } catch (err) {
        if (st) st.textContent = this._t("ean_img_err");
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
          if (st) st.textContent = this._t("shelf_analyzing");
          const b64 = await this._resizeImageBase64(file, 2048, 0.85);
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/analyze_shelf_photo`, image_base64: b64, mime_type: "image/jpeg", language: this._lang(),
          });
          if (res?.error) {
            if (st) st.textContent = this._t("analysis_failed", { err: res.error });
            return;
          }
          const list = res?.bottles || [];
          if (!list.length) {
            if (st) st.textContent = this._t("shelf_none");
            return;
          }
          shelfScan = list;
          if (st) st.textContent = this._t("shelf_ready");
          if (reviewEl) {
            reviewEl.innerHTML = this._shelfReviewHTML(shelfScan, res.summary || "");
            bindShelfReview();
          }
        } else {
          if (st) st.textContent = this._t("single_analyzing");
          const b64 = await this._resizeImageBase64(file, 1280, 0.82);
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/analyze_photo`, image_base64: b64, mime_type: "image/jpeg", language: this._lang(),
          });
          if (res?.error || !res?.spirit) {
            if (st) st.textContent = this._t("analysis_failed", { err: res?.error || this._t("unknown_src") });
            return;
          }
          if (st) st.textContent = this._t("single_ready");
          fillFormFromAI(res.spirit);
        }
      } catch (err) {
        if (st) st.textContent = this._t("photo_err");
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
        this._showToast("error", this._t("select_one_named"));
        return;
      }
      if (impBtn) impBtn.disabled = true;
      const bar_id = box.querySelector("#sp-scan-bar")?.value || this._barId;
      const shelf_id = box.querySelector("#sp-scan-shelf")?.value || "";
      const ok = await this._callService("add_spirits_batch", { bar_id, shelf_id, spirits });
      if (ok) {
        this._closeModal();
        this._showToast("success", this._t("batch_added", { n: spirits.length, s: spirits.length > 1 ? "s" : "" }));
      } else if (impBtn) {
        impBtn.disabled = false;
      }
    });

    const doAiSearch = async () => {
      const q = (box.querySelector("#sp-ai-query")?.value || "").trim();
      const out = box.querySelector("#sp-ai-results");
      if (!q || !out) return;
      out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_searching"))}</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/search_spirit`, query: q, language: this._lang(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_unavailable", { err: res.error }))}</div>`; return; }
        const list = res?.results || [];
        if (!list.length) { out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_no_results"))}</div>`; return; }
        out.innerHTML = list.map((it, idx) => `
          <div class="spm-jrow spm-jrow--click" data-pick-ai="${idx}">
            <div>
              <b>${esc(it.name)}</b>
              <div class="spm-muted">${[it.category ? this._catLabel(it.category) : "", it.substyle, it.abv ? `${it.abv}%` : "", fmtEur(it.price)].filter(Boolean).map(esc).join(" · ")}</div>
            </div>
            <span class="spm-badge">${esc(this._t("choose_btn"))}</span>
          </div>`).join("");
        out.querySelectorAll("[data-pick-ai]").forEach((row) =>
          row.addEventListener("click", () => fillFormFromAI(list[parseInt(row.dataset.pickAi, 10)]))
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">${esc(this._t("network_err"))}</div>`;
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

    const syncShapePicker = (shapeVal, colorVal) => {
      const targetShape = SHAPE_PATHS[shapeVal] ? shapeVal : (box.querySelector("#f-shape")?.value || "whisky");
      box.querySelectorAll("[data-shape]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.shape === targetShape);
        if (colorVal && /^#[0-9a-fA-F]{6}$/.test(colorVal)) {
          const rect = btn.querySelector("svg g rect");
          if (rect) rect.setAttribute("fill", colorVal);
        }
      });
    };
    box.querySelectorAll("[data-shape]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const inp = box.querySelector("#f-shape");
        if (inp) inp.value = btn.dataset.shape;
        syncShapePicker(btn.dataset.shape);
      })
    );
    box.querySelector("#f-color")?.addEventListener("input", (e) => {
      syncShapePicker(box.querySelector("#f-shape")?.value, e.target.value);
    });

    box.querySelector("#f-status")?.addEventListener("change", (e) => {
      const open = e.target.value === "opened";
      box.querySelector("#f-fill-wrap").style.display = open ? "flex" : "none";
      box.querySelector("#f-odate-wrap").style.display = open ? "flex" : "none";
    });

    box.querySelector("#f-save")?.addEventListener("click", async () => {
      const val = (id) => (box.querySelector(id)?.value || "").trim();
      const name = val("#f-name");
      if (!name) { this._showToast("error", this._t("name_required")); return; }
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
          this._showToast("success", this._t("spirit_updated"));
        }
      } else {
        payload.bar_id = val("#f-bar") || this._barId;
        payload.shelf_id = val("#f-shelf");
        payload.quantity = parseInt(val("#f-qty"), 10) || 1;
        if (await this._callService("add_spirit", payload)) {
          this._closeModal();
          this._showToast("success", this._t("spirit_added"));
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
    const cons = computeConservation(s, null, this._lang());
    const isOpen = s.status === "opened";
    const fill = parseInt(s.fill_level ?? 100, 10);
    const fullVal = parseFloat(s.estimated_value || s.price || 0) || 0;
    const remVal = remainingValue(s);
    const valBadge = fullVal > 0
      ? (isOpen && fill < 100
          ? `<span class="spm-badge">${esc(this._t("val_remaining", { rem: fmtEur(remVal), full: fmtEur(fullVal) }))}</span>`
          : (s.estimated_value ? `<span class="spm-badge">${esc(this._t("val_full", { full: fmtEur(fullVal) }))}</span>` : ""))
      : "";
    const aromas = parseAromaProfile(s.aroma_profile);
    const bannerCls = isOpen ? `spm-banner--${cons.state}` : `spm-banner--${cons.state === "sealed" ? "sealed" : cons.state}`;
    const infoRows = [
      [this._t("det_service"), s.serving_advice],
      [this._t("det_when"), s.when_to_drink],
      [this._t("det_pairings"), s.pairings],
      [this._t("det_cocktails"), s.cocktails],
      [this._t("det_tasting"), s.tasting_notes],
      [this._t("det_notes"), s.notes],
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
              ${s.cask_number ? `<span class="spm-badge">Cask #${esc(s.cask_number)}</span>` : ""}
              ${s.bottling_year ? `<span class="spm-badge">${esc(s.bottling_year)}</span>` : ""}
              ${s.outturn ? `<span class="spm-badge">${esc(s.outturn)}</span>` : ""}
              ${s.cask_strength ? `<span class="spm-badge">${esc(this._t("cask_strength_badge"))}</span>` : ""}
              ${s.natural_color ? `<span class="spm-badge">${esc(this._t("non_chill_badge"))}</span>` : ""}
              ${(!this._guestMode && s.price) ? `<span class="spm-badge">${esc(this._t("buy_price", { p: fmtEur(s.price) }))}</span>` : ""}
              ${!this._guestMode ? valBadge : ""}
              <span class="spm-badge">📍 ${esc(this._barNameOf(s))} · ${esc(this._shelfNameOf(s))}</span>
            </div>
          </div>
        </div>

        <div class="spm-banner ${bannerCls}">
          <b>${esc(isOpen ? this._t("det_opened_hdr") : this._t("det_sealed_hdr"))}</b> — ${esc(cons.reason)}
        </div>

        ${this._guestMode ? "" : (isOpen ? `
        <div class="spm-field">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span class="spm-label">${esc(this._t("det_fill_lbl", { fill }))}</span>
            <button type="button" class="spm-btn spm-btn--ghost" id="det-seal" style="padding:3px 8px;font-size:0.75rem">${esc(this._t("det_mark_sealed"))}</button>
          </div>
          <div class="spm-fillbar">
            ${FILL_LEVELS.map((fl) => `<button type="button" class="spm-fillbtn ${fill === fl.v ? "active" : ""}" data-set-fill="${fl.v}">${esc(this._fillLabel(fl.v))}</button>`).join("")}
          </div>
        </div>` : `
        <div style="margin-bottom:12px">
          <button type="button" class="spm-btn spm-btn--green" id="det-open" style="width:100%">${esc(this._t("det_open_now"))}</button>
        </div>`)}

        ${this._guestMode ? "" : `
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("det_move_lbl"))}</label>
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
          <div class="spm-label" style="margin-bottom:8px">${esc(this._t("det_aroma_profile"))}</div>
          ${AROMA_AXES.filter((a) => aromas[a] > 0).map((a) => `
            <div class="spm-aroma-row">
              <span class="spm-aroma-lbl">${esc(this._aromaLabel(a))}</span>
              <div class="spm-aroma-track"><div class="spm-aroma-bar" style="width:${aromas[a]}%"></div></div>
              <span>${aromas[a]}</span>
            </div>`).join("")}
        </div>` : ""}

        ${infoRows.map(([lbl, txt]) => `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:3px">${esc(lbl)}</div>
            <div>${esc(txt)}</div>
          </div>`).join("")}
      </div>
      <div class="spm-footer">
        ${this._guestMode ? `<button class="spm-btn spm-btn--ghost" data-close>${esc(this._t("close"))}</button>` : `
        <button class="spm-btn spm-btn--gold" id="det-taste">${esc(this._t("det_taste_btn"))}</button>
        <button class="spm-btn" id="det-enrich">${esc(this._t("det_enrich_btn"))}</button>
        <button class="spm-btn" id="det-edit">${esc(this._t("det_edit_btn"))}</button>
        <button class="spm-btn" id="det-dup">${esc(this._t("det_dup_btn"))}</button>
        <button class="spm-btn" id="det-release">${esc(this._t("det_release_btn"))}</button>
        <button class="spm-btn spm-btn--danger" id="det-del">🗑️</button>`}
      </div>`;
  }

  _bindDetailModal(box, spirit) {
    box.querySelector("#det-open")?.addEventListener("click", async () => {
      if (await this._callService("set_bottle_status", { spirit_id: spirit.id, status: "opened", fill_level: 100 })) {
        const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id);
        if (refreshed) this._openModal("detail", { spirit: refreshed });
        this._showToast("success", this._t("opened_toast"));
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
        this._showToast("success", this._t("moved_short_toast", { shelf: this._shelfNameOf({ ...spirit, bar_id: barId, shelf_id: shelfId }) }));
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
        this._showToast("success", this._t("removed_toast"));
      }
    });
    box.querySelector("#det-enrich")?.addEventListener("click", async () => {
      const b = box.querySelector("#det-enrich");
      if (b) { b.disabled = true; b.textContent = "⏳ Gemini..."; }
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/enrich_spirit`, spirit_id: spirit.id, language: this._lang(),
        });
        if (res?.error) { this._showToast("error", this._t("ai_unavailable", { err: res.error })); if (b) { b.disabled = false; b.textContent = this._t("det_enrich_btn"); } return; }
        await this._fetchData();
        const refreshed = (this._data?.all_spirits || []).find((x) => x.id === spirit.id) || res.spirit;
        if (refreshed) this._openModal("detail", { spirit: refreshed });
        this._showToast("success", this._t("enriched_toast"));
      } catch (err) {
        if (b) { b.disabled = false; b.textContent = this._t("det_enrich_btn"); }
      }
    });
  }

  // ── Dégustation ────────────────────────────────────────────────────────────

  _tastingFormHTML(spirit) {
    const today = new Date().toISOString().slice(0, 10);
    return `
      <div class="spm-header">
        <span class="spm-title">${esc(this._t("taste_title", { name: spirit.name }))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("my_rating"))}</label>
          <div class="spm-stars" id="t-stars">${[1,2,3,4,5].map((n) => `<span class="spm-star" data-star="${n}">☆</span>`).join("")}</div>
          <input type="hidden" id="t-rating" value="0">
        </div>
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("serve_mode"))}</label>
          <div class="spm-chips" id="t-modes">
            ${SERVE_MODES.map((m, i) => `<button type="button" class="spm-chip ${i === 0 ? "active" : ""}" data-smode="${esc(m)}">${esc(this._serveLabel(m))}</button>`).join("")}
          </div>
        </div>
        <div class="spm-grid">
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("date_lbl"))}</label>
            <input class="spm-input" id="t-date" type="date" value="${today}">
          </div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("fill_after"))}</label>
            <select class="spm-select" id="t-nextfill">
              <option value="keep">${esc(spirit.status === "opened" ? this._t("unchanged_opened", { fill: spirit.fill_level }) : this._t("unchanged_sealed"))}</option>
              ${FILL_LEVELS.map((fl) => `<option value="${fl.v}">${esc(this._fillLabel(fl.v))}</option>`).join("")}
              <option value="finish">${esc(this._t("finish_bottle_opt"))}</option>
            </select>
          </div>
        </div>
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("taste_comment"))}</label>
          <textarea class="spm-textarea" id="t-comment" placeholder="${esc(this._t("taste_comment_ph"))}"></textarea>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" data-close>${esc(this._t("cancel"))}</button>
        <button class="spm-btn" id="t-later">${esc(this._t("rate_later"))}</button>
        <button class="spm-btn spm-btn--gold" id="t-submit">${esc(this._t("validate_btn"))}</button>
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
        this._showToast("success", pending ? this._t("taste_later_toast") : this._t("taste_saved_toast"));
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
          <label class="spm-label">${esc(this._t("my_rating"))}</label>
          <div class="spm-stars" id="te-stars">${[1,2,3,4,5].map((n) => `<span class="spm-star" data-star="${n}">☆</span>`).join("")}</div>
          <input type="hidden" id="te-rating" value="${Math.round(parseFloat(entry.my_rating) || 0)}">
        </div>
        <div class="spm-grid">
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("service_lbl"))}</label>
            <select class="spm-select" id="te-mode">
              ${SERVE_MODES.map((m) => `<option value="${esc(m)}" ${entry.serve_mode === m ? "selected" : ""}>${esc(this._serveLabel(m))}</option>`).join("")}
            </select>
          </div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("date_lbl"))}</label>
            <input class="spm-input" id="te-date" type="date" value="${esc(entry.date || "")}">
          </div>
        </div>
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("comment_lbl"))}</label>
          <textarea class="spm-textarea" id="te-comment">${esc(entry.my_comment || "")}</textarea>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" id="te-back">${esc(this._t("back_journal"))}</button>
        <button class="spm-btn spm-btn--gold" id="te-save">💾 ${esc(this._t("save"))}</button>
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
        this._showToast("success", this._t("taste_updated_toast"));
      }
    });
  }

  // ── Vendre / Offrir ────────────────────────────────────────────────────────

  _releaseHTML(spirit) {
    const today = new Date().toISOString().slice(0, 10);
    return `
      <div class="spm-header">
        <span class="spm-title">${esc(this._t("release_title", { name: spirit.name }))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-grid">
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("reason_lbl"))}</label>
            <select class="spm-select" id="rel-reason">
              <option value="gift">${esc(this._t("gift_opt"))}</option>
              <option value="sell">${esc(this._t("sell_opt"))}</option>
            </select>
          </div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("date_lbl"))}</label>
            <input class="spm-input" id="rel-date" type="date" value="${today}">
          </div>
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("recipient_lbl"))}</label>
            <input class="spm-input" id="rel-recipient" placeholder="${esc(this._t("recipient_ph"))}">
          </div>
          <div class="spm-field" id="rel-price-wrap" style="display:none">
            <label class="spm-label">${esc(this._t("sale_price_lbl"))}</label>
            <input class="spm-input" id="rel-price" type="number" step="0.5" value="${esc(spirit.estimated_value || spirit.price || "")}">
          </div>
          <div class="spm-field spm-field--full">
            <label class="spm-label">${esc(this._t("comment_lbl"))}</label>
            <input class="spm-input" id="rel-comment">
          </div>
        </div>
      </div>
      <div class="spm-footer">
        <button class="spm-btn spm-btn--ghost" data-close>${esc(this._t("cancel"))}</button>
        <button class="spm-btn spm-btn--gold" id="rel-submit">${esc(this._t("release_validate"))}</button>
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
        this._showToast("success", reason === "sell" ? this._t("sale_saved_toast") : this._t("gift_saved_toast"));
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
    const lang = this._lang();

    const groups = { urgent: [], soon: [], ok: [], sealed: [] };
    for (const s of pool) groups[computeConservation(s, null, lang).state].push(s);

    const renderGroup = (title, items) => items.length ? `
      <div class="spm-label" style="margin:10px 0 6px">${esc(title)} (${items.length})</div>
      ${items.map((s) => {
        const c = computeConservation(s, null, lang);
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
        <span class="spm-title">${esc(this._t("barman_title"))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        ${hasMulti ? `
        <div class="spm-scope" id="bm-scope">
          <button type="button" class="spm-scope-btn ${scope === "all" ? "active" : ""}" data-bmscope="all">${esc(this._t("all_bars"))}</button>
          <button type="button" class="spm-scope-btn ${scope === "bar" ? "active" : ""}" data-bmscope="bar">📍 ${esc(this._data?.bar?.name || this._t("this_bar_fallback"))}</button>
        </div>` : ""}

        <div class="spm-tabs">
          <button type="button" class="spm-tab ${tab === "recommend" ? "active" : ""}" data-bmtab="recommend">${esc(this._t("bm_tab_rec"))}</button>
          <button type="button" class="spm-tab ${tab === "cocktails" ? "active" : ""}" data-bmtab="cocktails">${esc(this._t("bm_tab_cocktails"))}</button>
          <button type="button" class="spm-tab ${tab === "finish" ? "active" : ""}" data-bmtab="finish">${esc(this._t("bm_tab_finish", { n: groups.urgent.length + groups.soon.length }))}</button>
          <button type="button" class="spm-tab ${tab === "shop" ? "active" : ""}" data-bmtab="shop">${esc(this._t("bm_tab_shop"))}</button>
          <button type="button" class="spm-tab ${tab === "audit" ? "active" : ""}" data-bmtab="audit">${esc(this._t("bm_tab_audit"))}</button>
        </div>

        <div id="bm-pane-recommend" style="display:${tab === "recommend" ? "block" : "none"}">
          <div class="spm-card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <span style="font-size:0.82rem;font-weight:600">${esc(this._t("pour_picker_title"))}</span>
            <select class="spm-select" id="bm-pick-filter" style="flex:1;min-width:130px;padding:5px 8px;font-size:0.78rem">
              <option value="opened">${esc(this._t("filter_opened"))}</option>
              <option value="urgent">${esc(this._t("pour_urgent"))}</option>
              <option value="all">${esc(this._t("filter_all"))}</option>
            </select>
            <button type="button" class="spm-btn spm-btn--gold" id="bm-pick-go" style="padding:6px 10px;font-size:0.78rem">${esc(this._t("pick_for_me"))}</button>
          </div>
          <div id="bm-pick-out"></div>
          <div class="spm-chips" id="bm-moods">
            ${BARMAN_MOODS.map((m) => `<button type="button" class="spm-chip" data-mood="${esc(m)}">${esc(this._moodLabel(m))}</button>`).join("")}
          </div>
          <div class="spm-field">
            <input class="spm-input" id="bm-notes" placeholder="${esc(this._t("bm_notes_ph"))}">
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin-bottom:10px;cursor:pointer">
            <input type="checkbox" id="bm-opened-only"> ${esc(this._t("bm_opened_only"))}
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <button type="button" class="spm-btn spm-btn--gold" id="bm-go" style="flex:1">${esc(this._t("bm_ask_btn"))}</button>
            <button type="button" class="spm-btn" id="bm-flight-go" style="flex:1">${esc(this._t("bm_flight_btn"))}</button>
          </div>
          <div id="bm-rec-out"></div>
        </div>

        <div id="bm-pane-cocktails" style="display:${tab === "cocktails" ? "block" : "none"}">
          <details class="spm-card" style="padding:8px 10px">
            <summary style="cursor:pointer;font-size:0.8rem;font-weight:600;color:#d49b4b">${esc(this._t("pantry_summary", { n: (this._data?.pantry || []).length }))}</summary>
            <div class="spm-chips" style="margin-top:8px;margin-bottom:2px">
              ${PANTRY_ITEMS.map((row) => {
                const k = row[0];
                const on = (this._data?.pantry || []).includes(k);
                return `<button type="button" class="spm-chip ${on ? "active" : ""}" data-pantry="${esc(k)}">${esc(this._pantryLabel(row))}</button>`;
              }).join("")}
            </div>
          </details>
          <div class="spm-field">
            <input class="spm-input" id="bm-ck-pref" placeholder="${esc(this._t("ck_pref_ph"))}">
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;margin-bottom:10px;cursor:pointer">
            <input type="checkbox" id="bm-ck-opened"> ${esc(this._t("ck_opened_only"))}
          </label>
          <button type="button" class="spm-btn spm-btn--gold" id="bm-ck-go" style="width:100%;margin-bottom:10px">${esc(this._t("ck_go_btn"))}</button>
          <div id="bm-ck-out"></div>
          <div id="bm-fav-cocktails">${this._favCocktailsHTML()}</div>
        </div>

        <div id="bm-pane-finish" style="display:${tab === "finish" ? "block" : "none"}">
          ${renderGroup(this._t("grp_urgent"), groups.urgent)}
          ${renderGroup(this._t("grp_soon"), groups.soon)}
          ${renderGroup(this._t("grp_ok"), groups.ok)}
          ${renderGroup(this._t("grp_sealed"), groups.sealed)}
          ${!pool.length ? `<div class="spm-muted">${esc(this._t("no_bottles_scope"))}</div>` : ""}
        </div>

        <div id="bm-pane-shop" style="display:${tab === "shop" ? "block" : "none"}">
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">${esc(this._t("shop_card_title"))}</div>
            <div class="spm-grid">
              <div class="spm-field">
                <input class="spm-input" id="bm-shop-q" placeholder="${esc(this._t("shop_q_ph"))}">
              </div>
              <div class="spm-field">
                <input class="spm-input" id="bm-shop-price" type="number" step="0.5" placeholder="${esc(this._t("shop_price_ph"))}">
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <label class="spm-upload spm-upload--compact" for="bm-shop-photo">
                <input type="file" id="bm-shop-photo" accept="image/*">
                <span class="spm-upload-ico">📷</span>
                <span class="spm-upload-title">${esc(this._t("shop_upload_compact"))}</span>
              </label>
              <button type="button" class="spm-btn spm-btn--gold" id="bm-shop-go">${esc(this._t("verify_btn"))}</button>
            </div>
          </div>
          <div id="bm-shop-out"></div>
          <div class="spm-card" style="margin-top:10px">
            <div class="spm-label" style="margin-bottom:6px">${esc(this._t("wishlist_title", { n: (this._data?.wishlist || []).length }))}</div>
            <div style="display:flex;gap:6px;margin-bottom:8px">
              <input class="spm-input" id="wl-name" placeholder="${esc(this._t("wl_ph"))}">
              <input class="spm-input" id="wl-price" type="number" step="1" placeholder="${esc(this._t("price_eur_ph"))}" style="width:90px">
              <button type="button" class="spm-btn spm-btn--gold" id="wl-add">+</button>
            </div>
            ${(this._data?.wishlist || []).length ? (this._data.wishlist || []).map((w) => `
              <div class="spm-jrow">
                <div>
                  <b>${esc(w.name)}</b> ${w.target_price > 0 ? `<span class="spm-badge">${esc(this._t("wl_target", { p: fmtEur(w.target_price) }))}</span>` : ""}
                  <div class="spm-muted">${[w.substyle, w.region, w.age, w.abv ? `${w.abv}%` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                </div>
                <div style="display:flex;gap:4px">
                  <button type="button" class="spm-btn spm-btn--green" data-wladd="${esc(w.id)}" style="padding:4px 8px;font-size:0.74rem">${esc(this._t("wl_add_bar"))}</button>
                  <button type="button" class="spm-btn spm-btn--ghost" data-wldel="${esc(w.id)}" style="padding:4px 8px;font-size:0.74rem">✕</button>
                </div>
              </div>`).join("") : `<div class="spm-muted">${esc(this._t("wl_empty"))}</div>`}
          </div>
        </div>

        <div id="bm-pane-audit" style="display:${tab === "audit" ? "block" : "none"}">
          <div class="spm-field">
            <label class="spm-label">${esc(this._t("audit_budget_lbl"))}</label>
            <input class="spm-input" id="bm-budget" type="number" value="70" min="15" max="1000">
          </div>
          <button type="button" class="spm-btn spm-btn--gold" id="bm-audit-go" style="width:100%;margin-bottom:10px">${esc(this._t("audit_go_btn"))}</button>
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
      ? `<span class="spm-conf spm-conf--high" title="${esc(this._t("ck_ready_title"))}">${esc(this._t("ck_ready_badge"))}</span>`
      : (missing.length ? `<span class="spm-conf spm-conf--medium">${esc(this._t("ck_missing_badge", { n: missing.length }))}</span>` : "");
    const copyTxt = missing.map((m) => `- ${m}`).join("\n");
    return `
      <div class="spm-card" ${missing.length ? 'style="border-color:rgba(229,154,60,0.42)"' : ""}>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <div>
            <b>🍸 ${esc(c.name)}</b> ${badge}
            ${c.glass ? `<span class="spm-badge">${esc(c.glass)}</span>` : ""}
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            ${missing.length ? `<button type="button" class="spm-btn" data-ckcopy="${esc(copyTxt)}" style="padding:3px 8px;font-size:0.74rem">${esc(this._t("ck_copy_missing"))}</button>` : ""}
            ${opts.mode === "ai" ? `<button type="button" class="spm-btn" data-ckfav="${opts.idx}" style="padding:3px 8px;font-size:0.74rem">${esc(opts.isFav ? this._t("ck_fav_on") : this._t("ck_fav_off"))}</button>` : ""}
            ${opts.mode === "fav" ? `<button type="button" class="spm-btn spm-btn--ghost" data-favdel="${esc(c.id)}" style="padding:3px 8px;font-size:0.74rem">✕</button>` : ""}
          </div>
        </div>
        ${missing.length ? `
          <div class="spm-banner spm-banner--soon" style="margin:6px 0;padding:7px 9px">
            <b>${esc(this._t("ck_you_miss"))}</b>
            ${missing.map((m) => `<span class="spm-badge" style="border-color:#e59a3c;color:#ffd9a3;margin-left:4px">${esc(m)}</span>`).join("")}
          </div>` : ""}
        <div class="spm-muted" style="margin-top:4px">${esc(this._t("ck_bar_lbl"))} ${esc(c.bar_ingredients)}</div>
        ${c.extra_ingredients ? `<div class="spm-muted">${esc(this._t("ck_extra_lbl"))} ${esc(c.extra_ingredients)}</div>` : ""}
        <div style="margin-top:4px">${esc(c.recipe)}</div>
        ${c.garnish ? `<div class="spm-muted" style="margin-top:3px">${esc(this._t("ck_garnish_lbl"))} ${esc(c.garnish)}</div>` : ""}
      </div>`;
  }

  _favCocktailsHTML() {
    const favs = this._data?.favorite_cocktails || [];
    return `
      <div style="margin-top:12px">
        <div class="spm-label" style="margin-bottom:6px">${esc(this._t("fav_cocktails_title", { n: favs.length }))}</div>
        ${favs.length
          ? favs.map((f) => this._renderCocktailCard(f, { mode: "fav" })).join("")
          : `<div class="spm-muted">${esc(this._t("fav_cocktails_empty"))}</div>`}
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
      const lang = this._lang();
      let pool = this._barmanPool();
      if (mode === "opened") pool = pool.filter((s) => s.status === "opened");
      else if (mode === "urgent") pool = pool.filter((s) => ["urgent", "soon"].includes(computeConservation(s, null, lang).state));
      if (!pool.length) {
        out.innerHTML = `<div class="spm-muted" style="margin-bottom:8px">${esc(this._t("no_bottle_filter"))}</div>`;
        return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      out.innerHTML = `
        <div class="spm-jrow spm-jrow--click" data-pick-open="${esc(pick.id)}" style="border-color:#d49b4b">
          <div>
            <b>🎲 ${esc(pick.name)}</b> ${pick.status === "opened" ? `<span class="spm-badge">${esc(pick.fill_level)}%</span>` : `<span class="spm-badge">🔒</span>`}
            <div class="spm-muted">${[pick.substyle, pick.age, pick.abv ? `${pick.abv}%` : "", this._barNameOf(pick)].filter(Boolean).map(esc).join(" · ")}</div>
            ${pick.serving_advice ? `<div class="spm-muted">🥃 ${esc(pick.serving_advice)}</div>` : ""}
          </div>
          <span class="spm-badge">${esc(this._t("open_arrow"))}</span>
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
      const lang = this._lang();
      if (!pool.length) { out.innerHTML = `<div class="spm-muted">${esc(this._t("no_bottle_avail"))}</div>`; return; }
      out.innerHTML = `<div class="spm-muted">${esc(this._t("bm_thinking"))}</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/recommend`, mood, notes, only_opened: onlyOpened, bar_id: this._barmanBarParam(), language: lang,
        });
        if (res?.error) {
          // Repli local sans clé Gemini : priorise ouvertes + urgentes
          const local = pool
            .filter((s) => !onlyOpened || s.status === "opened")
            .sort((a, b) => {
              const rank = { urgent: 0, soon: 1, ok: 2, sealed: 3 };
              return rank[computeConservation(a, null, lang).state] - rank[computeConservation(b, null, lang).state];
            })
            .slice(0, 5);
          out.innerHTML = `<div class="spm-card">${esc(this._t("bm_local_fallback", { err: res.error }))}</div>` +
            local.map((s) => `
              <div class="spm-jrow spm-jrow--click" data-rec-open="${esc(s.id)}">
                <div><b>${esc(s.name)}</b><div class="spm-muted">${esc(computeConservation(s, null, lang).reason)}</div></div>
                <span class="spm-badge">${esc(this._barNameOf(s))}</span>
              </div>`).join("");
        } else {
          const r = res.result || {};
          const items = (r.results || []).map((x) => ({ rec: x, sp: pool.find((s) => s.id === x.id) })).filter((x) => x.sp);
          out.innerHTML = (r.summary ? `<div class="spm-card">🍸 ${esc(r.summary)}</div>` : "") +
            (items.length ? items.map(({ rec, sp }) => `
              <div class="spm-jrow spm-jrow--click" data-rec-open="${esc(sp.id)}">
                <div>
                  <b>${esc(sp.name)}</b> ${sp.status === "opened" ? `<span class="spm-badge">${esc(sp.fill_level)}%</span>` : `<span class="spm-badge">🔒</span>`}
                  ${rec.reason ? `<div class="spm-muted" style="margin-top:3px">${esc(rec.reason)}</div>` : ""}
                  ${rec.serving ? `<div class="spm-muted">🥃 ${esc(rec.serving)}</div>` : ""}
                  ${rec.pairing ? `<div class="spm-muted">🍫 ${esc(rec.pairing)}</div>` : ""}
                </div>
                <span class="spm-badge">${esc(this._barNameOf(sp))}</span>
              </div>`).join("") : `<div class="spm-muted">${esc(this._t("no_rec_found"))}</div>`);
        }
        out.querySelectorAll("[data-rec-open]").forEach((row) =>
          row.addEventListener("click", () => {
            const sp = pool.find((s) => s.id === row.dataset.recOpen);
            if (sp) this._openModal("detail", { spirit: sp });
          })
        );
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">${esc(this._t("network_err"))}</div>`;
      }
    });

    box.querySelector("#bm-flight-go")?.addEventListener("click", async () => {
      const out = box.querySelector("#bm-rec-out");
      const theme = (box.querySelector("#bm-notes")?.value || mood || "").trim();
      const onlyOpened = !!box.querySelector("#bm-opened-only")?.checked;
      const pool = this._barmanPool();
      if (pool.length < 2) { out.innerHTML = `<div class="spm-muted">${esc(this._t("flight_min_2"))}</div>`; return; }
      out.innerHTML = `<div class="spm-muted">${esc(this._t("flight_creating"))}</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/flight`, theme, only_opened: onlyOpened, bar_id: this._barmanBarParam(), language: this._lang(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_unavailable", { err: res.error }))}</div>`; return; }
        const fl = res.result || {};
        const steps = (fl.steps || []).map((st) => ({ st, sp: pool.find((s) => s.id === st.id) })).filter((x) => x.sp);
        out.innerHTML = `
          <div class="spm-card"><b>🥃 ${esc(fl.title || this._t("flight_default_title"))}</b><div class="spm-muted" style="margin-top:3px">${esc(fl.intro || "")}</div></div>
          ${steps.map(({ st, sp }) => `
            <div class="spm-jrow spm-jrow--click" data-rec-open="${esc(sp.id)}">
              <div>
                <b>${esc(this._t("flight_glass", { n: st.order }))} · ${esc(sp.name)}</b> ${sp.abv ? `<span class="spm-badge">${esc(sp.abv)}%</span>` : ""}
                <div class="spm-muted">${esc(st.why || "")}</div>
                ${st.focus ? `<div class="spm-muted">${esc(this._t("flight_focus", { txt: st.focus }))}</div>` : ""}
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
        out.innerHTML = `<div class="spm-muted">${esc(this._t("network_err"))}</div>`;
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
        btn.addEventListener("click", () => this._copyText(btn.dataset.ckcopy, this._t("copied_missing_toast")))
      );
      favBox.querySelectorAll("[data-favdel]").forEach((btn) =>
        btn.addEventListener("click", async () => {
          if (await this._callService("remove_favorite_cocktail", { cocktail_id: btn.dataset.favdel })) {
            favBox.innerHTML = this._favCocktailsHTML();
            bindFavCocktails();
            this._showToast("success", this._t("fav_removed_toast"));
          }
        })
      );
    };
    bindFavCocktails();

    box.querySelector("#bm-ck-go")?.addEventListener("click", async () => {
      const out = box.querySelector("#bm-ck-out");
      const pref = (box.querySelector("#bm-ck-pref")?.value || "").trim();
      const onlyOpened = !!box.querySelector("#bm-ck-opened")?.checked;
      out.innerHTML = `<div class="spm-muted">${esc(this._t("ck_creating"))}</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/cocktail_ideas`, preference: pref, only_opened: onlyOpened, bar_id: this._barmanBarParam(), language: this._lang(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_unavailable", { err: res.error }))}</div>`; return; }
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
              <span class="spm-muted">${this._t("ck_total_missing", { n: allMissing.length })}</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="spm-chip" id="bm-ck-copy-all">${esc(this._t("ck_copy_all"))}</button>
                <button type="button" class="spm-chip" id="bm-ck-export-txt">${esc(this._t("ck_export_txt"))}</button>
              </div>
            </div>` : "") +
          (list.length ? list.map((c, idx) =>
            this._renderCocktailCard(c, {
              mode: "ai",
              idx,
              isFav: favMap.has(String(c.name || "").trim().toLowerCase()),
            })
          ).join("") : `<div class="spm-muted">${esc(this._t("ck_none_found"))}</div>`) +
          (nextBuy.length ? `
            <div class="spm-card" style="border-color:rgba(212,155,75,0.45)">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                <span class="spm-label">${esc(this._t("ck_next_buy"))}</span>
                <button type="button" class="spm-btn" id="bm-ck-copy-next" style="padding:3px 8px;font-size:0.74rem">${esc(this._t("copy_btn"))}</button>
              </div>
              ${nextBuy.map((nb) => `<div style="margin-top:4px;font-size:0.8rem"><b>${esc(nb.ingredient)}</b> — <span class="spm-muted">${esc(this._t("ck_unlocks", { u: nb.unlocks }))}</span>${nb.why ? `<div class="spm-muted">${esc(nb.why)}</div>` : ""}</div>`).join("")}
            </div>` : "");

        out.querySelectorAll("[data-ckcopy]").forEach((btn) =>
          btn.addEventListener("click", () => this._copyText(btn.dataset.ckcopy, this._t("copied_missing_toast")))
        );
        out.querySelector("#bm-ck-copy-all")?.addEventListener("click", () =>
          this._copyText(missingExportText, this._t("ck_copied_n", { n: allMissing.length }))
        );
        out.querySelector("#bm-ck-export-txt")?.addEventListener("click", () => {
          const content = this._t("ck_txt_header") + missingExportText + "\n";
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
          a.download = `${this._t("ck_txt_filename")}${new Date().toISOString().slice(0, 10)}.txt`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        });
        out.querySelector("#bm-ck-copy-next")?.addEventListener("click", () =>
          this._copyText(nextBuy.map((n) => `- ${n.ingredient} (${n.unlocks})`).join("\n"), this._t("ck_sugg_copied"))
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
                btn.textContent = this._t("ck_fav_off");
                this._showToast("success", this._t("fav_removed_toast"));
              }
            } else {
              if (await this._callService("add_favorite_cocktail", c)) {
                btn.textContent = this._t("ck_fav_on");
                this._showToast("success", this._t("fav_added_toast"));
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
        out.innerHTML = `<div class="spm-muted">${esc(this._t("network_err"))}</div>`;
      }
    });

    const runShopCheck = async (b64 = "") => {
      const out = box.querySelector("#bm-shop-out");
      const query = (box.querySelector("#bm-shop-q")?.value || "").trim();
      const shop_price = parseFloat(box.querySelector("#bm-shop-price")?.value || "0") || 0;
      if (!b64 && !query) {
        out.innerHTML = `<div class="spm-muted">${esc(this._t("shop_need_input"))}</div>`;
        return;
      }
      out.innerHTML = `<div class="spm-muted">${this._t("shop_checking")}</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/shop_check`, image_base64: b64, query, shop_price, bar_id: this._barmanBarParam(), language: this._lang(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_unavailable", { err: res.error }))}</div>`; return; }
        const r = res.result || {};
        this._shopLast = r;
        const b = r.bottle || {};
        const verdictMap = {
          deal: { cls: "high", txt: this._t("v_deal") },
          fair: { cls: "medium", txt: this._t("v_fair") },
          overpriced: { cls: "low", txt: this._t("v_overpriced") },
          unknown: { cls: "medium", txt: this._t("v_unknown") },
        };
        const dupMap = {
          owned: { cls: "low", txt: this._t("d_owned") },
          similar: { cls: "medium", txt: this._t("d_similar") },
          new_style: { cls: "high", txt: this._t("d_new") },
        };
        const pv = verdictMap[r.price_verdict] || verdictMap.unknown;
        const dv = dupMap[r.duplicate_status] || dupMap.new_style;
        const sims = (r.similar_ids || []).map((id) => (this._data?.all_spirits || []).find((s) => s.id === id)).filter(Boolean);
        out.innerHTML = `
          <div class="spm-card" style="border-color:rgba(212,155,75,0.5)">
            <b>${esc(b.name)}</b>
            <div class="spm-muted">${[b.substyle, b.region, b.age, b.abv ? `${b.abv}%` : ""].filter(Boolean).map(esc).join(" · ")}</div>
            <div class="spm-badges" style="margin:8px 0">
              <span class="spm-conf spm-conf--${pv.cls}">${esc(pv.txt)}</span>
              ${(r.fair_price_min || r.fair_price_max) ? `<span class="spm-badge">${esc(this._t("fair_price_badge", { min: r.fair_price_min || "?", max: r.fair_price_max || "?" }))}</span>` : ""}
              <span class="spm-conf spm-conf--${dv.cls}">${esc(dv.txt)}</span>
            </div>
            ${r.advice ? `<div style="margin:6px 0">${esc(r.advice)}</div>` : ""}
            ${sims.length ? `<div class="spm-muted">${esc(this._t("similar_to"))} ${sims.map((s) => `<b>${esc(s.name)}</b>`).join(", ")}</div>` : ""}
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <button type="button" class="spm-btn" id="bm-shop-wl">${esc(this._t("add_wishlist_btn"))}</button>
              <button type="button" class="spm-btn spm-btn--gold" id="bm-shop-add">+ ${esc(this._t("add_to_bar"))}</button>
            </div>
          </div>`;
        out.querySelector("#bm-shop-wl")?.addEventListener("click", async () => {
          await this._callService("add_wishlist", {
            ...b,
            target_price: shop_price || r.fair_price_max || b.price || 0,
          });
          this._openModal("barman", {});
          this._showToast("success", this._t("wishlist_added_toast"));
        });
        out.querySelector("#bm-shop-add")?.addEventListener("click", () => {
          this._addTab = "form";
          this._openModal("add", { draft: { ...b, price: shop_price || b.price || 0 } });
        });
      } catch (err) {
        out.innerHTML = `<div class="spm-muted">${esc(this._t("network_err"))}</div>`;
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
          this._showToast("success", this._t("wishlist_moved_toast"));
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
      out.innerHTML = `<div class="spm-muted">${esc(this._t("audit_running"))}</div>`;
      try {
        const res = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/audit_bar`, budget, bar_id: this._barmanBarParam(), language: this._lang(),
        });
        if (res?.error) { out.innerHTML = `<div class="spm-muted">${esc(this._t("ai_unavailable", { err: res.error }))}</div>`; return; }
        const r = res.result || {};
        const suggs = r.suggestions || [];
        out.innerHTML = `
          ${r.strengths?.length ? `<div class="spm-card"><b>${esc(this._t("audit_strengths"))}</b><ul>${r.strengths.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
          ${r.gaps?.length ? `<div class="spm-card"><b>${esc(this._t("audit_gaps"))}</b><ul>${r.gaps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
          ${suggs.map((s, idx) => `
            <div class="spm-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span><b>🛒 ${esc(s.name)}</b> ${s.est_price ? `<span class="spm-badge">~${esc(s.est_price)} €</span>` : ""}</span>
                <button type="button" class="spm-btn" data-audwl="${idx}" style="padding:3px 8px;font-size:0.74rem">${esc(this._t("add_wishlist_btn"))}</button>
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
        out.innerHTML = `<div class="spm-muted">${esc(this._t("network_err"))}</div>`;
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
        const nm = p.spirit_name || this._t("unknown_src");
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
      const cl = this._catLabel(s.category || "other");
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
    const palateSub = topRated.length
      ? this._t("palate_sub_rated", { n: topRated.length })
      : this._t("palate_sub_opened");

    return `
      <div class="spm-header">
        <span class="spm-title">${esc(this._t("journal_title"))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-tabs">
          <button type="button" class="spm-tab ${tab === "tasting" ? "active" : ""}" data-jtab="tasting">${esc(this._t("j_tab_tasting", { n: tastings.length }))}</button>
          <button type="button" class="spm-tab ${tab === "exits" ? "active" : ""}" data-jtab="exits">${esc(this._t("j_tab_exits", { n: exits.length }))}</button>
          <button type="button" class="spm-tab ${tab === "infinity" ? "active" : ""}" data-jtab="infinity">${esc(this._t("j_tab_infinity", { n: infinities.length }))}</button>
          <button type="button" class="spm-tab ${tab === "stats" ? "active" : ""}" data-jtab="stats">${esc(this._t("j_tab_stats"))}</button>
        </div>

        ${tab === "tasting" ? `
          <div class="spm-kpis">
            <div class="spm-kpi"><b>${tastings.length}</b><span>${esc(this._t("j_tastings_cnt"))}</span></div>
            <div class="spm-kpi"><b>${finishedCount}</b><span>${esc(this._t("j_finished_cnt"))}</span></div>
            <div class="spm-kpi"><b>${avg}</b><span>${esc(this._t("j_avg_rating"))}</span></div>
          </div>
          ${pending.length ? `
          <div class="spm-chips">
            <button type="button" class="spm-chip ${!this._journalPendingOnly ? "active" : ""}" data-jp="0">${esc(this._t("j_all_tastings", { n: tastings.length }))}</button>
            <button type="button" class="spm-chip ${this._journalPendingOnly ? "active" : ""}" data-jp="1">${esc(this._t("j_pending", { n: pending.length }))}</button>
          </div>` : ""}
          ${shown.length ? shown.map((t) => `
            <div class="spm-jrow spm-jrow--click" data-tedit="${esc(t.id)}">
              <div style="flex:1;min-width:0">
                <b>${esc(t.name)}</b> ${t.finished_bottle ? `<span class="spm-badge">${esc(this._t("j_finished_badge"))}</span>` : ""}
                <div class="spm-muted">${[t.serve_mode ? this._serveLabel(t.serve_mode) : "", t.date].filter(Boolean).map(esc).join(" · ")}</div>
                ${t.my_comment ? `<div style="margin-top:3px;font-size:0.8rem">« ${esc(t.my_comment)} »</div>` : ""}
                <div style="margin-top:3px;color:#d49b4b;font-size:0.82rem">${t.pending_review && !(t.my_rating > 0) ? esc(this._t("j_pending_short")) : (t.my_rating > 0 ? "★".repeat(Math.round(t.my_rating)) + "☆".repeat(5 - Math.round(t.my_rating)) : "—")}</div>
              </div>
              <button type="button" class="spm-btn spm-btn--ghost" data-tdel="${esc(t.id)}" style="padding:4px 8px">✕</button>
            </div>`).join("") : `<div class="spm-muted">${esc(this._t("j_no_tastings"))}</div>`}
        ` : tab === "exits" ? `
          <div class="spm-kpis">
            <div class="spm-kpi"><b>${soldCount}</b><span>${esc(this._t("j_sold"))}</span></div>
            <div class="spm-kpi"><b>${giftCount}</b><span>${esc(this._t("j_gifted"))}</span></div>
            <div class="spm-kpi"><b>${Math.round(cashIn)} €</b><span>${esc(this._t("j_cash"))}</span></div>
          </div>
          ${exits.length ? exits.map((e) => `
            <div class="spm-jrow">
              <div>
                <b>${esc(e.reason === "sell" ? this._t("j_sale") : (e.reason === "finished" ? this._t("j_finished_badge") : this._t("j_gift")))} · ${esc(e.name)}</b>
                <div class="spm-muted">${[e.recipient ? `→ ${e.recipient}` : "", e.date, e.sale_price != null ? `${e.sale_price} €` : ""].filter(Boolean).map(esc).join(" · ")}</div>
                ${e.comment ? `<div style="font-size:0.8rem">« ${esc(e.comment)} »</div>` : ""}
              </div>
              <button type="button" class="spm-btn spm-btn--ghost" data-edel="${esc(e.id)}" style="padding:4px 8px">✕</button>
            </div>`).join("") : `<div class="spm-muted">${esc(this._t("j_no_exits"))}</div>`}
        ` : tab === "infinity" ? `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">${esc(this._t("inf_new"))}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <input class="spm-input" id="inf-name" placeholder="${esc(this._t("inf_ph"))}" style="flex:2;min-width:140px">
              <select class="spm-select" id="inf-cat" style="width:120px">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.emoji} ${esc(this._catLabel(k))}</option>`).join("")}
              </select>
              <input class="spm-input" id="inf-vol" type="number" value="700" style="width:80px" title="${esc(this._t("inf_cap_title"))}">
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
                    <span class="spm-badge">${esc(this._t("inf_avg_abv", { v: st.avgAbv }))}</span>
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
                    <option value="">${esc(this._t("inf_pick_src"))}</option>
                    ${allSpirits.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.abv || 40}%)</option>`).join("")}
                  </select>
                  <input class="spm-input" data-inf-ml type="number" value="50" min="5" max="700" style="width:72px;padding:5px 7px;font-size:0.78rem" title="${esc(this._t("inf_ml_title"))}">
                  <input class="spm-input" data-inf-abv type="number" step="0.1" placeholder="% ABV" style="width:72px;padding:5px 7px;font-size:0.78rem">
                  <label style="font-size:0.75rem;display:flex;align-items:center;gap:4px"><input type="checkbox" data-inf-fin> ${esc(this._t("inf_finish_lbl"))}</label>
                  <button type="button" class="spm-btn spm-btn--gold" data-inf-pour="${esc(inf.id)}" style="padding:5px 10px;font-size:0.78rem">${esc(this._t("inf_pour_btn"))}</button>
                </div>
              </div>`;
          }).join("") : `<div class="spm-muted">${esc(this._t("inf_empty"))}</div>`}
        ` : `
          <div class="spm-kpis" style="grid-template-columns:repeat(4,1fr)">
            <div class="spm-kpi"><b>${allSpirits.length}</b><span>${esc(this._t("bottles_lbl"))}</span></div>
            <div class="spm-kpi"><b>${abvs.length ? (abvs.reduce((a, b2) => a + b2, 0) / abvs.length).toFixed(1) : "—"}%</b><span>${esc(this._t("stat_avg_abv"))}</span></div>
            <div class="spm-kpi"><b>${vals.length ? Math.round(vals.reduce((a, b2) => a + b2, 0) / vals.length) : 0} €</b><span>${esc(this._t("stat_avg_val"))}</span></div>
            <div class="spm-kpi"><b>${avg}</b><span>${esc(this._t("j_avg_rating"))}</span></div>
          </div>
          ${aromaBars.length ? `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">${esc(this._t("palate_title", { sub: palateSub }))}</div>
            ${aromaBars.map(([ax, pct]) => `
              <div class="spm-aroma-row">
                <span class="spm-aroma-lbl">${esc(this._aromaLabel(ax))}</span>
                <div class="spm-aroma-track"><div class="spm-aroma-bar" style="width:${pct}%"></div></div>
                <span>${pct}%</span>
              </div>`).join("")}
          </div>` : ""}
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">${esc(this._t("stat_by_cat"))}</div>
            ${barRows(byCat, 8) || `<div class="spm-muted">${esc(this._t("stat_no_data"))}</div>`}
          </div>
          ${Object.keys(byCountry).length ? `
          <div class="spm-card">
            <div class="spm-label" style="margin-bottom:6px">${this._t("stat_origins")}</div>
            ${barRows(byCountry, 5)}
            ${Object.keys(byRegion).length ? `<div class="spm-label" style="margin:8px 0 4px">${esc(this._t("stat_regions"))}</div>${barRows(byRegion, 5)}` : ""}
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
        if (!spirit_id) { this._showToast("error", this._t("inf_select_src")); return; }
        if (await this._callService("add_infinity_pour", {
          infinity_id: b.dataset.infPour,
          spirit_id,
          spirit_name: sp?.name || "",
          volume_ml,
          abv,
          finish_source,
        })) {
          this._openModal("journal", {});
          this._showToast("success", this._t("inf_poured_toast"));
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
        <span class="spm-title">${esc(this._t("inv_title"))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <b>${esc(this._t("inv_sub_title"))}</b>
            <span class="spm-badge">${esc(this._t("inv_last_badge", { d: lastInv || this._t("inv_never") }))}</span>
          </div>
          <div class="spm-muted">${this._t("inv_desc", { n: count })}</div>
        </div>
        ${bars.length > 1 ? `
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("inv_bar_lbl"))}</label>
          <select class="spm-select" id="inv-bar">
            ${bars.map((b) => `<option value="${esc(b.id)}" ${b.id === curBar.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
          </select>
        </div>` : ""}
        <div class="spm-field">
          <label class="spm-label">${esc(this._t("inv_photos_lbl"))}</label>
          <label class="spm-upload" for="inv-files">
            <input type="file" id="inv-files" accept="image/*" multiple>
            <span class="spm-upload-ico">📸</span>
            <span class="spm-upload-title">${esc(this._t("inv_upload_title"))}</span>
            <span class="spm-upload-sub">${esc(this._t("inv_upload_sub"))}</span>
          </label>
        </div>
        <div id="inv-status" class="spm-muted"></div>
        <div id="inv-log" class="spm-chips" style="margin-top:8px"></div>
        <div id="inv-diff"></div>
      </div>
      <div class="spm-footer">
        <button type="button" class="spm-btn spm-btn--ghost" data-close>${esc(this._t("close"))}</button>
        <button type="button" class="spm-btn spm-btn--gold" id="inv-apply" style="display:none">${esc(this._t("inv_apply_btn"))}</button>
      </div>`;
  }

  _inventoryDiffHTML(diff, shelves = []) {
    const changes = diff?.changes || [];
    const newBottles = diff?.new_bottles || [];
    const missing = diff?.missing || [];
    const unchanged = diff?.unchanged_count || 0;
    const confMeta = {
      high: { cls: "high", label: this._t("conf_high") },
      medium: { cls: "medium", label: this._t("conf_medium") },
      low: { cls: "low", label: this._t("conf_low") },
    };
    const emptyDiff = !changes.length && !newBottles.length && !missing.length;

    return `
      <div class="spm-kpis" style="grid-template-columns:repeat(4,1fr);margin-top:8px">
        <div class="spm-kpi"><b>${changes.length}</b><span>${esc(this._t("inv_levels_kpi"))}</span></div>
        <div class="spm-kpi"><b>${newBottles.length}</b><span>${esc(this._t("inv_new_kpi"))}</span></div>
        <div class="spm-kpi"><b>${missing.length}</b><span>${esc(this._t("inv_miss_kpi"))}</span></div>
        <div class="spm-kpi"><b>${unchanged}</b><span>${esc(this._t("inv_unchanged_kpi"))}</span></div>
      </div>

      ${emptyDiff ? `<div class="spm-banner spm-banner--ok">${esc(this._t("inv_ok_banner"))}</div>` : ""}

      ${changes.length ? `
      <div class="spm-label" style="margin:10px 0 6px">${this._t("inv_changes_hdr", { n: changes.length })}</div>
      ${changes.map((c, idx) => {
        const checked = !!c.suggested_checked;
        const conf = confMeta[c.confidence] || confMeta.medium;
        const oldLbl = c.old_status === "opened" ? `🔓 ${c.old_fill}%` : this._t("sealed_badge");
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
              <span class="spm-muted">${esc(this._t("inv_before"))} <b>${oldLbl}</b> →</span>
              <select class="spm-select" data-if="status" style="width:auto;padding:4px 8px;font-size:0.78rem">
                <option value="sealed" ${newSt === "sealed" ? "selected" : ""}>${esc(this._t("sealed_badge"))}</option>
                <option value="opened" ${newSt === "opened" ? "selected" : ""}>${esc(this._t("f_opened_opt"))}</option>
              </select>
              <select class="spm-select" data-if="fill_level" ${newSt !== "opened" ? "disabled" : ""} style="width:auto;padding:4px 8px;font-size:0.78rem">
                ${FILL_LEVELS.map((lv) => `<option value="${lv.v}" ${newFl === lv.v ? "selected" : ""}>${esc(this._fillLabel(lv.v))}</option>`).join("")}
              </select>
            </div>
          </div>`;
      }).join("")}` : ""}

      ${newBottles.length ? `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0 6px">
        <span class="spm-label">${esc(this._t("inv_new_hdr", { n: newBottles.length }))}</span>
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
              <input class="spm-input spm-scan-name" data-sf="name" value="${esc(b.name || "")}" placeholder="${esc(this._t("bottle_name_ph"))}">
              <select class="spm-select" data-sf="category">
                ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${(b.category || "other") === k ? "selected" : ""}>${v.emoji} ${esc(this._catLabel(k))}</option>`).join("")}
              </select>
              <input class="spm-input" data-sf="abv" type="number" step="0.1" value="${esc(b.abv || "")}" placeholder="% ABV">
              <input class="spm-input" data-sf="price" type="number" step="0.5" value="${esc(b.price || "")}" placeholder="${esc(this._t("price_eur_ph"))}">
              <select class="spm-select" data-sf="status">
                <option value="sealed" ${st === "sealed" ? "selected" : ""}>${esc(this._t("sealed_badge"))}</option>
                <option value="opened" ${st === "opened" ? "selected" : ""}>${esc(this._t("f_opened_opt"))}</option>
              </select>
              <select class="spm-select" data-sf="fill_level" ${st !== "opened" ? "disabled" : ""}>
                ${FILL_LEVELS.map((lv) => `<option value="${lv.v}" ${fl === lv.v ? "selected" : ""}>${esc(this._fillLabel(lv.v))}</option>`).join("")}
              </select>
            </div>
          </div>`;
      }).join("")}` : ""}

      ${missing.length ? `
      <div class="spm-label" style="margin:12px 0 4px">${esc(this._t("inv_miss_hdr", { n: missing.length }))}</div>
      <div class="spm-muted" style="margin-bottom:6px">${esc(this._t("inv_miss_hint"))}</div>
      ${missing.map((m) => `
        <div class="spm-scan-row spm-scan-row--off" data-imiss="${esc(m.spirit_id)}">
          <div class="spm-scan-top" style="margin-bottom:0;justify-content:space-between">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <input type="checkbox" class="inv-chk">
              <b>${esc(m.name)}</b>
              <span class="spm-badge">${esc(m.shelf_name || "")}</span>
              <span class="spm-muted">${m.status === "opened" ? `🔓 ${m.fill_level}%` : esc(this._t("sealed_badge"))}</span>
            </div>
            <span class="spm-conf spm-conf--low">${esc(this._t("inv_mark_done"))}</span>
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
        ? this._t("inv_apply_n", { n: cnt, s: cnt > 1 ? "s" : "" })
        : this._t("inv_apply_none");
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
          if (st) st.textContent = this._t("inv_photo_step", { i: i + 1, n: files.length });
          try {
            const b64 = await this._resizeImageBase64(files[i], 2048, 0.85);
            const res = await this._hass.connection.sendMessagePromise({
              type: `${DOMAIN}/inventory_scan_photo`,
              image_base64: b64,
              mime_type: "image/jpeg",
              bar_id: activeBarId,
              language: this._lang(),
            });
            if (res?.error) {
              if (logEl) logEl.innerHTML += `<span class="spm-conf spm-conf--low">⚠️ Photo ${i + 1} : ${esc(res.error)}</span>`;
            } else {
              okResults.push(res);
              const nMatched = (res.matched || []).length;
              const nNew = (res.new_bottles || []).length;
              const nwTxt = nNew ? this._t("inv_photo_new", { n: nNew }) : "";
              if (logEl) logEl.innerHTML += `<span class="spm-conf spm-conf--high">${esc(this._t("inv_photo_ok", { i: i + 1, m: nMatched, nw: nwTxt }))}</span>`;
            }
          } catch (err) {
            if (logEl) logEl.innerHTML += `<span class="spm-conf spm-conf--low">${esc(this._t("inv_photo_err", { i: i + 1 }))}</span>`;
          }
        }

        if (!okResults.length) {
          if (st) st.textContent = this._t("inv_none_ok");
          return;
        }
        if (st) st.textContent = this._t("inv_merging");
        const diff = await this._hass.connection.sendMessagePromise({
          type: `${DOMAIN}/inventory_merge`,
          bar_id: activeBarId,
          results: okResults,
        });
        lastDiff = diff;
        const bar = (this._data?.bars || []).find((b) => b.id === activeBarId) || this._data?.bar;
        if (st) st.textContent = this._t("inv_done_status", { m: diff.matched_count, t: diff.total_existing, p: okResults.length });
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
          this._t("inv_applied_toast", { u: updates.length, n: new_bottles.length, f: finished_ids.length })
        );
      } else if (btn) {
        btn.disabled = false;
      }
    });
  }

  // ── Paramètres Bar & Étagères ──────────────────────────────────────────────

  _settingsHTML(opts = {}) {
    const bar = this._data?.bar || this._data?.bars?.[0];
    const bars = this._data?.bars || [];
    const shelves = bar.shelves || [];
    const spirits = this._data?.spirits || [];
    const allSpirits = this._data?.all_spirits || spirits;
    const au = this._data?.ai_usage || {};
    const incompleteCount = allSpirits.filter(
      (s) => !String(s.tasting_notes || "").trim() || !String(s.aroma_profile || "").trim()
    ).length;
    const editShelfId = opts?.editShelfId || null;
    const editBarId = opts?.editBarId || null;
    return `
      <div class="spm-header">
        <span class="spm-title">${esc(this._t("set_title"))}</span>
        <button class="spm-close" data-close>✕</button>
      </div>
      <div class="spm-body">
        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:6px">${esc(this._t("set_shelves_of", { name: bar.name }))}</div>
          ${shelves.map((sh, idx) => {
            const count = spirits.filter((s) => s.shelf_id === sh.id).length;
            if (editShelfId === sh.id) {
              return `
            <div class="spm-jrow" style="gap:6px;flex-wrap:wrap">
              <input class="spm-input" id="st-shedit-name" value="${esc(sh.name)}" style="flex:1;min-width:120px">
              <select class="spm-select" id="st-shedit-style" style="width:110px">
                ${Object.keys(SHELF_STYLES).map((k) => `<option value="${k}" ${sh.style === k ? "selected" : ""}>${esc(this._shelfStyleLabel(k))}</option>`).join("")}
              </select>
              <div style="display:flex;gap:4px;flex-shrink:0">
                <button type="button" class="spm-btn spm-btn--gold" id="st-shedit-save" style="padding:3px 9px" title="${esc(this._t("set_save"))}">✓</button>
                <button type="button" class="spm-btn spm-btn--ghost" id="st-shedit-cancel" style="padding:3px 7px" title="${esc(this._t("set_cancel"))}">✕</button>
              </div>
            </div>`;
            }
            return `
            <div class="spm-jrow">
              <div><b>${esc(sh.name)}</b> <span class="spm-muted">(${esc(this._shelfStyleLabel(sh.style))} · ${count} ${esc(this._t("btl_short"))})</span></div>
              <div style="display:flex;gap:4px;flex-shrink:0">
                <button type="button" class="spm-btn spm-btn--ghost" data-shedit="${esc(sh.id)}" style="padding:3px 7px" title="${esc(this._t("set_rename"))}">✏️</button>
                ${shelves.length > 1 ? `
                <button type="button" class="spm-btn spm-btn--ghost" data-shup="${esc(sh.id)}" ${idx === 0 ? "disabled" : ""} style="padding:3px 7px" title="${esc(this._t("set_up"))}">↑</button>
                <button type="button" class="spm-btn spm-btn--ghost" data-shdown="${esc(sh.id)}" ${idx === shelves.length - 1 ? "disabled" : ""} style="padding:3px 7px" title="${esc(this._t("set_down"))}">↓</button>
                <button type="button" class="spm-btn spm-btn--ghost" data-shdel="${esc(sh.id)}" style="padding:3px 7px" title="${esc(this._t("set_del"))}">✕</button>` : ""}
              </div>
            </div>`;
          }).join("")}
          <div style="display:flex;gap:6px;margin-top:8px">
            <input class="spm-input" id="st-shname" placeholder="${esc(this._t("set_new_shelf_ph"))}">
            <select class="spm-select" id="st-shstyle" style="width:120px">
              ${Object.keys(SHELF_STYLES).map((k) => `<option value="${k}">${esc(this._shelfStyleLabel(k))}</option>`).join("")}
            </select>
            <button type="button" class="spm-btn spm-btn--gold" id="st-shadd">+</button>
          </div>
        </div>

        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:6px">${esc(this._t("set_bars_hdr", { n: bars.length }))}</div>
          ${bars.map((b) => {
            const bCount = allSpirits.filter((s) => (s.bar_id || "main") === b.id).length;
            if (editBarId === b.id) {
              return `
            <div class="spm-jrow" style="gap:6px;flex-wrap:wrap">
              <input class="spm-input" id="st-bedit-name" value="${esc(b.name)}" style="flex:1;min-width:140px">
              <div style="display:flex;gap:4px;flex-shrink:0">
                <button type="button" class="spm-btn spm-btn--gold" id="st-bedit-save" style="padding:3px 9px" title="${esc(this._t("set_save"))}">✓</button>
                <button type="button" class="spm-btn spm-btn--ghost" id="st-bedit-cancel" style="padding:3px 7px" title="${esc(this._t("set_cancel"))}">✕</button>
              </div>
            </div>`;
            }
            return `
            <div class="spm-jrow">
              <div><b>${esc(b.name)}</b> <span class="spm-muted">(${bCount} ${esc(this._t("btl_short"))})</span></div>
              <div style="display:flex;gap:4px;flex-shrink:0">
                <button type="button" class="spm-btn spm-btn--ghost" data-bedit="${esc(b.id)}" style="padding:3px 7px" title="${esc(this._t("set_rename"))}">✏️</button>
                ${bars.length > 1 ? `<button type="button" class="spm-btn spm-btn--ghost" data-bdel="${esc(b.id)}" style="padding:3px 8px" title="${esc(this._t("set_del"))}">✕</button>` : ""}
              </div>
            </div>`;
          }).join("")}
          <div style="display:flex;gap:6px;margin-top:8px">
            <input class="spm-input" id="st-barname" placeholder="${esc(this._t("set_new_bar_ph"))}">
            <button type="button" class="spm-btn spm-btn--gold" id="st-baradd">+</button>
          </div>
        </div>

        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:6px">${esc(this._t("set_theme_hdr"))}</div>
          <div class="spm-theme-grid">
            ${Object.entries(THEMES).map(([tid, meta]) => `
              <button type="button" class="spm-theme-btn${this._themeId() === tid ? " active" : ""}" data-theme-pick="${tid}">
                <span class="spm-theme-swatch" style="background:${meta.swatch}"></span>
                <span>${esc(this._themeLabel(tid))}</span>
              </button>`).join("")}
          </div>
          ${this._config?.theme ? `<div class="spm-muted" style="margin-top:6px">${esc(this._t("set_theme_yaml_hint"))}</div>` : ""}
        </div>

        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:4px">${esc(this._t("set_guest_hdr"))}</div>
          <label class="spm-toggle-row">
            <span>${esc(this._t("set_guest_show_status"))}</span>
            <input type="checkbox" class="spm-switch" id="st-guest-status"${this._guestShowStatus() ? " checked" : ""}>
          </label>
          <label class="spm-toggle-row">
            <span>${esc(this._t("set_guest_only_opened"))}</span>
            <input type="checkbox" class="spm-switch" id="st-guest-opened"${this._guestOnlyOpened() ? " checked" : ""}>
          </label>
          ${(typeof this._config?.guest_show_status === "boolean" || typeof this._config?.guest_only_opened === "boolean")
            ? `<div class="spm-muted" style="margin-top:6px">${esc(this._t("set_theme_yaml_hint"))}</div>` : ""}
        </div>

        <div class="spm-card">
          <div class="spm-label" style="margin-bottom:6px">${esc(this._t("set_backup_hdr"))}</div>
          <div class="spm-muted" style="margin-bottom:8px">
            <div>${esc(this._t("set_ai_today", { c: au.calls || 0, t: (au.prompt || 0) + (au.output || 0) }))}</div>
            <div>${esc(this._t("set_last_inv"))} <b>${esc(this._data?.last_inventory_date || this._t("set_never"))}</b></div>
            <div id="st-enrich-status"></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${incompleteCount > 0 ? `<button type="button" class="spm-btn spm-btn--gold" id="st-enrich-all">${esc(this._t("set_enrich_all", { n: incompleteCount }))}</button>` : ""}
            <button type="button" class="spm-btn" id="st-json-export">${esc(this._t("set_json_export"))}</button>
            <label class="spm-btn" for="st-json-import-file">${esc(this._t("set_json_import"))}<input type="file" id="st-json-import-file" accept="application/json,.json" style="display:none"></label>
            <button type="button" class="spm-btn" id="st-csv">${esc(this._t("set_csv"))}</button>
          </div>
          <div id="st-json-status" style="width:100%;margin-top:8px"></div>
        </div>
      </div>`;
  }

  _bindSettingsModal(box, opts = {}) {
    const curBarId = (this._data?.bar || this._data?.bars?.[0])?.id || this._barId || "main";
    box.querySelector("#st-shadd")?.addEventListener("click", async () => {
      const name = (box.querySelector("#st-shname")?.value || "").trim();
      const style = box.querySelector("#st-shstyle")?.value || "oak";
      if (!name) return;
      if (await this._callService("add_shelf", { bar_id: curBarId, name, style })) this._openModal("settings", {});
    });
    box.querySelectorAll("[data-shedit]").forEach((b) =>
      b.addEventListener("click", () => this._openModal("settings", { editShelfId: b.dataset.shedit }))
    );
    if (opts?.editShelfId) {
      const shInp = box.querySelector("#st-shedit-name");
      const saveShelf = async () => {
        const name = (shInp?.value || "").trim();
        const style = box.querySelector("#st-shedit-style")?.value || "oak";
        if (!name) return;
        if (await this._callService("update_shelf", { bar_id: curBarId, shelf_id: opts.editShelfId, name, style })) {
          this._showToast("success", this._t("set_shelf_updated_toast"));
          this._openModal("settings", {});
        }
      };
      box.querySelector("#st-shedit-save")?.addEventListener("click", saveShelf);
      box.querySelector("#st-shedit-cancel")?.addEventListener("click", () => this._openModal("settings", {}));
      shInp?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); saveShelf(); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this._openModal("settings", {}); }
      });
      shInp?.focus?.();
      shInp?.select?.();
    }
    box.querySelectorAll("[data-shup]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("reorder_shelves", { bar_id: curBarId, shelf_id: b.dataset.shup, direction: "up" })) this._openModal("settings", {});
      })
    );
    box.querySelectorAll("[data-shdown]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("reorder_shelves", { bar_id: curBarId, shelf_id: b.dataset.shdown, direction: "down" })) this._openModal("settings", {});
      })
    );
    box.querySelectorAll("[data-shdel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("remove_shelf", { bar_id: curBarId, shelf_id: b.dataset.shdel })) this._openModal("settings", {});
      })
    );
    box.querySelector("#st-baradd")?.addEventListener("click", async () => {
      const name = (box.querySelector("#st-barname")?.value || "").trim();
      if (!name) return;
      if (await this._callService("add_bar", { name })) this._openModal("settings", {});
    });
    box.querySelectorAll("[data-bedit]").forEach((b) =>
      b.addEventListener("click", () => this._openModal("settings", { editBarId: b.dataset.bedit }))
    );
    if (opts?.editBarId) {
      const barInp = box.querySelector("#st-bedit-name");
      const saveBar = async () => {
        const name = (barInp?.value || "").trim();
        if (!name) return;
        if (await this._callService("rename_bar", { bar_id: opts.editBarId, name })) {
          this._showToast("success", this._t("set_bar_renamed_toast"));
          this._openModal("settings", {});
        }
      };
      box.querySelector("#st-bedit-save")?.addEventListener("click", saveBar);
      box.querySelector("#st-bedit-cancel")?.addEventListener("click", () => this._openModal("settings", {}));
      barInp?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); saveBar(); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this._openModal("settings", {}); }
      });
      barInp?.focus?.();
      barInp?.select?.();
    }
    box.querySelectorAll("[data-bdel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await this._callService("remove_bar", { bar_id: b.dataset.bdel })) this._openModal("settings", {});
      })
    );
    box.querySelectorAll("[data-theme-pick]").forEach((b) =>
      b.addEventListener("click", async () => {
        const tid = b.dataset.themePick;
        if (await this._callService("set_theme", { theme: tid })) {
          this._showToast("success", this._t("set_theme_saved_toast"));
          this._openModal("settings", {});
        }
      })
    );
    const bindGuestOpt = (sel, field) => {
      box.querySelector(sel)?.addEventListener("change", async (e) => {
        const val = !!e.target.checked;
        if (await this._callService("set_guest_options", { [field]: val })) {
          this._showToast("success", this._t("set_guest_saved_toast"));
        } else {
          this._openModal("settings", {});
        }
      });
    };
    bindGuestOpt("#st-guest-status", "guest_show_status");
    bindGuestOpt("#st-guest-opened", "guest_only_opened");
    box.querySelector("#st-enrich-all")?.addEventListener("click", async () => {
      const btn = box.querySelector("#st-enrich-all");
      const st = box.querySelector("#st-enrich-status");
      if (btn) btn.disabled = true;
      let done = 0;
      let total = 0;
      try {
        for (let loop = 0; loop < 15; loop++) {
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/enrich_incomplete`, bar_id: "*", limit: 5, language: this._lang(),
          });
          if (res?.error) {
            if (st) st.textContent = this._t("ai_unavailable", { err: res.error });
            break;
          }
          if (!total) total = res.total_incomplete || 0;
          done += res.enriched || 0;
          if (st) st.textContent = this._t("set_enriching", { d: done, t: total || done });
          if (!res.remaining || !(res.enriched > 0)) break;
        }
        await this._fetchData();
        if (st) st.textContent = this._t("set_enriched_done", { n: done });
        this._showToast("success", this._t("set_enriched_toast", { n: done }));
      } catch (err) {
        if (st) st.textContent = this._t("network_err");
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    box.querySelector("#st-json-export")?.addEventListener("click", async () => {
      try {
        let raw = null;
        try {
          raw = await this._hass?.connection?.sendMessagePromise?.({ type: `${DOMAIN}/get_data` });
        } catch (err) {}
        const src = raw && Array.isArray(raw.bars) ? raw : {
          bars: this._data?.bars || [],
          spirits: this._data?.all_spirits || [],
          tasting_log: this._data?.tasting_log || [],
          exit_log: this._data?.exit_log || [],
          ai_usage: this._data?.ai_usage || {},
          last_inventory_date: this._data?.last_inventory_date || "",
          wishlist: this._data?.wishlist || [],
          infinity_bottles: this._data?.infinity_bottles || [],
          pantry: this._data?.pantry || [],
          favorite_cocktails: this._data?.favorite_cocktails || [],
          theme: this._data?.theme || "speyside",
          guest_show_status: this._data?.guest_show_status !== false,
          guest_only_opened: this._data?.guest_only_opened === true,
        };
        const payload = {
          _backup_version: CARD_VERSION,
          _exported_at: new Date().toISOString(),
          ...src,
        };
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }));
        a.download = `spiritueux-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        this._showToast("success", this._t("set_json_exported_toast"));
      } catch (err) {
        this._showToast("error", this._t("err_prefix", { msg: err?.message || err }));
      }
    });

    box.querySelector("#st-json-import-file")?.addEventListener("change", async (e) => {
      const inp = e.target;
      const file = inp?.files?.[0];
      const st = box.querySelector("#st-json-status");
      if (!file || !st) return;
      let parsed = null;
      try {
        const text = typeof file.text === "function" ? await file.text() : await new Promise((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(String(fr.result || ""));
          fr.onerror = () => reject(fr.error);
          fr.readAsText(file);
        });
        parsed = JSON.parse(text);
      } catch (err) {
        parsed = null;
      }
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.bars) || !parsed.bars.length || !Array.isArray(parsed.spirits)) {
        st.innerHTML = `<div class="spm-banner spm-banner--urgent" style="margin-bottom:0">${esc(this._t("set_json_invalid"))}</div>`;
        inp.value = "";
        return;
      }
      const bCount = parsed.bars.length;
      const sCount = parsed.spirits.length;
      const tCount = Array.isArray(parsed.tasting_log) ? parsed.tasting_log.length : 0;
      st.innerHTML = `
        <div class="spm-banner spm-banner--soon" style="margin-bottom:0">
          <div style="margin-bottom:8px">${esc(this._t("set_json_confirm_msg", { b: bCount, s: sCount, t: tCount }))}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="spm-btn spm-btn--gold" id="st-json-confirm">${esc(this._t("set_json_confirm_btn"))}</button>
            <button type="button" class="spm-btn spm-btn--ghost" id="st-json-cancel">${esc(this._t("set_cancel"))}</button>
          </div>
        </div>`;
      st.querySelector("#st-json-cancel")?.addEventListener("click", () => {
        st.innerHTML = "";
        inp.value = "";
      });
      st.querySelector("#st-json-confirm")?.addEventListener("click", async () => {
        const cBtn = st.querySelector("#st-json-confirm");
        if (cBtn) cBtn.disabled = true;
        try {
          const res = await this._hass.connection.sendMessagePromise({
            type: `${DOMAIN}/import_data`,
            payload: parsed,
          });
          await this._fetchData();
          this._showToast("success", this._t("set_json_restored_toast", { s: res?.spirits ?? sCount, t: res?.tastings ?? tCount }));
          this._openModal("settings", {});
        } catch (err) {
          st.innerHTML = `<div class="spm-banner spm-banner--urgent" style="margin-bottom:0">${esc(this._t("err_prefix", { msg: err?.message || err }))}</div>`;
          this._showToast("error", this._t("err_prefix", { msg: err?.message || err }));
        } finally {
          inp.value = "";
        }
      });
    });

    box.querySelector("#st-csv")?.addEventListener("click", () => {
      const headers = I18N[this._lang()]?.csv_headers || I18N.fr.csv_headers;
      const rows = [headers];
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

class SpiritueuxCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._bars = [];
    this._barsLoaded = false;
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (hass?.connection && !this._barsLoaded) {
      this._barsLoaded = true;
      hass.connection.sendMessagePromise({ type: `${DOMAIN}/get_data` })
        .then((res) => {
          if (Array.isArray(res?.bars)) {
            this._bars = res.bars;
            this._render();
          }
        })
        .catch(() => { this._barsLoaded = false; });
    }
    this._render();
  }

  _lang() {
    const raw =
      this._config?.language ||
      this._hass?.locale?.language ||
      this._hass?.language ||
      (typeof navigator !== "undefined" ? navigator.language : "") ||
      "fr";
    return String(raw).toLowerCase().startsWith("fr") ? "fr" : "en";
  }

  _t(key, vars = {}) {
    const lang = this._lang();
    let txt = I18N[lang]?.[key] ?? I18N.fr[key] ?? key;
    for (const [k, v] of Object.entries(vars)) txt = txt.replaceAll(`{${k}}`, String(v ?? ""));
    return txt;
  }

  _emit(patch) {
    const next = { ...this._config, ...patch };
    for (const [k, v] of Object.entries(next)) {
      if (v === "" || v === undefined || v === null) delete next[k];
    }
    if (next.guest_mode === false) delete next.guest_mode;
    this._config = next;
    if (typeof CustomEvent === "function" && typeof this.dispatchEvent === "function") {
      this.dispatchEvent(new CustomEvent("config-changed", {
        detail: { config: next },
        bubbles: true,
        composed: true,
      }));
    }
    this._render();
  }

  _render() {
    const cfg = this._config || {};
    const barVal = String(cfg.bar_id || "");
    const langVal = String(cfg.language || "");
    const themeVal = String(cfg.theme || "");
    const gStatusVal = typeof cfg.guest_show_status === "boolean" ? String(cfg.guest_show_status) : "";
    const gOpenedVal = typeof cfg.guest_only_opened === "boolean" ? String(cfg.guest_only_opened) : "";
    const bars = this._bars.length ? this._bars : (barVal ? [{ id: barVal, name: barVal }] : []);
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; font-family:var(--paper-font-body1_-_font-family, system-ui, sans-serif); color:var(--primary-text-color, #e5e5e5); }
        .ed { display:flex; flex-direction:column; gap:12px; padding:4px 0; }
        .row { display:flex; flex-direction:column; gap:4px; }
        .grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
        @media (max-width:480px) { .grid { grid-template-columns:1fr; } }
        label { font-size:0.82rem; font-weight:600; color:var(--secondary-text-color, #b0b0b0); }
        input[type="text"], select {
          width:100%; box-sizing:border-box; padding:8px 10px; border-radius:8px; font-size:0.9rem; font-family:inherit;
          border:1px solid var(--divider-color, rgba(128,128,128,0.35));
          background:var(--card-background-color, #1f1f1f); color:var(--primary-text-color, #f0f0f0);
        }
        .check { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:6px 0; cursor:pointer; }
        .check span { font-size:0.88rem; color:var(--primary-text-color, #e5e5e5); }
        .check input[type="checkbox"] { width:18px; height:18px; accent-color:var(--primary-color, #d9a152); cursor:pointer; }
      </style>
      <div class="ed">
        <div class="row">
          <label for="ed-title">${esc(this._t("ed_title"))}</label>
          <input type="text" id="ed-title" value="${esc(cfg.title ?? "Spiritueux")}">
        </div>
        <div class="grid">
          <div class="row">
            <label for="ed-bar">${esc(this._t("ed_bar"))}</label>
            <select id="ed-bar">
              <option value="">${esc(this._t("ed_bar_all"))}</option>
              ${bars.map((b) => `<option value="${esc(b.id)}" ${barVal === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
            </select>
          </div>
          <div class="row">
            <label for="ed-lang">${esc(this._t("ed_lang"))}</label>
            <select id="ed-lang">
              <option value="" ${langVal === "" ? "selected" : ""}>${esc(this._t("ed_lang_auto"))}</option>
              <option value="fr" ${langVal === "fr" ? "selected" : ""}>Français</option>
              <option value="en" ${langVal === "en" ? "selected" : ""}>English</option>
            </select>
          </div>
        </div>
        <div class="row">
          <label for="ed-theme">${esc(this._t("ed_theme"))}</label>
          <select id="ed-theme">
            <option value="" ${themeVal === "" ? "selected" : ""}>${esc(this._t("ed_default_settings"))}</option>
            ${Object.keys(THEMES).map((tid) => `<option value="${esc(tid)}" ${themeVal === tid ? "selected" : ""}>${esc(this._t(`theme_${tid}`))}</option>`).join("")}
          </select>
        </div>
        <label class="check" for="ed-guest-mode">
          <span>${esc(this._t("ed_guest_mode"))}</span>
          <input type="checkbox" id="ed-guest-mode"${cfg.guest_mode ? " checked" : ""}>
        </label>
        <div class="grid">
          <div class="row">
            <label for="ed-guest-status">${esc(this._t("ed_guest_status"))}</label>
            <select id="ed-guest-status">
              <option value="" ${gStatusVal === "" ? "selected" : ""}>${esc(this._t("ed_default_settings"))}</option>
              <option value="true" ${gStatusVal === "true" ? "selected" : ""}>${esc(this._t("ed_guest_status_show"))}</option>
              <option value="false" ${gStatusVal === "false" ? "selected" : ""}>${esc(this._t("ed_guest_status_hide"))}</option>
            </select>
          </div>
          <div class="row">
            <label for="ed-guest-opened">${esc(this._t("ed_guest_opened"))}</label>
            <select id="ed-guest-opened">
              <option value="" ${gOpenedVal === "" ? "selected" : ""}>${esc(this._t("ed_default_settings"))}</option>
              <option value="true" ${gOpenedVal === "true" ? "selected" : ""}>${esc(this._t("ed_guest_opened_only"))}</option>
              <option value="false" ${gOpenedVal === "false" ? "selected" : ""}>${esc(this._t("ed_guest_opened_all"))}</option>
            </select>
          </div>
        </div>
      </div>`;

    const r = this.shadowRoot;
    r.querySelector("#ed-title")?.addEventListener("change", (e) => this._emit({ title: e.target.value.trim() }));
    r.querySelector("#ed-bar")?.addEventListener("change", (e) => this._emit({ bar_id: e.target.value }));
    r.querySelector("#ed-lang")?.addEventListener("change", (e) => this._emit({ language: e.target.value }));
    r.querySelector("#ed-theme")?.addEventListener("change", (e) => this._emit({ theme: e.target.value }));
    r.querySelector("#ed-guest-mode")?.addEventListener("change", (e) => this._emit({ guest_mode: !!e.target.checked }));
    r.querySelector("#ed-guest-status")?.addEventListener("change", (e) => {
      const v = e.target.value;
      this._emit({ guest_show_status: v === "" ? undefined : v === "true" });
    });
    r.querySelector("#ed-guest-opened")?.addEventListener("change", (e) => {
      const v = e.target.value;
      this._emit({ guest_only_opened: v === "" ? undefined : v === "true" });
    });
  }
}

if (!customElements.get("spiritueux-card-editor")) {
  customElements.define("spiritueux-card-editor", SpiritueuxCardEditor);
}
if (!customElements.get("spiritueux-card")) {
  customElements.define("spiritueux-card", SpiritueuxCard);
}
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "spiritueux-card")) {
  window.customCards.push({
    type: "spiritueux-card",
    name: "Spiritueux — Bar & Collection",
    description: "Visual spirits cabinet card (whisky, rum, gin...) with AI bottle recognition, fill & oxidation tracking, cocktail bartender and visual inventory.",
    preview: true,
  });
}
console.info(` 🥃 SPIRITUEUX-CARD v${CARD_VERSION} `);
