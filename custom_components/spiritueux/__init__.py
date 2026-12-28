"""Intégration Home Assistant Spiritueux — Gestion de bar et recommandations IA."""
from __future__ import annotations

import logging
import os
import re
import uuid
from datetime import datetime
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import (
    CATEGORIES,
    DATA_FILE,
    DEFAULT_DATA,
    DOMAIN,
    ERR_INVALID_KEY,
    ERR_NO_KEY,
    EVENT_UPDATED,
    PANTRY_ITEMS,
    PANTRY_LABELS_EN,
    SHELF_STYLES,
    VALID_SHAPES,
    VALID_THEMES,
    VERSION,
)
from .gemini import (
    discover_gemini_models,
    gemini_analyze_photo,
    gemini_analyze_shelf_photo,
    gemini_audit_bar,
    gemini_audit_inventory_photo,
    gemini_cocktails,
    gemini_enrich_spirit,
    gemini_flight,
    gemini_read_barcode_from_photo,
    gemini_recommend,
    gemini_search_spirit,
    gemini_shop_check,
    lookup_barcode_spirit,
)

_LOGGER = logging.getLogger(__name__)
PLATFORMS = ["sensor"]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
_CARD_URL_PATH = "/spiritueux/spiritueux-card.js"


def _uid() -> str:
    return uuid.uuid4().hex[:8]


def _normalize_data(data: dict[str, Any] | None) -> dict[str, Any]:
    """Garantit une structure JSON cohérente (au moins 1 bar avec 1 étagère)."""
    d = dict(data or {})
    bars = d.get("bars")
    if not isinstance(bars, list) or not bars:
        bars = DEFAULT_DATA()["bars"]
    for bar in bars:
        if not bar.get("id"):
            bar["id"] = _uid()
        bar.setdefault("name", "Mon Bar")
        shelves = bar.get("shelves")
        if not isinstance(shelves, list) or not shelves:
            bar["shelves"] = [{
                "id": _uid(),
                "name": "Étagère principale",
                "style": "oak",
            }]
        else:
            for sh in shelves:
                if not sh.get("id"):
                    sh["id"] = _uid()
                sh.setdefault("name", "Étagère")
                sh.pop("capacity", None)
                if sh.get("style") not in SHELF_STYLES:
                    sh["style"] = "oak"
    d["bars"] = bars
    d.setdefault("spirits", [])
    d.setdefault("tasting_log", [])
    d.setdefault("exit_log", [])
    d.setdefault("ai_usage", {})
    d.setdefault("last_inventory_date", "")
    d.setdefault("wishlist", [])
    d.setdefault("infinity_bottles", [])
    d.setdefault("pantry", [])
    d.setdefault("favorite_cocktails", [])
    if d.get("theme") not in VALID_THEMES:
        d["theme"] = "speyside"
    d["guest_show_status"] = bool(d.get("guest_show_status", True))
    d["guest_only_opened"] = bool(d.get("guest_only_opened", False))
    return d


def _load(hass: HomeAssistant) -> dict[str, Any]:
    """Charge spiritueux_data.json de manière synchrone (à appeler via executor)."""
    import json

    path = hass.config.path(DATA_FILE)
    if not os.path.exists(path):
        return DEFAULT_DATA()
    try:
        with open(path, encoding="utf-8") as fh:
            return _normalize_data(json.load(fh))
    except Exception as exc:
        _LOGGER.error("Spiritueux: erreur lecture %s (%s)", path, exc)
        return DEFAULT_DATA()


def _save(hass: HomeAssistant, data: dict[str, Any]) -> None:
    """Écriture atomique (.tmp + os.replace) de spiritueux_data.json."""
    import json

    path = hass.config.path(DATA_FILE)
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def _backup_data_file(hass: HomeAssistant) -> None:
    """Crée une copie de sécurité (.bak) avant restauration JSON."""
    import shutil

    path = hass.config.path(DATA_FILE)
    if os.path.exists(path):
        shutil.copy2(path, f"{path}.bak")


def validate_import_payload(raw: Any) -> dict[str, Any]:
    """Valide et normalise un fichier de sauvegarde JSON avant restauration."""
    if not isinstance(raw, dict):
        raise TypeError("Payload must be a JSON object")
    bars = raw.get("bars")
    if not isinstance(bars, list) or not bars or not all(isinstance(b, dict) for b in bars):
        raise ValueError("Invalid or empty 'bars' list")
    spirits = raw.get("spirits")
    if not isinstance(spirits, list):
        raise TypeError("Missing or invalid 'spirits' list")

    cleaned = {k: v for k, v in raw.items() if k not in ("_backup_version", "_exported_at")}
    normalized = _normalize_data(cleaned)

    valid_bars = {b["id"]: b for b in normalized["bars"]}
    default_bar_id = normalized["bars"][0]["id"]
    clean_spirits: list[dict[str, Any]] = []
    for idx, item in enumerate(spirits):
        if not isinstance(item, dict):
            continue
        bar_id = str(item.get("bar_id") or default_bar_id)
        if bar_id not in valid_bars:
            bar_id = default_bar_id
        shelves = valid_bars[bar_id]["shelves"]
        valid_shelf_ids = {sh["id"] for sh in shelves}
        shelf_id = str(item.get("shelf_id") or shelves[0]["id"])
        if shelf_id not in valid_shelf_ids:
            shelf_id = shelves[0]["id"]
        pos = _clean_int(item.get("position"), idx)
        rec = _build_spirit_record(item, bar_id, shelf_id, max(0, pos))
        raw_id = str(item.get("id") or "").strip()
        if raw_id:
            rec["id"] = raw_id
        clean_spirits.append(rec)
    normalized["spirits"] = clean_spirits

    for list_key in ("tasting_log", "exit_log", "wishlist", "infinity_bottles", "favorite_cocktails"):
        val = normalized.get(list_key)
        normalized[list_key] = [x for x in val if isinstance(x, dict)] if isinstance(val, list) else []
    pantry = normalized.get("pantry")
    normalized["pantry"] = [str(x).strip() for x in pantry if str(x).strip()] if isinstance(pantry, list) else []
    return normalized


def _find_bar(data: dict[str, Any], bar_id: str | None) -> dict[str, Any]:
    bars = data.get("bars", [])
    if bar_id:
        for b in bars:
            if b.get("id") == bar_id:
                return b
    return bars[0]


def reorder_bar_shelves(
    shelves: list[dict[str, Any]],
    shelf_ids: list[str] | None = None,
    shelf_id: str | None = None,
    direction: str | None = None,
) -> list[dict[str, Any]]:
    """Réordonne les étagères d'un bar (liste explicite ou déplacement d'un cran)."""
    items = list(shelves or [])
    if isinstance(shelf_ids, list) and shelf_ids:
        by_id = {s.get("id"): s for s in items if s.get("id")}
        ordered: list[dict[str, Any]] = []
        seen: set[str] = set()
        for sid in shelf_ids:
            if sid in by_id and sid not in seen:
                ordered.append(by_id[sid])
                seen.add(sid)
        for s in items:
            sid = s.get("id")
            if sid not in seen:
                ordered.append(s)
        return ordered

    if shelf_id and direction in ("up", "down"):
        idx = next((i for i, s in enumerate(items) if s.get("id") == shelf_id), None)
        if idx is not None:
            if direction == "up" and idx > 0:
                items[idx - 1], items[idx] = items[idx], items[idx - 1]
            elif direction == "down" and idx < len(items) - 1:
                items[idx + 1], items[idx] = items[idx], items[idx + 1]
    return items


def _spirits_for_scope(data: dict[str, Any], bar_id: str | None) -> list[dict[str, Any]]:
    spirits = data.get("spirits", [])
    if bar_id == "*":
        return list(spirits)
    target = _find_bar(data, bar_id).get("id")
    return [s for s in spirits if (s.get("bar_id") or "main") == target]


def _bump_ai_usage(data: dict[str, Any], usage: dict[str, int]) -> None:
    """Cumule la consommation quotidienne de tokens Gemini."""
    if not usage or (usage.get("prompt", 0) == 0 and usage.get("output", 0) == 0):
        return
    today = datetime.now().strftime("%Y-%m-%d")
    au = data.get("ai_usage") or {}
    if au.get("date") != today:
        au = {"date": today, "prompt": 0, "output": 0, "calls": 0}
    au["prompt"] = int(au.get("prompt", 0)) + int(usage.get("prompt", 0))
    au["output"] = int(au.get("output", 0)) + int(usage.get("output", 0))
    au["calls"] = int(au.get("calls", 0)) + 1
    data["ai_usage"] = au


def _clean_float(val: Any, default: float = 0.0) -> float:
    try:
        return round(float(str(val).replace(",", ".").replace("€", "").strip()), 2)
    except (TypeError, ValueError):
        return default


