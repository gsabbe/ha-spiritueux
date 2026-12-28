"""Tests unitaires du backend Spiritueux (sans dépendance à une instance HA live)."""
from __future__ import annotations

import asyncio
import sys
import types
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import AsyncMock, patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def _install_ha_stubs() -> None:
    """Fournit des stubs minimaux de homeassistant pour exécuter les modules en isolation."""
    if "homeassistant" in sys.modules:
        return

    ha = types.ModuleType("homeassistant")
    sys.modules["homeassistant"] = ha

    for mod_name in (
        "homeassistant.core",
        "homeassistant.config_entries",
        "homeassistant.data_entry_flow",
        "homeassistant.exceptions",
        "homeassistant.components",
        "homeassistant.components.sensor",
        "homeassistant.components.websocket_api",
        "homeassistant.helpers",
        "homeassistant.helpers.aiohttp_client",
        "homeassistant.helpers.config_validation",
        "homeassistant.helpers.entity_platform",
        "homeassistant.helpers.entity_registry",
        "homeassistant.helpers.event",
        "homeassistant.helpers.selector",
        "homeassistant.helpers.typing",
    ):
        sys.modules[mod_name] = types.ModuleType(mod_name)

    sys.modules["homeassistant.core"].HomeAssistant = object
    sys.modules["homeassistant.core"].ServiceCall = object
    sys.modules["homeassistant.core"].callback = lambda fn: fn
    sys.modules["homeassistant.config_entries"].ConfigEntry = object
    sys.modules["homeassistant.config_entries"].ConfigFlowResult = dict

    class _BaseFlow:
        def __init_subclass__(cls, **kwargs):
            return super().__init_subclass__()

    sys.modules["homeassistant.config_entries"].ConfigFlow = _BaseFlow
    sys.modules["homeassistant.config_entries"].OptionsFlow = _BaseFlow
    sys.modules["homeassistant.data_entry_flow"].FlowResult = dict
    sys.modules["homeassistant.exceptions"].HomeAssistantError = RuntimeError
    sys.modules["homeassistant.components.sensor"].SensorEntity = object
    sys.modules["homeassistant.components.sensor"].SensorDeviceClass = types.SimpleNamespace(
        MONETARY="monetary"
    )
    sys.modules["homeassistant.components.sensor"].SensorStateClass = types.SimpleNamespace(
        MEASUREMENT="measurement"
    )
    sys.modules["homeassistant.components.websocket_api"].websocket_command = lambda _s: (lambda f: f)
    sys.modules["homeassistant.components.websocket_api"].async_response = lambda f: f
    sys.modules["homeassistant.helpers.aiohttp_client"].async_get_clientsession = lambda _h: None
    sys.modules["homeassistant.helpers.config_validation"].config_entry_only_config_schema = lambda d: d
    sys.modules["homeassistant.helpers.entity_platform"].AddEntitiesCallback = object
    sys.modules["homeassistant.helpers.event"].async_track_time_change = lambda *a, **kw: (lambda: None)

    class _TextSelector:
        def __init__(self, cfg=None):
            self.config = cfg

    class _TextSelectorConfig:
        def __init__(self, **kwargs):
            self.__dict__.update(kwargs)

    sys.modules["homeassistant.helpers.selector"].TextSelector = _TextSelector
    sys.modules["homeassistant.helpers.selector"].TextSelectorConfig = _TextSelectorConfig
    sys.modules["homeassistant.helpers.selector"].TextSelectorType = types.SimpleNamespace(
        PASSWORD="password"
    )
    sys.modules["homeassistant.helpers.typing"].ConfigType = dict

    if "voluptuous" not in sys.modules:
        vol = types.ModuleType("voluptuous")
        vol.Required = lambda x, **_kw: x
        vol.Optional = lambda x, **_kw: x
        vol.Any = lambda *a: a
        vol.Schema = lambda s, **_kw: s
        sys.modules["voluptuous"] = vol


_install_ha_stubs()

from custom_components.spiritueux import (
    _build_spirit_record,
    _bump_ai_usage,
    _normalize_data,
    _spirits_for_scope,
    add_favorite_cocktail_to_data,
    add_infinity_bottle,
    add_infinity_pour_to_data,
    add_spirits_batch_to_data,
    add_wishlist_item,
    apply_inventory_to_data,
    compute_infinity_stats,
    compute_palate_profile,
    merge_inventory_observations,
    remove_favorite_cocktail_from_data,
    remove_wishlist_item,
    reorder_bar_shelves,
    validate_import_payload,
)
from custom_components.spiritueux.config_flow import (
    PASSWORD_SELECTOR,
    SpiritueuxConfigFlow,
    SpiritueuxOptionsFlow,
)
from custom_components.spiritueux.const import (
    DEFAULT_DATA,
    ERR_INVALID_KEY,
    ERR_NOT_FOUND,
    ERR_UNAVAILABLE,
    VALID_SHAPES,
    VALID_THEMES,
    compute_conservation_status,
    remaining_bottle_value,
)
from custom_components.spiritueux.gemini import (
    _GEMINI_MODELS,
    _clean_shelf_bottle,
    _clean_spirit_dict,
    _extract_json,
    _gemini_call,
    _gen_cfg,
    _lookup_barcode_web,
    _pick_models,
    _spirit_schema_prompt,
    _vision_multi_models,
    lookup_barcode_spirit,
    validate_gemini_api_key,
)
from custom_components.spiritueux.sensor import (
    SpiritueuxBottlesSensor,
    SpiritueuxToFinishSensor,
    compute_stats,
)


