# Living UI Marketplace integration migration

Current status (2026-12-16): the local beta integration is installed and its revision status has been read successfully on one HA instance. This is not full visual, control, rollback or cross-client acceptance. Legacy version notes below describe their individual release scope; verify current installed capabilities rather than treating each note as a current limitation.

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

## Seat comfort (0.1.8)
In the local beta panel, bound seat popups offer Colder, Off and Warmer. Each step follows the signed -3…+3 comfort scale. Audi request bindings must expose two bounded number entities with matching native range and step; BMW feedback bindings use the existing signed target number, require no reported controller fault, and prefer current feedback over target when available. Unknown feedback is never represented as confirmed output. Requests are serialized per seat and require number-state acknowledgement; no retry, wake command, motion control or safety-policy bypass is added. Standalone seat cards remain read-only. Unconfigured seats remain informational.

## Minimal seat comfort strip (0.1.9)
The local beta popup replaces incremental buttons with seven directly selectable detents (three blue ventilation levels, Off, three orange heat levels). The original Graphite seat artwork follows reported state, while the selected detent reflects that state; a dashed outline denotes a pending request. Normal visible text is limited to Off, with short exception messages for unavailable feedback, errors or unconfigured seats. Accessible labels and the close icon remain. Audi cross-direction selections clear and acknowledge the opposite number channel before issuing a positive request; BMW uses its existing signed target. No firmware or safety policy changes. Physical feedback still updates the seat picture and strip. Actual hardware acceptance remains required.

## Visual power brief (0.1.10)
The battery popup uses a segmented reserve gauge, directional net watts, source icon tiles, compact daily energy and solar outlook, and quiet condition chips. Unavailable metrics are omitted. When no shore meter is configured and battery telemetry is fresh, positive net battery gain minus known solar/alternator input is labeled Shore / other · est. This is not actual shore output; unknown solar, other sources and concurrent loads can affect it. Estimated residuals do not participate in measured totals or house load calculations. Existing bindings are unchanged; no new equipment controls or writes.

## Shared appearance (0.1.11)
Cards and local beta sheets use a single appearance module for the original texture assets, material lighting, inset bevel, semantic palette and outline icon vocabulary. The power brief inherits its originating reserve card theme; seat sheets inherit the seat card theme, and administration uses the global theme. A card's explicit theme override takes precedence over inherited values. Unfilled dialog and selector faces use the configured texture across the surface. Theme-only changes use existing draft/publish and revision refresh, no restart after initial renderer upgrade. Icon size follows font size; a separate selectable icon-family schema is not introduced. Graphite raster artwork retains its neutral material and baked shading, with heat/vent art hue coordinated to the semantic palette; it is not procedurally re-rendered. Native HA more-info dialogs remain native. Existing controls, entity bindings, and publication schema are unchanged.

## Personal start page (0.1.12)
Open the Living UI administration ellipsis and choose Make Living UI my start page. The action explicitly sets the authenticated user's native frontend core `default_panel` preference to `living-ui-beta`, retaining other settings and verifying the write. It does not create a Lovelace dashboard, change global defaults, grant access or change other accounts. Use system default start page clears only the Living UI preference; the usual Home Assistant profile selector can still select another supported dashboard. This is account-wide, not phone-specific. Supported by the HA 2026.12 frontend routing and user-data API; actual companion-app startup requires acceptance testing.

## Compact cabin climate sheet (0.1.13)
Tap the compact climate card to open a shared-material sheet with setpoint, indoor temperature, optional home-weather temperature and three explicit mode buttons (Heat, Cool, Off). The weather.home value is identified as home weather, not a vehicle-mounted measurement; hide when missing or incompatible. Both setpoint steppers share the existing bounded command and acknowledgement path; adjustments are disabled while off until a mode is selected. Mode requests use the configured climate entity, supported modes and fresh telemetry, wait for confirmation, and do not change fan settings or bypass existing HA policies. No new schema or bindings needed. Standalone cards retain their existing native details action.

