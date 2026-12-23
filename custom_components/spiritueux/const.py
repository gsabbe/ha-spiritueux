"""Constantes et moteur de conservation pour Spiritueux."""
from __future__ import annotations

from datetime import date, datetime
from typing import Any

DOMAIN = "spiritueux"
VERSION = "1.10.0"
DATA_FILE = "spiritueux_data.json"
EVENT_UPDATED = "spiritueux_updated"

# Codes d'erreur retournés au frontend
ERR_NO_KEY = "no_key"
ERR_INVALID_KEY = "invalid_key"
ERR_QUOTA_EXCEEDED = "quota_exceeded"
ERR_UNAVAILABLE = "service_unavailable"
ERR_TIMEOUT = "timeout"
ERR_PARSE_ERROR = "parse_error"
ERR_TRUNCATED = "truncated"
ERR_NO_MODEL = "no_model"
ERR_NOT_FOUND = "not_found"

AROMA_AXES = [
    "Tourbé",
    "Boisé",
    "Fruité",
    "Épicé",
    "Floral",
    "Gourmand",
    "Marin",
    "Agrumes",
]

CATEGORIES: dict[str, dict[str, Any]] = {
    "whisky": {
        "label": "Whisky",
        "emoji": "🥃",
        "shape": "whisky",
        "color": "#c97b2b",
        "open_months": 24,
        "low_fill_months": 6,
    },
    "rum": {
        "label": "Rhum",
        "emoji": "🏴‍☠️",
        "shape": "rum",
        "color": "#9e4f1e",
        "open_months": 24,
        "low_fill_months": 6,
    },
    "gin": {
        "label": "Gin",
        "emoji": "🌿",
        "shape": "gin",
        "color": "#5ea8a7",
        "open_months": 24,
        "low_fill_months": 8,
    },
    "vodka": {
        "label": "Vodka",
        "emoji": "❄️",
        "shape": "tall",
        "color": "#8cb8d6",
        "open_months": 36,
        "low_fill_months": 12,
    },
    "cognac": {
        "label": "Cognac & Armagnac",
        "emoji": "🪵",
        "shape": "decanter",
        "color": "#a84a18",
        "open_months": 24,
        "low_fill_months": 6,
    },
    "tequila": {
        "label": "Tequila & Mezcal",
        "emoji": "🌵",
        "shape": "tequila",
        "color": "#c4a35a",
        "open_months": 24,
        "low_fill_months": 6,
    },
    "liqueur": {
        "label": "Liqueur & Crème",
        "emoji": "🍯",
        "shape": "liqueur",
        "color": "#b85c8a",
        "open_months": 12,
        "low_fill_months": 4,
    },
    "vermouth": {
        "label": "Vermouth & Apéritif",
        "emoji": "🫒",
        "shape": "wine",
        "color": "#9b2335",
        "open_months": 3,
        "low_fill_months": 1,
    },
    "brandy": {
        "label": "Calvados & Eau-de-vie",
        "emoji": "🍏",
        "shape": "tall",
        "color": "#c4842b",
        "open_months": 24,
        "low_fill_months": 6,
    },
    "other": {
        "label": "Autre spiritueux",
        "emoji": "🍾",
        "shape": "whisky",
        "color": "#8c7b6b",
        "open_months": 18,
        "low_fill_months": 6,
    },
}

