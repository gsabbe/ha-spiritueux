"""Config flow pour Spiritueux."""
from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResult

from .const import DOMAIN

GEMINI_HELP = (
    "Optionnel mais recommandé pour la reconnaissance photo des bouteilles, les prix estimés, "
    "les conseils de dégustation et le Barman IA.\n"
    "Obtenez une clé gratuite sur https://aistudio.google.com/app/apikey"
)


def _clean_key(raw: str | None) -> str:
    """Nettoie une clé API saisie (espaces et guillemets superflus)."""
    key = (raw or "").strip()
    if len(key) >= 2 and key[0] in "\"'" and key[-1] in "\"'":
        key = key[1:-1].strip()
    return key


def _key_looks_invalid(key: str) -> bool:
    """Validation souple : vide autorisé, sinon >= 20 caractères sans espace."""
    if not key:
        return False
    if any(c.isspace() for c in key):
        return True
    return len(key) < 20


class SpiritueuxConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Configuration initiale de l'intégration Spiritueux."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Étape principale du config flow."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        errors: dict[str, str] = {}
        if user_input is not None:
            key = _clean_key(user_input.get("gemini_api_key"))
            if _key_looks_invalid(key):
                errors["gemini_api_key"] = "invalid_key"
            else:
                bar_name = (user_input.get("bar_name") or "").strip() or "Mon Bar"
                return self.async_create_entry(
                    title=bar_name,
                    data={"bar_name": bar_name, "gemini_api_key": key},
                )

        return self.async_show_form(
            step_id="user",
            errors=errors,
            data_schema=vol.Schema({
                vol.Required("bar_name", default="Mon Bar"): str,
                vol.Optional("gemini_api_key", default=""): str,
            }),
            description_placeholders={"gemini_help": GEMINI_HELP},
        )

    @staticmethod
    def async_get_options_flow(config_entry: config_entries.ConfigEntry):
        """Retourne le flux d'options (modification de la clé Gemini)."""
        return SpiritueuxOptionsFlow()


class SpiritueuxOptionsFlow(config_entries.OptionsFlow):
    """Modification des options Spiritueux sans redéfinir __init__ (HA 2025+)."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Étape unique des options."""
        errors: dict[str, str] = {}
        if user_input is not None:
            key = _clean_key(user_input.get("gemini_api_key"))
            if _key_looks_invalid(key):
                errors["gemini_api_key"] = "invalid_key"
            else:
                return self.async_create_entry(
                    title="",
                    data={"gemini_api_key": key},
                )

        current_key = self.config_entry.options.get(
            "gemini_api_key",
            self.config_entry.data.get("gemini_api_key", ""),
        )
        return self.async_show_form(
            step_id="init",
            errors=errors,
            data_schema=vol.Schema({
                vol.Optional("gemini_api_key", default=current_key): str,
            }),
            description_placeholders={"gemini_help": GEMINI_HELP},
        )
