"""Couche IA Google Gemini pour Spiritueux (découverte de modèles + prompts dédiés)."""
from __future__ import annotations

import asyncio
import json
import logging
import re
import time
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import (
    AROMA_AXES,
    CATEGORIES,
    ERR_INVALID_KEY,
    ERR_NO_MODEL,
    ERR_NOT_FOUND,
    ERR_PARSE_ERROR,
    ERR_QUOTA_EXCEEDED,
    ERR_TIMEOUT,
    ERR_TRUNCATED,
    ERR_UNAVAILABLE,
    VALID_FILL_LEVELS,
    VALID_SHAPES,
    compute_conservation_status,
)

_LOGGER = logging.getLogger(__name__)

GEMINI_TEXT_FALLBACK = "gemini-2.5-flash-lite"
GEMINI_VISION_FALLBACK = "gemini-2.5-flash"

_PREF_TEXT = [
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
    "gemini-3-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
]
_PREF_VISION = [
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-3-flash",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
]
_PREF_VISION_MULTI = [
    "gemini-2.5-flash",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-3-flash",
    "gemini-2.5-flash-lite",
    "gemini-3.5-flash-lite",
]

_GEMINI_MODELS: dict[str, Any] = {
    "text": [],
    "vision": [],
    "discovered": False,
}

_SEARCH_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}
_CACHE_TTL = 300


def _text_models() -> list[str]:
    """Chaîne de modèles texte à essayer."""
    return list(_GEMINI_MODELS["text"] or [GEMINI_TEXT_FALLBACK, GEMINI_VISION_FALLBACK])


def _vision_models() -> list[str]:
    """Chaîne de modèles vision à essayer."""
    return list(_GEMINI_MODELS["vision"] or [GEMINI_VISION_FALLBACK, GEMINI_TEXT_FALLBACK])


def _vision_multi_models() -> list[str]:
    """Chaîne de modèles vision pour l'analyse dense d'une étagère complète (priorise Flash complet)."""
    discovered = list(_GEMINI_MODELS["vision"] or [])
    if not discovered:
        return [GEMINI_VISION_FALLBACK, GEMINI_TEXT_FALLBACK]
    avail = set(discovered)
    ordered = [m for m in _PREF_VISION_MULTI if m in avail]
    for m in discovered:
        if m not in ordered:
            ordered.append(m)
    return ordered


def _thinking_cfg(model: str) -> dict[str, Any]:
    """Réglage minimal du thinking selon la famille Gemini."""
    m = (model or "").lower()
    if "2.5" in m:
        return {"thinkingConfig": {"thinkingBudget": 0}}
    if m.startswith(("gemini-3.8", "gemini-3.6", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3-flash")):
        return {"thinkingConfig": {"thinkingLevel": "minimal"}}
    if m.startswith(("gemini-4", "gemini-3")):
        return {"thinkingConfig": {"thinkingLevel": "low"}}
    return {}


def _gen_cfg(model: str, base: dict[str, Any]) -> dict[str, Any]:
    """generationConfig adapté au modèle (retire temperature/topP/topK sur 3.6+/4)."""
    m = (model or "").lower()
    cleaned = dict(base)
    if m.startswith(("gemini-4", "gemini-3.6", "gemini-3.7", "gemini-3.8")):
        for key in ("temperature", "topP", "topK", "top_p", "top_k"):
            cleaned.pop(key, None)
    return {**cleaned, **_thinking_cfg(model)}


def _pick_models(available: set[str], prefs: list[str], fallback: str) -> list[str]:
    """Trie les modèles disponibles selon la liste de préférences."""
    chosen = [m for m in prefs if m in available]
    if fallback in available and fallback not in chosen:
        chosen.append(fallback)
    if not chosen:
        chosen = [m for m in sorted(available) if "flash" in m][:2] or sorted(available)[:1]
    return chosen


async def validate_gemini_api_key(hass: HomeAssistant, api_key: str) -> str | None:
    """Valide une clé Google Gemini via le header x-goog-api-key.

    Retourne None si valide, "invalid_auth" si rejetée (400/401/403),
    ou "cannot_connect" en cas d'erreur réseau/timeout.
    """
    if not api_key:
        return None
    session = async_get_clientsession(hass)
    try:
        async with session.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            params={"pageSize": "5"},
            headers={"x-goog-api-key": api_key},
            timeout=10,
        ) as resp:
            if resp.status == 200:
                return None
            if resp.status in (400, 401, 403):
                return "invalid_auth"
            return "cannot_connect"
    except asyncio.TimeoutError:
        return "cannot_connect"
    except Exception:
        return "cannot_connect"


async def discover_gemini_models(hass: HomeAssistant, api_key: str) -> bool:
    """Découvre les modèles Gemini compatibles generateContent ouverts à la clé.

    Retourne False si la clé est rejetée (401/403 ou 400 API_KEY_INVALID), True sinon.
    """
    if not api_key:
        return True
    session = async_get_clientsession(hass)
    try:
        async with session.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            params={"pageSize": "200"},
            headers={"x-goog-api-key": api_key},
            timeout=15,
        ) as resp:
            if resp.status in (401, 403):
                _LOGGER.warning("Spiritueux — clé Gemini rejetée : HTTP %s", resp.status)
                return False
            if resp.status == 400:
                txt = await resp.text()
                _LOGGER.warning("Spiritueux — découverte modèles Gemini : HTTP 400 (%s)", txt[:180])
                if "API_KEY_INVALID" in txt or "API key not valid" in txt:
                    return False
                return True
            if resp.status != 200:
                _LOGGER.warning("Spiritueux — découverte modèles Gemini : HTTP %s", resp.status)
                return True
            data = await resp.json(content_type=None)
    except Exception as exc:
        _LOGGER.warning("Spiritueux — découverte modèles Gemini impossible (%s)", exc)
        return True

    available: set[str] = set()
    for m in data.get("models", []):
        name = (m.get("name") or "").split("/")[-1]
        methods = m.get("supportedGenerationMethods") or m.get("supportedActions") or []
        if name and (not methods or "generateContent" in methods):
            available.add(name)
    if not available:
        return True

    _GEMINI_MODELS["text"] = _pick_models(available, _PREF_TEXT, GEMINI_TEXT_FALLBACK)
    _GEMINI_MODELS["vision"] = _pick_models(available, _PREF_VISION, GEMINI_VISION_FALLBACK)
    _GEMINI_MODELS["discovered"] = True
    _LOGGER.info(
        "Spiritueux — modèles Gemini découverts : texte=%s | vision=%s",
        _GEMINI_MODELS["text"],
        _GEMINI_MODELS["vision"],
    )
    return True


def extract_usage(data: dict[str, Any] | None) -> dict[str, int]:
    """Extrait la consommation de tokens depuis usageMetadata."""
    um = (data or {}).get("usageMetadata") or {}
    return {
        "prompt": int(um.get("promptTokenCount") or 0),
        "output": int(um.get("candidatesTokenCount") or 0),
    }


def _extract_json(data: dict[str, Any]) -> Any:
    """Extrait le JSON depuis la réponse brute Gemini (gère les blocs ```json)."""
    cands = data.get("candidates") or []
    if not cands:
        raise ValueError("Aucun candidat dans la réponse Gemini")
    parts = (cands[0].get("content") or {}).get("parts") or []
    text = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if not text:
        raise ValueError("Réponse texte Gemini vide")
    # Retire éventuelles balises markdown
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Cherche le premier objet ou tableau JSON complet
        m = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", text)
        if m:
            return json.loads(m.group(1))
        raise