## Optional precondition button (0.1.14)
The front dashboard of the compact cabin floor plan embeds a theme-inherited thermometer, changing to confirmed heat/cool and a countdown for an active session. Only shown when local entities sensor.vehicle_precondition_status, timer.vehicle_precondition and script.vehicle_precondition_toggle exist. Start is gated by can_start=true; tap issues an explicit start or cancel via script.turn_on with variables.request, not a climate service. The controller must implement local energy policy, ownership, timeout and equipment selection; UI does not implement these or grant overrides. The front and third-row between-seat positions remain available for future lights. No live equipment tests performed.

## Content-focused surfaces and climate responsiveness (0.1.15)
Unavailable cards retain a single inherited texture, with no hatch or activity glow. Power and climate dialog surfaces (including nested material controls) multiply the chosen theme texture opacity by 0.35; the rest of the UI retains full theme strength. Climate dialog rendering skips closed/unchanged content while continuing to acknowledge mode requests. Temperature steppers can update the desired target during the UI's own pending setpoint request; only the latest target is sent after confirmation, never concurrently. External pending writes, stale telemetry and unsupported modes remain guarded. No changes to OutEquip BLE timing, verification, or automation policies. Local GUI response and actual equipment acknowledgment remain distinct.

## Preconditioning standby affordance (0.1.16)
The front dashboard preconditioning control is slightly larger, with a brighter neutral icon, stronger outline and subtly lifted face when idle and available. All colors inherit the theme; active heat/cool illumination and restricted-state dimming remain unchanged. No changes to the controller contract or equipment commands.

## Editable appearance capability (0.1.17)

Install this engine capability once. Subsequent appearance edits use a local beta design revision, not a software release. Admin service `living_ui_publish.read_beta_design` returns the installed release and exact local revision; `living_ui_publish.patch_beta_appearance` accepts `expected_revision` and `patch_json` (JSON object with `patch`, optional `card_id` and optional `clear`). Example: `{"card_id":"seat-climate","patch":{"preconditionIdleContrast":0.95,"preconditionWidth":20}}`. A global edit omits card_id. Clear a card field to inherit the global/default value. Use status and read_beta_design to verify, or rollback_beta with the current revision to restore the immediately preceding local design. Idle panels check every 5 seconds; open dialogs defer replacement. No physical actions are called. The hosted draft is not automatically synchronized with local beta edits; reconcile before a future hosted publish. The deployed hosted MCP needs the updated schema and design-service before it can accept these fields.

## Spatial placement capability (0.1.18)
Use appearance patch `{"card_id":"seat-climate","patch":{"preconditionSlot":"console-3"}}` to assign preconditioning to a named slot. Other options: console-1, console-2, door-1, door-2, rear-1, rear-2, dashboard (legacy). Unassigned positions remain invisible. Below 270px floor width, controls move to a compact tray to avoid seat overlap. Only preconditioning is currently implemented; no lighting hardware commands are introduced.

## Seat popup appearance capability (0.1.19)
Seat heat/vent options have neutral borders except the selected setting, and slightly richer tint. The local appearance patch accepts `seatIdleTint`, `seatSelectedTint` and `seatBorderMode` (`selected-only` or `all`); defaults are 0.18, 0.30 and selected-only. Scope to the seat card for refinement without a new software release. Pending and selected-state semantics remain unchanged.

## Shared content popup profile (0.1.20)
Power and climate popups have safe-area-aware rounded lower corners, quieter textures and reflections, lighter borders and larger labels. Battery metadata is labeled, daily energy uses rows, climate modes retain warm/cool tint with a selected border. Editable parameters: `detailTextureStrength`, `popupLabelSize`, `popupTitleSize`, `popupValueSize`, `popupEdgeWidth`, `popupEdgeContrast`, `popupRadius`, `popupHighlightStrength`, `popupShadowStrength`, `popupBottomGap`, `popupClimateIdleTint`, `popupClimateSelectedTint`, `popupPowerEnergyLayout`. Use scoped appearance revisions for subsequent tuning. No live equipment or seat/preconditioning changes.

