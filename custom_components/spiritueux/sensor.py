"""Capteurs Home Assistant pour Spiritueux (globaux + par bar)."""
from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_track_time_change

from .const import (
    CATEGORIES,
    DOMAIN,
    EVENT_UPDATED,
    _parse_date,
    compute_conservation_status,
    remaining_bottle_value,
)

_GLOBAL_UIDS = {
    f"{DOMAIN}_bottles",
    f"{DOMAIN}_value",
    f"{DOMAIN}_opened",
    f"{DOMAIN}_to_finish",
}


def compute_stats(data: dict[str, Any], bar_id: str | None = None) -> dict[str, Any]:
    """Calcule les métriques agrégées pour l'ensemble du bar ou un bar précis."""
    spirits = data.get("spirits", [])
    if bar_id is not None:
        spirits = [s for s in spirits if (s.get("bar_id") or "main") == bar_id]

    opened = 0
    sealed = 0
    urgent = 0
    soon = 0
    total_value = 0.0
    full_value = 0.0
    urgent_names: list[str] = []
    soon_names: list[str] = []
    by_category: dict[str, int] = {}

    for s in spirits:
        cat = s.get("category") or "other"
        by_category[cat] = by_category.get(cat, 0) + 1
        est = float(s.get("estimated_value") or s.get("price") or 0.0)
        full_value += est
        total_value += remaining_bottle_value(s)
        if s.get("status") == "opened":
            opened += 1
        else:
            sealed += 1
        cons = compute_conservation_status(s)
        if cons["state"] == "urgent":
            urgent += 1
            urgent_names.append(s.get("name") or "Bouteille")
        elif cons["state"] == "soon":
            soon += 1
            soon_names.append(s.get("name") or "Bouteille")

    last_inv = str(data.get("last_inventory_date") or "").strip()
    inv_dt = _parse_date(last_inv)
    days_since_inv = max(0, (date.today() - inv_dt).days) if inv_dt is not None else None

    return {
        "total": len(spirits),
        "opened": opened,
        "sealed": sealed,
        "urgent": urgent,
        "soon": soon,
        "to_finish": urgent + soon,
        "value": round(total_value, 2),
        "full_value": round(full_value, 2),
        "urgent_names": urgent_names[:20],
        "soon_names": soon_names[:20],
        "to_finish_names": (urgent_names + soon_names)[:20],
        "last_inventory_date": last_inv,
        "days_since_inventory": days_since_inv,
        "by_category": {
            CATEGORIES.get(k, {}).get("label", k): v
            for k, v in sorted(by_category.items(), key=lambda x: -x[1])
        },
    }


def _cleanup_stale_bar_sensors(
    hass: HomeAssistant, entry: ConfigEntry, data: dict[str, Any]
) -> None:
    """Retire du registre les capteurs des bars supprimés."""
    registry = er.async_get(hass)
    live_ids = {b.get("id") for b in (data.get("bars") or []) if b.get("id")}
    for entity in list(er.async_entries_for_config_entry(registry, entry.entry_id)):
        uid = entity.unique_id or ""
        if uid in _GLOBAL_UIDS or not uid.startswith(f"{DOMAIN}_"):
            continue
        core = uid[len(DOMAIN) + 1 :]
        for suffix in ("_bottles", "_value"):
            if core.endswith(suffix):
                bid = core[: -len(suffix)]
                if bid and bid not in live_ids:
                    registry.async_remove(entity.entity_id)
                break


def _is_fr_hass(hass: HomeAssistant) -> bool:
    lang = getattr(getattr(hass, "config", None), "language", None) or "fr"
    return str(lang).lower().startswith("fr")


class _BaseSpiritueuxSensor(SensorEntity):
    """Classe de base réactive à l'événement spiritueux_updated."""

    _attr_should_poll = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    def _get_data(self) -> dict[str, Any]:
        return self._hass.data.get(DOMAIN, {}).get("data", {})

    async def async_added_to_hass(self) -> None:
        @callback
        def _on_update(_event) -> None:
            self.async_write_ha_state()

        @callback
        def _on_midnight(_now) -> None:
            self.async_write_ha_state()

        self.async_on_remove(self._hass.bus.async_listen(EVENT_UPDATED, _on_update))
        self.async_on_remove(
            async_track_time_change(self._hass, _on_midnight, hour=0, minute=5, second=0)
        )