async def _gemini_call(
    hass: HomeAssistant,
    api_key: str,
    models: list[str],
    body: dict[str, Any],
    base_cfg: dict[str, Any],
    timeout_s: int,
    label: str,
) -> tuple[dict[str, Any] | None, str | None]:
    """Appelle Gemini en essayant la liste de modèles avec gestion d'erreurs unifiée."""
    if not api_key:
        return None, ERR_INVALID_KEY
    session = async_get_clientsession(hass)
    last_err = ERR_UNAVAILABLE

    for model in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        payload = {**body, "generationConfig": _gen_cfg(model, base_cfg)}
        try:
            async with session.post(
                url,
                headers={"x-goog-api-key": api_key},
                json=payload,
                timeout=timeout_s,
            ) as resp:
                if resp.status == 200:
                    data = await resp.json(content_type=None)
                    cands = data.get("candidates") or []
                    finish = cands[0].get("finishReason", "") if cands else ""
                    if finish == "MAX_TOKENS":
                        _LOGGER.warning("%s (%s): réponse tronquée (MAX_TOKENS)", label, model)
                        last_err = ERR_TRUNCATED
                        continue
                    return data, None
                if resp.status in (401, 403):
                    txt = await resp.text()
                    _LOGGER.warning("%s (%s): HTTP %s (%s)", label, model, resp.status, txt[:180])
                    return None, ERR_INVALID_KEY
                if resp.status == 400:
                    txt = await resp.text()
                    _LOGGER.warning("%s (%s): HTTP 400 (%s)", label, model, txt[:180])
                    if "API_KEY_INVALID" in txt or "API key not valid" in txt:
                        return None, ERR_INVALID_KEY
                    last_err = ERR_UNAVAILABLE
                    continue
                if resp.status == 404:
                    _LOGGER.debug("%s (%s): HTTP 404, essai modèle suivant", label, model)
                    last_err = ERR_NO_MODEL
                    continue
                if resp.status == 429:
                    _LOGGER.warning("%s (%s): quota dépassé (429)", label, model)
                    last_err = ERR_QUOTA_EXCEEDED
                    continue
                _LOGGER.warning("%s (%s): HTTP %s", label, model, resp.status)
                last_err = ERR_UNAVAILABLE
        except asyncio.TimeoutError:
            _LOGGER.warning("%s (%s): délai dépassé (%ss)", label, model, timeout_s)
            last_err = ERR_TIMEOUT
        except Exception as exc:
            _LOGGER.warning("%s (%s): erreur réseau %s", label, model, exc)
            last_err = ERR_UNAVAILABLE

    return None, last_err


def _clean_spirit_dict(raw: dict[str, Any]) -> dict[str, Any]:
    """Normalise un objet spiritueux retourné par Gemini."""
    if not isinstance(raw, dict):
        return {}
    cat = str(raw.get("category") or "other").strip().lower()
    if cat not in CATEGORIES:
        cat = "other"
    cat_info = CATEGORIES[cat]

    shape = str(raw.get("bottle_shape") or cat_info["shape"]).strip().lower()
    if shape not in VALID_SHAPES:
        shape = cat_info["shape"]

    def _num(val: Any, default: float = 0.0) -> float:
        try:
            return round(float(str(val).replace(",", ".").replace("€", "").strip()), 2)
        except (TypeError, ValueError):
            return default

    def _int(val: Any, default: int = 0) -> int:
        try:
            return int(float(str(val).strip()))
        except (TypeError, ValueError):
            return default

    color = str(raw.get("liquid_color") or "").strip()
    if not re.match(r"^#[0-9a-fA-F]{6}$", color):
        color = cat_info["color"]

    open_months = _int(raw.get("open_shelf_months"), cat_info["open_months"])
    if open_months <= 0:
        open_months = cat_info["open_months"]

    return {
        "name": str(raw.get("name") or "").strip(),
        "brand": str(raw.get("brand") or "").strip(),
        "distillery": str(raw.get("distillery") or "").strip(),
        "category": cat,
        "substyle": str(raw.get("substyle") or "").strip(),
        "country": str(raw.get("country") or "").strip(),
        "region": str(raw.get("region") or "").strip(),
        "age": str(raw.get("age") or "").strip(),
        "vintage": str(raw.get("vintage") or "").strip(),
        "abv": max(0.0, min(96.0, _num(raw.get("abv"), 0.0))),
        "volume": str(raw.get("volume") or "70cl").strip() or "70cl",
        "cask": str(raw.get("cask") or "").strip(),
        "price": max(0.0, _num(raw.get("price"), 0.0)),
        "estimated_value": max(0.0, _num(raw.get("estimated_value"), _num(raw.get("price"), 0.0))),
        "rating_ref": max(0.0, min(5.0, _num(raw.get("rating_ref"), 0.0))),
        "open_shelf_months": open_months,
        "bottle_shape": shape,
        "liquid_color": color,
        "tasting_notes": str(raw.get("tasting_notes") or "").strip(),
        "aroma_profile": str(raw.get("aroma_profile") or "").strip(),
        "serving_advice": str(raw.get("serving_advice") or "").strip(),
        "pairings": str(raw.get("pairings") or "").strip(),
        "cocktails": str(raw.get("cocktails") or "").strip(),
        "when_to_drink": str(raw.get("when_to_drink") or "").strip(),
        "bottler": str(raw.get("bottler") or "").strip(),
        "cask_number": str(raw.get("cask_number") or "").strip(),
        "bottling_year": str(raw.get("bottling_year") or "").strip(),
        "outturn": str(raw.get("outturn") or "").strip(),
        "cask_strength": bool(raw.get("cask_strength", False)),
        "natural_color": bool(raw.get("natural_color", False)),
        "ean": str(raw.get("ean") or "").strip(),
    }


def _is_fr(lang: str | None) -> bool:
    return str(lang or "fr").lower().startswith("fr")


def _lang_directive(lang: str | None) -> str:
    if _is_fr(lang):
        return ""
    return (
        "\n\nLANGUAGE DIRECTIVE: Write ALL human-readable descriptive strings "
        "(country, substyle, tasting_notes, serving_advice, pairings, cocktails, when_to_drink, "
        "summary, reason, focus, why, advice, garnish, bar_ingredients, extra_ingredients, "
        "missing_ingredients, unlocks, warning, position_hint, note, strengths, gaps) in natural English. "
        "Keep JSON keys, category/status/bottle_shape enums, and the 8 canonical aroma_profile axis keys exact."
    )


def _spirit_schema_prompt(lang: str = "fr") -> str:
    return _SPIRIT_SCHEMA_PROMPT if _is_fr(lang) else _SPIRIT_SCHEMA_PROMPT_EN


_SPIRIT_SCHEMA_PROMPT = f"""\
Tu es maître de chai, expert mondial en spiritueux (whiskys, rhums, gins, cognacs, armagnacs, tequilas, vodkas, liqueurs, vermouths, eaux-de-vie).
Retourne UNIQUEMENT du JSON valide (pas de markdown, pas de backticks).
Champs attendus pour chaque spiritueux :
- name (string) : nom complet de la cuvée (ex. "Lagavulin 16 ans")
- brand (string) : maison / marque
- distillery (string) : distillerie ou producteur
- category (string) : exactement une valeur parmi {", ".join(CATEGORIES.keys())}
- substyle (string) : style précis (ex. "Single Malt Islay", "Rhum Agricole Vieux", "London Dry Gin", "Hors d'Âge")
- country (string) : pays d'origine en français
- region (string) : région / île (ex. "Islay", "Martinique", "Speyside", "Grande Champagne")
- age (string) : mention d'âge ou compte d'âge (ex. "16 ans", "XO", "NAS", "")
- vintage (string) : millésime "YYYY" si applicable, sinon ""
- abv (number) : degré d'alcool (ex. 43.0)
- volume (string) : format standard ("70cl", "75cl", "50cl", "100cl")
- cask (string) : type de fût / finition (ex. "Ex-Bourbon & Sherry Oloroso")
- price (number) : prix retail moyen constaté en euros (0 si inconnu)
- estimated_value (number) : valeur actuelle estimée en euros (0 si inconnu ; peut être supérieure au prix d'achat pour les éditions rares)
- rating_ref (number) : note de référence sur 5 (ex. 4.3, 0 si inconnu)
- open_shelf_months (integer) : durée recommandée une fois ouverte (ex. 24 pour whisky/rhum, 3 pour vermouth, 12 pour liqueur à la crème)
- bottle_shape (string) : parmi {", ".join(sorted(VALID_SHAPES))}
- liquid_color (string) : couleur hex #RRGGBB réaliste du liquide (#8cb8d6/#d8e8f0 pour transparent, ambre/acajou pour vieilli)
- tasting_notes (string) : 2 phrases en français (nez, bouche, finale)
- aroma_profile (string) : répartition sur ces 8 axes ({", ".join(AROMA_AXES)}), total = 100, format "Axe:NN|Axe2:NN" (ex. "Tourbé:45|Marin:20|Boisé:20|Épicé:15")
- serving_advice (string) : comment le servir (température, verre, pur / goutte d'eau / glace)
- pairings (string) : 2 à 3 accords (chocolat noir, fromage, dessert, cigare, plat) séparés par des virgules
- cocktails (string) : 1 à 3 idées de cocktails adaptés (ou "À déguster pur de préférence")
- when_to_drink (string) : meilleur moment / occasion (ex. "Digestif au coin du feu, fin de soirée")
- bottler (string, optionnel) : embouteilleur indépendant si différent de la distillerie (ex. "Gordon & MacPhail", "Hunter Laing", sinon "")
- cask_number (string, optionnel) : numéro de fût si connu (sinon "")
- bottling_year (string, optionnel) : année d'embouteillage "YYYY" (sinon "")
- outturn (string, optionnel) : tirage (ex. "250 bouteilles", sinon "")
- cask_strength (boolean, optionnel) : true si brut de fût
"""