class TestConservation(unittest.TestCase):
    def test_sealed_and_best_before(self) -> None:
        ref = date(2026, 12, 13)
        res = compute_conservation_status({"category": "whisky", "status": "sealed"}, today=ref)
        self.assertEqual(res["state"], "sealed")

        soon = compute_conservation_status(
            {"category": "liqueur", "status": "sealed", "best_before": "2027-01-15"}, today=ref
        )
        self.assertEqual(soon["state"], "soon")

        past = compute_conservation_status(
            {"category": "liqueur", "status": "sealed", "best_before": "2026-11-01"}, today=ref
        )
        self.assertEqual(past["state"], "urgent")

    def test_opened_whisky_fill_levels(self) -> None:
        ref = date(2026, 12, 13)
        ok = compute_conservation_status(
            {"category": "whisky", "status": "opened", "fill_level": 75, "opened_date": "2026-06-13"},
            today=ref,
        )
        self.assertEqual(ok["state"], "ok")

        low_25 = compute_conservation_status(
            {"category": "whisky", "status": "opened", "fill_level": 25, "opened_date": "2026-10-13"},
            today=ref,
        )
        self.assertEqual(low_25["state"], "soon")

        heel_urgent = compute_conservation_status(
            {"category": "whisky", "status": "opened", "fill_level": 10, "opened_date": "2026-08-13"},
            today=ref,
        )
        self.assertEqual(heel_urgent["state"], "urgent")

    def test_vermouth_fast_oxidation(self) -> None:
        ref = date(2026, 12, 13)
        vm_old = compute_conservation_status(
            {"category": "vermouth", "status": "opened", "fill_level": 75, "opened_date": "2026-09-01"},
            today=ref,
        )
        self.assertEqual(vm_old["state"], "urgent")


class TestGeminiHelpers(unittest.TestCase):
    def test_gen_cfg_strips_temp_on_gemini_36(self) -> None:
        cfg_36 = _gen_cfg("gemini-3.6-flash", {"temperature": 0.3, "maxOutputTokens": 2048})
        self.assertNotIn("temperature", cfg_36)
        self.assertEqual(cfg_36["thinkingConfig"]["thinkingLevel"], "minimal")

        cfg_38 = _gen_cfg("gemini-3.8-flash", {"temperature": 0.3, "maxOutputTokens": 2048})
        self.assertNotIn("temperature", cfg_38)
        self.assertEqual(cfg_38["thinkingConfig"]["thinkingLevel"], "minimal")

        cfg_25 = _gen_cfg("gemini-2.5-flash", {"temperature": 0.3, "maxOutputTokens": 2048})
        self.assertEqual(cfg_25["temperature"], 0.3)
        self.assertEqual(cfg_25["thinkingConfig"]["thinkingBudget"], 0)

    def test_extract_json_fenced(self) -> None:
        payload = {"candidates": [{"content": {"parts": [{"text": '```json\n{"name": "Ardbeg 10"}\n```'}]}}]}
        self.assertEqual(_extract_json(payload)["name"], "Ardbeg 10")

    def test_pick_models_priority(self) -> None:
        chosen = _pick_models(
            {"gemini-2.5-flash", "gemini-3.6-flash", "gemini-1.5-pro"},
            ["gemini-3.6-flash", "gemini-2.5-flash"],
            "gemini-2.5-flash",
        )
        self.assertEqual(chosen, ["gemini-3.6-flash", "gemini-2.5-flash"])

    def test_clean_spirit_dict(self) -> None:
        cleaned = _clean_spirit_dict({
            "name": "Diplomatico Reserva Exclusiva",
            "category": "rum",
            "abv": "40,0",
            "price": "42.5 €",
        })
        self.assertEqual(cleaned["category"], "rum")
        self.assertEqual(cleaned["abv"], 40.0)
        self.assertEqual(cleaned["price"], 42.5)
        self.assertEqual(cleaned["bottle_shape"], "rum")