VALID_SHAPES = {
    "whisky",
    "rum",
    "gin",
    "tall",
    "decanter",
    "tequila",
    "liqueur",
    "wine",
    "square",
    "flask",
    "bulbous",
    "apothecary",
    "slim",
    "potstill",
}
VALID_THEMES = ("speyside", "midnight", "emerald", "graphite", "cream")
VALID_FILL_LEVELS = (100, 75, 50, 25, 10)
SHELF_STYLES = ("oak", "walnut", "brass", "slate")
PANTRY_ITEMS = [
    ("citron_jaune", "Citron jaune"),
    ("citron_vert", "Citron vert"),
    ("orange", "Orange / zeste"),
    ("sucre_sirop", "Sirop de sucre"),
    ("miel", "Miel"),
    ("angostura", "Angostura Bitters"),
    ("orange_bitters", "Orange Bitters"),
    ("vermouth_rouge", "Vermouth rouge"),
    ("vermouth_sec", "Vermouth sec"),
    ("campari", "Campari / Aperol"),
    ("tonic", "Tonic"),
    ("ginger_beer", "Ginger Beer"),
    ("eau_gazeuse", "Eau gazeuse / Soda"),
    ("cola", "Cola"),
    ("menthe", "Menthe fraîche"),
    ("blanc_oeuf", "Blanc d'œuf"),
    ("cafe", "Espresso / Café"),
    ("grenadine", "Grenadine / Sirop d'orgeat"),
]

PANTRY_LABELS_EN: dict[str, str] = {
    "citron_jaune": "Lemon",
    "citron_vert": "Lime",
    "orange": "Orange / peel",
    "sucre_sirop": "Simple syrup",
    "miel": "Honey",
    "angostura": "Angostura Bitters",
    "orange_bitters": "Orange Bitters",
    "vermouth_rouge": "Sweet Vermouth",
    "vermouth_sec": "Dry Vermouth",
    "campari": "Campari / Aperol",
    "tonic": "Tonic water",
    "ginger_beer": "Ginger Beer",
    "eau_gazeuse": "Club Soda",
    "cola": "Cola",
    "menthe": "Fresh mint",
    "blanc_oeuf": "Egg white",
    "cafe": "Espresso / Coffee",
    "grenadine": "Grenadine / Orgeat",
}


def _parse_date(raw: str | None) -> date | None:
    """Parse une date YYYY-MM-DD sans lever d'exception."""
    if not raw or not isinstance(raw, str):
        return None
    txt = raw.strip()[:10]
    try:
        return datetime.strptime(txt, "%Y-%m-%d").date()
    except ValueError:
        return None


def remaining_bottle_value(spirit: dict[str, Any]) -> float:
    """Valeur estimée restante d'une bouteille proratisée par son niveau si ouverte."""
    full = float(spirit.get("estimated_value") or spirit.get("price") or 0.0)
    if full <= 0:
        return 0.0
    if spirit.get("status") == "opened":
        raw_fill = spirit.get("fill_level")
        fill = 100 if raw_fill is None else max(0, min(100, int(raw_fill)))
        return round(full * fill / 100.0, 2)
    return round(full, 2)