_SPIRIT_SCHEMA_PROMPT_EN = f"""\
You are a master distiller and global spirits expert (whisky, rum, gin, cognac, armagnac, tequila, vodka, liqueurs, vermouth, brandy).
Return ONLY valid JSON (no markdown, no code fences).
Expected fields for each bottle:
- name (string): full bottle name (e.g. "Lagavulin 16 Years Old")
- brand (string): brand or house
- distillery (string): distillery or producer
- category (string): exact value from {", ".join(CATEGORIES.keys())}
- substyle (string): exact style in English (e.g. "Islay Single Malt", "Aged Agricole Rum", "London Dry Gin", "XO Cognac")
- country (string): country of origin in English (e.g. "Scotland", "France", "Japan", "United States")
- region (string): region or island (e.g. "Islay", "Martinique", "Speyside", "Kentucky")
- age (string): age statement in English (e.g. "16 Years", "XO", "NAS", "")
- vintage (string): vintage year "YYYY" if applicable, else ""
- abv (number): ABV percentage (e.g. 43.0)
- volume (string): standard bottle size ("70cl", "75cl", "50cl", "100cl")
- cask (string): cask maturation / finish in English (e.g. "Ex-Bourbon & Oloroso Sherry")
- price (number): typical retail price in EUR (0 if unknown)
- estimated_value (number): current estimated bottle value in EUR (0 if unknown; may exceed retail for rare releases)
- rating_ref (number): reference score out of 5 (e.g. 4.3, 0 if unknown)
- open_shelf_months (integer): recommended shelf life once opened in months (e.g. 24 for whisky/rum, 3 for vermouth, 12 for cream liqueur)
- bottle_shape (string): one of {", ".join(sorted(VALID_SHAPES))}
- liquid_color (string): realistic #RRGGBB liquid color (#8cb8d6/#d8e8f0 for clear spirits, amber/mahogany for aged)
- tasting_notes (string): 2 concise sentences in English (nose, palate, finish)
- aroma_profile (string): weights across these 8 canonical keys ({", ".join(AROMA_AXES)}), summing to 100, format "Key:NN|Key2:NN" (e.g. "Tourbé:45|Marin:20|Boisé:20|Épicé:15")
- serving_advice (string): how to serve in English (temperature, glass, neat / splash of water / ice)
- pairings (string): 2 to 3 pairings in English separated by commas
- cocktails (string): 1 to 3 cocktail ideas in English (or "Best enjoyed neat")
- when_to_drink (string): ideal occasion in English (e.g. "After-dinner sipper, by the fireside")
- bottler (string, optional): independent bottler if different from distillery (else "")
- cask_number (string, optional): cask number if known (else "")
- bottling_year (string, optional): bottling year "YYYY" (else "")
- outturn (string, optional): bottle count outturn in English (e.g. "250 bottles", else "")
- cask_strength (boolean, optional): true if cask strength
"""


async def gemini_analyze_photo(
    hass: HomeAssistant,
    api_key: str,
    image_base64: str,
    mime_type: str = "image/jpeg",
    lang: str = "fr",
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Identifie un spiritueux depuis une photo d'étiquette."""
    body = {
        "system_instruction": {"parts": [{"text": _spirit_schema_prompt(lang)}]},
        "contents": [{
            "parts": [
                {
                    "text": (
                        "Identifie le spiritueux sur cette photo d'étiquette ou de bouteille. "
                        "Retourne UNIQUEMENT un objet JSON unique (pas un tableau)."
                    )
                },
                {"inline_data": {"mime_type": mime_type or "image/jpeg", "data": image_base64}},
            ]
        }],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _vision_models(),
        body,
        {"temperature": 0.2, "maxOutputTokens": 2048, "responseMimeType": "application/json"},
        40,
        "Gemini photo spiritueux",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if isinstance(parsed, list) and parsed:
            parsed = parsed[0]
        if not isinstance(parsed, dict):
            return None, usage, ERR_PARSE_ERROR
        return _clean_spirit_dict(parsed), usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini photo spiritueux parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


def _snap_fill_level(raw: Any) -> int:
    """Aligne un pourcentage de remplissage sur la jauge la plus proche (100/75/50/25/10)."""
    try:
        val = int(float(str(raw).replace("%", "").strip()))
    except (TypeError, ValueError):
        return 100
    val = max(0, min(100, val))
    return min(VALID_FILL_LEVELS, key=lambda x: abs(x - val))


def _clean_shelf_bottle(raw: dict[str, Any]) -> dict[str, Any]:
    """Normalise une bouteille détectée lors d'un scan photo d'étagère."""
    base = _clean_spirit_dict(raw)
    status = "opened" if str(raw.get("status") or "").strip().lower() == "opened" else "sealed"
    fill_level = _snap_fill_level(raw.get("fill_level")) if status == "opened" else 100
    conf = str(raw.get("confidence") or "medium").strip().lower()
    if conf not in ("high", "medium", "low"):
        conf = "medium"
    return {
        **base,
        "status": status,
        "fill_level": fill_level,
        "confidence": conf,
        "position_hint": str(raw.get("position_hint") or "").strip()[:80],
        "warning": str(raw.get("warning") or "").strip()[:160],
        "is_empty_box": bool(raw.get("is_empty_box", False)),
        "notes": str(raw.get("notes") or "").strip(),
    }


_SHELF_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "required": ["bottles", "summary"],
    "properties": {
        "summary": {"type": "STRING"},
        "bottles": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "required": [
                    "name",
                    "category",
                    "abv",
                    "price",
                    "status",
                    "fill_level",
                    "confidence",
                    "position_hint",
                    "warning",
                    "is_empty_box",
                ],
                "properties": {
                    "name": {"type": "STRING"},
                    "brand": {"type": "STRING"},
                    "distillery": {"type": "STRING"},
                    "category": {"type": "STRING", "enum": list(CATEGORIES.keys())},
                    "substyle": {"type": "STRING"},
                    "country": {"type": "STRING"},
                    "region": {"type": "STRING"},
                    "age": {"type": "STRING"},
                    "vintage": {"type": "STRING"},
                    "abv": {"type": "NUMBER"},
                    "volume": {"type": "STRING"},
                    "cask": {"type": "STRING"},
                    "price": {"type": "NUMBER"},
                    "estimated_value": {"type": "NUMBER"},
                    "open_shelf_months": {"type": "INTEGER"},
                    "bottle_shape": {"type": "STRING", "enum": sorted(VALID_SHAPES)},
                    "liquid_color": {"type": "STRING"},
                    "status": {"type": "STRING", "enum": ["sealed", "opened"]},
                    "fill_level": {"type": "INTEGER"},
                    "confidence": {"type": "STRING", "enum": ["high", "medium", "low"]},
                    "position_hint": {"type": "STRING"},
                    "warning": {"type": "STRING"},
                    "is_empty_box": {"type": "BOOLEAN"},
                },
            },
        },
    },
}

