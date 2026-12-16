"""Admin-only beta publication via existing Home Assistant authentication."""
import asyncio
import json
from pathlib import Path
import probatio
from homeassistant.components import websocket_api
from homeassistant.core import SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.service import async_register_admin_service
from homeassistant.helpers.storage import Store
from .revisions import empty, parse_release, transition, status

DOMAIN = "living_ui_publish"

async def async_setup(hass, config):
    store = Store(hass, 1, DOMAIN + ".beta")
    schema = await hass.async_add_executor_job(
        lambda: json.loads(Path(__file__).with_name("design.schema.json").read_text()))
    state = await store.async_load()
    if state is None:
        state = empty()
    lock = asyncio.Lock()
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

    async def get_status(call):
        return status(state)

    expected = {probatio.Required("expected_revision"): str}
    async_register_admin_service(hass, DOMAIN, "publish_beta", publish,
        schema=probatio.Schema({**expected, probatio.Required("release_json"): str}),
        supports_response=SupportsResponse.OPTIONAL)
    async_register_admin_service(hass, DOMAIN, "rollback_beta", rollback,
        schema=probatio.Schema(expected), supports_response=SupportsResponse.OPTIONAL)
    async_register_admin_service(hass, DOMAIN, "status", get_status,
        supports_response=SupportsResponse.ONLY)
    websocket_api.async_register_command(hass, ws_get_beta)
    return True

@websocket_api.websocket_command({probatio.Required("type"): "living_ui_publish/get_beta"})
@callback
def ws_get_beta(hass, connection, msg):
    state = hass.data[DOMAIN]
    connection.send_result(msg["id"], {"status": status(state), "release": state["current"]})
