# 🥃 Spiritueux — Home Assistant

[![Validate](https://github.com/gsabbe/ha-spiritueux/actions/workflows/validate.yml/badge.svg)](https://github.com/gsabbe/ha-spiritueux/actions/workflows/validate.yml)
[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=gsabbe&repository=ha-spiritueux&category=integration)

Intégration Home Assistant et carte Lovelace (`custom:spiritueux-card`) dédiées à la gestion d'une collection de spiritueux : whiskys, rhums, gins, cognacs, armagnacs, tequilas, vodkas, liqueurs, vermouths, eaux-de-vie, etc.

![Spiritueux Card Preview](docs/preview.jpg)

---

## ✨ Fonctionnalités

* **Meuble-bar 3D & Bouteilles cel-shaded (`v1.6.1`)** : étagères en bois 3D (`oak`, `walnut`, `brass`, `slate`) réordonnables, bouteilles SVG style cartoon japonais avec 4 variantes d'étiquettes, jauge de remplissage dynamique (`100%`, `75%`, `50%`, `25%`, `Fond`), mode Liste multi-critères et navigation mobile avec capture du *swipe-back*.
* **Déplacement facile des bouteilles** : sélecteur rapide directement sur la fiche bouteille, choix Bar/Étagère dans *Modifier*, ou glisser-déposer d'une étagère à l'autre sur desktop.
* **Statut Fermée / Ouverte & Moteur d'oxydation** : suivi de la date d'ouverture, du niveau restant, et calcul des bouteilles **À finir** (`urgent` + `soon` selon la catégorie et le niveau d'air dans le flacon).
* **Valorisation au prorata du niveau** : valeur restante calculée au prorata pour les bouteilles ouvertes (`100%` pour les bouteilles scellées) avec valeur pleine conservée dans les infobulles et attributs.
* **Reconnaissance IA (Google Gemini) & Scan Étagère** :
  * **1 bouteille** : photo d'étiquette → identification complète (nom, distillerie, style, âge, degré, fût, embouteilleur indépendant, profil aromatique 8 axes, conseils de service, accords, prix & valeur).
  * **Étagère complète** : détection multi-bouteilles sur une photo avec liste de validation éditable et détection des boîtes vides.
* **Scan Code-barres vérifié (anti-hallucination)** : interrogation croisée d'**Open Food Facts**, **UPCitemdb** et **Recherche Web vérifiée**, avec lecture OCR des chiffres par Gemini Vision (compatible iOS/Android) si `BarcodeDetector` n'est pas disponible.
* **Inventaire visuel multi-photos** : compare 1 à 6 photos de votre bar avec le stock existant (niveaux baissés, nouvelles bouteilles, bouteilles manquantes) avec suivi de `last_inventory_date` pour rappel mensuel.
* **Barman IA multi-bars** :
  * *Que boire ?* (sélection par humeur/accord, *Pour Picker* aléatoire, et vols de dégustation 3 verres *Flights*).
  * *Cocktails* avec garde-manger (`Pantry`), mise en avant des ingrédients manquants + export/copie de liste de courses, et recettes favorites.
  * *Mode Caviste* & *Wishlist* (vérification de prix et de doublon en magasin) + *Audit du bar*.
* **Journaux, Infinity Bottles & Carte Invités** : journal de dégustation (notation /5, service, *Noter plus tard*), journal des sorties (vente/cadeau), carafes perpétuelles *Infinity Bottles* avec calcul du degré moyen pondéré, profil de palais, et **Mode Carte Invités** (`📖`) en lecture seule sans prix.

---

## 📦 Installation via HACS (Dépôt personnalisé)

1. Cliquez sur le badge **HACS** ci-dessus ou ouvrez **HACS → Intégrations → Menu (⋮) → Dépôts personnalisés**.
2. Ajoutez l'URL `https://github.com/gsabbe/ha-spiritueux` dans la catégorie **Intégration**.
3. Recherchez **Spiritueux**, installez l'intégration et redémarrez Home Assistant.
4. Allez dans **Paramètres → Appareils et services → + Ajouter une intégration → Spiritueux**.
5. Renseignez le nom de votre bar principal et (optionnel mais recommandé) votre clé API [Google AI Studio (Gemini)](https://aistudio.google.com/app/apikey).

### Installation manuelle

1. Copiez le dossier `custom_components/spiritueux` dans `/config/custom_components/spiritueux/`.
2. Redémarrez Home Assistant et ajoutez l'intégration **Spiritueux** dans **Appareils et services**.

---

## 🃏 Carte Lovelace

La ressource `/spiritueux/spiritueux-card.js` est enregistrée automatiquement par l'intégration. Ajoutez simplement une carte manuelle sur votre tableau de bord :

```yaml
type: custom:spiritueux-card
title: Spiritueux
```

Options disponibles :

| Option | Type | Défaut | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `"Spiritueux"` | Titre affiché dans l'en-tête de la carte. |
| `bar_id` | `string` | *(tous / sélecteur)* | Épingle la carte sur un bar spécifique (`main`, etc.). |
| `guest_mode` | `boolean` | `false` | Ouvre la carte directement en mode **Carte Invités** (lecture seule, sans prix). |

---

## 📊 Capteurs Home Assistant

| Entité | Description | Attributs clés |
| :--- | :--- | :--- |
| `sensor.spiritueux_bouteilles` | Nombre total de bouteilles | `opened`, `sealed`, `urgent`, `soon`, `to_finish`, `by_category`, `last_inventory_date`, `days_since_inventory` |
| `sensor.spiritueux_valeur` | Valeur estimée restante (€, au prorata du niveau) | `full_value` (valeur de remplacement bouteilles pleines) |
| `sensor.spiritueux_ouvertes` | Nombre de bouteilles ouvertes | — |
| `sensor.spiritueux_a_finir` | Nombre de bouteilles à finir (`urgent + soon`) | `urgent`, `soon`, `bottles`, `urgent_bottles`, `soon_bottles` |
| `sensor.spiritueux_<bar>_bouteilles` | Nombre de bouteilles par espace bar | — |
| `sensor.spiritueux_<bar>_valeur` | Valeur restante (€) par espace bar | `full_value` |

---

## 🛠️ Développement & Tests

```bash
python3 -m unittest -v tests/test_backend.py
node tests/test_card.mjs
```

## 📄 Licence

Distribué sous licence [MIT](LICENSE).
