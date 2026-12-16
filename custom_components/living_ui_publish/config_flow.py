"""Graphical singleton setup for Living UI Beta."""
from homeassistant import config_entries

class LivingUIConfigFlow(config_entries.ConfigFlow, domain="living_ui_publish"):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        await self.async_set_unique_id("living_ui_beta")
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title="Living UI Beta", data={})
        return self.async_show_form(step_id="user")