def _clean_int(val: Any, default: int = 0) -> int:
    try:
        return int(float(str(val).strip()))
    except (TypeError, ValueError):
        return default


def _build_spirit_record(raw: dict[str, Any], bar_id: str, shelf_id: str, position: int) -> dict[str, Any]:
    """Construit une fiche bouteille normalisée."""
    cat = str(raw.get("category") or "other").strip().lower()
    if cat not in CATEGORIES:
        cat = "other"
    cat_info = CATEGORIES[cat]

    shape = str(raw.get("bottle_shape") or cat_info["shape"]).strip().lower()
    if shape not in VALID_SHAPES:
        shape = cat_info["shape"]

    status = "opened" if raw.get("status") == "opened" else "sealed"
    fill = _clean_int(raw.get("fill_level"), 100)
    fill = max(0, min(100, fill)) if status == "opened" else 100
    today = datetime.now().strftime("%Y-%m-%d")
    opened_date = (str(raw.get("opened_date") or "").strip() or today) if status == "opened" else ""

    open_months = _clean_int(raw.get("open_shelf_months"), cat_info["open_months"])
    if open_months <= 0:
        open_months = cat_info["open_months"]

    price = max(0.0, _clean_float(raw.get("price"), 0.0))
    est_val = max(0.0, _clean_float(raw.get("estimated_value"), price))

    return {
        "id": _uid(),
        "bar_id": bar_id,
        "shelf_id": shelf_id,
        "position": max(0, int(position)),
        "name": str(raw.get("name") or "Sans nom").strip(),
        "brand": str(raw.get("brand") or "").strip(),
        "distillery": str(raw.get("distillery") or "").strip(),
        "category": cat,
        "substyle": str(raw.get("substyle") or "").strip(),
        "country": str(raw.get("country") or "").strip(),
        "region": str(raw.get("region") or "").strip(),
        "age": str(raw.get("age") or "").strip(),
        "vintage": str(raw.get("vintage") or "").strip(),
        "abv": max(0.0, min(96.0, _clean_float(raw.get("abv"), 0.0))),
        "volume": str(raw.get("volume") or "70cl").strip() or "70cl",
        "cask": str(raw.get("cask") or "").strip(),
        "price": price,
        "estimated_value": est_val if est_val > 0 else price,
        "rating_ref": max(0.0, min(5.0, _clean_float(raw.get("rating_ref"), 0.0))),
        "status": status,
        "fill_level": fill,
        "opened_date": opened_date,
        "open_shelf_months": open_months,
        "best_before": str(raw.get("best_before") or "").strip(),
        "bottle_shape": shape,
        "liquid_color": str(raw.get("liquid_color") or cat_info["color"]).strip() or cat_info["color"],
        "tasting_notes": str(raw.get("tasting_notes") or "").strip(),
        "aroma_profile": str(raw.get("aroma_profile") or "").strip(),
        "serving_advice": str(raw.get("serving_advice") or "").strip(),
        "pairings": str(raw.get("pairings") or "").strip(),
        "cocktails": str(raw.get("cocktails") or "").strip(),
        "when_to_drink": str(raw.get("when_to_drink") or "").strip(),
        "occasion": str(raw.get("occasion") or "").strip(),
        "notes": str(raw.get("notes") or "").strip(),
        "bottler": str(raw.get("bottler") or "").strip(),
        "cask_number": str(raw.get("cask_number") or "").strip(),
        "bottling_year": str(raw.get("bottling_year") or "").strip(),
        "outturn": str(raw.get("outturn") or "").strip(),
        "cask_strength": bool(raw.get("cask_strength", False)),
        "natural_color": bool(raw.get("natural_color", False)),
        "ean": str(raw.get("ean") or "").strip(),
        "added_date": today,
    }


def add_spirits_batch_to_data(
    d: dict[str, Any],
    bar_id: str | None,
    shelf_id: str | None,
    items: list[dict[str, Any]],
) -> int:
    """Ajoute un lot de spiritueux sur une étagère dynamique."""
    bar = _find_bar(d, bar_id)
    shelves = bar["shelves"]
    shelf = next((s for s in shelves if s.get("id") == shelf_id), shelves[0])
    spirits = d.setdefault("spirits", [])
    next_pos = max((sp.get("position", 0) for sp in spirits if sp.get("shelf_id") == shelf["id"]), default=-1) + 1
    added = 0
    for it in (items or [])[:30]:
        if not isinstance(it, dict) or not str(it.get("name") or "").strip():
            continue
        rec = _build_spirit_record(dict(it), bar["id"], shelf["id"], next_pos + added)
        spirits.append(rec)
        added += 1
    return added


def merge_inventory_observations(
    d: dict[str, Any],
    bar_id: str | None,
    photo_results: list[dict[str, Any]],
) -> dict[str, Any]:
    """Fusionne les observations de plusieurs photos et calcule le diff avec l'inventaire."""
    bar = _find_bar(d, bar_id)
    shelf_names = {sh.get("id"): sh.get("name", "Étagère") for sh in bar.get("shelves", [])}
    existing = [s for s in d.get("spirits", []) if (s.get("bar_id") or "main") == bar["id"]]
    by_id = {s["id"]: s for s in existing if s.get("id")}
    conf_rank = {"high": 3, "medium": 2, "low": 1}

    best_matched: dict[str, dict[str, Any]] = {}
    for res in (photo_results or []):
        if not isinstance(res, dict):
            continue
        for m in (res.get("matched") or []):
            if not isinstance(m, dict):
                continue
            sid = str(m.get("spirit_id") or "").strip()
            if sid not in by_id:
                continue
            score = (
                1 if m.get("liquid_visible") else 0,
                conf_rank.get(str(m.get("confidence") or "medium"), 1),
                1 if m.get("visible_status") != "unknown" else 0,
            )
            if sid not in best_matched or score > best_matched[sid]["_score"]:
                best_matched[sid] = {**m, "_score": score}

    changes: list[dict[str, Any]] = []
    missing: list[dict[str, Any]] = []
    for sp in existing:
        sid = sp.get("id")
        if not sid:
            continue
        sh_name = shelf_names.get(sp.get("shelf_id"), "Étagère")
        obs = best_matched.get(sid)
        if not obs:
            missing.append({
                "spirit_id": sid,
                "name": sp.get("name") or "Sans nom",
                "shelf_name": sh_name,
                "status": sp.get("status") or "sealed",
                "fill_level": int(sp.get("fill_level", 100)),
            })
            continue
        if not obs.get("liquid_visible"):
            continue
        old_st = sp.get("status") or "sealed"
        old_fl = int(sp.get("fill_level", 100)) if old_st == "opened" else 100
        new_st = str(obs.get("visible_status") or "unknown")
        if new_st == "unknown":
            continue
        new_fl = int(obs.get("visible_fill_level", 100)) if new_st == "opened" else 100
        if (old_st == "sealed" and new_st == "opened") or (new_st == "opened" and new_fl != old_fl):
            suggested = (obs.get("confidence") != "low") and (
                (old_st == "sealed" and new_st == "opened") or (new_fl < old_fl)
            )
            changes.append({
                "spirit_id": sid,
                "name": sp.get("name") or "Sans nom",
                "shelf_name": sh_name,
                "old_status": old_st,
                "old_fill": old_fl,
                "new_status": new_st,
                "new_fill": new_fl,
                "confidence": obs.get("confidence") or "medium",
                "note": str(obs.get("note") or ""),
                "suggested_checked": suggested,
            })

    existing_names = {(s.get("name") or "").strip().lower() for s in existing}
    seen_new: set[str] = set()
    new_bottles: list[dict[str, Any]] = []
    for res in (photo_results or []):
        if not isinstance(res, dict):
            continue
        for nb in (res.get("new_bottles") or []):
            if not isinstance(nb, dict) or nb.get("is_empty_box"):
                continue
            nm = str(nb.get("name") or "").strip()
            key = nm.lower()
            if not key or key in existing_names or key in seen_new:
                continue
            seen_new.add(key)
            new_bottles.append(nb)
            if len(new_bottles) >= 25:
                break
        if len(new_bottles) >= 25:
            break

    return {
        "bar_id": bar["id"],
        "bar_name": bar.get("name", "Mon Bar"),
        "total_existing": len(existing),
        "matched_count": len(best_matched),
        "unchanged_count": len(best_matched) - len(changes),
        "changes": changes,
        "new_bottles": new_bottles,
        "missing": missing,
    }