## Shared popup segments (0.1.21)
Inside/outside climate readings now use the same material segments as power sources. `popupAmbientStyle` (`segments` or `plain`) and `popupSegmentTextureStrength` (0–1, default 0.5) support future live refinements. Existing power styling and control behavior are preserved.

## Shared appearance families (0.1.22)
Power, climate and seat popups use shared popup, segment, button, selected-state, typography, icon and status roles. Appearance patches can set global fields such as `segmentEdgeWidth`, `buttonEdgeWidth`, `buttonRadius`, `selectedEdgeWidth`, `buttonIdleTint`, `buttonSelectedTint`, `readingScale` and `statusTextSize`; scope to a card only when intentional. Absent fields retain previous context defaults; clear an override to inherit. The seat popup joins the common safe-area profile. Precondition geometry and existing device bindings remain unchanged. See ARCHITECTURE.md for the complete contract.

## Popup material parity (0.1.23)
Fixes a CSS inheritance discrepancy between the power dialog (direct theme) and climate/seat dialogs (inherited theme). All common-profile popups use the same editable recessed bevel, reflection and shadow. `popupBevelStrength` is independently adjustable. The existing saved theme values and equipment behavior are preserved; the power popup now actually honors the popup profile settings.

## Unified popup appearance (0.1.24)
All four popup types adopt the shared frame, typography and control states. Removed legacy seat selection and per-dialog frame styles; matched bevel radius to actual face geometry. Existing data stays intact. New editable fields cover frame size, spacing, close control, typography, disabled opacity, soft metrics and a separately scoped preconditioning shadow. Seat artwork and hardware behavior remain separate. Actual iOS rendering still requires acceptance.

## Mobile Dashboard identity (0.1.25)
The sidebar entry is now **Mobile Dashboard** with a phone icon. The underlying integration is Living UI; existing routes, start-page preferences, config unique ID, beta storage/revision channel and administrator restriction remain unchanged. This is presentation only, not a production promotion or a multi-interface migration. Existing integration entry titles may remain unchanged. See ARCHITECTURE.md for the planned interface portfolio.

## Historical: Developer Console (0.1.26; superseded)
Adds a second admin-only sidebar panel, **Developer Console**, using the same installed integration and renderer. Vehicle overview and diagnostics are read-only. Interface design provides the actual mobile renderer in a safe phone-width preview, live snapshot and synthetic parked/charging/low/unavailable scenes, schema-driven theme controls, global/card scope, draft diff, explicit revision-checked Apply and previous-revision restore. Existing Mobile Dashboard route, stored design and bindings are retained. No independent persisted layout editor, full revision history, or dial/cabin display implementation yet. Refresh/restart only through normal owner-approved integration installation. No equipment commands or production deployment from preview. Real-device acceptance pending.

## Historical: Editable desktop (0.1.27; superseded)
Desktop layout adds independent saved cards, responsive widths, card order, read-only entity additions, mobile-card copies, card definitions, and desktop/card theme overrides. Live preview before explicit Save; previous desktop revision restore; mobile design and equipment commands are unaffected. Uses existing administrator authentication and native local HA storage. First restore can return to the inherited starter layout. Editor and diagnostics chrome remain fixed functional workspaces. No vehicle flash or new service infrastructure.

## Mobile user access (0.1.28)
Mobile Dashboard is now available to regular authenticated HA accounts. Developer Console and design/default management stay admin-only. In Mobile Dashboard administration (⋯), select **Set Mobile Dashboard as vehicle default** to set the HA system default and existing regular users' personal defaults. New users inherit it. Other preferences and admin personal choices are retained. Regular users retain their own start-page control. No automatic default changes on installation; no forced redirect. Test real non-admin mobile login and start page after installation. Existing native permissions continue to govern equipment controls.


## Vehicle Console (0.1.29)

