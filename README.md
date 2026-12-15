# Living UI · v0.1.0-beta.5

<img src="assets/living-ui-icon.png" alt="Living UI icon" width="120">

A configuration-first visual design toolkit for Home Assistant. Sprinter is the first design, not a hard-coded platform. No npm dependencies, build toolchain, cloud account, or hardware required for the preview. Node 20+ is required for the shared workspace and MCP adapter.

## Start immediately

Open `dist/studio-preview.html` in Safari or Chrome. It is self-contained and uses simulated data. Try the material and palette pickers, reserve slider, charge/discharge/idle/low/critical/unavailable scenarios, and card JSON editor. Click a card or overlay hotspot to inspect its simulated action. Export design JSON to keep a portable copy. Browser-local saving is best effort on `file://`; export is the reliable backup. This standalone version does not share state with MCP automatically.

## AI-connected workspace on your Mac

1. Unzip the project to a permanent location, e.g. `~/Projects/living-ui`.
2. In Terminal run:
   ```sh
   cd ~/Projects/living-ui
   node --version
   npm start
   ```
3. Open `http://127.0.0.1:8765`. Save changes to `design.json`. The server listens only on loopback. Do not expose it via a reverse proxy or public tunnel.
4. Register the stdio MCP server with your MCP client. For Codex CLI (assuming the command is available):
   ```sh
   codex mcp add living-ui -- node "$HOME/Projects/living-ui/src/mcp.mjs"
   ```
   Or use the client's local stdio configuration equivalent:
   ```json
   {"mcpServers":{"living-ui":{"command":"node","args":["/ABSOLUTE/PATH/living-ui/src/mcp.mjs"]}}}
   ```
   The exact client configuration syntax varies. Both the Node studio and MCP server resolve the same `design.json` by default. Set `LIVING_UI_DESIGN` to the same absolute filename in both environments to use a different design. If Node is not found by the client, use the absolute path from `which node`.
5. Ask your agent: “Read the Living UI design. Use the schema to make the battery surface look like recessed smoked glass, reduce its glow and keep the underlying bindings unchanged. Validate, then save the change. Simulate the low and unavailable states and export the dashboard.” Reload saved in the studio to see it. Export the saved design before replacing it with a new one.

MCP is a local stdio implementation of the legacy 2025-11-25 protocol (also accepts earlier listed revisions). It is not the 2026-07-28 stateless protocol, a remote HTTP endpoint, an MCP Apps UI, or an official SDK-based production server. Test client interoperability locally. Its eight tools read, validate, modify, simulate, and export design JSON only. No Home Assistant credentials, shell commands, arbitrary file paths, or hardware operations are exposed. Revisions guard against overwriting another writer's changes. The UI requires reload after MCP edits; no live push or automatic deployment.

## Install via Marketplace / HACS (recommended)

Experimental beta; no catalog inclusion required. Once the GitHub repository is published, add its public URL under **Settings > Marketplace > Add from link** (HA 2026.11+) or **HACS > Custom repositories** on earlier versions. Select **Dashboard** (plugin), enable prerelease/beta versions if needed, and install the latest published prerelease or the default branch. Reload the browser. If dashboard resources are managed in YAML, add the installed JavaScript module using the URL supplied by the installer. Do not register it twice.

Add a Manual card to a separate preview dashboard and use `examples/battery-card.yaml`, replacing both placeholder sensors with verified live IDs. Check that positive battery power means charging. Tapping opens the native entity details dialog. Verify this beta on your own Home Assistant preview dashboard before wider use.

Publisher: commit the built `dist/living-ui.js` and root `hacs.json`; attach the single compiled JS file to the GitHub prerelease. The full project archive is for developers, not the runtime release asset. See [Marketplace packaging](https://contributors.home-assistant.io/marketplace/guides/dashboard/) and [HACS dashboard packaging](https://hacs.dev/docs/publish/plugin/).

## Manual installation of the card in Home Assistant (preview dashboard only)

1. Copy `dist/living-ui.js` to `/config/www/living-ui/living-ui.js` on your HA installation. Create directories if needed; HA may need a restart if `www` was newly created.
2. Enable Advanced Mode if required. In Settings > Dashboards > Resources add `/local/living-ui/living-ui.js?v=0.1.0-beta.5` as a JavaScript module. For YAML resource mode, register the same URL and module type in the appropriate resource config.
3. Create a separate dashboard called Living UI Preview. In the dashboard raw configuration editor paste `examples/dashboard.json` (JSON is valid YAML), or the studio's exported dashboard. If your HA editor expects YAML, convert with your preferred JSON-to-YAML tool. Do not overwrite your existing dashboard.
4. The example bindings are placeholders, not discovered live entities. Replace them with real HA entity IDs (battery SOC and signed **net** battery power, cabin temperature, etc.). A missing entity should show unavailable. For lights with a brightness attribute, bind `attribute: brightness`, set `max: 255`, and use an activity binding or a template sensor that handles off correctly.
5. The default tap action is HA more-info, not a custom sheet. For a separate Bubble Card pop-up, define the pop-up independently and set `tap: {action: navigate, path: '#energy'}`. Hash navigation and Bubble integration require live HA testing. The climate card's explicit setpoint buttons call Home Assistant's `climate.set_temperature` service only in response to user interaction, within the entity's reported bounds and step. They are disabled when the entity is off, unavailable, or lacks the required metadata. Other controls remain in the native HA details dialog.
6. Verify state signs and units against your actual SmartShunt. The example assumes positive W means charging, negative W discharging. Use a template sensor to normalize polarity if necessary.

### Read-only seat climate

Add [the seat card](examples/seat-card.yaml) to a preview section and replace the example entities with verified IDs. It shows the overhead Graphite layout with three ascending level bars. Tap a configured seat for details. There are no seat commands. Omitted positions appear as “Not fitted”. The six keys are `driver`, `passenger`, `secondLeft`, `secondCenter`, `thirdLeft` and `thirdRight`.

Use `source: request` for controller settings or `source: feedback` for observations. Each seat requires separate `heat` and `vent` levels from 0 to 3. Set `step: 2` for 0, 2, 4, 6 encoding. Optional `heatFresh` and `ventFresh` binary sensors must be on for that reading to count. A configured `fault` binary sensor must be off. Optional `target` is a separate signed request from −3 (ventilation) to +3 (heating). Both channels must read zero to show off.

### Minimal card example

```yaml
type: custom:living-ui
design:
  id: battery
  label: House battery
  kind: surface
  mode: proportional
  fill: {entity: sensor.house_battery_soc}
  value: {entity: sensor.house_battery_power}
  role: reserve
  unit: W
  icon: battery
  low: 20
  critical: 10
  deadband: 5
  tap: {action: more-info, entity: sensor.house_battery_soc}
```

## Development

Textures can be placed on the proportional fill (the default), the entire card background, or both. Set `theme.texturePlacement` to `fill`, `background`, or `both`; this can also be set on an individual card's `design.theme`. The studio exposes the same setting under Material.

`npm test` runs the state and configuration tests. `npm run build` generates both the HA module and the standalone HTML in `dist/` and mirrors them in the repository root for default-branch installations. The build checks that the package and renderer versions match. No dependency install is needed. The browser and local server use the same renderer/model. `examples/design.schema.json` is the schema snapshot, `design.json` the editable source, and `examples/dashboard.json` a generated example. To refresh both example files after schema or design changes, run `node src/export-examples.mjs`.

See `AGENTS.md` for AI working rules, `docs/ARCHITECTURE.md` for the boundaries and roadmap, and `docs/TESTING.md` for verified results and limitations.