class SpiritueuxBottlesSensor(_BaseSpiritueuxSensor):
    """Nombre total de bouteilles de spiritueux."""

    _attr_unique_id = f"{DOMAIN}_bottles"
    _attr_icon = "mdi:bottle-tonic"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, hass: HomeAssistant) -> None:
        super().__init__(hass)
        fr = _is_fr_hass(hass)
        self._attr_name = "Spiritueux Bouteilles" if fr else "Spiritueux Bottles"
        self._attr_native_unit_of_measurement = "bouteilles" if fr else "bottles"

    @property
    def native_value(self) -> int:
        return compute_stats(self._get_data())["total"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        st = compute_stats(self._get_data())
        return {
            "opened": st["opened"],
            "sealed": st["sealed"],
            "urgent": st["urgent"],
            "soon": st["soon"],
            "to_finish": st["to_finish"],
            "by_category": st["by_category"],
            "last_inventory_date": st["last_inventory_date"],
            "days_since_inventory": st["days_since_inventory"],
        }


class SpiritueuxValueSensor(_BaseSpiritueuxSensor):
    """Valeur estimée totale de la collection (€)."""

    _attr_unique_id = f"{DOMAIN}_value"
    _attr_icon = "mdi:currency-eur"
    _attr_native_unit_of_measurement = "€"
    _attr_device_class = SensorDeviceClass.MONETARY

    def __init__(self, hass: HomeAssistant) -> None:
        super().__init__(hass)
        self._attr_name = "Spiritueux Valeur" if _is_fr_hass(hass) else "Spiritueux Value"

    @property
    def native_value(self) -> float:
        return compute_stats(self._get_data())["value"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"full_value": compute_stats(self._get_data())["full_value"]}


class SpiritueuxOpenedSensor(_BaseSpiritueuxSensor):
    """Nombre de bouteilles actuellement ouvertes."""

    _attr_unique_id = f"{DOMAIN}_opened"
    _attr_icon = "mdi:glass-cocktail"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, hass: HomeAssistant) -> None:
        super().__init__(hass)
        fr = _is_fr_hass(hass)
        self._attr_name = "Spiritueux Ouvertes" if fr else "Spiritueux Opened"
        self._attr_native_unit_of_measurement = "bouteilles" if fr else "bottles"

    @property
    def native_value(self) -> int:
        return compute_stats(self._get_data())["opened"]


class SpiritueuxToFinishSensor(_BaseSpiritueuxSensor):
    """Nombre de bouteilles à finir rapidement (alerte oxydation / niveau bas)."""

    _attr_unique_id = f"{DOMAIN}_to_finish"
    _attr_icon = "mdi:clock-alert-outline"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, hass: HomeAssistant) -> None:
        super().__init__(hass)
        fr = _is_fr_hass(hass)
        self._attr_name = "Spiritueux À finir" if fr else "Spiritueux To Finish"
        self._attr_native_unit_of_measurement = "bouteilles" if fr else "bottles"

    @property
    def native_value(self) -> int:
        return compute_stats(self._get_data())["to_finish"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        st = compute_stats(self._get_data())
        return {
            "urgent": st["urgent"],
            "soon": st["soon"],
            "bottles": st["to_finish_names"],
            "urgent_bottles": st["urgent_names"],
            "soon_bottles": st["soon_names"],
        }


class SpiritueuxBarBottlesSensor(_BaseSpiritueuxSensor):
    """Nombre de bouteilles dans un bar spécifique."""

    _attr_icon = "mdi:bottle-tonic-outline"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, hass: HomeAssistant, bar_id: str, bar_name: str) -> None:
        super().__init__(hass)
        fr = _is_fr_hass(hass)
        self._bar_id = bar_id
        self._attr_unique_id = f"{DOMAIN}_{bar_id}_bottles"
        self._attr_name = f"Spiritueux {bar_name} {'Bouteilles' if fr else 'Bottles'}"
        self._attr_native_unit_of_measurement = "bouteilles" if fr else "bottles"

    @property
    def native_value(self) -> int:
        return compute_stats(self._get_data(), self._bar_id)["total"]


class SpiritueuxBarValueSensor(_BaseSpiritueuxSensor):
    """Valeur estimée dans un bar spécifique (€)."""

    _attr_icon = "mdi:currency-eur"
    _attr_native_unit_of_measurement = "€"
    _attr_device_class = SensorDeviceClass.MONETARY

    def __init__(self, hass: HomeAssistant, bar_id: str, bar_name: str) -> None:
        super().__init__(hass)
        fr = _is_fr_hass(hass)
        self._bar_id = bar_id
        self._attr_unique_id = f"{DOMAIN}_{bar_id}_value"
        self._attr_name = f"Spiritueux {bar_name} {'Valeur' if fr else 'Value'}"

    @property
    def native_value(self) -> float:
        return compute_stats(self._get_data(), self._bar_id)["value"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"full_value": compute_stats(self._get_data(), self._bar_id)["full_value"]}


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Enregistre les capteurs globaux et dynamiques par bar."""
    data = hass.data.get(DOMAIN, {}).get("data", {})
    _cleanup_stale_bar_sensors(hass, entry, data)

    entities: list[SensorEntity] = [
        SpiritueuxBottlesSensor(hass),
        SpiritueuxValueSensor(hass),
        SpiritueuxOpenedSensor(hass),
        SpiritueuxToFinishSensor(hass),
    ]
    known_bars: set[str] = set()
    for bar in data.get("bars", []):
        bid = bar.get("id")
        if not bid:
            continue
        known_bars.add(bid)
        bname = bar.get("name") or "Bar"
        entities.append(SpiritueuxBarBottlesSensor(hass, bid, bname))
        entities.append(SpiritueuxBarValueSensor(hass, bid, bname))

    async_add_entities(entities)

    @callback
    def _on_data_update(_event) -> None:
        cur_data = hass.data.get(DOMAIN, {}).get("data", {})
        _cleanup_stale_bar_sensors(hass, entry, cur_data)
        new_entities: list[SensorEntity] = []
        for bar in cur_data.get("bars", []):
            bid = bar.get("id")
            if bid and bid not in known_bars:
                known_bars.add(bid)
                bname = bar.get("name") or "Bar"
                new_entities.append(SpiritueuxBarBottlesSensor(hass, bid, bname))
                new_entities.append(SpiritueuxBarValueSensor(hass, bid, bname))
        if new_entities:
            async_add_entities(new_entities)

    entry.async_on_unload(hass.bus.async_listen(EVENT_UPDATED, _on_data_update))