_SHELF_PHOTO_PROMPT = f"""\
Tu es maître de chai, expert mondial en spiritueux. Tu analyses une PHOTO D'ÉTAGÈRE entière pouvant contenir plusieurs bouteilles et coffrets/tubes (1er et 2e rang, max 25 bouteilles).
Règles strictes :
- Scanne uniquement l'étagère principale cadrée au centre (de gauche à droite, 1er rang et 2e rang). Ignore les bouteilles coupées appartenant aux étagères au-dessus ou en-dessous.
- Reste compact (n'inclus pas de notes de dégustation longues).
- Pour chaque bouteille :
  - name : nom complet lisible (ex. "Lagavulin 16 ans")
  - brand, distillery, substyle, country (en français), region, age, vintage ("YYYY" ou ""), volume ("70cl", "75cl"...), cask, liquid_color (#RRGGBB)
  - category : exactement parmi {", ".join(CATEGORIES.keys())}
  - bottle_shape : parmi {", ".join(sorted(VALID_SHAPES))}
  - abv : degré d'alcool (0 si inconnu), price & estimated_value : prix moyen estimé en euros (0 si inconnu), open_shelf_months : durée ouverte conseillée (24 whisky/rhum, 3 vermouth, 12 liqueur)
  - status : "opened" ou "sealed" (pour un coffret/tube opaque, mets "sealed" par défaut)
  - fill_level : 100, 75, 50, 25 ou 10 (estimation visuelle si ouverte et liquide visible, sinon 100)
  - confidence : "high" (étiquette nette), "medium" (partielle/probable), "low" (floue, cachée ou coffret générique)
  - position_hint : repère court en français (ex. "gauche, 1er rang", "centre, boîte blanche 2e rang")
  - warning : note brève en français si vérification utile (sinon "")
  - is_empty_box : true uniquement si le coffret/tube semble être la boîte vide de la bouteille voisine
- N'invente JAMAIS une distillerie, un âge ou un millésime illisible sur un coffret d'embouteilleur indépendant ou une bouteille cachée : mets confidence="low", indique dans name ce qui est lisible, et précise ce qui manque dans warning.
"""


async def gemini_analyze_shelf_photo(
    hass: HomeAssistant,
    api_key: str,
    image_base64: str,
    mime_type: str = "image/jpeg",
    lang: str = "fr",
) -> tuple[list[dict[str, Any]], str, dict[str, int], str | None]:
    """Identifie toutes les bouteilles visibles sur une photo d'étagère."""
    body = {
        "system_instruction": {"parts": [{"text": _SHELF_PHOTO_PROMPT + _lang_directive(lang)}]},
        "contents": [{
            "parts": [
                {
                    "text": (
                        "Identifie toutes les bouteilles et coffrets visibles sur l'étagère principale de cette photo. "
                        "Retourne uniquement le JSON conforme au schéma."
                    )
                },
                {"inline_data": {"mime_type": mime_type or "image/jpeg", "data": image_base64}},
            ]
        }],
    }
    base_cfg = {
        "temperature": 0.2,
        "maxOutputTokens": 8192,
        "responseMimeType": "application/json",
        "responseSchema": _SHELF_RESPONSE_SCHEMA,
    }
    last_err: str | None = ERR_UNAVAILABLE
    last_usage: dict[str, int] = {}

    for model in _vision_multi_models():
        data, err = await _gemini_call(
            hass,
            api_key,
            [model],
            body,
            base_cfg,
            30,
            "Gemini photo étagère",
        )
        if err == ERR_INVALID_KEY:
            return [], "", {}, err
        if data is None:
            last_err = err or ERR_UNAVAILABLE
            continue
        usage = extract_usage(data)
        last_usage = usage
        try:
            parsed = _extract_json(data)
            summary = ""
            if isinstance(parsed, dict):
                summary = str(parsed.get("summary") or "").strip()
                raw_list = parsed.get("bottles")
                if raw_list is None and isinstance(parsed.get("spirits"), list):
                    raw_list = parsed.get("spirits")
            elif isinstance(parsed, list):
                raw_list = parsed
            else:
                raw_list = None
            if not isinstance(raw_list, list):
                _LOGGER.warning("Gemini photo étagère (%s): JSON sans liste bottles", model)
                last_err = ERR_PARSE_ERROR
                continue
            bottles = [_clean_shelf_bottle(it) for it in raw_list if isinstance(it, dict)]
            bottles = [b for b in bottles if b.get("name")][:25]
            return bottles, summary, usage, None
        except Exception as exc:
            _LOGGER.warning("Gemini photo étagère (%s) parse erreur: %s", model, exc)
            last_err = ERR_PARSE_ERROR
            continue

    return [], "", last_usage, last_err


_INVENTORY_PHOTO_SCHEMA = {
    "type": "OBJECT",
    "required": ["matched", "new_bottles", "summary"],
    "properties": {
        "summary": {"type": "STRING"},
        "matched": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "required": [
                    "spirit_id",
                    "visible_status",
                    "visible_fill_level",
                    "liquid_visible",
                    "confidence",
                    "note",
                ],
                "properties": {
                    "spirit_id": {"type": "STRING"},
                    "visible_status": {"type": "STRING", "enum": ["sealed", "opened", "unknown"]},
                    "visible_fill_level": {"type": "INTEGER"},
                    "liquid_visible": {"type": "BOOLEAN"},
                    "confidence": {"type": "STRING", "enum": ["high", "medium", "low"]},
                    "note": {"type": "STRING"},
                },
            },
        },
        "new_bottles": _SHELF_RESPONSE_SCHEMA["properties"]["bottles"],
    },
}

_INVENTORY_PHOTO_PROMPT = f"""\
Tu es maître de chai et auditeur d'inventaire de bar. Tu reçois UNE photo d'étagère/bar et la liste exacte des spiritueux actuellement enregistrés (avec leur spirit_id).
Règles strictes :
- Scanne uniquement l'étagère principale cadrée au centre (1er et 2e rang). Ignore les bouteilles coupées appartenant aux étagères au-dessus ou en-dessous.
- Pour CHAQUE bouteille ou coffret visible qui correspond à un spiritueux de la liste fournie : ajoute une entrée dans `matched` avec son `spirit_id` exact.
- Mets `liquid_visible=true` UNIQUEMENT si le niveau de liquide est réellement visible à travers du verre transparent ou translucide.
- Pour un tube, un coffret fermé, une bouteille opaque (céramique, verre très foncé où le niveau ne se voit pas), mets OBLIGATOIREMENT `liquid_visible=false`, `visible_status="unknown"`, `visible_fill_level=0`, et `note="Coffret/verre opaque — niveau non visible"`.
- Si `liquid_visible=true` : indique `visible_status="sealed"` (100%, capsule intacte) ou `"opened"`, et estime `visible_fill_level` au palier le plus proche parmi 100, 75, 50, 25, 10.
- Pour toute bouteille visible sur l'étagère qui ne figure PAS dans la liste fournie (et qui n'est pas la boîte vide d'une bouteille de la liste), ajoute-la dans `new_bottles` (catégories : {", ".join(CATEGORIES.keys())}, formes : {", ".join(sorted(VALID_SHAPES))}).
- N'invente rien d'illisible ; utilise `confidence="low"` et explique brièvement dans `note` / `warning` si besoin.
"""


