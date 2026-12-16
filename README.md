# Living UI

Living UI is a local Home Assistant interface framework with a conversational design workspace. The Marketplace installation category for integration releases is **Integration**.

## Current development boundary

The local HA beta publisher and a private hosted conversational design service have been observed working in one installation, including matching source-revision readback. This does not establish complete schema synchronization, all-client/voice acceptance, authorization isolation, physical controls, or offline fallback. Use [architecture](docs/ARCHITECTURE.md) and [current installation](docs/MARKETPLACE.md) for the intended workflow. The older local studio and standalone card instructions below are development/legacy alternatives, not prerequisites for ordinary hosted design editing. Never publish private bindings or credentials in this repository.

## Install Living UI Beta (Home Assistant 2026.12+)

- Back up Home Assistant. If you already installed this repository as a dashboard plugin, preserve the existing JS resource and dashboard configuration before removing or reclassifying that Marketplace entry. Do not delete the old resource while dashboards depend on it. Previous standalone versions remain available under Releases.
- In Settings > Marketplace, Add from link: https://github.com/mtbboyz81/living-ui, choose Integration if prompted, and enable pre-releases for beta versions. Install only a release containing the integration (v0.1.1 or later).
- Restart if prompted, then add Living UI Beta from Devices & services. Open the automatically registered administrator-only sidebar panel. No YAML or manual frontend registration is required for the new interface.
- The new panel is intentionally empty until the first validated, approved design is published via the existing HA connection. Existing dashboard configuration is untouched by the integration.

See [migration and installation](docs/MARKETPLACE.md) and [publication protocol](docs/HA_BETA_PUBLISH.md). Do not use the beta as your only control interface. This repository holds generic code only; private vehicle mappings and credentials remain private.

## Development and legacy card documentation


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
5. Ask your agent: “Read the Living UI design. Use the schema to make the battery surface look like recessed smoked glass, reduce its glow and keep the underlying bindings unchanged. Validate, then save the change. Simulate the low and unavailable states and export the dashboard.” Saved changes update the Studio automatically when no unsaved browser edit is present. Export the saved design before replacing it with a new one.

MCP is a local stdio implementation of the legacy 2025-11-25 protocol (also accepts earlier listed revisions). It is not the 2026-07-28 stateless protocol, a remote HTTP endpoint, an MCP Apps UI, or an official SDK-based production server. Test client interoperability locally. Its design tools read, validate, modify, simulate, and export design JSON only. No Home Assistant credentials, shell commands, arbitrary file paths, or hardware operations are exposed. Revisions guard against overwriting another writer's changes. Studio follows saved revision changes via an event stream. Unsaved browser edits are protected. No automatic deployment.

## Legacy standalone card installation via Marketplace / HACS (historical)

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

## Collaborative Studio v0.2 beta — local acceptance required

Run npm test and npm run build from this source branch before installing any generated assets. Do not use the previously checked-in beta.5 bundle as the new release. Studio itself serves source modules with npm start. Open the loopback Studio in ChatGPT Desktop's browser, and check the WebMCP status under AI collaboration. The page registers tools using document.modelContext (with navigator fallback for earlier implementations). Browser/host feature availability and actual ChatGPT tool discovery are separate from successful registration. Unsupported hosts retain manual Studio and stdio MCP functionality.

In Studio select a card and choose Half width, Save design, then repeat for the adjacent card. WebMCP or stdio clients can read_design and set_card_layout using the exact current revision. The exported Sections dashboard uses six of twelve columns for half width. Existing cards without layout retain default behavior. The renderer may require further narrow-width visual tuning; review on the actual phone. Browser geometry reports host boxes, not a pixel screenshot or guaranteed internal text fit.

Revision updates use filesystem watching plus server-sent events; no periodic design polling. Draft edits never overwrite unsaved browser changes. Save archives the previous design in a sibling .history directory. Restore explicitly selects a previous revision. Back up the editable design.json before switching branches; the branch does not change existing design.json.

For opt-in live read-only snapshots, set LIVING_UI_HA_URL to the HTTPS Home Assistant origin (no /api path) and LIVING_UI_HA_TOKEN to a dedicated, minimally privileged token in the shell environment. Never commit the token or paste it into the conversation. The server uses GET /api/states/{entity_id} only for current saved design dependencies, with redirects blocked. Click Live HA snapshot / Refresh HA to sample. Missing bindings are unavailable, never simulated. There is no continuous HA subscription yet. The renderer receives only state objects, not a hass service client; climate controls in the preview may simulate locally but cannot change hardware. The default repository design has placeholder bindings; use your existing saved design or import verified bindings.

Production promotion remains explicit manual export/import on a separate HA preview dashboard; no Lovelace write API is exposed. This branch does not implement embedded MCP Apps panels, screenshot capture, automatic deployment, or production rollback. Revision restore applies only to local drafts. Validate rendering, browser tool discovery and the actual HA layout before publishing.