def compute_conservation_status(
    spirit: dict[str, Any], today: date | None = None, lang: str = "fr"
) -> dict[str, Any]:
    """Calcule l'état de conservation / oxydation d'une bouteille.

    Retourne :
      {
        "state": "sealed" | "ok" | "soon" | "urgent",
        "months_open": float,
        "effective_months": int,
        "remaining_months": float,
        "reason": str,
      }
    """
    is_fr = str(lang or "fr").lower().startswith("fr")
    ref_today = today or date.today()
    cat_key = spirit.get("category") or "other"
    cat = CATEGORIES.get(cat_key, CATEGORIES["other"])
    status = spirit.get("status") or "sealed"

    if status != "opened":
        best_before = _parse_date(spirit.get("best_before"))
        if best_before is not None:
            days_left = (best_before - ref_today).days
            months_left = round(days_left / 30.4375, 1)
            if days_left <= 0:
                return {
                    "state": "urgent",
                    "months_open": 0.0,
                    "effective_months": 0,
                    "remaining_months": months_left,
                    "reason": (
                        f"Fermée — DLUO dépassée ({best_before.isoformat()})"
                        if is_fr
                        else f"Sealed — best before passed ({best_before.isoformat()})"
                    ),
                }
            if days_left <= 60:
                return {
                    "state": "soon",
                    "months_open": 0.0,
                    "effective_months": 0,
                    "remaining_months": months_left,
                    "reason": (
                        f"Fermée — à consommer avant {best_before.isoformat()}"
                        if is_fr
                        else f"Sealed — drink before {best_before.isoformat()}"
                    ),
                }
        return {
            "state": "sealed",
            "months_open": 0.0,
            "effective_months": int(spirit.get("open_shelf_months") or cat["open_months"]),
            "remaining_months": float(spirit.get("open_shelf_months") or cat["open_months"]),
            "reason": "Fermée — conservation optimale" if is_fr else "Sealed — optimal storage",
        }

    try:
        base = max(1, int(spirit.get("open_shelf_months") or cat["open_months"]))
    except (TypeError, ValueError):
        base = int(cat["open_months"])
    low = int(cat["low_fill_months"])
    try:
        fill = int(spirit.get("fill_level", 100))
    except (TypeError, ValueError):
        fill = 100
    fill = max(0, min(100, fill))

    if fill <= 15:
        effective = min(base, max(1, low // 2))
    elif fill <= 25:
        effective = min(base, low)
    else:
        effective = base

    opened_dt = _parse_date(spirit.get("opened_date"))
    if opened_dt is None:
        months_open = 0.0
    else:
        months_open = max(0.0, round((ref_today - opened_dt).days / 30.4375, 1))

    remaining = round(effective - months_open, 1)
    months_lbl = round(months_open) if months_open >= 1 else round(months_open, 1)

    if remaining <= 0 or (fill <= 15 and months_open >= 2):
        state = "urgent"
        if fill <= 15:
            reason = (
                f"Ouverte depuis {months_lbl} mois · fond de bouteille ({fill}%) — oxydation rapide"
                if is_fr
                else f"Open {months_lbl} mo · heel ({fill}%) — rapid oxidation"
            )
        else:
            reason = (
                f"Ouverte depuis {months_lbl} mois (seuil conseillé : {effective} mois)"
                if is_fr
                else f"Open {months_lbl} mo (recommended max: {effective} mo)"
            )
    elif remaining <= max(1.0, 0.25 * effective) or fill <= 25:
        state = "soon"
        if fill <= 25:
            reason = (
                f"Niveau bas ({fill}%) · ouverte depuis {months_lbl} mois — à finir sous {max(0, round(remaining))} mois"
                if is_fr
                else f"Low fill ({fill}%) · open {months_lbl} mo — finish within {max(0, round(remaining))} mo"
            )
        else:
            reason = (
                f"Ouverte depuis {months_lbl} mois · reste ~{max(1, round(remaining))} mois conseillés"
                if is_fr
                else f"Open {months_lbl} mo · ~{max(1, round(remaining))} mo recommended left"
            )
    else:
        state = "ok"
        reason = (
            f"Ouverte depuis {months_lbl} mois · niveau {fill}% (bonne tenue)"
            if is_fr
            else f"Open {months_lbl} mo · {fill}% full (good condition)"
        )

    return {
        "state": state,
        "months_open": months_open,
        "effective_months": effective,
        "remaining_months": remaining,
        "reason": reason,
    }


def DEFAULT_DATA() -> dict[str, Any]:
    """Structure initiale de stockage JSON."""
    return {
        "bars": [
            {
                "id": "main",
                "name": "Mon Bar",
                "shelves": [
                    {
                        "id": "sh_main",
                        "name": "Étagère principale",
                        "style": "oak",
                    }
                ],
            }
        ],
        "spirits": [],
        "tasting_log": [],
        "exit_log": [],
        "ai_usage": {},
        "last_inventory_date": "",
        "wishlist": [],
        "infinity_bottles": [],
        "pantry": [],
        "favorite_cocktails": [],
        "theme": "speyside",
        "guest_show_status": True,
        "guest_only_opened": False,
    }
