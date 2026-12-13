"""Config flow pour Spiritueux."""
from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.config_entries import ConfigFlowResult
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .const import DOMAIN
from .gemini import validate_gemini_api_key

GEMINI_API_KEY_URL = "https://aistudio.google.com/app/apikey"

PASSWORD_SELECTOR = TextSelector(
    TextSelectorConfig(type=TextSelectorType.PASSWORD)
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


def _default_bar_name(flow: config_entries.ConfigFlow) -> str:
    lang = getattr(getattr(getattr(flow, "hass", None), "config", None), "language", None) or "en"
    return "Mon Bar" if str(lang).lower().startswith("fr") else "My Bar"


class SpiritueuxConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Configuration initiale de l'intégration Spiritueux."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Étape principale du config flow."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        default_bar = _default_bar_name(self)
        errors: dict[str, str] = {}
        if user_input is not None:
            key = _clean_key(user_input.get("gemini_api_key"))
            if _key_looks_invalid(key):
                errors["gemini_api_key"] = "invalid_key"
            elif key and (err := await validate_gemini_api_key(self.hass, key)):
                errors["gemini_api_key"] = err
            else:
                bar_name = (user_input.get("bar_name") or "").strip() or default_bar
                return self.async_create_entry(
                    title=bar_name,
                    data={"bar_name": bar_name, "gemini_api_key": key},
                )

        return self.async_show_form(
            step_id="user",
            errors=errors,
            data_schema=vol.Schema({
                vol.Required("bar_name", default=default_bar): str,
                vol.Optional("gemini_api_key", default=""): PASSWORD_SELECTOR,
            }),
            description_placeholders={"api_key_url": GEMINI_API_KEY_URL},
        )

    async def async_step_reauth(
        self, entry_data: Mapping[str, Any]
    ) -> ConfigFlowResult:
        """Déclenche la mise à jour de la clé Gemini lorsque celle-ci devient invalide."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Demande une nouvelle clé Gemini (masquée), la valide et recharge l'entrée."""
        errors: dict[str, str] = {}
        reauth_entry = self._get_reauth_entry()

        if user_input is not None:
            key = _clean_key(user_input.get("gemini_api_key"))
            if not key or _key_looks_invalid(key):
                errors["gemini_api_key"] = "invalid_key"
            elif err := await validate_gemini_api_key(self.hass, key):
                errors["gemini_api_key"] = err
            else:
                if "gemini_api_key" in reauth_entry.options:
                    new_opts = dict(reauth_entry.options)
                    new_opts["gemini_api_key"] = key
                    self.hass.config_entries.async_update_entry(
                        reauth_entry, options=new_opts
                    )
                return self.async_update_reload_and_abort(
                    reauth_entry,
                    data_updates={"gemini_api_key": key},
                )

        return self.async_show_form(
            step_id="reauth_confirm",
            errors=errors,
            data_schema=vol.Schema({
                vol.Required("gemini_api_key"): PASSWORD_SELECTOR,
            }),
            description_placeholders={
                "api_key_url": GEMINI_API_KEY_URL,
                "bar_name": reauth_entry.title or reauth_entry.data.get("bar_name", ""),
            },
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> config_entries.OptionsFlow:
        """Retourne le flux d'options (modification de la clé Gemini)."""
        return SpiritueuxOptionsFlow()


class SpiritueuxOptionsFlow(config_entries.OptionsFlow):
    """Modification des options Spiritueux sans redéfinir __init__ (HA 2025+)."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Étape unique des options."""
        errors: dict[str, str] = {}
        if user_input is not None:
            key = _clean_key(user_input.get("gemini_api_key"))
            if _key_looks_invalid(key):
                errors["gemini_api_key"] = "invalid_key"
            elif key and (err := await validate_gemini_api_key(self.hass, key)):
                errors["gemini_api_key"] = err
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
                vol.Optional("gemini_api_key", default=current_key): PASSWORD_SELECTOR,
            }),
            description_placeholders={"api_key_url": GEMINI_API_KEY_URL},
        )
