"""Admin-only beta publication via existing Home Assistant authentication."""
import asyncio
import json
from pathlib import Path
import probatio
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers import config_validation as cv
from homeassistant.core import SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.service import async_register_admin_service
from homeassistant.helpers.storage import Store
from .revisions import empty, parse_release, transition, status, parse_power_brief, patch_beta_appearance

DOMAIN = "living_ui_publish"
PANEL = "living-ui-beta"
DEVELOPER_PANEL = "living-ui-developer"
ASSET = "/living_ui_publish/static/panel.js"
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

async def async_setup(hass, config):
    await hass.http.async_register_static_paths([
        StaticPathConfig(ASSET, str(Path(__file__).with_name("panel.js")), False)
    ])
    websocket_api.async_register_command(hass, ws_get_beta)
    return True

async def async_setup_entry(hass, entry):
    store = Store(hass, 1, DOMAIN + ".beta")
    schema = await hass.async_add_executor_job(
        lambda: json.loads(Path(__file__).with_name("design.schema.json").read_text()))
    state = await store.async_load()
    if state is None:
        state = empty()
    lock = asyncio.Lock()
    brief_store = Store(hass, 1, DOMAIN + ".power_brief")
    brief = await brief_store.async_load()
    try:
        brief = parse_power_brief(json.dumps(brief))
    except (ValueError, TypeError):
        brief = None
    hass.data[DOMAIN + ".power_brief"] = brief
    await panel_custom.async_register_panel(
        hass, frontend_url_path=PANEL, webcomponent_name='living-ui-beta-panel',
        sidebar_title='Mobile Dashboard', sidebar_icon='mdi:cellphone',
        module_url=ASSET + '?v=0.1.26', require_admin=True,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path=DEVELOPER_PANEL, webcomponent_name="living-ui-developer-panel",
        sidebar_title="Developer Console", sidebar_icon="mdi:monitor-dashboard",
        module_url=ASSET + "?v=0.1.26", require_admin=True,
    )
    hass.data[DOMAIN] = state

    async def publish(call):
        nonlocal state
        try:
            release = await hass.async_add_executor_job(parse_release, call.data["release_json"], schema)
            async with lock:
                candidate = transition(state, call.data["expected_revision"], release)
                await store.async_save(candidate)
                state = hass.data[DOMAIN] = candidate
        except (ValueError, KeyError, RecursionError) as err:
            raise ServiceValidationError(str(err)) from err
        return status(state)

    async def rollback(call):
        nonlocal state
        try:
            async with lock:
                candidate = transition(state, call.data["expected_revision"], rollback=True)
                await store.async_save(candidate)
                state = hass.data[DOMAIN] = candidate
        except (ValueError, KeyError) as err:
            raise ServiceValidationError(str(err)) from err
        return status(state)

    async def edit_appearance(call):
        nonlocal state
        try:
            async with lock:
                candidate = await hass.async_add_executor_job(patch_beta_appearance, state, call.data["expected_revision"], call.data["patch_json"], schema)
                if candidate is not state:
                    await store.async_save(candidate)
                    state = hass.data[DOMAIN] = candidate
        except (ValueError, TypeError, KeyError, RecursionError) as err:
            raise ServiceValidationError(str(err)) from err
        return status(state)

    async def read_design(call):
        return {"status": status(state), "release": state["current"]}

    async def get_status(call):
        return status(state)

    async def configure_power_brief(call):
        try:
            candidate = parse_power_brief(call.data["binding_json"])
            async with lock:
                await brief_store.async_save(candidate)
                hass.data[DOMAIN + ".power_brief"] = candidate
        except (ValueError, TypeError, KeyError, RecursionError) as err:
            raise ServiceValidationError(str(err)) from err
        return {"power_brief": candidate}

    async_register_admin_service(hass, DOMAIN, "configure_power_brief", configure_power_brief,
        schema=probatio.Schema({probatio.Required("binding_json"): str}),
        supports_response=SupportsResponse.OPTIONAL)
    expected = {probatio.Required("expected_revision"): str}
    async_register_admin_service(hass, DOMAIN, "read_beta_design", read_design, supports_response=SupportsResponse.ONLY)
    async_register_admin_service(hass, DOMAIN, "patch_beta_appearance", edit_appearance,
        schema=probatio.Schema({**expected, probatio.Required("patch_json"): str}), supports_response=SupportsResponse.OPTIONAL)
    async_register_admin_service(hass, DOMAIN, "publish_beta", publish,
        schema=probatio.Schema({**expected, probatio.Required("release_json"): str}),
        supports_response=SupportsResponse.OPTIONAL)
    async_register_admin_service(hass, DOMAIN, "rollback_beta", rollback,
        schema=probatio.Schema(expected), supports_response=SupportsResponse.OPTIONAL)
    async_register_admin_service(hass, DOMAIN, "status", get_status,
        supports_response=SupportsResponse.ONLY)
    return True

async def async_unload_entry(hass, entry):
    for name in ("publish_beta", "rollback_beta", "status", "configure_power_brief", "read_beta_design", "patch_beta_appearance"):
        hass.services.async_remove(DOMAIN, name)
    frontend.async_remove_panel(hass, PANEL)
    frontend.async_remove_panel(hass, DEVELOPER_PANEL)
    hass.data.pop(DOMAIN, None)
    hass.data.pop(DOMAIN + ".power_brief", None)
    return True

@websocket_api.websocket_command({probatio.Required("type"): "living_ui_publish/get_beta"})
@callback
def ws_get_beta(hass, connection, msg):
    if not connection.user.is_admin:
        connection.send_error(msg["id"], "unauthorized", "Administrator required for beta")
        return
    state = hass.data.get(DOMAIN)
    if state is None:
        connection.send_error(msg["id"], "not_ready", "Living UI is not configured")
        return
    connection.send_result(msg["id"], {"status": status(state), "release": state["current"], "power_brief": hass.data.get(DOMAIN + ".power_brief")})