def apply_inventory_to_data(
    d: dict[str, Any],
    bar_id: str | None,
    shelf_id: str | None,
    updates: list[dict[str, Any]] | None,
    new_bottles: list[dict[str, Any]] | None,
    finished_ids: list[str] | None,
    today: str | None = None,
) -> dict[str, int]:
    """Applique les écarts validés d'un inventaire photo et met à jour la date d'inventaire."""
    today_str = today or datetime.now().strftime("%Y-%m-%d")
    by_id = {s.get("id"): s for s in d.get("spirits", []) if s.get("id")}
    updated_cnt = 0
    for upd in (updates or []):
        if not isinstance(upd, dict):
            continue
        target = by_id.get(upd.get("spirit_id"))
        if not target:
            continue
        st = "opened" if upd.get("status") == "opened" else "sealed"
        target["status"] = st
        if st == "opened":
            target["fill_level"] = max(0, min(100, _clean_int(upd.get("fill_level"), 100)))
            if not target.get("opened_date"):
                target["opened_date"] = today_str
        else:
            target["fill_level"] = 100
            target["opened_date"] = ""
        updated_cnt += 1

    added_cnt = 0
    if new_bottles:
        added_cnt = add_spirits_batch_to_data(d, bar_id, shelf_id, list(new_bottles))

    fin_set = {str(sid) for sid in (finished_ids or []) if sid}
    finished_cnt = 0
    if fin_set:
        remaining: list[dict[str, Any]] = []
        exits = d.setdefault("exit_log", [])
        for sp in d.get("spirits", []):
            sid = sp.get("id")
            if sid in fin_set:
                exits.insert(0, {
                    "id": _uid(),
                    "spirit_id": sid,
                    "name": sp.get("name") or "",
                    "reason": "finished",
                    "date": today_str,
                    "recipient": "",
                    "sale_price": None,
                    "comment": "Inventaire photo",
                })
                finished_cnt += 1
            else:
                remaining.append(sp)
        d["spirits"] = remaining

    d["last_inventory_date"] = today_str
    return {"updated": updated_cnt, "added": added_cnt, "finished": finished_cnt}


def compute_infinity_stats(bottle: dict[str, Any]) -> dict[str, Any]:
    """Calcule volume total, pourcentage de remplissage, degré moyen et composition."""
    target_vol = max(100, _clean_int(bottle.get("target_volume_ml"), 700))
    total_ml = 0
    abv_weighted = 0.0
    by_name: dict[str, dict[str, Any]] = {}
    for p in (bottle.get("pours") or []):
        if not isinstance(p, dict):
            continue
        vol = max(0, _clean_int(p.get("volume_ml"), 0))
        if vol <= 0:
            continue
        abv = max(0.0, min(96.0, _clean_float(p.get("abv"), 0.0)))
        nm = str(p.get("spirit_name") or "Inconnu").strip() or "Inconnu"
        total_ml += vol
        abv_weighted += vol * abv
        grp = by_name.setdefault(nm, {"ml": 0, "abv_ml": 0.0})
        grp["ml"] += vol
        grp["abv_ml"] += vol * abv
    fill_pct = min(100, round(100 * total_ml / target_vol)) if target_vol > 0 else 0
    avg_abv = round(abv_weighted / total_ml, 1) if total_ml > 0 else 0.0
    composition = sorted(
        [
            {
                "spirit_name": nm,
                "volume_ml": g["ml"],
                "pct": round(100 * g["ml"] / total_ml, 1) if total_ml > 0 else 0.0,
                "abv": round(g["abv_ml"] / g["ml"], 1) if g["ml"] > 0 else 0.0,
            }
            for nm, g in by_name.items()
        ],
        key=lambda x: -x["volume_ml"],
    )
    return {
        "total_ml": total_ml,
        "target_volume_ml": target_vol,
        "fill_pct": fill_pct,
        "avg_abv": avg_abv,
        "composition": composition,
    }


def _parse_aroma_str(raw: str) -> dict[str, float]:
    out: dict[str, float] = {}
    for part in str(raw or "").split("|"):
        if ":" not in part:
            continue
        k, v = part.split(":", 1)
        k = k.strip()
        val = _clean_float(v, 0.0)
        if k and val > 0:
            out[k] = val
    return out


def compute_palate_profile(
    spirits: list[dict[str, Any]], tasting_log: list[dict[str, Any]]
) -> dict[str, Any]:
    """Agrège les préférences gustatives et statistiques du bar."""
    by_cat: dict[str, int] = {}
    by_country: dict[str, int] = {}
    by_region: dict[str, int] = {}
    abvs: list[float] = []
    prices: list[float] = []
    by_id = {s.get("id"): s for s in spirits if s.get("id")}

    for s in spirits:
        cat_lbl = CATEGORIES.get(s.get("category") or "other", CATEGORIES["other"])["label"]
        by_cat[cat_lbl] = by_cat.get(cat_lbl, 0) + 1
        c = str(s.get("country") or "").strip()
        if c:
            by_country[c] = by_country.get(c, 0) + 1
        r = str(s.get("region") or "").strip()
        if r:
            by_region[r] = by_region.get(r, 0) + 1
        if (s.get("abv") or 0) > 0:
            abvs.append(float(s["abv"]))
        p = float(s.get("estimated_value") or s.get("price") or 0)
        if p > 0:
            prices.append(p)

    aroma_acc: dict[str, float] = {}
    rated_tastings = [t for t in (tasting_log or []) if float(t.get("my_rating") or 0) >= 4]
    for t in rated_tastings:
        sp = by_id.get(t.get("spirit_id"))
        if not sp:
            continue
        w = float(t.get("my_rating") or 4)
        for ax, val in _parse_aroma_str(sp.get("aroma_profile") or "").items():
            aroma_acc[ax] = aroma_acc.get(ax, 0.0) + val * w

    if not aroma_acc:
        for s in spirits:
            if s.get("status") == "opened" and s.get("aroma_profile"):
                for ax, val in _parse_aroma_str(s.get("aroma_profile") or "").items():
                    aroma_acc[ax] = aroma_acc.get(ax, 0.0) + val

    total_ar = sum(aroma_acc.values())
    top_aromas: list[tuple[str, int]] = []
    if total_ar > 0:
        top_aromas = [
            (ax, round(100 * val / total_ar))
            for ax, val in sorted(aroma_acc.items(), key=lambda x: -x[1])
        ]

    top_cats = [k for k, _ in sorted(by_cat.items(), key=lambda x: -x[1])[:3]]
    summary_parts: list[str] = []
    if top_aromas:
        summary_parts.append(
            "Axes préférés : " + ", ".join(f"{ax} ({pct}%)" for ax, pct in top_aromas[:4])
        )
    if top_cats:
        summary_parts.append("Catégories : " + ", ".join(top_cats))

    return {
        "by_category": sorted(by_cat.items(), key=lambda x: -x[1]),
        "by_country": sorted(by_country.items(), key=lambda x: -x[1])[:8],
        "by_region": sorted(by_region.items(), key=lambda x: -x[1])[:8],
        "avg_abv": round(sum(abvs) / len(abvs), 1) if abvs else 0.0,
        "avg_price": round(sum(prices) / len(prices), 1) if prices else 0.0,
        "rated_count": len(rated_tastings),
        "top_aromas": top_aromas,
        "palate_summary": " · ".join(summary_parts),
    }


def add_wishlist_item(d: dict[str, Any], item: dict[str, Any]) -> dict[str, Any]:
    """Ajoute une bouteille à la liste d'envies."""
    wl = d.setdefault("wishlist", [])
    rec = {
        "id": _uid(),
        "name": str(item.get("name") or "Sans nom").strip(),
        "brand": str(item.get("brand") or "").strip(),
        "distillery": str(item.get("distillery") or "").strip(),
        "category": str(item.get("category") or "whisky").strip(),
        "substyle": str(item.get("substyle") or "").strip(),
        "country": str(item.get("country") or "").strip(),
        "region": str(item.get("region") or "").strip(),
        "age": str(item.get("age") or "").strip(),
        "abv": max(0.0, _clean_float(item.get("abv"), 0.0)),
        "target_price": max(0.0, _clean_float(item.get("target_price") or item.get("price"), 0.0)),
        "notes": str(item.get("notes") or "").strip(),
        "added_date": datetime.now().strftime("%Y-%m-%d"),
    }
    wl.insert(0, rec)
    return rec


def remove_wishlist_item(d: dict[str, Any], wid: str) -> bool:
    wl = d.get("wishlist") or []
    new_wl = [w for w in wl if w.get("id") != wid]
    if len(new_wl) == len(wl):
        return False
    d["wishlist"] = new_wl
    return True


def add_infinity_bottle(
    d: dict[str, Any],
    name: str,
    category: str = "whisky",
    target_volume_ml: int = 700,
    notes: str = "",
) -> dict[str, Any]:
    """Crée une nouvelle Infinity Bottle."""
    infs = d.setdefault("infinity_bottles", [])
    cat = category if category in CATEGORIES else "whisky"
    rec = {
        "id": _uid(),
        "name": str(name or "Mon Infinity Bottle").strip(),
        "category": cat,
        "target_volume_ml": max(100, min(5000, _clean_int(target_volume_ml, 700))),
        "notes": str(notes or "").strip(),
        "created_date": datetime.now().strftime("%Y-%m-%d"),
        "pours": [],
    }
    infs.append(rec)
    return rec