async def gemini_audit_inventory_photo(
    hass: HomeAssistant,
    api_key: str,
    image_base64: str,
    existing_spirits: list[dict[str, Any]],
    mime_type: str = "image/jpeg",
    lang: str = "fr",
) -> tuple[dict[str, Any], dict[str, int], str | None]:
    """Compare une photo du bar avec l'inventaire existant pour détecter écarts et ajouts."""
    valid_ids = {str(s.get("id") or "") for s in existing_spirits if s.get("id")}
    inv_lines = "\n".join(
        f"- id={s.get('id')} | {s.get('name')} | {s.get('shelf_name') or 'Étagère'} | "
        f"{'ouverte ' + str(s.get('fill_level', 100)) + '%' if s.get('status') == 'opened' else 'fermée'}"
        for s in existing_spirits[:120]
    )
    body = {
        "system_instruction": {"parts": [{"text": _INVENTORY_PHOTO_PROMPT + _lang_directive(lang)}]},
        "contents": [{
            "parts": [
                {
                    "text": (
                        "Inventaire actuel du bar :\n"
                        f"{inv_lines or '(aucune bouteille enregistrée)'}\n\n"
                        "Analyse cette photo, identifie les spirit_id présents (avec état/niveau si liquide visible) "
                        "et les éventuelles nouvelles bouteilles absentes de la liste."
                    )
                },
                {"inline_data": {"mime_type": mime_type or "image/jpeg", "data": image_base64}},
            ]
        }],
    }
    base_cfg = {
        "temperature": 0.2,
        "maxOutputTokens": 8192,
        "responseMimeType": "application/json",
        "responseSchema": _INVENTORY_PHOTO_SCHEMA,
    }
    last_err: str | None = ERR_UNAVAILABLE
    last_usage: dict[str, int] = {}

    for model in _vision_multi_models():
        data, err = await _gemini_call(
            hass,
            api_key,
            [model],
            body,
            base_cfg,
            30,
            "Gemini inventaire photo",
        )
        if err == ERR_INVALID_KEY:
            return {"matched": [], "new_bottles": [], "summary": ""}, {}, err
        if data is None:
            last_err = err or ERR_UNAVAILABLE
            continue
        usage = extract_usage(data)
        last_usage = usage
        try:
            parsed = _extract_json(data)
            if not isinstance(parsed, dict):
                last_err = ERR_PARSE_ERROR
                continue
            matched: list[dict[str, Any]] = []
            for m in (parsed.get("matched") or []):
                if not isinstance(m, dict):
                    continue
                sid = str(m.get("spirit_id") or "").strip()
                if sid not in valid_ids:
                    continue
                liq_vis = bool(m.get("liquid_visible", False))
                vst = str(m.get("visible_status") or "unknown").strip().lower()
                if vst not in ("sealed", "opened", "unknown"):
                    vst = "unknown"
                if not liq_vis:
                    vst = "unknown"
                    vfill = 0
                elif vst == "opened":
                    vfill = _snap_fill_level(m.get("visible_fill_level"))
                elif vst == "sealed":
                    vfill = 100
                else:
                    vfill = 0
                conf = str(m.get("confidence") or "medium").strip().lower()
                if conf not in ("high", "medium", "low"):
                    conf = "medium"
                matched.append({
                    "spirit_id": sid,
                    "visible_status": vst,
                    "visible_fill_level": vfill,
                    "liquid_visible": liq_vis,
                    "confidence": conf,
                    "note": str(m.get("note") or "").strip()[:160],
                })
            raw_new = parsed.get("new_bottles") or []
            new_bottles = [
                _clean_shelf_bottle(it)
                for it in raw_new
                if isinstance(it, dict)
            ]
            new_bottles = [
                b for b in new_bottles
                if b.get("name") and not b.get("is_empty_box")
            ][:20]
            summary = str(parsed.get("summary") or "").strip()
            return {"matched": matched, "new_bottles": new_bottles, "summary": summary}, usage, None
        except Exception as exc:
            _LOGGER.warning("Gemini inventaire photo (%s) parse erreur: %s", model, exc)
            last_err = ERR_PARSE_ERROR
            continue

    return {"matched": [], "new_bottles": [], "summary": ""}, last_usage, last_err