Supersedes the desktop appearance editor in 0.1.26–0.1.27. The existing admin-only sidebar route living-ui-developer is renamed Vehicle Console. Nine system summaries open native-state workspaces with searchable device/entity telemetry, native detail/control dialogs and explicit Recorder history queries. No direct console hardware actions or desktop design writes. OBD grouping uses native integration/device identity and generic telemetry suffixes; unsupported measurements remain unavailable. Mobile Dashboard, regular-user access, default assignment, published mobile design and mobile appearance management remain unchanged. The old desktop profile storage is retained inert for downgrade. Back up before installation, use the normal Marketplace update and owner-approved restart, verify both roles and check live entity grouping/history on the target. Roll back to the preceding installed release if acceptance fails. No production restart or live acceptance is implied by a packaged build.


## Engine dashboard control (v0.1.30)

The published mobile cabin floor plan now uses its reserved dashboard slot for a read-only engine button. Parked: engine icon only. Confirmed engine running: shared active tint and speed in mph (including zero); unavailable speed shown as a dash. Tap in either state to view native engine and OBD readings. The semantic engine-running entity governs illumination; a uniquely identified OBD adapter with its native car_on state and recently changed current-session samples governs live numeric telemetry. Parked or unavailable dynamic RPM, speed and temperature are omitted; fuel and chassis voltage may be displayed as explicitly last-known. A 60-second conservative sample age limit intentionally hides unchanged or unverified values rather than claiming they are fresh. HA may re-report cached OBD values while parked; last_reported is not sufficient evidence. A one-shot expiration clears dynamic readings without polling. The dashboard slot has a tray fallback if already occupied or the floor plan is too narrow. No private adapter identifier, new backend, equipment service, OBD command, design migration, or mobile privilege change. Native road and phone validation remain necessary.


## Engine button placement (v0.1.31)

Moves the engine button forward toward the windshield to 5.5% of floor-plan height, with a minimum 22px center clearance. Horizontal position, size, telemetry, adaptive sheet, preconditioning placement and narrow-screen tray fallback are unchanged. Target phone visual acceptance remains required.


## Editable spatial controls (v0.1.32)

The existing local revision-protected appearance service now supports a reusable sparse `theme.spatialControls` object. Each renderer-registered accessory control uses the same placement/face registry. Current IDs are `engine` and `precondition`. `defaults` applies shared appearance values; an individual ID overrides these, and card-level fields override global fields at the same ID. The renderer uses existing named slots, percentages for offsets (relative to floor-plan width and height) and width (relative to floor-plan width), pixel height and icon size, icon stroke, idleContrast, idleTint, activeTint, edgeContrast, glow and radius. Active semantic colors still follow the existing palette and equipment state; no command, entity or custom CSS is accepted by this configuration. Future registered controls reuse the contract without new appearance fields. Controls are clamped to safe size/clearance, with occupied slots, intersecting button/seat touch targets, out-of-bounds positions and narrow screens sent to the existing tray. Actual seat artwork anchors are unchanged. Legacy precondition settings remain valid and are used for any nonoverridden field; no design migration. The v0.1.31 engine position remains the default.

Example: use `living_ui_publish.read_beta_design` to obtain the exact local revision, then `living_ui_publish.patch_beta_appearance` with `expected_revision` and `patch_json` containing `{"card_id":"seat-climate","patch":{"spatialControls":{"engine":{"offsetY":-3.5,"width":26}}}}` (verify the actual card ID first). Individual fields merge rather than replace the entire control or other controls. To restore inherited position, `{"card_id":"seat-climate","patch":{},"clear":["spatialControls.engine.offsetY"]}`. Existing local rollback and mobile revision refresh are unchanged; edits appear on the next safe automatic refresh, or via Refresh design. Only installation of the new renderer/schema requires a release and restart. This does not restore the removed desktop editor or add a service. Hosted design schema must be brought to parity separately before hosted editing; local HA is authoritative for deployed appearance. Native phone acceptance remains required.


## Vehicle Console equipment workspaces (v0.1.33)