def add_infinity_pour_to_data(
    d: dict[str, Any],
    inf_id: str,
    spirit_id: str = "",
    spirit_name: str = "",
    volume_ml: int = 50,
    abv: float = 0.0,
    finish_source: bool = False,
    today: str | None = None,
) -> dict[str, Any] | None:
    """Enregistre un fond versé dans une Infinity Bottle (et termine la source si demandé)."""
    bot = next((b for b in d.setdefault("infinity_bottles", []) if b.get("id") == inf_id), None)
    if not bot:
        return None
    today_str = today or datetime.now().strftime("%Y-%m-%d")
    src = next((s for s in d.get("spirits", []) if s.get("id") == spirit_id), None) if spirit_id else None
    nm = str(spirit_name or (src.get("name") if src else "") or "Spiritueux").strip()
    abv_val = max(0.0, min(96.0, _clean_float(abv, float(src.get("abv") or 0.0) if src else 0.0)))
    vol = max(5, min(2000, _clean_int(volume_ml, 50)))
    bot.setdefault("pours", []).append({
        "id": _uid(),
        "spirit_id": spirit_id or "",
        "spirit_name": nm,
        "volume_ml": vol,
        "abv": abv_val,
        "date": today_str,
    })
    if finish_source and src:
        d["spirits"] = [s for s in d.get("spirits", []) if s.get("id") != src["id"]]
        d.setdefault("exit_log", []).insert(0, {
            "id": _uid(),
            "spirit_id": src["id"],
            "name": src.get("name") or nm,
            "reason": "finished",
            "date": today_str,
            "recipient": "",
            "sale_price": None,
            "comment": f"Versé dans Infinity ({bot.get('name', 'Infinity')})",
        })
    return bot


def remove_infinity_bottle(d: dict[str, Any], inf_id: str) -> bool:
    infs = d.get("infinity_bottles") or []
    new_infs = [b for b in infs if b.get("id") != inf_id]
    if len(new_infs) == len(infs):
        return False
    d["infinity_bottles"] = new_infs
    return True


def add_favorite_cocktail_to_data(d: dict[str, Any], item: dict[str, Any]) -> dict[str, Any]:
    """Enregistre ou met à jour une recette de cocktail en favori (dédoublonnée par nom)."""
    favs = d.setdefault("favorite_cocktails", [])
    name = str(item.get("name") or "").strip()
    if not name:
        name = "Cocktail sans nom"
    raw_missing = item.get("missing_ingredients")
    if isinstance(raw_missing, str):
        missing = [x.strip() for x in raw_missing.split(",") if x.strip()][:10]
    elif isinstance(raw_missing, list):
        missing = [str(x).strip() for x in raw_missing if str(x).strip()][:10]
    else:
        missing = []
    spirit_ids = [str(x) for x in (item.get("spirit_ids") or []) if x][:10]
    today_str = datetime.now().strftime("%Y-%m-%d")

    existing = next((f for f in favs if str(f.get("name") or "").strip().lower() == name.lower()), None)
    if existing:
        existing.update({
            "name": name,
            "spirit_ids": spirit_ids,
            "bar_ingredients": str(item.get("bar_ingredients") or "").strip(),
            "extra_ingredients": str(item.get("extra_ingredients") or "").strip(),
            "missing_ingredients": missing,
            "recipe": str(item.get("recipe") or "").strip(),
            "glass": str(item.get("glass") or "").strip(),
            "garnish": str(item.get("garnish") or "").strip(),
            "saved_date": today_str,
        })
        return existing

    rec = {
        "id": _uid(),
        "name": name,
        "spirit_ids": spirit_ids,
        "bar_ingredients": str(item.get("bar_ingredients") or "").strip(),
        "extra_ingredients": str(item.get("extra_ingredients") or "").strip(),
        "missing_ingredients": missing,
        "recipe": str(item.get("recipe") or "").strip(),
        "glass": str(item.get("glass") or "").strip(),
        "garnish": str(item.get("garnish") or "").strip(),
        "saved_date": today_str,
    }
    favs.insert(0, rec)
    return rec


def remove_favorite_cocktail_from_data(d: dict[str, Any], cid: str) -> bool:
    favs = d.get("favorite_cocktails") or []
    new_favs = [f for f in favs if f.get("id") != cid]
    if len(new_favs) == len(favs):
        return False
    d["favorite_cocktails"] = new_favs
    return True


