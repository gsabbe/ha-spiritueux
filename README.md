# 🥃 Spiritueux — Home Assistant

Intégration Home Assistant et carte Lovelace (`custom:spiritueux-card`) dédiées à la gestion d'une collection de spiritueux : whiskys, rhums, gins, cognacs, armagnacs, tequilas, vodkas, liqueurs, vermouths, eaux-de-vie, etc.

## Fonctionnalités

- **Étagères de bar visuelles & Vue Liste** : bouteilles debout en SVG adaptées au type de flacon avec niveau de remplissage dynamique (`100%`, `75%`, `50%`, `25%`, `Fond`), couleur ambrée/transparente fidèle et indicateur rapide d'état.
- **Statut Fermée / Ouverte & Oxydation** : suivi du statut d'ouverture, date d'ouverture, niveau restant et moteur de conservation intelligent (ex. un fond de whisky ou un vermouth ouvert alerte plus vite qu'une bouteille pleine ou scellée).
- **Reconnaissance photo & Recherche par IA (Gemini)** : identification depuis une photo d'étiquette (marque, distillerie, style, âge, degré, fût, pays/région, prix indicatif, valeur estimée, profil aromatique 8 axes, conseils de dégustation, accords et idées cocktails).
- **Barman IA multi-bars** : recommandations *« Que boire ? »*, générateur d'idées de cocktails avec les bouteilles du bar, tableau *« À finir »* sans appel IA, et audit/suggestions d'achats selon un budget.
- **Journal de dégustation & Sorties** : notation /5, mode de service (*Pur*, *2 gouttes d'eau*, *Sur glace*, *Cocktail*), option *« Noter plus tard »*, mise à jour du niveau ou bouteille terminée, et journal des ventes/cadeaux.
- **Capteurs Home Assistant** : nombre de bouteilles, valeur estimée (€), bouteilles ouvertes, bouteilles à finir rapidement, et capteurs par bar.

## Installation & Configuration

1. Copier `custom_components/spiritueux` dans `/config/custom_components/spiritueux/` (ou installer via HACS en dépôt personnalisé).
2. Redémarrer Home Assistant.
3. **Paramètres → Appareils et services → + Ajouter une intégration → Spiritueux**.
4. Renseigner le nom du bar initial et (optionnel mais recommandé) une clé API Google Gemini.
5. Ajouter la carte `type: custom:spiritueux-card` sur un tableau de bord (la ressource `/spiritueux/spiritueux-card.js` est enregistrée automatiquement).