async def gemini_search_spirit(
    hass: HomeAssistant, api_key: str, query: str, lang: str = "fr"
) -> tuple[list[dict[str, Any]], dict[str, int], str | None]:
    """Recherche jusqu'à 5 références de spiritueux correspondant au texte."""
    key = f"{'fr' if _is_fr(lang) else 'en'}:{query.strip().lower()}"
    now = time.time()
    cached = _SEARCH_CACHE.get(key)
    if cached and now - cached[0] < _CACHE_TTL:
        return cached[1], {"prompt": 0, "output": 0}, None

    body = {
        "system_instruction": {"parts": [{"text": _spirit_schema_prompt(lang)}]},
        "contents": [{
            "parts": [{
                "text": (
                    f'Recherche de spiritueux : "{query}". '
                    "Retourne UNIQUEMENT un tableau JSON [] de 1 à 5 bouteilles exactes les plus probables."
                )
            }]
        }],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {"temperature": 0.25, "maxOutputTokens": 4096, "responseMimeType": "application/json"},
        35,
        f"Gemini recherche '{query}'",
    )
    if data is None:
        return [], {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if isinstance(parsed, dict):
            parsed = [parsed]
        if not isinstance(parsed, list):
            return [], usage, ERR_PARSE_ERROR
        cleaned = [_clean_spirit_dict(x) for x in parsed if isinstance(x, dict) and x.get("name")]
        _SEARCH_CACHE[key] = (now, cleaned)
        return cleaned[:5], usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini recherche parse erreur: %s", exc)
        return [], usage, ERR_PARSE_ERROR


async def gemini_enrich_spirit(
    hass: HomeAssistant, api_key: str, spirit: dict[str, Any], lang: str = "fr"
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Complète et actualise les informations, prix, profil aromatique et conseils d'un spiritueux."""
    prompt = (
        f"Nom : {spirit.get('name', '')}\n"
        f"Marque/Distillerie : {spirit.get('brand', '')} / {spirit.get('distillery', '')}\n"
        f"Catégorie : {spirit.get('category', '')} ({spirit.get('substyle', '')})\n"
        f"Âge / Millésime : {spirit.get('age', '')} {spirit.get('vintage', '')}\n"
        f"ABV : {spirit.get('abv', '')}% · Volume : {spirit.get('volume', '70cl')}\n"
        "Retourne UNIQUEMENT un objet JSON unique complet avec estimation de prix actuel, valeur, "
        "aroma_profile, tasting_notes, serving_advice, pairings, cocktails, when_to_drink."
    )
    body = {
        "system_instruction": {"parts": [{"text": _spirit_schema_prompt(lang)}]},
        "contents": [{"parts": [{"text": prompt}]}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {"temperature": 0.2, "maxOutputTokens": 2048, "responseMimeType": "application/json"},
        35,
        f"Gemini enrichissement '{spirit.get('name', '')}'",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if isinstance(parsed, list) and parsed:
            parsed = parsed[0]
        if not isinstance(parsed, dict):
            return None, usage, ERR_PARSE_ERROR
        return _clean_spirit_dict(parsed), usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini enrichissement parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


def _bar_catalog(spirits: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Résumé compact des bouteilles pour les prompts Barman IA."""
    out = []
    for s in spirits:
        cons = compute_conservation_status(s)
        out.append({
            "id": s.get("id"),
            "name": s.get("name", ""),
            "category": s.get("category", ""),
            "substyle": s.get("substyle", ""),
            "age": s.get("age", ""),
            "abv": s.get("abv", 0),
            "cask": s.get("cask", ""),
            "status": s.get("status", "sealed"),
            "fill_level": s.get("fill_level", 100),
            "conservation": cons["state"],
            "months_open": cons["months_open"],
            "aromas": s.get("aroma_profile", ""),
            "pairings": s.get("pairings", ""),
            "when_to_drink": s.get("when_to_drink", ""),
            "price": s.get("price", 0),
        })
    return out


async def gemini_recommend(
    hass: HomeAssistant,
    api_key: str,
    spirits: list[dict[str, Any]],
    mood: str = "",
    notes: str = "",
    only_opened: bool = False,
    palate_summary: str = "",
    lang: str = "fr",
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Recommande jusqu'à 5 bouteilles du bar selon l'envie, l'accord ou l'urgence d'ouverture."""
    pool = [s for s in spirits if (not only_opened or s.get("status") == "opened")]
    if not pool:
        return {"results": [], "summary": ""}, {"prompt": 0, "output": 0}, None

    sys_prompt = (
        "Tu es chef barman et expert en spiritueux. On te donne l'envie du moment et l'inventaire réel du bar. "
        "Choisis UNIQUEMENT parmi les id fournis (max 5 bouteilles, classées de la meilleure à la moins pertinente). "
        "RÈGLE IMPORTANTE : à pertinence proche, privilégie les bouteilles déjà OUVERTES (status='opened'), surtout "
        "celles marquées conservation='urgent' ou 'soon' ou avec un niveau bas (fill_level <= 25). "
        "Réponds STRICTEMENT en JSON : "
        '{"summary":"une phrase de conseil barman","results":[{"id":"...","reason":"...","serving":"...","pairing":"..."}]}'
        + _lang_directive(lang)
    )
    palate_txt = f"Profil de palais habituel de l'utilisateur : {palate_summary}\n" if palate_summary else ""
    user_text = (
        f"Envie / Moment : {mood or 'dégustation plaisir'}\n"
        f"Précisions / Accompagnement : {notes or '(aucune)'}\n"
        f"{palate_txt}\n"
        f"Inventaire du bar (JSON) :\n{json.dumps(_bar_catalog(pool), ensure_ascii=False)}"
    )
    body = {
        "system_instruction": {"parts": [{"text": sys_prompt}]},
        "contents": [{"parts": [{"text": user_text}]}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {"temperature": 0.3, "maxOutputTokens": 2048, "responseMimeType": "application/json"},
        40,
        "Gemini recommandation barman",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if not isinstance(parsed, dict):
            return None, usage, ERR_PARSE_ERROR
        valid_ids = {s.get("id") for s in pool}
        clean_res = [
            r for r in (parsed.get("results") or [])
            if isinstance(r, dict) and r.get("id") in valid_ids
        ]
        return {
            "summary": str(parsed.get("summary") or "").strip(),
            "results": clean_res[:5],
        }, usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini recommandation parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


async def gemini_cocktails(
    hass: HomeAssistant,
    api_key: str,
    spirits: list[dict[str, Any]],
    preference: str = "",
    only_opened: bool = False,
    pantry: list[str] | None = None,
    lang: str = "fr",
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Propose 4 à 6 cocktails réalisables avec les spiritueux et le garde-manger du bar."""
    pool = [s for s in spirits if (not only_opened or s.get("status") == "opened")]
    if not pool:
        return {"cocktails": [], "next_buy": []}, {"prompt": 0, "output": 0}, None

    pantry_txt = ", ".join(pantry) if pantry else ("(non renseigné)" if _is_fr(lang) else "(none listed)")
    sys_prompt = (
        "Tu es mixologue. Propose 4 à 6 cocktails réalisables en utilisant comme base les spiritueux de l'inventaire fourni. "
        "Utilise STRICTEMENT les id fournis dans spirit_ids (au moins 1 id existant par cocktail). "
        "Privilégie les bouteilles déjà ouvertes quand cela a du sens. "
        "Compare soigneusement tous les mixers/jus/bitters/sirops/garnitures nécessaires avec le garde-manger fourni "
        "(l'eau et les glaçons sont toujours disponibles). "
        "Liste UNIQUEMENT les ingrédients absents du bar ET du garde-manger dans missing_ingredients (tableau [] vide si rien ne manque). "
        "Indique ready_now=true UNIQUEMENT quand missing_ingredients est vide ([]), et false sinon. "
        "Propose aussi dans next_buy 2 à 3 ingrédients/bouteilles manquants qui débloqueraient le plus de nouveaux cocktails classiques. "
        "Réponds STRICTEMENT en JSON : "
        '{"cocktails":[{"name":"...","spirit_ids":["..."],"ready_now":true,"missing_ingredients":[],"bar_ingredients":"4cl de ...","extra_ingredients":"2cl jus de citron, sirop...","recipe":"étapes courtes en 1-2 phrases","glass":"Rocks / Coupe / Highball","garnish":"zeste..."}],'
        '"next_buy":[{"ingredient":"Vermouth rouge","unlocks":"Negroni, Manhattan, Boulevardier","why":"..."}]}'
        + _lang_directive(lang)
    )
    user_text = (
        f"Préférence / Style souhaité : {preference or 'classiques équilibrés et signatures'}\n"
        f"Ingrédients / mixers déjà à la maison (garde-manger) : {pantry_txt}\n\n"
        f"Spiritueux disponibles (JSON) :\n{json.dumps(_bar_catalog(pool), ensure_ascii=False)}"
    )
    body = {
        "system_instruction": {"parts": [{"text": sys_prompt}]},
        "contents": [{"parts": [{"text": user_text}]}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {"temperature": 0.4, "maxOutputTokens": 3072, "responseMimeType": "application/json"},
        40,
        "Gemini cocktails",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if not isinstance(parsed, dict):
            return None, usage, ERR_PARSE_ERROR
        valid_ids = {s.get("id") for s in pool}
        cocktails = []
        for c in (parsed.get("cocktails") or []):
            if not isinstance(c, dict) or not c.get("name"):
                continue
            ids = [sid for sid in (c.get("spirit_ids") or []) if sid in valid_ids]
            if not ids:
                continue
            raw_missing = c.get("missing_ingredients")
            if isinstance(raw_missing, str):
                missing = [x.strip() for x in raw_missing.split(",") if x.strip()][:10]
            elif isinstance(raw_missing, list):
                missing = [str(x).strip() for x in raw_missing if str(x).strip()][:10]
            else:
                missing = []
            ready_now = (len(missing) == 0) if "missing_ingredients" in c else bool(c.get("ready_now", False))
            cocktails.append({
                "name": str(c.get("name") or "").strip(),
                "spirit_ids": ids,
                "ready_now": ready_now,
                "missing_ingredients": missing,
                "bar_ingredients": str(c.get("bar_ingredients") or "").strip(),
                "extra_ingredients": str(c.get("extra_ingredients") or "").strip(),
                "recipe": str(c.get("recipe") or "").strip(),
                "glass": str(c.get("glass") or "").strip(),
                "garnish": str(c.get("garnish") or "").strip(),
            })
        next_buy = [
            {
                "ingredient": str(nb.get("ingredient") or "").strip(),
                "unlocks": str(nb.get("unlocks") or "").strip(),
                "why": str(nb.get("why") or "").strip(),
            }
            for nb in (parsed.get("next_buy") or [])
            if isinstance(nb, dict) and nb.get("ingredient")
        ][:3]
        return {"cocktails": cocktails[:6], "next_buy": next_buy}, usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini cocktails parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


async def gemini_audit_bar(
    hass: HomeAssistant,
    api_key: str,
    spirits: list[dict[str, Any]],
    budget: float = 80.0,
    palate_summary: str = "",
    lang: str = "fr",
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Analyse l'équilibre du bar et propose des achats dans le budget donné."""
    sys_prompt = (
        "Tu es consultant en collection de spiritueux. Analyse l'inventaire fourni : points forts, "
        "styles/régions manquants (ex. tourbé, rhum agricole, bourbon, gin botanique, cognac, vermouth...), "
        "et propose 3 à 5 idées d'achats pertinentes dans le budget par bouteille indiqué. "
        "Réponds STRICTEMENT en JSON : "
        '{"strengths":["..."],"gaps":["..."],"suggestions":[{"name":"...","category":"whisky","style":"...","est_price":55,"why":"..."}]}'
        + _lang_directive(lang)
    )
    palate_txt = f"Profil de palais préféré : {palate_summary}\n" if palate_summary else ""
    user_text = (
        f"Budget cible par bouteille : {budget} €\n"
        f"{palate_txt}\n"
        f"Collection actuelle ({len(spirits)} bouteilles) :\n{json.dumps(_bar_catalog(spirits), ensure_ascii=False)}"
    )
    body = {
        "system_instruction": {"parts": [{"text": sys_prompt}]},
        "contents": [{"parts": [{"text": user_text}]}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {"temperature": 0.35, "maxOutputTokens": 2048, "responseMimeType": "application/json"},
        40,
        "Gemini audit bar",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if not isinstance(parsed, dict):
            return None, usage, ERR_PARSE_ERROR
        return {
            "strengths": [str(x) for x in (parsed.get("strengths") or []) if x][:5],
            "gaps": [str(x) for x in (parsed.get("gaps") or []) if x][:5],
            "suggestions": [
                s for s in (parsed.get("suggestions") or [])
                if isinstance(s, dict) and s.get("name")
            ][:5],
        }, usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini audit bar parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


_FLIGHT_SCHEMA = {
    "type": "OBJECT",
    "required": ["title", "intro", "steps"],
    "properties": {
        "title": {"type": "STRING"},
        "intro": {"type": "STRING"},
        "steps": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "required": ["order", "id", "why", "focus"],
                "properties": {
                    "order": {"type": "INTEGER"},
                    "id": {"type": "STRING"},
                    "why": {"type": "STRING"},
                    "focus": {"type": "STRING"},
                },
            },
        },
    },
}


async def gemini_flight(
    hass: HomeAssistant,
    api_key: str,
    spirits: list[dict[str, Any]],
    theme: str = "",
    only_opened: bool = False,
    lang: str = "fr",
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Compose un flight comparatif de 3 bouteilles du bar dans le bon ordre."""
    pool = [s for s in spirits if (not only_opened or s.get("status") == "opened")]
    if len(pool) < 2:
        return {"title": "", "intro": "", "steps": []}, {"prompt": 0, "output": 0}, None

    sys_prompt = (
        "Tu es maître de chai. Compose un flight de dégustation comparative de 3 bouteilles "
        "(ou 2 si le bar n'en contient que 2) tirées UNIQUEMENT de l'inventaire fourni. "
        "Ordonne-les du plus doux / léger / bas degré vers le plus intense / tourbé / haut degré afin de préserver le palais. "
        "Pour chaque verre : explique pourquoi il est à cette position (why) et ce qu'il faut comparer au nez/bouche (focus)."
        + _lang_directive(lang)
    )
    user_text = (
        f"Thème souhaité : {theme or 'progression aromatique harmonieuse'}\n\n"
        f"Inventaire (JSON) :\n{json.dumps(_bar_catalog(pool), ensure_ascii=False)}"
    )
    body = {
        "system_instruction": {"parts": [{"text": sys_prompt}]},
        "contents": [{"parts": [{"text": user_text}]}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {
            "temperature": 0.35,
            "maxOutputTokens": 2048,
            "responseMimeType": "application/json",
            "responseSchema": _FLIGHT_SCHEMA,
        },
        35,
        "Gemini flight dégustation",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if not isinstance(parsed, dict):
            return None, usage, ERR_PARSE_ERROR
        valid_ids = {s.get("id") for s in pool}
        steps = [
            {
                "order": idx + 1,
                "id": st.get("id"),
                "why": str(st.get("why") or "").strip(),
                "focus": str(st.get("focus") or "").strip(),
            }
            for idx, st in enumerate(parsed.get("steps") or [])
            if isinstance(st, dict) and st.get("id") in valid_ids
        ][:3]
        return {
            "title": str(parsed.get("title") or ("Flight de dégustation" if _is_fr(lang) else "Tasting Flight")).strip(),
            "intro": str(parsed.get("intro") or "").strip(),
            "steps": steps,
        }, usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini flight parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


async def gemini_shop_check(
    hass: HomeAssistant,
    api_key: str,
    spirits: list[dict[str, Any]],
    image_base64: str = "",
    query: str = "",
    shop_price: float = 0.0,
    mime_type: str = "image/jpeg",
    lang: str = "fr",
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Mode Caviste : identifie une bouteille, évalue le prix en rayon et vérifie les doublons."""
    advice_lang = (
        '"advice": "2 phrases claires en français : intérêt de la bouteille, justesse du prix et complémentarité avec le bar."'
        if _is_fr(lang)
        else '"advice": "2 concise sentences in English: bottle merit, price fairness, and how it fits the bar."'
    )
    sys_prompt = f"""\
{_spirit_schema_prompt(lang)}
En plus de l'objet `bottle` contenant les champs ci-dessus, tu évalues cette bouteille pour un achat chez le caviste par rapport au bar existant de l'utilisateur.
Retourne UNIQUEMENT un objet JSON :
{{
  "bottle": {{ ...champs spiritueux complets... }},
  "fair_price_min": number,
  "fair_price_max": number,
  "price_verdict": "deal" | "fair" | "overpriced" | "unknown",
  "duplicate_status": "owned" | "similar" | "new_style",
  "similar_ids": ["id_existant_le_plus_proche"],
  {advice_lang}
}}
Utilise UNIQUEMENT des id présents dans le catalogue fourni pour similar_ids.
"""
    price_line = f"Prix affiché en boutique : {shop_price} €\n" if shop_price > 0 else "Prix affiché en boutique : non indiqué\n"
    target_line = f"Bouteille recherchée : {query}\n" if query else "Identifie la bouteille sur la photo jointe.\n"
    catalog = json.dumps(_bar_catalog(spirits), ensure_ascii=False)
    parts: list[dict[str, Any]] = [{
        "text": (
            f"{target_line}{price_line}\n"
            f"Bar actuel de l'utilisateur (JSON) :\n{catalog}"
        )
    }]
    models = _text_models()
    if image_base64:
        parts.append({"inline_data": {"mime_type": mime_type or "image/jpeg", "data": image_base64}})
        models = _vision_multi_models()

    body = {
        "system_instruction": {"parts": [{"text": sys_prompt}]},
        "contents": [{"parts": parts}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        models,
        body,
        {"temperature": 0.2, "maxOutputTokens": 3072, "responseMimeType": "application/json"},
        40,
        "Gemini caviste",
    )
    if data is None:
        return None, {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        if not isinstance(parsed, dict) or not isinstance(parsed.get("bottle"), dict):
            return None, usage, ERR_PARSE_ERROR
        bottle = _clean_spirit_dict(parsed["bottle"])
        if not bottle.get("name"):
            return None, usage, ERR_PARSE_ERROR
        valid_ids = {s.get("id") for s in spirits}
        verdict = str(parsed.get("price_verdict") or "unknown").strip().lower()
        if verdict not in ("deal", "fair", "overpriced", "unknown"):
            verdict = "unknown"
        dup_st = str(parsed.get("duplicate_status") or "new_style").strip().lower()
        if dup_st not in ("owned", "similar", "new_style"):
            dup_st = "new_style"

        def _f(v: Any) -> float:
            try:
                return round(max(0.0, float(v)), 2)
            except (TypeError, ValueError):
                return 0.0

        return {
            "bottle": bottle,
            "fair_price_min": _f(parsed.get("fair_price_min")),
            "fair_price_max": _f(parsed.get("fair_price_max")),
            "price_verdict": verdict,
            "duplicate_status": dup_st,
            "similar_ids": [sid for sid in (parsed.get("similar_ids") or []) if sid in valid_ids][:5],
            "advice": str(parsed.get("advice") or "").strip(),
        }, usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini caviste parse erreur: %s", exc)
        return None, usage, ERR_PARSE_ERROR


async def _lookup_openfoodfacts(session: Any, code: str) -> dict[str, str] | None:
    """Interroge Open Food Facts v2 pour un EAN/UPC donné."""
    try:
        async with session.get(
            f"https://world.openfoodfacts.org/api/v2/product/{code}.json",
            headers={"User-Agent": "Spiritueux-HA/1.6"},
            timeout=6,
        ) as resp:
            if resp.status != 200:
                return None
            pdata = await resp.json(content_type=None)
            if pdata.get("status") != 1:
                return None
            prod = pdata.get("product") or {}
            pname = str(prod.get("product_name_fr") or prod.get("product_name") or "").strip()
            pbrand = str(prod.get("brands") or "").strip()
            if not (pname or pbrand):
                return None
            return {
                "name": pname,
                "brand": pbrand,
                "quantity": str(prod.get("quantity") or "").strip(),
                "alcohol": str((prod.get("nutriments") or {}).get("alcohol_value") or "").strip(),
                "categories": str(prod.get("categories") or "").strip(),
            }
    except Exception:
        return None


async def _lookup_upcitemdb(session: Any, code: str) -> dict[str, str] | None:
    """Interroge UPCitemdb pour un EAN/UPC donné."""
    try:
        async with session.get(
            f"https://api.upcitemdb.com/prod/trial/lookup?upc={code}",
            headers={"User-Agent": "Spiritueux-HA/1.6"},
            timeout=6,
        ) as resp:
            if resp.status != 200:
                return None
            pdata = await resp.json(content_type=None)
            if pdata.get("code") != "OK":
                return None
            items = pdata.get("items") or []
            if not items or not isinstance(items[0], dict):
                return None
            it = items[0]
            title = str(it.get("title") or "").strip()
            brand = str(it.get("brand") or "").strip()
            if not (title or brand):
                return None
            return {
                "title": title,
                "brand": brand,
                "category": str(it.get("category") or "").strip(),
                "description": str(it.get("description") or "").strip(),
            }
    except Exception:
        return None


async def _lookup_barcode_web(
    hass: HomeAssistant, api_key: str, code: str
) -> tuple[dict[str, str] | None, dict[str, int]]:
    """Recherche Google Search groundée via Gemini (refuse toute réponse sans groundingChunks)."""
    prompt = (
        f"Recherche sur le web le code-barres EAN / UPC exact : {code}\n"
        "Si ce code exact apparaît dans les résultats pour un spiritueux / whisky / rhum / gin / alcool, "
        'retourne UNIQUEMENT un JSON : {"found": true, "product_name": "...", "brand": "...", "details": "..."}.\n'
        'Si ce code exact est introuvable ou ne correspond pas avec certitude à un spiritueux, retourne : {"found": false, "product_name": "", "brand": "", "details": ""}.\n'
        "N'invente jamais de produit à partir du seul numéro."
    )
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "tools": [{"google_search": {}}],
    }
    data, _err = await _gemini_call(
        hass,
        api_key,
        _vision_multi_models(),
        body,
        {"temperature": 0.0, "maxOutputTokens": 1024},
        20,
        f"Gemini Search code-barres {code}",
    )
    if data is None:
        return None, {}
    usage = extract_usage(data)
    cands = data.get("candidates") or []
    gm = (cands[0].get("groundingMetadata") or {}) if cands else {}
    chunks = gm.get("groundingChunks") or []
    if not chunks:
        return None, usage
    try:
        parsed = _extract_json(data)
        if not isinstance(parsed, dict) or parsed.get("found") is not True:
            return None, usage
        pname = str(parsed.get("product_name") or "").strip()
        if not pname:
            return None, usage
        return {
            "name": pname,
            "brand": str(parsed.get("brand") or "").strip(),
            "details": str(parsed.get("details") or "").strip(),
        }, usage
    except Exception:
        return None, usage


async def gemini_read_barcode_from_photo(
    hass: HomeAssistant,
    api_key: str,
    image_base64: str,
    mime_type: str = "image/jpeg",
) -> tuple[str, dict[str, int], str | None]:
    """Transcrit uniquement les chiffres (8–14 digits) imprimés sous un code-barres."""
    prompt = (
        "Lis UNIQUEMENT les chiffres (8 à 14 digits, sans espaces ni tirets) imprimés sous les barres "
        "du code-barres EAN / UPC sur cette photo.\n"
        'Retourne UNIQUEMENT un objet JSON : {"ean": "5000281005409"} ou {"ean": ""} si les chiffres sont illisibles.\n'
        "N'invente jamais de chiffre manquant."
    )
    body = {
        "contents": [
            {
                "parts": [
                    {"inline_data": {"mime_type": mime_type or "image/jpeg", "data": image_base64}},
                    {"text": prompt},
                ]
            }
        ],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _vision_models(),
        body,
        {"temperature": 0.0, "maxOutputTokens": 256, "responseMimeType": "application/json"},
        20,
        "Gemini OCR code-barres",
    )
    if data is None:
        return "", {}, err
    usage = extract_usage(data)
    try:
        parsed = _extract_json(data)
        code = re.sub(r"\D", "", str((parsed or {}).get("ean") or ""))
        if 8 <= len(code) <= 14:
            return code, usage, None
        return "", usage, None
    except Exception:
        return "", usage, ERR_PARSE_ERROR


def _merge_usage(u1: dict[str, int], u2: dict[str, int]) -> dict[str, int]:
    return {
        "prompt": int(u1.get("prompt") or 0) + int(u2.get("prompt") or 0),
        "output": int(u1.get("output") or 0) + int(u2.get("output") or 0),
    }


async def lookup_barcode_spirit(
    hass: HomeAssistant, api_key: str, ean: str, lang: str = "fr"
) -> tuple[dict[str, Any] | None, dict[str, int], str | None]:
    """Identifie un spiritueux par EAN/UPC via bases vérifiées (OFF, UPCitemdb, Search) sans hallucination."""
    code = re.sub(r"\D", "", str(ean or ""))
    if len(code) < 8 or len(code) > 14:
        return None, {}, ERR_PARSE_ERROR

    hints: list[str] = []
    sources: list[str] = []
    matched_label = ""
    total_usage: dict[str, int] = {"prompt": 0, "output": 0}

    session = async_get_clientsession(hass)
    if session is not None:
        off, upc = await asyncio.gather(
            _lookup_openfoodfacts(session, code),
            _lookup_upcitemdb(session, code),
        )
        if off:
            sources.append("Open Food Facts")
            matched_label = matched_label or off.get("name") or off.get("brand") or ""
            hints.append(
                f"Open Food Facts : produit='{off['name']}', marque='{off['brand']}', "
                f"format='{off['quantity']}', alcool='{off['alcohol']}%', catégories='{off['categories']}'."
            )
        if upc:
            sources.append("UPCitemdb")
            matched_label = matched_label or upc.get("title") or upc.get("brand") or ""
            hints.append(
                f"UPCitemdb : titre='{upc['title']}', marque='{upc['brand']}', "
                f"catégorie='{upc['category']}', détails='{upc['description'][:160]}'."
            )

    if not hints:
        web_hit, web_usage = await _lookup_barcode_web(hass, api_key, code)
        total_usage = _merge_usage(total_usage, web_usage)
        if web_hit:
            sources.append("Recherche Web")
            matched_label = web_hit.get("name") or web_hit.get("brand") or ""
            hints.append(
                f"Recherche Web vérifiée : produit='{web_hit['name']}', marque='{web_hit['brand']}', "
                f"détails='{web_hit['details']}'."
            )

    # Anti-hallucination strict : si aucune source vérifiée ne connaît ce code-barres, on refuse d'inventer.
    if not hints:
        return None, total_usage, ERR_NOT_FOUND

    prompt = (
        f"Code-barres EAN / UPC : {code}\n"
        f"Sources vérifiées :\n- " + "\n- ".join(hints) + "\n\n"
        "Enrichis la fiche complète de CE spiritueux exact et retourne UNIQUEMENT un objet JSON conforme au schéma.\n"
        "IMPORTANT : conserve EXACTEMENT le spiritueux identifié par les bases vérifiées ci-dessus ; "
        "ne le remplace jamais par un autre produit. Ignore les mentions parasites de revendeurs "
        "('Empty Bottle', 'Tin', 'Gift Pack', 'Coffret') pour ne garder que le nom réel du spiritueux. "
        'Retourne {"name": ""} si le produit identifié n\'est pas un alcool/spiritueux.'
    )
    body = {
        "system_instruction": {"parts": [{"text": _spirit_schema_prompt(lang)}]},
        "contents": [{"parts": [{"text": prompt}]}],
    }
    data, err = await _gemini_call(
        hass,
        api_key,
        _text_models(),
        body,
        {"temperature": 0.15, "maxOutputTokens": 2048, "responseMimeType": "application/json"},
        30,
        f"Gemini enrich code-barres {code}",
    )
    if data is None:
        return None, total_usage, err
    total_usage = _merge_usage(total_usage, extract_usage(data))
    try:
        parsed = _extract_json(data)
        if isinstance(parsed, list) and parsed:
            parsed = parsed[0]
        if not isinstance(parsed, dict) or not str(parsed.get("name") or "").strip():
            return None, total_usage, ERR_NOT_FOUND
        cleaned = _clean_spirit_dict({**parsed, "ean": code})
        cleaned["ean"] = code
        cleaned["_barcode_source"] = " + ".join(sources)
        cleaned["_barcode_match"] = matched_label
        return cleaned, total_usage, None
    except Exception as exc:
        _LOGGER.warning("Gemini code-barres parse erreur: %s", exc)
        return None, total_usage, ERR_PARSE_ERROR
