# Living UI Marketplace integration migration

The original mtbboyz81/living-ui repository is now the single engineering and distribution repository. The Marketplace supports one category per repository. New integration releases use custom_components/living_ui_publish with all frontend assets bundled. The old standalone dashboard card release tags and root JS file remain available, but are no longer the intended Marketplace update channel.

## Existing card users
Back up HA, the dashboard configuration and its existing frontend JS resource. Removing a Marketplace dashboard item may delete the resource file or its registration. If a legacy dashboard still uses it, first copy the exact currently installed JS to a separate local path such as /config/www/living-ui-legacy/living-ui.js, and change its existing resource URL to /local/living-ui-legacy/living-ui.js (JavaScript module). Reload and verify the old dashboard. Then remove the old dashboard-category entry from Marketplace only if required to add the same repository as Integration. Do not uninstall or modify unrelated cards. A new beta card namespace prevents collisions with the existing renderer.

## Install
Add https://github.com/mtbboyz81/living-ui from Marketplace as Integration. Choose the new integration release v0.1.1 (pre-release; enable pre-releases). Do not install an older dashboard-card tag as an integration. Restart if requested while parked, then add Living UI Beta via Devices & services. The integration creates an admin-only sidebar panel automatically. No new dashboard YAML or resource registration.

## Build
npm test; npm run build; node src/build-marketplace.mjs. The generated schema and panel are included in integration release source and release ZIP. The workflow tests the source and build before publishing. Public releases contain no vehicle credentials, private mappings, or telemetry. The previous design is retained locally for rollback.

## Acceptance
Check actual HA setup, authentication, MCP action visibility, source revision, live bindings, iPhone panel refresh, rollback and offline behavior. Automated packaging and local revision tests are not a substitute for installed HA testing. See HA_BETA_PUBLISH.md for action payload and acceptance details; use the automatic sidebar in place of manual installation. No production publishing is implemented.

## Headerless interface (0.1.2)
The normal panel has no title bar or revision controls. The low-contrast ellipsis below the cards opens an administration sheet with revision status, manual refresh and Home Assistant navigation. The panel checks the saved design every 30 seconds while visible and on foregrounding; automatic refresh defers during open dialogs or active controls. Existing HA administrator authorization still applies; the sheet is not a new authentication boundary. The upgrade preserves the saved design, local rollback state and all card bindings. Installation still requires live iPhone acceptance.

## Responsive floor plan (0.1.3)
A full-width seat card at the end of the beta design now explicitly fills its grid column up to the available viewport-height budget, maintaining the original 360:634 aspect ratio. The sizing accounts for the card heading, admin footer and page spacing and recalculates when the viewport or preceding cards change. It may scroll on short screens rather than shrink below 200 CSS pixels when space permits. Standalone cards and saved design bindings are unchanged. Actual iPhone sizing and popup behavior require visual acceptance.

## Recessed inner bevel (0.1.4)
Inset surfaces now include a separate directional rim just inside the colored edge, with dark top/left walls and illuminated bottom/right walls. Existing shadow and highlight parameters control the bevel; flat and raised surfaces retain their previous appearance. No schema or saved design changes are required. Visual acceptance on the vehicle remains necessary.

## Local power brief (0.1.5)
An administrator can configure a read-only battery popup via `living_ui_publish.configure_power_brief` with `binding_json` containing `{card_id, bindings}`. Required fields are `soc` (%), `net` (W or kW, positive charging). Optional fields: `energy` (Wh/kWh), `capacity` (Ah), `voltage` (V), `current` (A), `temperature` (°F/°C), `charge_allowed` (binary sensor), `cell_delta` (V/mV), `health` (fresh/stale status), `solar`, `alternator`, `shore` (W/kW delivered to house DC bus), `engine` (status), `charge_today`, `discharge_today`, `solar_today`, `alternator_today`, `shore_today`, `solar_remaining`, `solar_tomorrow` (Wh/kWh), and `accounting` (status). JSON null disables the override. Only sensor and binary_sensor entity IDs accepted. Missing sources are unmetered; configured unavailable sources are unavailable, never zero. The popup estimates house load only with all three source readings and a consistent fresh battery power balance. Bindings stay in HA storage, not the public repository or hosted draft. Existing more-info works when no override is configured. No equipment controls. Visual acceptance required.

## Compact cabin (0.1.7)
The local beta panel opts half-width reserve and climate cards into a shared compact shell using their existing density setting. The climate card puts large decrease/increase buttons around the desired temperature and a concise current/status reading. When off or fan-only it displays current temperature; adjustment remains limited to supported, available thermostat modes. Tapping the middle opens existing climate details for uncommon mode changes; automatic heat/cool selection is not implemented by this visual update. The floor plan has no visible heading in the beta panel, and missing/pending/fault status uses small icons with accessible labels and read-only tap details. Standalone Lovelace cards retain their normal layout. The admin ellipsis, art, power brief and saved bindings remain intact.
