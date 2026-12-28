# 🥃 Spiritueux for Home Assistant

🇬🇧 **English** · 🇫🇷 [Français](README.fr.md)

[![Validate](https://github.com/gsabbe/ha-spiritueux/actions/workflows/validate.yml/badge.svg)](https://github.com/gsabbe/ha-spiritueux/actions/workflows/validate.yml)
[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=gsabbe&repository=ha-spiritueux&category=integration)
[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=gsabbe&repository=ha-spiritueux&category=integration)
[![Add to Home Assistant](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=spiritueux)

Custom Home Assistant integration and Lovelace card (`custom:spiritueux-card`) to organize, track, value, and enjoy your spirits collection — whisky, rum, gin, cognac, armagnac, tequila, vodka, liqueurs, vermouth, brandy, and more. Fully bilingual (**English** and **French**), automatically following your Home Assistant language.

<p align="center">
  <img src="docs/preview.jpg" alt="Spiritueux Card Preview" width="760">
</p>

<table>
  <tr>
    <td width="33%" align="center">
      <b>Bottle Details &amp; Flavor Profile</b><br>
      <img src="docs/screenshots/bottle-detail.jpg" alt="Bottle Details &amp; Flavor Profile">
    </td>
    <td width="33%" align="center">
      <b>AI Bartender &amp; Cocktails</b><br>
      <img src="docs/screenshots/ai-bartender-cocktails.jpg" alt="AI Bartender &amp; Cocktails">
    </td>
    <td width="33%" align="center">
      <b>Full-Shelf AI Scan</b><br>
      <img src="docs/screenshots/add-scan.jpg" alt="Full-Shelf AI Scan">
    </td>
  </tr>
</table>

<details>
<summary>📸 More screenshots — Visual Inventory, Palate Profile &amp; Guest Menu</summary>

<table>
  <tr>
    <td width="33%" align="center">
      <b>Visual Bar Inventory</b><br>
      <img src="docs/screenshots/visual-inventory.jpg" alt="Visual Bar Inventory">
    </td>
    <td width="33%" align="center">
      <b>Journal &amp; Palate Profile</b><br>
      <img src="docs/screenshots/journal-palate.jpg" alt="Journal &amp; Palate Profile">
    </td>
    <td width="33%" align="center">
      <b>Read-Only Guest Menu</b><br>
      <img src="docs/screenshots/guest-menu.jpg" alt="Read-Only Guest Menu">
    </td>
  </tr>
</table>

</details>

---

## ✨ Features

### 🪵 Your Bar at a Glance
* **3D Wooden Bar Cabinet**: choose from 4 finishes (oak, walnut, brass, slate) with reorderable shelves.
* **Illustrated Bottles**: **14 clickable bottle silhouettes** (classic, rum, gin, tall, decanter, tequila, liqueur, wine, square, flask, bulbous, apothecary, slim, pot still) with a visual shape picker, custom liquid colors, and live fill-level gauges (`100%`, `75%`, `50%`, `25%`, `Heel`).
* **5 Color Themes**: switch between **Speyside**, **Midnight**, **Emerald**, **Graphite**, and **Light** directly from Bar Settings (applied to both the card and modals, with optional per-card YAML override).
* **Multi-Bar Support & List View**: filter opened, sealed, or low/aging bottles in one tap, combine cross-faceted **Country, Region, and Flavor filters** (themed custom picker sheets, bilingual FR/EN country merging, and automatic cascading), and sort by name, ABV, remaining value, or age.
* **Easy Bottle Moving**: move bottles between shelves or bars directly from the bottle card, the Edit modal, or via drag-and-drop on desktop.
* **Mobile Swipe-Back Support**: swiping back closes open modals or exits Guest Mode cleanly instead of leaving the dashboard.

### ⏳ Shelf Life & Collection Valuation
* **Opened vs. Sealed Tracking**: logs opening dates, remaining fill levels, and warns you when an opened bottle approaches its recommended shelf life based on category and headspace.
* **Fill-Level Prorated Value**: calculates the remaining value of opened bottles (`100%` for sealed bottles) while preserving full replacement value in tooltips and sensor attributes.

### 📷 Fast Adding & Visual Photo Inventory (Google Gemini)
* **Single Bottle Photo Scan**: snap a bottle label to auto-fill details (name, distillery, style, age, ABV, cask, independent bottler, 8-axis flavor profile, serving advice, pairings, and estimated price).
* **Full Shelf Recognition**: detect multiple bottles from a single shelf photo with an editable review screen and automatic empty-box detection.
* **Verified Barcode Lookup**: cross-checks Open Food Facts, UPCitemdb, and grounded web search (never guessing unknown barcodes), with iOS & Android compatible barcode digit reading from photos.
* **Visual Bar Inventory**: upload 1–6 bar photos to compare against your recorded stock (decreased levels, new bottles, empty/missing bottles) and track the last inventory date for monthly reminders.

### 🍸 Your Personal AI Bartender
* **Tailored Recommendations**: get picks based on mood, occasion, or food pairings, roll a random pour, or build guided 3-glass tasting flights.
* **Cocktail Ideas**: recipes matched to your spirits and home pantry (citrus, syrups, mixers, bitters), with highlighted missing ingredients, one-tap shopping list copy/export, and saved favorites.
* **Bottle Shop Mode & Wishlist**: evaluate shelf prices in-store and check for duplicates or similar profiles in your collection.
* **Collection Audit**: spot style gaps and get bottle recommendations within a target budget.

### 📓 Journals, Blending & Guest Menu
* **Tasting Log**: rate out of 5, log serve style (*Neat*, *2 drops of water*, *On the rocks*, *Cocktail*), save *"Rate later"* entries, and update bottle levels in one step.
* **Exits Log**: record sold or gifted bottles.
* **Infinity Bottles**: blend bottle heels into a perpetual decanter with automatic total volume, weighted ABV, and composition breakdown.
* **Palate Profile**: automatically summarizes your favorite flavor axes from top-rated tastings.
* **Full JSON Backup & Restore**: export and restore your entire collection (bars, shelves, bottles, tasting logs, Infinity Bottles, wishlist, favorites, and settings) with an automatic `.bak` safety snapshot, alongside CSV export.
* **Read-Only Guest Menu (`📖`)**: clean guest-friendly view hiding prices and editing controls with a compact bottle-on-left layout (vertically centered), cross-faceted Country/Region/Flavor picker filters, optional open / on-request status badges, and Bar Settings toggles (*Show status badge*, *Show only opened bottles*).

---

## 📦 Installation

### Method 1: Home Assistant Marketplace / HACS (Recommended)

Click the **Marketplace** (or **HACS**) badge above, or search directly from Home Assistant:

- **Home Assistant `2026.11+` (Marketplace)**:
  1. Go to **Settings** → **Marketplace**.
  2. Search for **Spiritueux** and open its page.
  3. Select **Install** and confirm (no GitHub account required).

- **Home Assistant `2024.11` – `2026.10` (HACS)**:
  1. Open **HACS** in Home Assistant.
  2. Search for **Spiritueux**, open it, and select **Download**.
  3. Restart Home Assistant.

<details>
<summary><b>Fallback: Add as a custom repository</b> (if catalog sync hasn't propagated yet or when installing from source)</summary>

**In Home Assistant Marketplace (`2026.11+`):**
1. Go to **Settings** → **Marketplace** → **Add from link**.
2. Enter `https://github.com/gsabbe/ha-spiritueux` and select **Add**.
3. Open **Spiritueux** from the list and select **Install**.

**In standalone HACS:**
1. Open **HACS** → **Integrations** → Menu (`⋮`) → **Custom repositories**.
2. Enter `https://github.com/gsabbe/ha-spiritueux` under category **Integration** and select **Add**.
3. Find **Spiritueux**, select **Download**, and restart Home Assistant.

</details>

### 2. Configure the Integration
1. Click **Add to Home Assistant** above, or open **Settings → Devices & Services → + Add Integration → Spiritueux**.
2. Enter your main bar name and optionally paste a free [Google AI Studio (Gemini)](https://aistudio.google.com/app/apikey) API key for photo scanning and AI bartender features.

### Method 2: Manual Installation
1. Copy `custom_components/spiritueux` into `/config/custom_components/spiritueux/`.
2. Restart Home Assistant and configure **Spiritueux** from **Settings → Devices & Services**.

---

## 🃏 Lovelace Card

The resource `/spiritueux/spiritueux-card.js` is registered automatically. Add **Spiritueux** from the dashboard card picker and configure every option below directly in the **visual card editor** (`spiritueux-card-editor`) — or manually in YAML:

```yaml
type: custom:spiritueux-card
title: Spiritueux
```

Available options:

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `"Spiritueux"` | Card header title. |
| `bar_id` | `string` | *(all bars)* | Pin the card to a specific bar ID (`main`, etc.). |
| `guest_mode` | `boolean` | `false` | Start directly in read-only **Guest Menu** mode (no prices). |
| `language` | `string` | *(auto HA locale)* | Force `"en"` or `"fr"` instead of Home Assistant's language. |
| `theme` | `string` | *(Bar Settings)* | Override visual theme (`speyside`, `midnight`, `emerald`, `graphite`, `cream`). |
| `guest_show_status` | `boolean` | *(Bar Settings)* | Override showing open / on-request badge in Guest Mode (`true`/`false`). |
| `guest_only_opened` | `boolean` | *(Bar Settings)* | Override showing only opened bottles in Guest Mode (`true`/`false`). |

---

## 📊 Home Assistant Sensors

| Entity | Description | Key Attributes |
| :--- | :--- | :--- |
| `sensor.spiritueux_bottles` | Total bottle count | `opened`, `sealed`, `urgent`, `soon`, `to_finish`, `by_category`, `last_inventory_date`, `days_since_inventory` |
| `sensor.spiritueux_value` | Remaining estimated value (€, prorated) | `full_value` (full bottle replacement value) |
| `sensor.spiritueux_opened` | Opened bottle count | — |
| `sensor.spiritueux_to_finish` | Bottles to finish soon (`urgent + soon`) | `urgent`, `soon`, `bottles`, `urgent_bottles`, `soon_bottles` |
| `sensor.spiritueux_<bar>_bottles` | Bottle count per bar | — |
| `sensor.spiritueux_<bar>_value` | Remaining value (€) per bar | `full_value` |

---

## 🛠️ Development & Tests

```bash
python3 -m unittest -v tests/test_backend.py
node tests/test_card.mjs
```

## 📄 License

Distributed under the [MIT License](LICENSE).