Replaces the equal-size entity-count tiles with responsive system cards and reusable equipment buttons, using the published Mobile Dashboard theme and shared material, icon, segment and dialog primitives. Electrical uses a larger span; communications is compact. Each equipment button shows selected operational readings and opens a grouped measurement sheet, with native more-info/history actions and scoped engineering diagnostics. The explicit system diagnostics path retains the searchable inventory, confirmed native diagnostic interaction and Recorder graphs. No new backend or control commands. Generic semantic bindings prefer normalized BMS and measured-source values; ambiguous readings stay unavailable. Unmetered shore and missing subscription-plan data are explicit. Engine moving readings reuse existing conservative OBD freshness projection; candidate PID readings remain in diagnostics only. Unmapped equipment does not create large blank panels. The published theme supports optional `consoleLayout` (system ID to 4/6/8/12 desktop grid columns) and `consolePopupWidth` (320–900 pixels); global theme edits merge through the existing revision-protected appearance service, and the console's Refresh design action applies them without package upgrade/restart. Existing mobile spatial-control standardization from the unreleased v0.1.32 branch is included. No production installation implied; actual phone/laptop visual acceptance and road testing remain separate.


### v0.1.35 climate ambient symmetry

The mobile climate sheet uses matching Inside and Outside temperature tiles with no secondary weather-source caption, as requested by the owner. Existing temperature binding, weather.home provenance, unit conversion and unavailable handling are unchanged. The home-weather reading is not a vehicle-mounted measurement; this release changes presentation only.

The mobile engine sheet also omits its routine OBD parked footer when readings are available. Last-known labels, missing-reading messages and connection warnings remain unchanged; the engineering console retains connection diagnostics.


### v0.1.36 parked readiness

Mobile engine sheet replaces the stopped label with elapsed observed parking time when the semantic engine state is off and the adapter is car_off. Elapsed time is derived from the later of those state transitions, updates locally while the dialog is open, and may underestimate after standby delay or HA state restoration. Fuel is retained/last known. Chassis voltage prefers a changed post-parking OBD voltage within six minutes, then a similarly recent Orion input reading after engine-off, then a dated retained parked voltage marked last known. Pre-stop charging readings are excluded. Parked coolant remains hidden because current adapter parked ECU readings are cached, not newly measured. No new polling, safety policy, or equipment commands.


### v0.1.37 retained fuel after HA restart

If the adapter's fuel entity is unknown while parked, the mobile engine sheet requests up to seven days of native Recorder history for that single entity once per opening (unless a valid value is already retained). Displays the most recent valid 0–100% sample as Last known; a missing history value remains explicitly unavailable. No new data store, polling, equipment wake-up or service call. Current valid fuel takes precedence. History access/retention may limit recovery.


### v0.1.38 voltage expiry

Mobile engine pop-up shows parked voltage only for six minutes after a confirmed post-engine-off voltage state change, with the explicit age of that change; valid OBD voltage is preferred and recent Orion input is fallback. A repeat report of an unchanged value cannot prove a fresh AT RV response (the installed coordinator retains voltage when a poll yields no voltage), so it does not reset the timer. Stale voltage is hidden, including retained voltage in non-parked engine modes. Fuel remains Last known when historical. No extra polling or wake-up. A healthy unchanged voltage may disappear until another confirmed change; current raw data remains accessible in diagnostics.


### v0.1.39 quiet freshness tiles

Mobile voltage and coolant tiles show value and label only when fresh; no age caption. Six-minute parked expiry retained, and coolant requires a changed valid temperature strictly after confirmed parked standby, rather than retained shutdown data. Active driving freshness remains unchanged. Historical fuel remains labeled Last known. No new polling or equipment actions.

### v0.1.40 chassis status strip

Single engine touch target with centered speed or crossed-out engine when stopped, yellow running edge, contextual voltage and progressive fuel indicators. Stale voltage number omitted; historical fuel retained. Display-only voltage bands: parked warning below 12.4 V, critical below 12.0 V; running warning below 13.2 V, critical below 12.5 V. Fuel warning at 20%, critical at 10%. No equipment commands or safety changes.
