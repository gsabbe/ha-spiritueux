# 🥃 Spiritueux pour Home Assistant

🇬🇧 [English](README.md) · 🇫🇷 **Français**

[![Validate](https://github.com/gsabbe/ha-spiritueux/actions/workflows/validate.yml/badge.svg)](https://github.com/gsabbe/ha-spiritueux/actions/workflows/validate.yml)
[![Ouvrir dans Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=gsabbe&repository=ha-spiritueux&category=integration)
[![Ouvrir dans HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=gsabbe&repository=ha-spiritueux&category=integration)
[![Ajouter à mon Home Assistant](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=spiritueux)

Intégration Home Assistant et carte de tableau de bord (`custom:spiritueux-card`) pour gérer votre collection de spiritueux : whiskys, rhums, gins, cognacs, armagnacs, tequilas, vodkas, liqueurs, vermouths, eaux-de-vie, etc.

<p align="center">
  <img src="docs/screenshots/fr-cabinet.jpg" alt="Aperçu de la carte Spiritueux" width="760">
</p>

<table>
  <tr>
    <td width="33%" align="center">
      <b>Fiche &amp; Profil aromatique</b><br>
      <img src="docs/screenshots/bottle-detail.jpg" alt="Fiche &amp; Profil aromatique">
    </td>
    <td width="33%" align="center">
      <b>Barman IA &amp; Cocktails</b><br>
      <img src="docs/screenshots/ai-bartender-cocktails.jpg" alt="Barman IA &amp; Cocktails">
    </td>
    <td width="33%" align="center">
      <b>Scan IA d'étagère</b><br>
      <img src="docs/screenshots/add-scan.jpg" alt="Scan IA d'étagère">
    </td>
  </tr>
</table>

<details>
<summary>📸 Plus de captures — Inventaire visuel, Profil de palais &amp; Carte Invités</summary>

<table>
  <tr>
    <td width="33%" align="center">
      <b>Inventaire visuel</b><br>
      <img src="docs/screenshots/visual-inventory.jpg" alt="Inventaire visuel">
    </td>
    <td width="33%" align="center">
      <b>Journal &amp; Profil de palais</b><br>
      <img src="docs/screenshots/journal-palate.jpg" alt="Journal &amp; Profil de palais">
    </td>
    <td width="33%" align="center">
      <b>Carte Invités</b><br>
      <img src="docs/screenshots/guest-menu.jpg" alt="Carte Invités">
    </td>
  </tr>
</table>

</details>

---

## ✨ Fonctionnalités

### 🪵 Votre bar en un coup d'œil
* **Meuble-bar en bois** avec 4 finitions au choix (chêne, noyer, laiton, ardoise) et étagères réordonnables.
* **Bouteilles illustrées** : **14 silhouettes de bouteilles** avec sélecteur visuel cliquable (classique, rhum, gin, haute, carafe, tequila, liqueur, vin, carrée, flasque, ventrue, apothicaire, fine, alambic), couleur de robe personnalisable et niveau de remplissage dynamique (`100 %`, `75 %`, `50 %`, `25 %`, `Fond`).
* **5 thèmes visuels** : basculez entre **Speyside**, **Minuit**, **Émeraude**, **Graphite** et **Clair** depuis les paramètres du bar (appliqués à la carte et aux modales, avec surcharge YAML par carte possible).
* **Gestion multi-bars & vue Liste** : filtrez instantanément vos bouteilles ouvertes, fermées ou à finir, croisez les filtres **Pays, Régions et Arômes** (menus déroulants thémés, fusion automatique FR/EN des pays et filtrage en cascade), et triez par nom, degré, valeur ou ancienneté.
* **Déplacement facile** : changez une bouteille d'étagère ou de bar directement depuis sa fiche, depuis le formulaire de modification ou par glisser-déposer sur ordinateur.
* **Navigation fluide sur mobile** : le geste retour (swipe-back) ferme simplement la fiche ouverte ou quitte le mode invités sans vous faire sortir du tableau de bord.

### ⏳ Conservation & valeur de la collection
* **Suivi d'ouverture & alertes** : renseignez si une bouteille est scellée ou ouverte, sa date d'ouverture et son niveau restant. L'application vous prévient lorsqu'un flacon entamé approche de sa durée de conservation conseillée (en tenant compte du type d'alcool et du volume d'air dans la bouteille).
* **Valeur ajustée au niveau** : la valeur affichée est calculée au prorata de ce qu'il reste dans les bouteilles ouvertes (`100 %` pour les bouteilles fermées), tout en conservant la valeur à neuf en référence.

### 📷 Ajout rapide & inventaire par photo (Google Gemini)
* **Photo d'une bouteille** : prenez l'étiquette en photo pour préremplir automatiquement la fiche complète (nom, distillerie, style, âge, degré, fût, embouteilleur indépendant, profil aromatique sur 8 axes, conseils de service, accords et prix indicatif).
* **Photo d'une étagère complète** : identifiez plusieurs bouteilles d'un seul coup avec un écran de validation modifiable et détection des étuis vides.
* **Scan de code-barres vérifié** : recherche croisée sur Open Food Facts, UPCitemdb et le web (sans jamais deviner un produit absent des bases), avec lecture des chiffres sur photo compatible iOS et Android.
* **Inventaire visuel** : comparez jusqu'à 6 photos de votre bar avec votre stock enregistré pour repérer les niveaux qui ont baissé, les nouvelles bouteilles et celles qui sont terminées, avec suivi de la date du dernier inventaire pour déclencher un rappel mensuel.

### 🍸 Votre barman personnel
* **Conseils sur mesure** : recommandations selon l'humeur du moment, l'occasion ou un accord mets-spiritueux, tirage au sort d'un verre et création de dégustations comparatives en 3 verres.
* **Idées de cocktails** : recettes adaptées à votre bar et à votre garde-manger (agrumes, sirops, mixers, bitters), mise en avant des ingrédients manquants avec copie en un clic pour votre liste de courses, et sauvegarde de vos recettes favorites.
* **Mode Caviste & liste d'envies** : en magasin, vérifiez si le prix est juste et si vous avez déjà des bouteilles proches dans votre collection.
* **Bilan du bar** : analyse globale de votre cave (points forts, manques par style, suggestions d'achats selon un budget).

### 📓 Journaux, assemblages & carte invités
* **Journal de dégustation** : note sur 5, mode de service (*Pur*, *2 gouttes d'eau*, *Sur glace*, *Cocktail*), option *Noter plus tard* et mise à jour du niveau en un geste.
* **Journal des sorties** : tracez les bouteilles offertes ou vendues.
* **Carafes perpétuelles (Infinity Bottles)** : assemblez vos fonds de bouteilles et suivez automatiquement le volume total, le degré moyen et la composition détaillée.
* **Profil de palais** : synthèse automatique de vos arômes et styles préférés à partir de vos meilleures notes.
* **Sauvegarde & restauration JSON complète** : exportez et restaurez toute votre collection (bars, étagères, bouteilles, dégustations, carafes Infinity, liste d'envies, favoris et réglages) avec copie de sécurité `.bak` automatique, en complément de l'export CSV.
* **Carte Invités (`📖`)** : vue épurée en lecture seule (masquant les prix et les boutons d'édition) avec mise en page compacte bouteille à gauche (centrée verticalement), filtres croisés Pays / Régions / Arômes thémés, badges optionnels *Ouverte* / *Sur demande* et interrupteurs dédiés dans **Gérer le bar** (*Afficher le statut*, *Afficher uniquement les bouteilles ouvertes*).

---

## 📦 Installation

### Méthode 1 : Home Assistant Marketplace / HACS (recommandée)

Cliquez sur le badge **Marketplace** (ou **HACS**) ci-dessus, ou recherchez directement depuis Home Assistant :

- **Home Assistant `2026.11+` (Marketplace)** :
  1. Ouvrez **Paramètres** → **Marketplace**.
  2. Recherchez **Spiritueux** et ouvrez sa fiche.
  3. Cliquez sur **Installer** puis confirmez (aucun compte GitHub requis).

- **Home Assistant `2024.11` – `2026.10` (HACS)** :
  1. Ouvrez **HACS** dans Home Assistant.
  2. Recherchez **Spiritueux**, ouvrez la fiche et cliquez sur **Télécharger**.
  3. Redémarrez Home Assistant.

<details>
<summary><b>Plan B : Ajouter en dépôt personnalisé</b> (si la synchronisation du catalogue n'est pas encore propagée)</summary>

**Dans Home Assistant Marketplace (`2026.11+`) :**
1. Allez dans **Paramètres** → **Marketplace** → **Ajouter via un lien**.
2. Saisissez `https://github.com/gsabbe/ha-spiritueux` et cliquez sur **Ajouter**.
3. Ouvrez **Spiritueux** dans la liste puis cliquez sur **Installer**.

**Dans HACS classique :**
1. Ouvrez **HACS** → **Intégrations** → Menu (`⋮`) → **Dépôts personnalisés**.
2. Ajoutez `https://github.com/gsabbe/ha-spiritueux` dans la catégorie **Intégration**.
3. Recherchez **Spiritueux**, téléchargez-le puis redémarrez Home Assistant.

</details>

### 2. Configurer l'intégration
1. Cliquez sur le bouton **Ajouter à mon Home Assistant** ci-dessus, ou ouvrez **Paramètres → Appareils et services → + Ajouter une intégration → Spiritueux**.
2. Indiquez le nom de votre bar principal et, si vous souhaitez profiter de l'identification photo et du barman IA, renseignez votre clé gratuite [Google AI Studio (Gemini)](https://aistudio.google.com/app/apikey) *(optionnelle)*.

### Méthode 2 : Installation manuelle
1. Copiez le dossier `custom_components/spiritueux` dans `/config/custom_components/spiritueux/`.
2. Redémarrez Home Assistant puis configurez l'intégration comme indiqué à l'étape 2 ci-dessus.

---

## 🃏 Carte de tableau de bord

La ressource `/spiritueux/spiritueux-card.js` est enregistrée automatiquement par l'intégration. Ajoutez **Spiritueux** depuis le sélecteur de cartes et réglez toutes les options ci-dessous directement dans l'**éditeur visuel** (`spiritueux-card-editor`) — ou manuellement en YAML :

```yaml
type: custom:spiritueux-card
title: Spiritueux
```

Options disponibles :

| Option | Type | Par défaut | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `"Spiritueux"` | Titre affiché dans l'en-tête de la carte. |
| `bar_id` | `string` | *(tous les bars)* | Épingle la carte sur un bar précis (`main`, etc.). |
| `guest_mode` | `boolean` | `false` | Affiche directement la carte en mode **Carte Invités** (lecture seule, sans prix). |
| `language` | `string` | *(langue HA)* | Force `"fr"` ou `"en"` à la place de la langue de Home Assistant. |
| `theme` | `string` | *(paramètres du bar)* | Surcharge le thème visuel (`speyside`, `midnight`, `emerald`, `graphite`, `cream`). |
| `guest_show_status` | `boolean` | *(paramètres du bar)* | Surcharge l'affichage du badge de statut en mode Invités (`true`/`false`). |
| `guest_only_opened` | `boolean` | *(paramètres du bar)* | Surcharge le filtre pour n'afficher que les bouteilles ouvertes en mode Invités (`true`/`false`). |

---

## 📊 Capteurs Home Assistant

| Entité | Rôle | Principaux attributs |
| :--- | :--- | :--- |
| `sensor.spiritueux_bouteilles` | Nombre total de bouteilles | `opened`, `sealed`, `urgent`, `soon`, `to_finish`, `by_category`, `last_inventory_date`, `days_since_inventory` |
| `sensor.spiritueux_valeur` | Valeur restante estimée (€, au prorata) | `full_value` (valeur de remplacement bouteilles pleines) |
| `sensor.spiritueux_ouvertes` | Nombre de bouteilles ouvertes | — |
| `sensor.spiritueux_a_finir` | Nombre de bouteilles à finir rapidement | `urgent`, `soon`, `bottles`, `urgent_bottles`, `soon_bottles` |
| `sensor.spiritueux_<bar>_bouteilles` | Nombre de bouteilles d'un bar donné | — |
| `sensor.spiritueux_<bar>_valeur` | Valeur restante (€) d'un bar donné | `full_value` |

---

## 🛠️ Développement & tests

```bash
python3 -m unittest -v tests/test_backend.py
node tests/test_card.mjs
```

## 📄 Licence

Distribué sous licence [MIT](LICENSE).