async def _async_register_card(hass: HomeAssistant) -> None:
    """Sert spiritueux-card.js via HTTP et l'inscrit dans Lovelace."""
    card_path = os.path.join(os.path.dirname(__file__), "spiritueux-card.js")
    if not await hass.async_add_executor_job(os.path.exists, card_path):
        _LOGGER.error("Spiritueux: spiritueux-card.js introuvable (%s)", card_path)
        return

    url = f"{_CARD_URL_PATH}?v={VERSION}"
    if not hass.data[DOMAIN].get("_card_http_done"):
        ok = False
        try:
            from homeassistant.components.http import StaticPathConfig

            await hass.http.async_register_static_paths(
                [StaticPathConfig(_CARD_URL_PATH, card_path, False)]
            )
            ok = True
        except Exception as exc:
            _LOGGER.debug("Spiritueux: chemin statique impossible (%s), essai vue HTTP", exc)
            try:
                from aiohttp import web
                from homeassistant.components.http import HomeAssistantView

                class _SpiritueuxCardView(HomeAssistantView):
                    url = _CARD_URL_PATH
                    name = "spiritueux:card"
                    requires_auth = False

                    async def get(self, request):
                        return web.FileResponse(card_path, headers={"Cache-Control": "no-cache"})

                hass.http.register_view(_SpiritueuxCardView())
                ok = True
            except Exception as exc2:
                _LOGGER.error("Spiritueux: impossible de servir la carte (%s)", exc2)
        if ok:
            hass.data[DOMAIN]["_card_http_done"] = True

    try:
        lovelace = hass.data.get("lovelace")
        resources = (
            getattr(lovelace, "resources", None)
            if lovelace is not None and not isinstance(lovelace, dict)
            else (lovelace or {}).get("resources")
        )
        if resources is None:
            from homeassistant.components.frontend import add_extra_js_url

            add_extra_js_url(hass, url)
            return
        if not resources.loaded:
            await resources.async_load()
        existing = [r for r in resources.async_items() if _CARD_URL_PATH in (r.get("url") or "")]
        if existing:
            for r in existing:
                if r.get("url") != url:
                    await resources.async_update_item(r["id"], {"res_type": "module", "url": url})
        else:
            await resources.async_create_item({"res_type": "module", "url": url})
    except Exception as exc:
        _LOGGER.error("Spiritueux: ressource Lovelace impossible (%s) — ajoutez %s", exc, url)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Initialise l'espace de données du domaine."""
    hass.data.setdefault(DOMAIN, {})
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Recharge proprement l'entrée lors de la modification des options."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Initialise l'intégration Spiritueux."""
    hass.data.setdefault(DOMAIN, {})
    data = await hass.async_add_executor_job(_load, hass)
    if (
        entry.data.get("bar_name")
        and data.get("bars")
        and data["bars"][0].get("id") == "main"
        and data["bars"][0].get("name") == "Mon Bar"
    ):
        data["bars"][0]["name"] = entry.data["bar_name"]
        await hass.async_add_executor_job(_save, hass, data)

    gemini_key = entry.options.get("gemini_api_key", entry.data.get("gemini_api_key", ""))
    hass.data[DOMAIN]["data"] = data
    hass.data[DOMAIN]["gemini_key"] = gemini_key
    hass.data[DOMAIN]["entry_id"] = entry.entry_id
    hass.data[DOMAIN]["entry"] = entry
    hass.data[DOMAIN]["_reauth_started"] = False

    def _maybe_trigger_reauth(err: str | None) -> None:
        if err != ERR_INVALID_KEY:
            return
        cur_entry = hass.data.get(DOMAIN, {}).get("entry")
        if cur_entry and not hass.data.get(DOMAIN, {}).get("_reauth_started"):
            hass.data[DOMAIN]["_reauth_started"] = True
            cur_entry.async_start_reauth(hass)

    async def _discover_and_check(api_key: str) -> None:
        if not api_key:
            return
        ok = await discover_gemini_models(hass, api_key)
        if ok is False:
            _maybe_trigger_reauth(ERR_INVALID_KEY)

    if gemini_key:
        entry.async_create_background_task(
            hass, _discover_and_check(gemini_key), f"{DOMAIN}_discover_models"
        )

    await _async_register_card(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    def _get() -> dict[str, Any]:
        return hass.data[DOMAIN]["data"]

    async def _persist(d: dict[str, Any]) -> None:
        hass.data[DOMAIN]["data"] = d
        await hass.async_add_executor_job(_save, hass, d)
        hass.bus.async_fire(EVENT_UPDATED)

    def _gkey() -> str:
        return hass.data[DOMAIN].get("gemini_key", "")

    async def _record_usage(usage: dict[str, int]) -> None:
        if usage and (usage.get("prompt", 0) > 0 or usage.get("output", 0) > 0):
            d = _get()
            _bump_ai_usage(d, usage)
            await hass.async_add_executor_job(_save, hass, d)

    def _resolve_lang(msg: dict[str, Any]) -> str:
        raw = msg.get("language") or getattr(getattr(hass, "config", None), "language", None) or "en"
        return "fr" if str(raw).lower().startswith("fr") else "en"

    # ── WebSockets ────────────────────────────────────────────────────────────

    if not hass.data[DOMAIN].get("_ws_registered"):
        @websocket_api.websocket_command({vol.Required("type"): "spiritueux/get_data"})
        @websocket_api.async_response
        async def ws_get_data(hass: HomeAssistant, connection, msg: dict) -> None:
            d = await hass.async_add_executor_job(_load, hass)
            hass.data[DOMAIN]["data"] = d
            connection.send_result(msg["id"], d)

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/import_data",
            vol.Required("payload"): dict,
        })
        @websocket_api.async_response
        async def ws_import_data(hass: HomeAssistant, connection, msg: dict) -> None:
            try:
                normalized = validate_import_payload(msg["payload"])
            except (TypeError, ValueError) as exc:
                connection.send_error(msg["id"], "invalid_backup", str(exc))
                return
            await hass.async_add_executor_job(_backup_data_file, hass)
            await _persist(normalized)
            connection.send_result(
                msg["id"],
                {
                    "ok": True,
                    "bars": len(normalized.get("bars", [])),
                    "spirits": len(normalized.get("spirits", [])),
                    "tastings": len(normalized.get("tasting_log", [])),
                    "infinity": len(normalized.get("infinity_bottles", [])),
                },
            )

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/analyze_photo",
            vol.Required("image_base64"): str,
            vol.Optional("mime_type", default="image/jpeg"): str,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_analyze_photo(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            res, usage, err = await gemini_analyze_photo(
                hass, key, msg["image_base64"], msg.get("mime_type", "image/jpeg"), lang=_resolve_lang(msg)
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"spirit": res, "usage": usage, "error": err})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/analyze_shelf_photo",
            vol.Required("image_base64"): str,
            vol.Optional("mime_type", default="image/jpeg"): str,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_analyze_shelf_photo(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"bottles": [], "error": ERR_NO_KEY})
                return
            bottles, summary, usage, err = await gemini_analyze_shelf_photo(
                hass, key, msg["image_base64"], msg.get("mime_type", "image/jpeg"), lang=_resolve_lang(msg)
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(
                msg["id"],
                {"bottles": bottles, "summary": summary, "usage": usage, "error": err},
            )

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/search_spirit",
            vol.Required("query"): str,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_search_spirit(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"results": [], "error": ERR_NO_KEY})
                return
            results, usage, err = await gemini_search_spirit(hass, key, msg["query"], lang=_resolve_lang(msg))
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"results": results, "usage": usage, "error": err})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/enrich_spirit",
            vol.Required("spirit_id"): str,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_enrich_spirit(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            target = next((s for s in d["spirits"] if s.get("id") == msg["spirit_id"]), None)
            if not target:
                connection.send_result(msg["id"], {"error": "not_found"})
                return
            enriched, usage, err = await gemini_enrich_spirit(hass, key, target, lang=_resolve_lang(msg))
            _maybe_trigger_reauth(err)
            if enriched:
                for field in (
                    "brand", "distillery", "substyle", "country", "region", "age", "vintage",
                    "cask", "tasting_notes", "aroma_profile", "serving_advice", "pairings",
                    "cocktails", "when_to_drink", "bottle_shape", "liquid_color",
                ):
                    if enriched.get(field) and not target.get(field):
                        target[field] = enriched[field]
                if enriched.get("abv") and not target.get("abv"):
                    target["abv"] = enriched["abv"]
                if enriched.get("estimated_value"):
                    target["estimated_value"] = enriched["estimated_value"]
                if enriched.get("price") and not target.get("price"):
                    target["price"] = enriched["price"]
                if enriched.get("rating_ref") and not target.get("rating_ref"):
                    target["rating_ref"] = enriched["rating_ref"]
                if enriched.get("open_shelf_months") and not target.get("open_shelf_months"):
                    target["open_shelf_months"] = enriched["open_shelf_months"]
                _bump_ai_usage(d, usage)
                await _persist(d)
            else:
                await _record_usage(usage)
            connection.send_result(msg["id"], {"spirit": target, "usage": usage, "error": err})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/recommend",
            vol.Optional("mood", default=""): str,
            vol.Optional("notes", default=""): str,
            vol.Optional("only_opened", default=False): bool,
            vol.Optional("bar_id", default="*"): vol.Any(str, None),
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_recommend(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            pool = _spirits_for_scope(d, msg.get("bar_id") or "*")
            if not pool:
                connection.send_result(msg["id"], {"error": "empty_bar"})
                return
            palate = compute_palate_profile(d.get("spirits", []), d.get("tasting_log", []))["palate_summary"]
            res, usage, err = await gemini_recommend(
                hass, key, pool, msg.get("mood", ""), msg.get("notes", ""), bool(msg.get("only_opened")), palate, lang=_resolve_lang(msg)
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"error": err} if err else {"result": res, "usage": usage})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/cocktail_ideas",
            vol.Optional("preference", default=""): str,
            vol.Optional("only_opened", default=False): bool,
            vol.Optional("bar_id", default="*"): vol.Any(str, None),
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_cocktail_ideas(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            pool = _spirits_for_scope(d, msg.get("bar_id") or "*")
            if not pool:
                connection.send_result(msg["id"], {"error": "empty_bar"})
                return
            lang = _resolve_lang(msg)
            pantry_map = dict(PANTRY_ITEMS) if lang == "fr" else PANTRY_LABELS_EN
            pantry_labels = [pantry_map.get(k, k) for k in (d.get("pantry") or [])]
            res, usage, err = await gemini_cocktails(
                hass, key, pool, msg.get("preference", ""), bool(msg.get("only_opened")), pantry_labels, lang=lang
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"error": err} if err else {"result": res, "usage": usage})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/audit_bar",
            vol.Optional("budget", default=80): vol.Any(int, float, str, None),
            vol.Optional("bar_id", default="*"): vol.Any(str, None),
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_audit_bar(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            pool = _spirits_for_scope(d, msg.get("bar_id") or "*")
            if not pool:
                connection.send_result(msg["id"], {"error": "empty_bar"})
                return
            budget = max(10.0, _clean_float(msg.get("budget"), 80.0))
            palate = compute_palate_profile(d.get("spirits", []), d.get("tasting_log", []))["palate_summary"]
            res, usage, err = await gemini_audit_bar(hass, key, pool, budget, palate, lang=_resolve_lang(msg))
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"error": err} if err else {"result": res, "usage": usage})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/flight",
            vol.Optional("theme", default=""): str,
            vol.Optional("only_opened", default=False): bool,
            vol.Optional("bar_id", default="*"): vol.Any(str, None),
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_flight(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            pool = _spirits_for_scope(d, msg.get("bar_id") or "*")
            if len(pool) < 2:
                connection.send_result(msg["id"], {"error": "not_enough_bottles"})
                return
            res, usage, err = await gemini_flight(
                hass, key, pool, msg.get("theme", ""), bool(msg.get("only_opened")), lang=_resolve_lang(msg)
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"error": err} if err else {"result": res, "usage": usage})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/shop_check",
            vol.Optional("image_base64", default=""): str,
            vol.Optional("mime_type", default="image/jpeg"): str,
            vol.Optional("query", default=""): str,
            vol.Optional("shop_price", default=0): vol.Any(int, float, str, None),
            vol.Optional("bar_id", default="*"): vol.Any(str, None),
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_shop_check(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            pool = _spirits_for_scope(d, msg.get("bar_id") or "*")
            res, usage, err = await gemini_shop_check(
                hass,
                key,
                pool,
                image_base64=msg.get("image_base64", ""),
                query=msg.get("query", ""),
                shop_price=max(0.0, _clean_float(msg.get("shop_price"), 0.0)),
                mime_type=msg.get("mime_type", "image/jpeg"),
                lang=_resolve_lang(msg),
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(msg["id"], {"error": err} if err else {"result": res, "usage": usage})

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/lookup_barcode",
            vol.Optional("ean", default=""): str,
            vol.Optional("image_base64", default=""): str,
            vol.Optional("mime_type", default="image/jpeg"): str,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_lookup_barcode(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            ean_val = re.sub(r"\D", "", str(msg.get("ean") or ""))
            if not ean_val and msg.get("image_base64"):
                ean_val, u_ocr, err_ocr = await gemini_read_barcode_from_photo(
                    hass, key, msg["image_base64"], msg.get("mime_type", "image/jpeg")
                )
                _maybe_trigger_reauth(err_ocr)
                await _record_usage(u_ocr)
                if err_ocr or not ean_val:
                    connection.send_result(
                        msg["id"],
                        {"spirit": None, "ean": "", "error": err_ocr or "no_barcode", "usage": u_ocr},
                    )
                    return
            res, usage, err = await lookup_barcode_spirit(hass, key, ean_val, lang=_resolve_lang(msg))
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            source = ""
            matched_label = ""
            if isinstance(res, dict):
                source = str(res.pop("_barcode_source", "") or "")
                matched_label = str(res.pop("_barcode_match", "") or "")
            connection.send_result(
                msg["id"],
                {
                    "spirit": res,
                    "ean": ean_val,
                    "source": source,
                    "matched_label": matched_label,
                    "usage": usage,
                    "error": err,
                },
            )

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/enrich_incomplete",
            vol.Optional("bar_id", default="*"): vol.Any(str, None),
            vol.Optional("limit", default=5): int,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_enrich_incomplete(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"error": ERR_NO_KEY})
                return
            d = _get()
            pool = _spirits_for_scope(d, msg.get("bar_id") or "*")
            incomplete = [
                s for s in pool
                if not str(s.get("tasting_notes") or "").strip() or not str(s.get("aroma_profile") or "").strip()
            ]
            total_inc = len(incomplete)
            limit = max(1, min(5, _clean_int(msg.get("limit"), 5)))
            batch = incomplete[:limit]
            enriched_cnt = 0
            err_cnt = 0
            auth_err: str | None = None
            lang = _resolve_lang(msg)
            for target in batch:
                enriched, usage, _err = await gemini_enrich_spirit(hass, key, target, lang=lang)
                _bump_ai_usage(d, usage)
                if _err == ERR_INVALID_KEY:
                    auth_err = _err
                    _maybe_trigger_reauth(_err)
                    err_cnt += 1
                    break
                if enriched:
                    for field in (
                        "brand", "distillery", "substyle", "country", "region", "age", "vintage",
                        "cask", "tasting_notes", "aroma_profile", "serving_advice", "pairings",
                        "cocktails", "when_to_drink", "bottle_shape", "liquid_color",
                        "bottler", "cask_number", "bottling_year", "outturn",
                    ):
                        if enriched.get(field) and not target.get(field):
                            target[field] = enriched[field]
                    if enriched.get("abv") and not target.get("abv"):
                        target["abv"] = enriched["abv"]
                    if enriched.get("estimated_value") and not target.get("estimated_value"):
                        target["estimated_value"] = enriched["estimated_value"]
                    if enriched.get("price") and not target.get("price"):
                        target["price"] = enriched["price"]
                    if enriched.get("rating_ref") and not target.get("rating_ref"):
                        target["rating_ref"] = enriched["rating_ref"]
                    if enriched.get("open_shelf_months") and not target.get("open_shelf_months"):
                        target["open_shelf_months"] = enriched["open_shelf_months"]
                    enriched_cnt += 1
                else:
                    err_cnt += 1
            if enriched_cnt > 0:
                await _persist(d)
            out_inc = {
                "enriched": enriched_cnt,
                "errors": err_cnt,
                "remaining": max(0, total_inc - len(batch)),
                "total_incomplete": total_inc,
            }
            if auth_err:
                out_inc["error"] = auth_err
            connection.send_result(msg["id"], out_inc)

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/inventory_scan_photo",
            vol.Required("image_base64"): str,
            vol.Optional("mime_type", default="image/jpeg"): str,
            vol.Optional("bar_id", default="main"): str,
            vol.Optional("language", default=""): str,
        })
        @websocket_api.async_response
        async def ws_inventory_scan_photo(hass: HomeAssistant, connection, msg: dict) -> None:
            key = _gkey()
            if not key:
                connection.send_result(msg["id"], {"matched": [], "new_bottles": [], "error": ERR_NO_KEY})
                return
            d = _get()
            bar = _find_bar(d, msg.get("bar_id"))
            shelf_names = {sh.get("id"): sh.get("name", "Étagère") for sh in bar.get("shelves", [])}
            existing = [
                {**s, "shelf_name": shelf_names.get(s.get("shelf_id"), "Étagère")}
                for s in d.get("spirits", [])
                if (s.get("bar_id") or "main") == bar["id"]
            ]
            res, usage, err = await gemini_audit_inventory_photo(
                hass, key, msg["image_base64"], existing, msg.get("mime_type", "image/jpeg"), lang=_resolve_lang(msg)
            )
            _maybe_trigger_reauth(err)
            await _record_usage(usage)
            connection.send_result(
                msg["id"],
                {
                    "matched": res.get("matched", []),
                    "new_bottles": res.get("new_bottles", []),
                    "summary": res.get("summary", ""),
                    "usage": usage,
                    "error": err,
                },
            )

        @websocket_api.websocket_command({
            vol.Required("type"): "spiritueux/inventory_merge",
            vol.Optional("bar_id", default="main"): str,
            vol.Required("results"): list,
        })
        @websocket_api.async_response
        async def ws_inventory_merge(hass: HomeAssistant, connection, msg: dict) -> None:
            diff = merge_inventory_observations(_get(), msg.get("bar_id"), msg["results"])
            connection.send_result(msg["id"], diff)

        @websocket_api.websocket_command({vol.Required("type"): "spiritueux/ai_usage"})
        @websocket_api.async_response
        async def ws_ai_usage(hass: HomeAssistant, connection, msg: dict) -> None:
            d = _get()
            today = datetime.now().strftime("%Y-%m-%d")
            au = d.get("ai_usage") or {}
            if au.get("date") != today:
                au = {"date": today, "prompt": 0, "output": 0, "calls": 0}
            connection.send_result(msg["id"], {"usage": au})

        for cmd in (
            ws_get_data,
            ws_import_data,
            ws_analyze_photo,
            ws_analyze_shelf_photo,
            ws_search_spirit,
            ws_enrich_spirit,
            ws_enrich_incomplete,
            ws_recommend,
            ws_cocktail_ideas,
            ws_audit_bar,
            ws_flight,
            ws_shop_check,
            ws_lookup_barcode,
            ws_inventory_scan_photo,
            ws_inventory_merge,
            ws_ai_usage,
        ):
            websocket_api.async_register_command(hass, cmd)
        hass.data[DOMAIN]["_ws_registered"] = True

    # ── Services ──────────────────────────────────────────────────────────────

    async def svc_add_spirit(call: ServiceCall) -> None:
        d = _get()
        bar = _find_bar(d, call.data.get("bar_id"))
        shelves = bar["shelves"]
        shelf = next((s for s in shelves if s.get("id") == call.data.get("shelf_id")), shelves[0])
        qty = max(1, min(12, _clean_int(call.data.get("quantity"), 1)))
        on_shelf = [sp for sp in d["spirits"] if sp.get("shelf_id") == shelf["id"]]
        next_pos = max((sp.get("position", 0) for sp in on_shelf), default=-1) + 1
        for i in range(qty):
            rec = _build_spirit_record(dict(call.data), bar["id"], shelf["id"], next_pos + i)
            d["spirits"].append(rec)
        await _persist(d)

    async def svc_add_spirits_batch(call: ServiceCall) -> None:
        items = call.data.get("spirits")
        if not isinstance(items, list) or not items:
            raise HomeAssistantError("Liste de spiritueux vide")
        d = _get()
        added = add_spirits_batch_to_data(
            d, call.data.get("bar_id"), call.data.get("shelf_id"), items
        )
        if added > 0:
            await _persist(d)

    async def svc_apply_inventory(call: ServiceCall) -> None:
        d = _get()
        apply_inventory_to_data(
            d,
            call.data.get("bar_id"),
            call.data.get("shelf_id"),
            call.data.get("updates"),
            call.data.get("new_bottles"),
            call.data.get("finished_ids"),
        )
        await _persist(d)

    async def svc_update_spirit(call: ServiceCall) -> None:
        d = _get()
        sid = call.data.get("spirit_id")
        target = next((s for s in d["spirits"] if s.get("id") == sid), None)
        if not target:
            raise HomeAssistantError(f"Spiritueux introuvable : {sid}")
        str_fields = (
            "name", "brand", "distillery", "substyle", "country", "region", "age",
            "vintage", "volume", "cask", "opened_date", "best_before", "liquid_color",
            "tasting_notes", "aroma_profile", "serving_advice", "pairings", "cocktails",
            "when_to_drink", "occasion", "notes",
            "bottler", "cask_number", "bottling_year", "outturn", "ean",
        )
        for f in str_fields:
            if f in call.data:
                target[f] = str(call.data[f] or "").strip()
        for bf in ("cask_strength", "natural_color"):
            if bf in call.data:
                target[bf] = bool(call.data[bf])
        if "category" in call.data and call.data["category"] in CATEGORIES:
            target["category"] = call.data["category"]
        if "bottle_shape" in call.data and call.data["bottle_shape"] in VALID_SHAPES:
            target["bottle_shape"] = call.data["bottle_shape"]
        for nf in ("abv", "price", "estimated_value", "rating_ref"):
            if nf in call.data:
                target[nf] = max(0.0, _clean_float(call.data[nf], target.get(nf, 0.0)))
        if "open_shelf_months" in call.data:
            om = _clean_int(call.data["open_shelf_months"], target.get("open_shelf_months", 24))
            if om > 0:
                target["open_shelf_months"] = om
        if "status" in call.data:
            st = "opened" if call.data["status"] == "opened" else "sealed"
            target["status"] = st
            if st == "sealed":
                target["fill_level"] = 100
                target["opened_date"] = ""
            elif not target.get("opened_date"):
                target["opened_date"] = datetime.now().strftime("%Y-%m-%d")
        if "fill_level" in call.data and target.get("status") == "opened":
            target["fill_level"] = max(0, min(100, _clean_int(call.data["fill_level"], 100)))
        await _persist(d)

    async def svc_set_bottle_status(call: ServiceCall) -> None:
        d = _get()
        sid = call.data.get("spirit_id")
        target = next((s for s in d["spirits"] if s.get("id") == sid), None)
        if not target:
            raise HomeAssistantError(f"Spiritueux introuvable : {sid}")
        status = "opened" if call.data.get("status") == "opened" else "sealed"
        target["status"] = status
        if status == "opened":
            if "fill_level" in call.data:
                target["fill_level"] = max(0, min(100, _clean_int(call.data["fill_level"], 100)))
            else:
                target["fill_level"] = max(0, min(100, _clean_int(target.get("fill_level"), 100)))
            opened_date = str(call.data.get("opened_date") or "").strip()
            if opened_date:
                target["opened_date"] = opened_date
            elif not target.get("opened_date"):
                target["opened_date"] = datetime.now().strftime("%Y-%m-%d")
        else:
            target["fill_level"] = 100
            target["opened_date"] = ""
        await _persist(d)

    async def svc_log_tasting(call: ServiceCall) -> None:
        d = _get()
        sid = call.data.get("spirit_id")
        target = next((s for s in d["spirits"] if s.get("id") == sid), None)
        if not target:
            raise HomeAssistantError(f"Spiritueux introuvable : {sid}")

        rating = max(0.0, min(5.0, round(_clean_float(call.data.get("rating"), 0.0), 1)))
        comment = str(call.data.get("comment") or "").strip()
        serve_mode = str(call.data.get("serve_mode") or "Pur").strip() or "Pur"
        tdate = str(call.data.get("date") or "").strip() or datetime.now().strftime("%Y-%m-%d")
        pending = bool(call.data.get("pending_review", False))
        finish = bool(call.data.get("finish_bottle", False))

        rec: dict[str, Any] = {
            "id": _uid(),
            "spirit_id": sid,
            "name": target.get("name", ""),
            "brand": target.get("brand", ""),
            "category": target.get("category", "other"),
            "substyle": target.get("substyle", ""),
            "age": target.get("age", ""),
            "abv": target.get("abv", 0),
            "price": target.get("price", 0),
            "date": tdate,
            "my_rating": rating,
            "my_comment": comment,
            "serve_mode": serve_mode,
            "finished_bottle": finish,
        }
        if pending:
            rec["pending_review"] = True

        log = d.setdefault("tasting_log", [])
        log.append(rec)
        d["tasting_log"] = log[-1000:]

        if finish:
            d["spirits"].remove(target)
        else:
            if target.get("status") != "opened":
                target["status"] = "opened"
                if not target.get("opened_date"):
                    target["opened_date"] = tdate
            if "new_fill_level" in call.data and call.data["new_fill_level"] not in (None, ""):
                target["fill_level"] = max(0, min(100, _clean_int(call.data["new_fill_level"], target.get("fill_level", 100))))

        await _persist(d)

    async def svc_update_tasting(call: ServiceCall) -> None:
        d = _get()
        tid = call.data.get("tasting_id")
        target = next((t for t in d.get("tasting_log", []) if t.get("id") == tid), None)
        if not target:
            raise HomeAssistantError(f"Dégustation introuvable : {tid}")
        if "rating" in call.data:
            target["my_rating"] = max(0.0, min(5.0, round(_clean_float(call.data["rating"], 0.0), 1)))
        if "comment" in call.data:
            target["my_comment"] = str(call.data["comment"] or "").strip()
        if "serve_mode" in call.data:
            target["serve_mode"] = str(call.data["serve_mode"] or "Pur").strip()
        if call.data.get("date"):
            target["date"] = str(call.data["date"]).strip()
        if bool(call.data.get("pending_review", False)):
            target["pending_review"] = True
        else:
            target.pop("pending_review", None)
        await _persist(d)

    async def svc_delete_tasting(call: ServiceCall) -> None:
        d = _get()
        tid = call.data.get("tasting_id")
        d["tasting_log"] = [t for t in d.get("tasting_log", []) if t.get("id") != tid]
        await _persist(d)

    async def svc_remove_spirit(call: ServiceCall) -> None:
        d = _get()
        sid = call.data.get("spirit_id")
        target = next((s for s in d["spirits"] if s.get("id") == sid), None)
        if not target:
            return
        reason = str(call.data.get("reason") or "remove").strip().lower()
        if reason not in ("remove", "sell", "gift"):
            raise HomeAssistantError(f"Motif invalide : {reason}")
        if reason in ("sell", "gift"):
            exits = d.setdefault("exit_log", [])
            sale_price = None
            if reason == "sell" and call.data.get("sale_price") not in (None, ""):
                sale_price = max(0.0, _clean_float(call.data.get("sale_price"), 0.0))
            exits.append({
                "id": _uid(),
                "date": str(call.data.get("date") or "").strip() or datetime.now().strftime("%Y-%m-%d"),
                "reason": reason,
                "name": target.get("name", ""),
                "category": target.get("category", "other"),
                "recipient": str(call.data.get("recipient") or "").strip()[:120],
                "comment": str(call.data.get("comment") or "").strip()[:400],
                "sale_price": sale_price,
                "estimated_value": target.get("estimated_value") or target.get("price") or 0,
            })
            d["exit_log"] = exits[-1000:]
        d["spirits"].remove(target)
        await _persist(d)

    async def svc_delete_exit(call: ServiceCall) -> None:
        d = _get()
        eid = call.data.get("exit_id")
        d["exit_log"] = [e for e in d.get("exit_log", []) if e.get("id") != eid]
        await _persist(d)

    async def svc_add_bar(call: ServiceCall) -> None:
        d = _get()
        name = str(call.data.get("name") or "").strip()
        if not name:
            raise HomeAssistantError("Nom de bar requis.")
        d["bars"].append({
            "id": _uid(),
            "name": name,
            "shelves": [{"id": _uid(), "name": "Étagère 1", "style": "oak"}],
        })
        await _persist(d)

    async def svc_rename_bar(call: ServiceCall) -> None:
        d = _get()
        bid = call.data.get("bar_id")
        name = str(call.data.get("name") or "").strip()
        if not name:
            raise HomeAssistantError("Nom de bar requis.")
        bar = next((b for b in d["bars"] if b.get("id") == bid), None)
        if not bar:
            raise HomeAssistantError(f"Bar introuvable : {bid}")
        bar["name"] = name
        await _persist(d)

    async def svc_remove_bar(call: ServiceCall) -> None:
        d = _get()
        bid = call.data.get("bar_id")
        if len(d["bars"]) <= 1:
            raise HomeAssistantError("Impossible de supprimer le dernier bar.")
        if any((s.get("bar_id") or "main") == bid for s in d["spirits"]):
            raise HomeAssistantError("Ce bar contient encore des bouteilles.")
        d["bars"] = [b for b in d["bars"] if b.get("id") != bid]
        await _persist(d)

    async def svc_add_shelf(call: ServiceCall) -> None:
        d = _get()
        bar = _find_bar(d, call.data.get("bar_id"))
        name = str(call.data.get("name") or "").strip() or f"Étagère {len(bar['shelves']) + 1}"
        style = str(call.data.get("style") or "oak").strip().lower()
        if style not in SHELF_STYLES:
            style = "oak"
        bar["shelves"].append({"id": _uid(), "name": name, "style": style})
        await _persist(d)

    async def svc_update_shelf(call: ServiceCall) -> None:
        d = _get()
        bar = _find_bar(d, call.data.get("bar_id"))
        shid = call.data.get("shelf_id")
        sh = next((s for s in bar["shelves"] if s.get("id") == shid), None)
        if not sh:
            raise HomeAssistantError(f"Étagère introuvable : {shid}")
        if "name" in call.data and str(call.data["name"]).strip():
            sh["name"] = str(call.data["name"]).strip()
        if "style" in call.data and call.data["style"] in SHELF_STYLES:
            sh["style"] = call.data["style"]
        sh.pop("capacity", None)
        await _persist(d)

    async def svc_remove_shelf(call: ServiceCall) -> None:
        d = _get()
        bar = _find_bar(d, call.data.get("bar_id"))
        shid = call.data.get("shelf_id")
        if len(bar["shelves"]) <= 1:
            raise HomeAssistantError("Impossible de supprimer la dernière étagère du bar.")
        attached = [sp for sp in d["spirits"] if sp.get("shelf_id") == shid]
        target_sh = call.data.get("target_shelf_id")
        if attached:
            if not target_sh or target_sh == shid:
                raise HomeAssistantError("Cette étagère contient encore des bouteilles.")
            for sp in attached:
                sp["shelf_id"] = target_sh
        bar["shelves"] = [s for s in bar["shelves"] if s.get("id") != shid]
        await _persist(d)

    async def svc_reorder_shelves(call: ServiceCall) -> None:
        d = _get()
        bar = _find_bar(d, call.data.get("bar_id"))
        bar["shelves"] = reorder_bar_shelves(
            bar.get("shelves", []),
            shelf_ids=call.data.get("shelf_ids"),
            shelf_id=call.data.get("shelf_id"),
            direction=call.data.get("direction"),
        )
        await _persist(d)

    async def svc_move_spirit(call: ServiceCall) -> None:
        d = _get()
        sid = call.data.get("spirit_id")
        target = next((s for s in d["spirits"] if s.get("id") == sid), None)
        if not target:
            raise HomeAssistantError(f"Spiritueux introuvable : {sid}")
        if call.data.get("bar_id"):
            bar = _find_bar(d, call.data["bar_id"])
            target["bar_id"] = bar["id"]
            if not call.data.get("shelf_id"):
                target["shelf_id"] = bar["shelves"][0]["id"]
        if call.data.get("shelf_id"):
            target["shelf_id"] = call.data["shelf_id"]
        if "position" in call.data:
            target["position"] = max(0, _clean_int(call.data["position"], 0))
        await _persist(d)

    async def svc_add_wishlist(call: ServiceCall) -> None:
        d = _get()
        add_wishlist_item(d, dict(call.data))
        await _persist(d)

    async def svc_remove_wishlist(call: ServiceCall) -> None:
        d = _get()
        if remove_wishlist_item(d, str(call.data.get("wishlist_id") or "")):
            await _persist(d)

    async def svc_wishlist_to_bar(call: ServiceCall) -> None:
        d = _get()
        wid = str(call.data.get("wishlist_id") or "")
        item = next((w for w in (d.get("wishlist") or []) if w.get("id") == wid), None)
        if not item:
            raise HomeAssistantError(f"Souhait introuvable : {wid}")
        price = max(0.0, _clean_float(call.data.get("price"), item.get("target_price", 0.0)))
        payload = {**item, "price": price, "estimated_value": price}
        add_spirits_batch_to_data(d, call.data.get("bar_id"), call.data.get("shelf_id"), [payload])
        remove_wishlist_item(d, wid)
        await _persist(d)

    async def svc_add_infinity(call: ServiceCall) -> None:
        d = _get()
        add_infinity_bottle(
            d,
            str(call.data.get("name") or "Mon Infinity Bottle"),
            str(call.data.get("category") or "whisky"),
            _clean_int(call.data.get("target_volume_ml"), 700),
            str(call.data.get("notes") or ""),
        )
        await _persist(d)

    async def svc_add_infinity_pour(call: ServiceCall) -> None:
        d = _get()
        bot = add_infinity_pour_to_data(
            d,
            str(call.data.get("infinity_id") or ""),
            spirit_id=str(call.data.get("spirit_id") or ""),
            spirit_name=str(call.data.get("spirit_name") or ""),
            volume_ml=_clean_int(call.data.get("volume_ml"), 50),
            abv=_clean_float(call.data.get("abv"), 0.0),
            finish_source=bool(call.data.get("finish_source", False)),
        )
        if not bot:
            raise HomeAssistantError("Infinity Bottle introuvable")
        await _persist(d)

    async def svc_remove_infinity(call: ServiceCall) -> None:
        d = _get()
        if remove_infinity_bottle(d, str(call.data.get("infinity_id") or "")):
            await _persist(d)

    async def svc_set_pantry(call: ServiceCall) -> None:
        d = _get()
        raw_items = call.data.get("items") or []
        valid_keys = {k for k, _ in PANTRY_ITEMS}
        d["pantry"] = [str(x) for x in raw_items if str(x) in valid_keys]
        await _persist(d)

    async def svc_add_favorite_cocktail(call: ServiceCall) -> None:
        d = _get()
        add_favorite_cocktail_to_data(d, dict(call.data))
        await _persist(d)

    async def svc_remove_favorite_cocktail(call: ServiceCall) -> None:
        d = _get()
        if remove_favorite_cocktail_from_data(d, str(call.data.get("cocktail_id") or "")):
            await _persist(d)

    async def svc_set_theme(call: ServiceCall) -> None:
        theme = str(call.data.get("theme") or "").strip().lower()
        if theme not in VALID_THEMES:
            raise HomeAssistantError(f"Thème invalide : {theme}")
        d = _get()
        d["theme"] = theme
        await _persist(d)

    async def svc_set_guest_options(call: ServiceCall) -> None:
        d = _get()
        changed = False
        if "guest_show_status" in call.data:
            d["guest_show_status"] = bool(call.data["guest_show_status"])
            changed = True
        if "guest_only_opened" in call.data:
            d["guest_only_opened"] = bool(call.data["guest_only_opened"])
            changed = True
        if changed:
            await _persist(d)

    services = {
        "add_spirit": svc_add_spirit,
        "add_spirits_batch": svc_add_spirits_batch,
        "apply_inventory": svc_apply_inventory,
        "update_spirit": svc_update_spirit,
        "set_bottle_status": svc_set_bottle_status,
        "log_tasting": svc_log_tasting,
        "update_tasting": svc_update_tasting,
        "delete_tasting": svc_delete_tasting,
        "remove_spirit": svc_remove_spirit,
        "delete_exit": svc_delete_exit,
        "add_bar": svc_add_bar,
        "rename_bar": svc_rename_bar,
        "remove_bar": svc_remove_bar,
        "add_shelf": svc_add_shelf,
        "update_shelf": svc_update_shelf,
        "remove_shelf": svc_remove_shelf,
        "reorder_shelves": svc_reorder_shelves,
        "move_spirit": svc_move_spirit,
        "add_wishlist": svc_add_wishlist,
        "remove_wishlist": svc_remove_wishlist,
        "wishlist_to_bar": svc_wishlist_to_bar,
        "add_infinity": svc_add_infinity,
        "add_infinity_pour": svc_add_infinity_pour,
        "remove_infinity": svc_remove_infinity,
        "set_pantry": svc_set_pantry,
        "add_favorite_cocktail": svc_add_favorite_cocktail,
        "remove_favorite_cocktail": svc_remove_favorite_cocktail,
        "set_theme": svc_set_theme,
        "set_guest_options": svc_set_guest_options,
    }
    for sname, handler in services.items():
        hass.services.async_register(DOMAIN, sname, handler)

    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Décharge proprement la plateforme Spiritueux."""
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        domain_data = hass.data.get(DOMAIN, {})
        for k in ("data", "gemini_key", "entry_id", "entry", "_reauth_started"):
            domain_data.pop(k, None)
        for sname in (
            "add_spirit", "add_spirits_batch", "apply_inventory", "update_spirit", "set_bottle_status", "log_tasting",
            "update_tasting", "delete_tasting", "remove_spirit", "delete_exit",
            "add_bar", "rename_bar", "remove_bar", "add_shelf", "update_shelf",
            "remove_shelf", "reorder_shelves", "move_spirit",
            "add_wishlist", "remove_wishlist", "wishlist_to_bar",
            "add_infinity", "add_infinity_pour", "remove_infinity", "set_pantry",
            "add_favorite_cocktail", "remove_favorite_cocktail", "set_theme", "set_guest_options",
        ):
            hass.services.async_remove(DOMAIN, sname)
    return unload_ok