class TestDataAndSensors(unittest.TestCase):
    def test_normalize_scope_and_stats(self) -> None:
        d = _normalize_data({
            "bars": [
                {"id": "main", "name": "Salon", "shelves": [{"id": "s1", "name": "Haut"}]},
                {"id": "b2", "name": "Bureau", "shelves": [{"id": "s2", "name": "Bas"}]},
            ],
            "spirits": [
                _build_spirit_record(
                    {"name": "Lagavulin 16", "category": "whisky", "price": 75, "estimated_value": 85, "status": "opened", "fill_level": 10, "opened_date": "2020-01-01"},
                    "main",
                    "s1",
                    0,
                ),
                _build_spirit_record(
                    {"name": "Monkey 47", "category": "gin", "price": 45, "status": "sealed"},
                    "b2",
                    "s2",
                    0,
                ),
            ],
        })
        self.assertEqual(len(_spirits_for_scope(d, "*")), 2)
        self.assertEqual(len(_spirits_for_scope(d, "main")), 1)
        self.assertEqual(len(_spirits_for_scope(d, "b2")), 1)

        st_all = compute_stats(d)
        self.assertEqual(st_all["total"], 2)
        self.assertEqual(st_all["opened"], 1)
        self.assertEqual(st_all["sealed"], 1)
        self.assertEqual(st_all["urgent"], 1)
        self.assertEqual(st_all["value"], 53.5)
        self.assertEqual(st_all["full_value"], 130.0)

        st_b2 = compute_stats(d, "b2")
        self.assertEqual(st_b2["total"], 1)
        self.assertEqual(st_b2["value"], 45.0)
        self.assertEqual(st_b2["full_value"], 45.0)

        _bump_ai_usage(d, {"prompt": 100, "output": 50})
        self.assertEqual(d["ai_usage"]["calls"], 1)
        self.assertEqual(d["ai_usage"]["prompt"], 100)

    def test_reorder_bar_shelves(self) -> None:
        shelves = [
            {"id": "sh_main", "name": "Principale"},
            {"id": "sh_top", "name": "Supérieure"},
            {"id": "sh_bot", "name": "Inférieure"},
        ]
        # Move Supérieure up -> Supérieure, Principale, Inférieure
        up = reorder_bar_shelves(shelves, shelf_id="sh_top", direction="up")
        self.assertEqual([s["id"] for s in up], ["sh_top", "sh_main", "sh_bot"])
        # Up at index 0 is a no-op
        self.assertEqual([s["id"] for s in reorder_bar_shelves(up, shelf_id="sh_top", direction="up")], ["sh_top", "sh_main", "sh_bot"])
        # Move Principale down -> Supérieure, Inférieure, Principale
        down = reorder_bar_shelves(up, shelf_id="sh_main", direction="down")
        self.assertEqual([s["id"] for s in down], ["sh_top", "sh_bot", "sh_main"])
        # Down at last index is a no-op
        self.assertEqual([s["id"] for s in reorder_bar_shelves(down, shelf_id="sh_main", direction="down")], ["sh_top", "sh_bot", "sh_main"])
        # Explicit shelf_ids list preserves any unlisted shelves
        explicit = reorder_bar_shelves(shelves, shelf_ids=["sh_bot", "sh_top"])
        self.assertEqual([s["id"] for s in explicit], ["sh_bot", "sh_top", "sh_main"])

    def test_remaining_bottle_value(self) -> None:
        self.assertEqual(remaining_bottle_value({"price": 45, "status": "opened", "fill_level": 50}), 22.5)
        self.assertEqual(remaining_bottle_value({"price": 45, "status": "opened", "fill_level": 55}), 24.75)
        self.assertEqual(remaining_bottle_value({"price": 45, "status": "sealed", "fill_level": 50}), 45.0)
        self.assertEqual(remaining_bottle_value({"price": 45, "status": "opened", "fill_level": 0}), 0.0)

    def test_clean_shelf_bottle(self) -> None:
        opened = _clean_shelf_bottle({
            "name": "Cardhu 12",
            "category": "whisky",
            "status": "opened",
            "fill_level": 62,
            "confidence": "HIGH",
            "position_hint": "centre, 1er rang",
            "warning": "",
            "is_empty_box": False,
        })
        self.assertEqual(opened["fill_level"], 50)
        self.assertEqual(opened["confidence"], "high")
        self.assertEqual(_clean_shelf_bottle({"name": "A", "status": "opened", "fill_level": 88})["fill_level"], 100)
        self.assertEqual(_clean_shelf_bottle({"name": "B", "status": "opened", "fill_level": 12})["fill_level"], 10)

        sealed = _clean_shelf_bottle({
            "name": "Boîte Bowmore 12",
            "status": "sealed",
            "fill_level": 40,
            "confidence": "weird",
            "warning": "Boîte vide probable",
            "is_empty_box": True,
        })
        self.assertEqual(sealed["fill_level"], 100)
        self.assertEqual(sealed["confidence"], "medium")
        self.assertTrue(sealed["is_empty_box"])
        self.assertEqual(sealed["warning"], "Boîte vide probable")

    def test_vision_multi_models_prefers_full_flash(self) -> None:
        prev = list(_GEMINI_MODELS["vision"])
        try:
            _GEMINI_MODELS["vision"] = [
                "gemini-3.5-flash-lite",
                "gemini-2.5-flash-lite",
                "gemini-2.5-flash",
                "gemini-3.6-flash",
            ]
            self.assertEqual(
                _vision_multi_models(),
                [
                    "gemini-2.5-flash",
                    "gemini-3.6-flash",
                    "gemini-2.5-flash-lite",
                    "gemini-3.5-flash-lite",
                ],
            )
        finally:
            _GEMINI_MODELS["vision"] = prev

    def test_add_spirits_batch_to_data(self) -> None:
        d = _normalize_data({
            "bars": [{"id": "main", "name": "Bar", "shelves": [{"id": "sh1", "name": "Haute", "capacity": 2}]}],
            "spirits": [],
        })
        self.assertNotIn("capacity", d["bars"][0]["shelves"][0])
        added = add_spirits_batch_to_data(
            d,
            "main",
            "sh1",
            [
                {"name": "Bot 1", "category": "whisky", "price": 40},
                {"name": "", "category": "whisky"},
                {"name": "Bot 2", "category": "rum", "status": "opened", "fill_level": 50},
                {"name": "Bot 3", "category": "gin", "price": 35},
            ],
        )
        self.assertEqual(added, 3)
        self.assertEqual(len(d["spirits"]), 3)
        self.assertEqual([s["position"] for s in d["spirits"]], [0, 1, 2])
        self.assertNotIn("capacity", d["bars"][0]["shelves"][0])

    def test_merge_inventory_observations(self) -> None:
        d = {
            "bars": [{"id": "main", "name": "Bar", "shelves": [{"id": "sh1", "name": "Haut"}]}],
            "spirits": [
                {"id": "sp1", "bar_id": "main", "shelf_id": "sh1", "name": "Bowmore 12", "status": "opened", "fill_level": 75},
                {"id": "sp2", "bar_id": "main", "shelf_id": "sh1", "name": "Lagavulin 16", "status": "sealed", "fill_level": 100},
                {"id": "sp3", "bar_id": "main", "shelf_id": "sh1", "name": "Bunnahabhain 12", "status": "sealed", "fill_level": 100},
                {"id": "sp4", "bar_id": "main", "shelf_id": "sh1", "name": "Cardhu 12", "status": "opened", "fill_level": 25},
            ],
        }
        photo_results = [
            {
                "matched": [
                    {"spirit_id": "sp1", "visible_status": "opened", "visible_fill_level": 50, "liquid_visible": True, "confidence": "low", "note": "Flou"},
                    {"spirit_id": "sp3", "visible_status": "unknown", "visible_fill_level": 0, "liquid_visible": False, "confidence": "high", "note": "Tube opaque"},
                ],
                "new_bottles": [{"name": "Ardbeg 10", "category": "whisky", "price": 55, "status": "sealed", "fill_level": 100}],
            },
            {
                "matched": [
                    {"spirit_id": "sp1", "visible_status": "opened", "visible_fill_level": 25, "liquid_visible": True, "confidence": "high", "note": "Net"},
                    {"spirit_id": "sp2", "visible_status": "opened", "visible_fill_level": 75, "liquid_visible": True, "confidence": "high", "note": "Entamée"},
                ],
                "new_bottles": [
                    {"name": "ardbeg 10", "category": "whisky"},
                    {"name": "Boîte vide", "is_empty_box": True},
                    {"name": "Bowmore 12", "category": "whisky"},
                ],
            },
        ]
        diff = merge_inventory_observations(d, "main", photo_results)
        self.assertEqual(diff["matched_count"], 3)
        self.assertEqual(diff["unchanged_count"], 1)  # sp3 opaque counted unchanged
        self.assertEqual(len(diff["changes"]), 2)
        self.assertEqual(diff["changes"][0]["spirit_id"], "sp1")
        self.assertEqual(diff["changes"][0]["new_fill"], 25)  # high confidence wins over low
        self.assertTrue(diff["changes"][0]["suggested_checked"])
        self.assertEqual(diff["changes"][1]["spirit_id"], "sp2")
        self.assertEqual(diff["changes"][1]["new_status"], "opened")
        self.assertEqual(len(diff["new_bottles"]), 1)
        self.assertEqual(diff["new_bottles"][0]["name"], "Ardbeg 10")
        self.assertEqual(len(diff["missing"]), 1)
        self.assertEqual(diff["missing"][0]["spirit_id"], "sp4")

    def test_apply_inventory_to_data(self) -> None:
        d = {
            "bars": [{"id": "main", "name": "Bar", "shelves": [{"id": "sh1", "name": "Haut"}]}],
            "spirits": [
                {"id": "sp1", "bar_id": "main", "shelf_id": "sh1", "name": "Bowmore 12", "status": "sealed", "fill_level": 100, "opened_date": "", "price": 45},
                {"id": "sp2", "bar_id": "main", "shelf_id": "sh1", "name": "Cardhu 12", "status": "opened", "fill_level": 10, "opened_date": "2026-01-01", "price": 38},
            ],
            "exit_log": [],
        }
        res = apply_inventory_to_data(
            d,
            "main",
            "sh1",
            updates=[{"spirit_id": "sp1", "status": "opened", "fill_level": 50}],
            new_bottles=[{"name": "Ardbeg 10", "category": "whisky", "price": 55}],
            finished_ids=["sp2"],
            today=date.today().strftime("%Y-%m-%d"),
        )
        self.assertEqual(res, {"updated": 1, "added": 1, "finished": 1})
        self.assertEqual(len(d["spirits"]), 2)
        sp1 = next(s for s in d["spirits"] if s["id"] == "sp1")
        self.assertEqual(sp1["status"], "opened")
        self.assertEqual(sp1["fill_level"], 50)
        self.assertEqual(d["exit_log"][0]["reason"], "finished")
        self.assertEqual(d["exit_log"][0]["spirit_id"], "sp2")
        st = compute_stats(d)
        self.assertEqual(st["last_inventory_date"], date.today().strftime("%Y-%m-%d"))
        self.assertEqual(st["days_since_inventory"], 0)

    def test_ib_and_ean_fields(self) -> None:
        cleaned = _clean_spirit_dict({
            "name": "Tomintoul 2014",
            "category": "whisky",
            "bottler": "Infrequent Flyers",
            "cask_number": "2364",
            "bottling_year": "2024",
            "outturn": "250 bouteilles",
            "cask_strength": True,
            "natural_color": True,
            "ean": "5060000000001",
        })
        self.assertEqual(cleaned["bottler"], "Infrequent Flyers")
        self.assertEqual(cleaned["cask_number"], "2364")
        self.assertTrue(cleaned["cask_strength"])
        rec = _build_spirit_record(cleaned, "main", "sh1", 0)
        self.assertEqual(rec["bottling_year"], "2024")
        self.assertEqual(rec["ean"], "5060000000001")
        self.assertTrue(rec["natural_color"])

    def test_infinity_bottle_stats_and_pour(self) -> None:
        d = {
            "bars": [{"id": "main", "name": "Bar", "shelves": [{"id": "sh1", "name": "Haut"}]}],
            "spirits": [{"id": "sp1", "name": "Lagavulin 16", "abv": 43.0}],
            "infinity_bottles": [],
            "exit_log": [],
        }
        bot = add_infinity_bottle(d, "Mon Blend Islay", "whisky", 700)
        add_infinity_pour_to_data(d, bot["id"], spirit_name="Bowmore 12", volume_ml=100, abv=40.0)
        add_infinity_pour_to_data(d, bot["id"], spirit_id="sp1", volume_ml=100, abv=50.0, finish_source=True, today="2026-12-13")
        st = compute_infinity_stats(bot)
        self.assertEqual(st["total_ml"], 200)
        self.assertEqual(st["avg_abv"], 45.0)
        self.assertEqual(len(st["composition"]), 2)
        self.assertEqual(len(d["spirits"]), 0)
        self.assertEqual(d["exit_log"][0]["reason"], "finished")

    def test_palate_profile_from_top_ratings(self) -> None:
        spirits = [
            {"id": "s1", "name": "Lagavulin 16", "category": "whisky", "country": "Écosse", "region": "Islay", "abv": 43.0, "price": 75.0, "aroma_profile": "Tourbé:60|Marin:40"},
            {"id": "s2", "name": "Monkey 47", "category": "gin", "country": "Allemagne", "abv": 47.0, "price": 45.0, "aroma_profile": "Floral:100"},
        ]
        tastings = [
            {"id": "t1", "spirit_id": "s1", "my_rating": 5},
            {"id": "t2", "spirit_id": "s2", "my_rating": 2},
        ]
        prof = compute_palate_profile(spirits, tastings)
        self.assertEqual(prof["rated_count"], 1)
        self.assertEqual(prof["top_aromas"][0][0], "Tourbé")
        self.assertIn("Tourbé", prof["palate_summary"])

    def test_wishlist_crud(self) -> None:
        d: dict = {}
        w = add_wishlist_item(d, {"name": "Springbank 15", "target_price": 95})
        self.assertEqual(len(d["wishlist"]), 1)
        self.assertEqual(w["target_price"], 95.0)
        self.assertTrue(remove_wishlist_item(d, w["id"]))
        self.assertEqual(len(d["wishlist"]), 0)

    def test_favorite_cocktails_crud(self) -> None:
        d: dict = {}
        fav = add_favorite_cocktail_to_data(
            d,
            {
                "name": "Whisky Sour",
                "bar_ingredients": "5cl Bourbon",
                "missing_ingredients": ["Jus de citron", "Blanc d'oeuf"],
                "recipe": "Shaker et servir.",
            },
        )
        self.assertEqual(len(d["favorite_cocktails"]), 1)
        self.assertEqual(fav["missing_ingredients"], ["Jus de citron", "Blanc d'oeuf"])
        # Deduplicates by lowercase name
        add_favorite_cocktail_to_data(
            d,
            {"name": "whisky sour", "bar_ingredients": "6cl Bourbon", "missing_ingredients": [], "recipe": "Maj"},
        )
        self.assertEqual(len(d["favorite_cocktails"]), 1)
        self.assertEqual(d["favorite_cocktails"][0]["missing_ingredients"], [])
        self.assertTrue(remove_favorite_cocktail_from_data(d, fav["id"]))
        self.assertEqual(len(d["favorite_cocktails"]), 0)

    def test_to_finish_counts_urgent_and_soon(self) -> None:
        d = _normalize_data({
            "bars": [{"id": "main", "name": "Salon", "shelves": [{"id": "s1", "name": "Haut"}]}],
            "spirits": [
                _build_spirit_record(
                    {"name": "Lagavulin 16", "category": "whisky", "status": "opened", "fill_level": 10, "opened_date": "2020-01-01"},
                    "main",
                    "s1",
                    0,
                ),
                _build_spirit_record(
                    {"name": "Gouden Carolus", "category": "whisky", "status": "opened", "fill_level": 25, "opened_date": date.today().isoformat()},
                    "main",
                    "s1",
                    1,
                ),
            ],
        })
        st = compute_stats(d)
        self.assertEqual(st["urgent"], 1)
        self.assertEqual(st["soon"], 1)
        self.assertEqual(st["to_finish"], 2)
        self.assertEqual(len(st["to_finish_names"]), 2)

        fake_hass = types.SimpleNamespace(data={"spiritueux": {"data": d}})
        sensor = SpiritueuxToFinishSensor(fake_hass)
        self.assertEqual(sensor.native_value, 2)
        attrs = sensor.extra_state_attributes
        self.assertEqual(attrs["urgent"], 1)
        self.assertEqual(attrs["soon"], 1)
        self.assertEqual(len(attrs["bottles"]), 2)

    def test_barcode_lookup_anti_hallucination_and_verified_sources(self) -> None:
        fake_hass = object()

        async def _run_cases() -> None:
            # 1. Ungrounded _lookup_barcode_web response (empty groundingChunks) must be rejected
            with patch(
                "custom_components.spiritueux.gemini._gemini_call",
                new=AsyncMock(return_value=({
                    "candidates": [{
                        "content": {"parts": [{"text": '{"found": true, "product_name": "Lagavulin 16", "brand": "Lagavulin", "details": ""}'}]},
                        "groundingMetadata": {"groundingChunks": []},
                    }],
                    "usageMetadata": {"promptTokenCount": 10, "candidatesTokenCount": 5},
                }, None)),
            ):
                hit, _usage = await _lookup_barcode_web(fake_hass, "k", "5410000000000")
                self.assertIsNone(hit)

            # 2. When OFF, UPCitemdb and Web Search find nothing -> returns ERR_NOT_FOUND (no Gemini enrich hallucination)
            with (
                patch("custom_components.spiritueux.gemini.async_get_clientsession", return_value=object()),
                patch("custom_components.spiritueux.gemini._lookup_openfoodfacts", new=AsyncMock(return_value=None)),
                patch("custom_components.spiritueux.gemini._lookup_upcitemdb", new=AsyncMock(return_value=None)),
                patch("custom_components.spiritueux.gemini._lookup_barcode_web", new=AsyncMock(return_value=(None, {"prompt": 12, "output": 4}))),
                patch("custom_components.spiritueux.gemini._gemini_call", new=AsyncMock()) as enrich_mock,
            ):
                sp, usage, err = await lookup_barcode_spirit(fake_hass, "k", "5410000000000")
                self.assertIsNone(sp)
                self.assertEqual(err, ERR_NOT_FOUND)
                self.assertEqual(usage["prompt"], 12)
                enrich_mock.assert_not_awaited()

            # 3. Verified UPCitemdb hit enriches and carries _barcode_source / _barcode_match
            with (
                patch("custom_components.spiritueux.gemini.async_get_clientsession", return_value=object()),
                patch("custom_components.spiritueux.gemini._lookup_openfoodfacts", new=AsyncMock(return_value=None)),
                patch("custom_components.spiritueux.gemini._lookup_upcitemdb", new=AsyncMock(return_value={
                    "title": "Lagavulin 16 Year Old Whisky 70cl",
                    "brand": "Lagavulin",
                    "category": "Alcoholic Beverages",
                    "description": "Single Malt Islay",
                })),
                patch("custom_components.spiritueux.gemini._gemini_call", new=AsyncMock(return_value=({
                    "candidates": [{"content": {"parts": [{"text": '{"name": "Lagavulin 16 ans", "category": "whisky", "abv": 43}'}]}}],
                    "usageMetadata": {"promptTokenCount": 40, "candidatesTokenCount": 20},
                }, None))),
            ):
                sp, usage, err = await lookup_barcode_spirit(fake_hass, "k", "5000281005409")
                self.assertIsNone(err)
                self.assertEqual(sp["name"], "Lagavulin 16 ans")
                self.assertEqual(sp["ean"], "5000281005409")
                self.assertEqual(sp["_barcode_source"], "UPCitemdb")
                self.assertIn("Lagavulin 16", sp["_barcode_match"])
                self.assertEqual(usage["prompt"], 40)

        asyncio.run(_run_cases())

    def test_i18n_english_conservation_sensors_and_prompts(self) -> None:
        ref = date(2026, 6, 1)
        sealed = compute_conservation_status({"status": "sealed", "category": "whisky"}, ref, lang="en")
        self.assertEqual(sealed["state"], "sealed")
        self.assertIn("Sealed", sealed["reason"])

        ok = compute_conservation_status(
            {"status": "opened", "category": "whisky", "fill_level": 80, "opened_date": "2026-04-01", "open_shelf_months": 24},
            ref,
            lang="en",
        )
        self.assertEqual(ok["state"], "ok")
        self.assertIn("good condition", ok["reason"])

        soon = compute_conservation_status(
            {"status": "opened", "category": "whisky", "fill_level": 25, "opened_date": "2026-04-01", "open_shelf_months": 24},
            ref,
            lang="en",
        )
        self.assertEqual(soon["state"], "soon")
        self.assertIn("Low fill", soon["reason"])

        urgent = compute_conservation_status(
            {"status": "opened", "category": "vermouth", "fill_level": 15, "opened_date": "2026-03-01", "open_shelf_months": 3},
            ref,
            lang="en",
        )
        self.assertEqual(urgent["state"], "urgent")
        self.assertIn("oxidation", urgent["reason"])

        hass_en = types.SimpleNamespace(
            config=types.SimpleNamespace(language="en"),
            data={"spiritueux": {"data": _normalize_data({"spirits": [{"id": "s1", "name": "Test"}]})}},
        )
        hass_fr = types.SimpleNamespace(
            config=types.SimpleNamespace(language="fr"),
            data={"spiritueux": {"data": _normalize_data({"spirits": [{"id": "s1", "name": "Test"}]})}},
        )
        s_en = SpiritueuxBottlesSensor(hass_en)
        s_fr = SpiritueuxBottlesSensor(hass_fr)
        self.assertEqual(s_en._attr_name, "Spiritueux Bottles")
        self.assertEqual(s_en._attr_native_unit_of_measurement, "bottles")
        self.assertEqual(s_en._attr_state_class, "measurement")
        self.assertEqual(s_fr._attr_name, "Spiritueux Bouteilles")
        self.assertEqual(s_fr._attr_native_unit_of_measurement, "bouteilles")

        self.assertIn("Return ONLY valid JSON", _spirit_schema_prompt("en"))
        self.assertIn("Retourne UNIQUEMENT du JSON valide", _spirit_schema_prompt("fr"))

    def test_marketplace_key_header_validation_and_reauth_selectors(self) -> None:
        class _Resp:
            def __init__(self, status: int, body_json=None, body_text: str = ""):
                self.status = status
                self._json = body_json or {}
                self._text = body_text

            async def __aenter__(self):
                return self

            async def __aexit__(self, *args):
                return False

            async def json(self, content_type=None):
                return self._json

            async def text(self):
                return self._text

        class _Sess:
            def __init__(self, responses):
                self.responses = list(responses)
                self.calls = []

            def get(self, url, **kwargs):
                self.calls.append(("GET", url, kwargs))
                item = self.responses.pop(0)
                if isinstance(item, BaseException):
                    raise item
                return item

            def post(self, url, **kwargs):
                self.calls.append(("POST", url, kwargs))
                item = self.responses.pop(0)
                if isinstance(item, BaseException):
                    raise item
                return item

        async def _run() -> None:
            s_ok = _Sess([_Resp(200, {"models": []})])
            with patch("custom_components.spiritueux.gemini.async_get_clientsession", return_value=s_ok):
                self.assertIsNone(await validate_gemini_api_key(object(), "AIzaTestValidKey123456"))
                _, _url, kw = s_ok.calls[0]
                self.assertEqual(kw["headers"]["x-goog-api-key"], "AIzaTestValidKey123456")
                self.assertNotIn("key", kw.get("params", {}))

            s_403 = _Sess([_Resp(403, body_text="API_KEY_INVALID")])
            with patch("custom_components.spiritueux.gemini.async_get_clientsession", return_value=s_403):
                self.assertEqual(await validate_gemini_api_key(object(), "bad"), "invalid_auth")

            s_to = _Sess([TimeoutError()])
            with patch("custom_components.spiritueux.gemini.async_get_clientsession", return_value=s_to):
                self.assertEqual(await validate_gemini_api_key(object(), "k"), "cannot_connect")

            # _gemini_call uses x-goog-api-key header & distinguishes non-auth HTTP 400 vs API_KEY_INVALID
            s_call = _Sess([_Resp(400, body_text="Invalid schema"), _Resp(400, body_text="API_KEY_INVALID")])
            with patch("custom_components.spiritueux.gemini.async_get_clientsession", return_value=s_call):
                data1, err1 = await _gemini_call(object(), "AIzaSecretKey", ["gemini-2.5-flash"], {}, {}, 5, "test")
                self.assertIsNone(data1)
                self.assertEqual(err1, ERR_UNAVAILABLE)
                self.assertEqual(s_call.calls[0][2]["headers"]["x-goog-api-key"], "AIzaSecretKey")
                self.assertNotIn("params", s_call.calls[0][2])

                data2, err2 = await _gemini_call(object(), "AIzaSecretKey", ["gemini-2.5-flash"], {}, {}, 5, "test")
                self.assertIsNone(data2)
                self.assertEqual(err2, ERR_INVALID_KEY)

            # ConfigFlow, ReauthFlow & OptionsFlow mask API key via PASSWORD_SELECTOR
            seen_forms = []
            cf = SpiritueuxConfigFlow()
            cf.hass = types.SimpleNamespace(config=types.SimpleNamespace(language="en"))
            cf.async_set_unique_id = AsyncMock()
            cf._abort_if_unique_id_configured = lambda: None
            cf.async_show_form = lambda **kw: seen_forms.append(kw) or kw
            await cf.async_step_user(None)
            self.assertIs(seen_forms[-1]["data_schema"]["gemini_api_key"], PASSWORD_SELECTOR)

            cf._get_reauth_entry = lambda: types.SimpleNamespace(title="My Bar", data={"bar_name": "My Bar"}, options={})
            await cf.async_step_reauth({})
            self.assertEqual(seen_forms[-1]["step_id"], "reauth_confirm")
            self.assertIs(seen_forms[-1]["data_schema"]["gemini_api_key"], PASSWORD_SELECTOR)

            of = SpiritueuxConfigFlow.async_get_options_flow(types.SimpleNamespace())
            self.assertIsInstance(of, SpiritueuxOptionsFlow)
            of.config_entry = types.SimpleNamespace(data={"gemini_api_key": ""}, options={})
            of.async_show_form = lambda **kw: seen_forms.append(kw) or kw
            await of.async_step_init(None)
            self.assertIs(seen_forms[-1]["data_schema"]["gemini_api_key"], PASSWORD_SELECTOR)

        asyncio.run(_run())

    def test_v110_shapes_and_theme_normalization(self) -> None:
        self.assertEqual(
            VALID_SHAPES,
            {
                "whisky", "rum", "gin", "tall", "decanter", "tequila", "liqueur", "wine",
                "square", "flask", "bulbous", "apothecary", "slim", "potstill",
            },
        )
        self.assertEqual(VALID_THEMES, ("speyside", "midnight", "emerald", "graphite", "cream"))
        self.assertEqual(_normalize_data({})["theme"], "speyside")
        self.assertEqual(_normalize_data({"theme": "invalid"})["theme"], "speyside")
        self.assertEqual(_normalize_data({"theme": "emerald"})["theme"], "emerald")
        self.assertIs(DEFAULT_DATA()["guest_show_status"], True)
        self.assertIs(DEFAULT_DATA()["guest_only_opened"], False)
        self.assertIs(_normalize_data({})["guest_show_status"], True)
        self.assertIs(_normalize_data({})["guest_only_opened"], False)
        self.assertIs(_normalize_data({"guest_show_status": False, "guest_only_opened": True})["guest_show_status"], False)
        self.assertIs(_normalize_data({"guest_show_status": False, "guest_only_opened": True})["guest_only_opened"], True)
        rec = _build_spirit_record({"name": "Nikka FTB", "bottle_shape": "square"}, "main", "sh1", 0)
        self.assertEqual(rec["bottle_shape"], "square")

    def test_v111_validate_import_payload(self) -> None:
        for bad in (None, [], {}, {"bars": [], "spirits": []}, {"bars": [{"id": "m", "name": "B"}], "spirits": "nope"}):
            with self.assertRaises((TypeError, ValueError)):
                validate_import_payload(bad)

        raw = {
            "_backup_version": "1.11.0",
            "_exported_at": "2026-12-28T08:00:00Z",
            "bars": [{"id": "b1", "name": "Salon", "shelves": [{"id": "sh1", "name": "Haut", "style": "oak"}]}],
            "spirits": [
                {
                    "id": "sp1",
                    "bar_id": "b1",
                    "shelf_id": "sh1",
                    "name": "Lagavulin 16",
                    "category": "whisky",
                    "bottle_shape": "invalid_shape",
                    "status": "opened",
                    "fill_level": 150,
                    "price": -10,
                },
                {
                    "bar_id": "missing_bar",
                    "shelf_id": "missing_shelf",
                    "name": "Orphan Rum",
                    "category": "rum",
                    "status": "sealed",
                },
            ],
            "tasting_log": [{"id": "t1", "rating": 5}, "bad_row"],
            "pantry": ["lime", "  simple syrup  ", ""],
            "theme": "bad_theme",
            "guest_show_status": False,
            "guest_only_opened": True,
        }
        res = validate_import_payload(raw)
        self.assertNotIn("_backup_version", res)
        self.assertNotIn("_exported_at", res)
        self.assertEqual(res["theme"], "speyside")
        self.assertIs(res["guest_show_status"], False)
        self.assertIs(res["guest_only_opened"], True)
        self.assertEqual(len(res["spirits"]), 2)
        self.assertEqual(res["spirits"][0]["id"], "sp1")
        self.assertEqual(res["spirits"][0]["bottle_shape"], "whisky")
        self.assertEqual(res["spirits"][0]["fill_level"], 100)
        self.assertEqual(res["spirits"][0]["price"], 0.0)
        self.assertEqual(res["spirits"][1]["bar_id"], "b1")
        self.assertEqual(res["spirits"][1]["shelf_id"], "sh1")
        self.assertTrue(res["spirits"][1]["id"])
        self.assertEqual(res["tasting_log"], [{"id": "t1", "rating": 5}])
        self.assertEqual(res["pantry"], ["lime", "simple syrup"])


if __name__ == "__main__":
    unittest.main()
