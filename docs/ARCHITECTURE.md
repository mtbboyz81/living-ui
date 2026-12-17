# Living UI architecture — conversation-first, intent-driven interfaces

## Product objective

Living UI is an editable interface system, not a sequence of bespoke dashboard implementations. Its ordinary design workflow is conversational: describe a change in ChatGPT on web, iOS or desktop, inspect the current saved design, make a bounded revision, preview and validate it, and apply the approved revision to the local beta without rebuilding software or restarting Home Assistant. The renderer and studio are reusable capabilities; Git is the source of truth for their engineering, not the mechanism for every aesthetic adjustment. The private hosted design service must not require Codex or a running Mac for ordinary work.

## Interface portfolio and naming (2026-12-16)

Living UI is the shared design system and rendering framework. **Mobile Dashboard** is the first actual interface, optimized for phones. The visible HA sidebar name changes in v0.1.25; the existing `living-ui-beta` route, start-page preference, config entry unique ID, storage, beta revision channel, entity bindings and admin restriction remain unchanged. A familiar display name is not a production-promotion or permission change.

Planned interfaces:

| Stable profile ID (proposed) | User-facing name | Composition and operation |
|---|---|---|
| mobile | Mobile Dashboard | Current phone-first spatial overview, fast comfort controls and detail sheets. |
| developer | Developer Console | Desktop workspace with interface previews, editable theme/layout, revision comparison/restore, simulation, read-only diagnostics and explicit publication. Separate engineering access from occupant controls; no arbitrary command console. |
| vehicle-display | Cabin Dashboard | Larger landscape/touch screens, configurable layout for the installation and occupant context. Local HA, larger targets and low distraction; no driver-facing interaction expansion until mounting and driving constraints are validated. |
| rotary | Dial | Existing Elecrow rotary/touch local UI. Native ESPHome/LVGL adapter with cached theme/assets, independent input and operation; preserve existing firmware and local fallback. |

One semantic component vocabulary and shared design tokens (palette, materials, typography, iconography, status and control roles); independent composition per interface. Proposed inheritance: engine defaults → shared vehicle theme → sparse interface override → sparse component override. Do not clone entire designs to change density or screen layout. Bind each component to the same stable HA semantic contract; local device adapters may use their existing direct protocols. The developer console previews the same renderer, not a second implementation. Use existing HA and Studio capabilities, no new runtime service merely for organization.

The next implementation milestone is a backward-compatible profile contract and revision-protected profile selection/edit/preview. Preserve the existing v1 document as the mobile profile; test explicit migration and rollback before changing persistent storage. The shared theme has a revision, each composition has its own revision, and a validated published snapshot records both so that a failed target publication cannot corrupt other interfaces. Preview a shared theme change against every supported target before applying it; retain per-target last-known-good revisions. Target-specific state/intent bindings are separately validated and must not be altered by a theme edit. Device layout/gestures and accessibility constraints can differ; semantic colors and material relationships should not.

Desktop is next after mobile visual acceptance; start by adapting existing Studio/preview functions and native read-only diagnostics rather than a parallel dashboard stack. Develop vehicle display layouts after actual display dimensions and mounting/use are known. Dial integration is a later target: map supported tokens/icons into a bounded native theme manifest, with local cached defaults and assets. Prefer data-only theme transfer where verified safe and practical; changes to native capabilities/assets that cannot be represented as data require a tested firmware build and separate owner deployment approval. Never depend on browser CSS, hosted connectivity, HA availability or theme synchronization for essential dial operation. Do not add a new dial protocol or flash firmware before reviewing current source and proving a need.

These are architectural commitments and proposed profile IDs, not implemented multi-profile storage, new panels, or synchronized embedded rendering.

## Three independent layers

| Layer | Responsibility | Change mechanism |
|---|---|---|
| Editable design | Layout, positions, sizes, icon choices, material, typography, palette, contrast, texture, hierarchy and supported composition | Validated design revision; no new package version |
| Rendering engine | Reusable components, asset support, gestures, accessibility, responsive layout, rendering and transport adapters | Reviewed and tested software release when a new capability or a defect fix requires it |
| Vehicle intelligence | Intent interpretation, availability and safety, sensor truth, policy, equipment selection, state confirmation and local fallback | Independent vehicle controller/HA development |

A new rendering capability may initially require a release, but that release should expose its supported visual parameters through the design model. Avoid literals in component-specific CSS when those literals express a design preference. Defaults are acceptable for backward compatibility and constraints required for functionality, safety or accessibility. Do not create arbitrary HTML, JavaScript, CSS injection or arbitrary service execution in the editable design.

## Visual and interaction language

Keep one coherent inherited semantic palette and material system across the main dashboard, spatial controls and detail panels. Neutral inactive but available controls should be discoverable; restricted or unavailable controls are dimmed; meaningful activity colors/glow reflect confirmed states, not an unconfirmed request. The floor plan is a spatial interface, not a schematic of every switch. The center console, second-row door-side area and third-row center are reusable control regions; individual seats open occupant comfort details, with reading lights only when supported. Tap is the primary intent, hold/detail views expose additional settings only when useful. Preserve touch targets and avoid collisions; do not add inactive placeholders for future hardware.

Keep local controller operation independent of this interface. Display reported status and distinguish pending intent from confirmed output. The interface never invents automation policy, battery thresholds, equipment-selection logic or sensor truth. Controller contracts and bindings are not modified by an appearance edit.

## Editable design contract

The central object is validated JSON (`schemaVersion: 1`) containing `theme` and ordered `cards`. Existing documents remain valid as optional fields are added. Effective values are defaults → global theme → sparse card theme. Clearing a card override restores inheritance; clearing a global override restores defaults. Palette patches merge roles. `model.mjs` owns defaults, schema, validation and semantic derivation; `appearance.mjs` resolves validated tokens into CSS variables; the components consume those variables. The design tool contract is generated from the same schema rather than duplicating validation in each client.

Supported editable appearance now includes palette, material, depth, edge width/glow, texture placement/opacity/scale, fill/base opacity, radius, typography, density and padding; `detailTextureStrength` scales the battery/climate popup and its nested materials; `iconScale` and `iconStroke` adjust shared token-driven icons. For the front preconditioning control, `preconditionX/Y` are normalized percentages, `preconditionWidth/Height` scale against the floor width, and `preconditionIconScale`, `preconditionIdleIcon`, `preconditionIdleStroke`, `preconditionIdleContrast`, `preconditionEdgeContrast` and `preconditionFaceLift` control discoverability without introducing idle glow. The named preconditionSlot selects a reusable spatial position; dashboard retains the legacy coordinate parameters. State icons and disabled/pending rules are owned by the renderer. Seven stable slots provide three front-console positions, two second-row door-side positions and two third-row center positions. Preconditioning defaults to console-3; console-1 is reserved for lighting, console-2 is unassigned. The shared registry mounts only implemented controls, rejects duplicate occupancy and moves controls to a compact tray below the floor at widths under 270px to retain 44px touch targets. No placeholders or arbitrary service bindings. Future control types reuse this registry; their controller contracts still require implementation.

Composition currently includes surface, chip, dot, overlay, climate and seat floor-plan cards. The engine supports read-only hotspot bindings, normalized overlay coordinates, local image assets, linear/experimental radial fill, semantic state derivation, shared materials and selected bounded native controls. Ordinary HA cards and beta panel have separate registrations. The beta panel includes compact climate, battery brief, seat comfort and preconditioning integration. Native rendering of the rotary dial is a separate adapter, not implemented by this browser renderer.

## Persistence, publication and revision workflow

1. Read the actual design and its revision; choose the narrowest existing visual parameter and target.
2. Preview/simulate changes without accessing equipment. Validate against the schema and preserve all unrelated bindings and properties.
3. Save a compare-and-swap design revision (reject stale edits); retain history and restore a prior revision when needed.
4. Apply the approved revision to the local beta. Local beta is not production. Refresh the visible panel without HA restart, and verify appearance on the real device. Do not automatically publish production or operate equipment.
5. Only change engine code if the design contract cannot express the requested capability or the renderer has a genuine bug. Expose the new parameters and add tests in that same engine release. Subsequent tuning should be design edits.

The local beta publisher stores current and previous designs atomically in HA storage, using independent local revision identifiers. Its admin-only `read_beta_design` and `patch_beta_appearance` services support direct local appearance revisions with exact expected revision and bounded schema-validated patch. Example patch JSON: `{"card_id":"seat-climate","patch":{"preconditionIdleContrast":0.95,"preconditionWidth":20}}`. Omit card_id for global appearance; `clear` removes named overrides. The service validates the complete updated design, retains the hosted source revision as provenance and changes only the local revision. `rollback_beta` restores the immediately preceding local revision. Idle visible panels check for new revisions every five seconds; active dialogs and interactions defer automatic replacement. No package install/restart is needed after the capability release is installed.

The transport-neutral draft service (`design-service.mjs`) exposes schema discovery, read, validation, sparse `patch_appearance`, layout, replace, simulation, history, restore and export. Hosted durable history and local immediate rollback are distinct. **Deployment boundary:** prior hosted schema lag was observed; the hosted draft and local publisher now both respond, with matching source-revision readback in one installation on 2026-12-16. Matching revision alone does not prove support for every new appearance field. Discover the actual schema and installed renderer capabilities before editing or publishing. The new local edit path works independently after installation, but is not a synchronized cloud draft. Do not overwrite a locally refined beta with an older hosted draft; read/export the actual beta, reconcile its appearance into the hosted draft once compatible, then publish explicitly. Do not imply that merging GitHub code updates the hosted service. Keep live mappings and credentials private and the hosted tools free of equipment control or production deployment.

## Implementation and verification

`store.mjs` uses atomic JSON writes with revision checks; `studio-server.mjs` serves the optional local Studio, `mcp.mjs` is stdio, and the hosted adapter uses the same transport-neutral design contract when deployed. `render.mjs` creates stable DOM per configuration and updates relevant state only. `build.mjs` bundles dependency-free renderer modules; the HA beta integration packages the same schema and renderer. No arbitrary code from a design document is executed.

Release acceptance: unchanged older designs retain their intended appearance; global inheritance and sparse overrides resolve predictably; bounded visual fields reject invalid inputs; editing a card's appearance cannot alter bindings or actions; stale writes fail; previous local and hosted revisions are recoverable within their respective retention limits; shared schema and packaged assets agree. Native target-device testing remains required for interaction latency, accessibility, visual appearance and live publication.

Product acceptance is stronger than passing a build: a request such as “make the precondition button a little clearer” or “reduce the battery popup texture” should be expressible and verifiable as a design revision, with the **same installed engine version** and no equipment calls. A change to intent policy belongs outside Living UI. Track the fraction of ordinary visual edits that require engine releases; repeated releases for visual tuning indicate architecture drift.

## Next priorities

- Deploy compatible hosted design-service/schema and preview, verify persistence and cross-client edits with the Mac off, and reconcile the local beta draft without losing refinements.
- Expand supported spatial control types and parameterization as hardware arrives; reuse zone/occupant concepts rather than adding discrete device toggles.
- Add explicit responsive interface profiles, selectable icon families/assets, visual regression and contrast checks, and broader device testing when the core design-revision loop is verified.
- Maintain independent local vehicle controller authority and an explicit beta-to-production boundary.

Related: [ChatGPT-first direction](CHATGPT_FIRST.md), [Marketplace installation](MARKETPLACE.md), [testing](TESTING.md).

Seat popup settings expose `seatIdleTint`, `seatSelectedTint` and `seatBorderMode` as inherited editable parameters. Defaults are 18% idle tint, 30% selected tint, and selected-only colored borders. Pending requests retain a distinct dashed outline. The selected-state signal remains the existing controller request/feedback contract; visual changes cannot change it.

## Content popup appearance profile

Power brief and cabin climate opt into the common content-popup profile. It defines label/title/value typography, border weight and contrast, radius, highlight/shadow strength and mobile bottom gap separately from floor-plan and seat settings. Rounded corners and safe-area-aware bottom spacing prevent clipped iOS edges; overflow remains scrollable. Nested material texture is half the popup background strength. `detailTextureStrength` defaults to 0.16. `popupClimateIdleTint` and `popupClimateSelectedTint` express available vs selected modes without changing confirmed-state semantics. `popupPowerEnergyLayout` switches Today between plain rows and tiles. All fields inherit from the global theme and accept scoped overrides via existing appearance patch services; no equipment binding or command changes. Historical v0.1.20 scope: seat and preconditioning styling were not opted into that release; later releases align the seat popup and keep the spatial preconditioning face independently adjustable.

Power source tiles and climate ambient tiles, setpoint buttons and mode buttons share the popup segment material. `popupAmbientStyle` selects material segments or plain readings; `popupSegmentTextureStrength` scales the inherited detail texture for nested material surfaces, preserving a common visual language. Both are editable without an engine release after installation.

## Shared appearance families (v0.1.22)

Every reusable visual element must join a semantic appearance family rather than define a private material. These roles are composable CSS classes resolved by `appearance.mjs` in each shadow root:

| Family | Shared role | Editable properties |
|---|---|---|
| Popup | `lu-dialog[data-popup-profile]` | Existing popup radius, label/title/value sizes, texture, edge, reflection, shadow and safe-area gap |
| Material segment | `lu-segment` | segmentEdgeWidth, segmentEdgeContrast, segmentRadius, segmentPadding, segmentGap, popupSegmentTextureStrength |
| Interactive control | `lu-button`, `lu-button-face` | buttonEdgeWidth, buttonEdgeContrast, buttonRadius, buttonMinHeight, buttonTextureStrength, buttonIdleTint, buttonIconScale |
| Selection | `lu-selectable` and the precondition active face | selectedEdgeWidth, selectedEdgeContrast, buttonSelectedTint for heat/vent and climate mode buttons |
| Typography | `lu-title`, `lu-label`, `lu-value`, `lu-primary-value` | Existing popup typography, readingScale |
| Icons | `lu-icon`, `lu-icon-path` | Existing iconScale/iconStroke and buttonIconScale |
| Status | `lu-status`, pending selectable state | statusTextSize, statusPendingOpacity; existing semantic colors and state rules |

Global values are inherited; card-scoped overrides are exceptional. New group fields are optional; absent values retain existing per-role/context defaults, including the carefully tuned precondition face. Explicit group fields override legacy local styling defaults for that role; clear the group field to restore inheritance/fallback. Preserve specialized spatial hit geometry, seat artwork, controller binding and state acknowledgement. The fixed spatial precondition touch target remains 44px; group minimum height applies to popup controls. The seat popup adopts the common safe-area-aware popup profile. Plain readings and energy rows remain deliberate layout variants rather than fake buttons. No appearance field may infer a selected state, hide a fault or change an equipment command.

Acceptance: a global segment border edit applies to the battery summary, power source tiles, thermostat summary and ambient temperature tiles; a global button edit applies to supported climate and seat buttons and the precondition face where spatial constraints permit. New components must reuse the roles and tokens; justify any special case. Tests verify sparse inheritance, validation, clearing, CSS role assignments and packaging. Native iOS visual verification remains required.

### Popup material parity

A component's placement in a shadow root must not alter the effective theme. `themeVars` detects a common-profile dialog and clears inline declarations for profile-owned tokens (edge width, detail size, reflection, inset and bevel). The profile itself then supplies the same values as a dialog inheriting tokens from its host. Both paths use the same recessed material functions. `popupBevelStrength` (0–1, default 1) controls the bevel independently of reflection and inset strength. No component may override profile-owned tokens inline. This prevents direct-theme power dialogs from diverging from inherited climate/seat dialogs. Test both paths and verify rendered parity on a device.

### Popup appearance authority (v0.1.24)

Power, climate, seat and administration dialogs all use the common profile, including frame width, side margins, content padding, title weight, close control, safe-area spacing and material. All popup buttons share disabled, selection and pending rules; seat no longer has a separate selected background. Inner bevels follow the actual face radius, rather than the dashboard radius. Compact temperature arrows use a named step layout; the seven-position seat selector preserves its layout and responsive gap, and the seat image is still a specialized illustration. Power metrics use a shared soft or plain metric role, not private material styling. The common profile exposes popupMaxWidth, popupSideGap, popupHeaderGap, popupSectionGap, popupTitleWeight, popupCloseSize, popupCloseContrast, buttonDisabledOpacity and metricSurfaceOpacity in addition to existing groups. Card-specific overrides remain deliberate exceptions. The preconditionFaceShadow token permits moving a legacy seat-card shadow override to the spatial button without affecting the seat popup. Do not remove the existing override until the installed renderer supports the new token; preserve the actual user-tuned value when migrating. No controller changes. Browser regression checks compare computed appearance in actual popup DOMs using the same theme rather than assuming shared class names guarantee visual parity.

## Developer Console foundation (v0.1.26)

The admin-only Developer Console is a second panel in the existing HA integration, at `living-ui-developer`. No new runtime service, database, credentials, controller or publication channel. The profile resolver reads the existing schema-v1 mobile document unchanged and resolves shared theme plus sparse profile override. Developer composition consists of overview, interface design and diagnostics workspaces; mobile composition remains the published cards. Persisted independently editable layouts, profile-specific revisions and cabin/dial adapters are subsequent capabilities, not part of this release.

The desktop editor reads the exact local revision, supports validated sparse global/card appearance patches and clearing overrides, shows a draft before explicit Apply, and uses the existing admin-only compare-and-swap service. It checks the resulting design against its draft; concurrent changes are rejected by the existing revision gate. Restore uses the existing one-step local rollback, not a new history store. Refresh does not discard dirty edits. Preview instantiates the actual packaged mobile renderer with an isolated in-memory transport, never the real HA object. All equipment service requests are rejected; preview card intent handlers are guarded. Live snapshots contain only relevant bound entities; simulated scenes populate existing binding IDs and never modify HA. Dialogs use the desktop browser viewport. The overview uses existing configured power bindings and semantic climate/seat derivations; diagnostics list bound entities and native update/automation states and report last-updated timestamps without claiming sensor freshness. No new policy or control authority. Browser acceptance checks the actual packaged panels, draft/apply/rollback with a mock HA service, preview isolation and simulation. Native HA installation/authentication and iOS/mobile regression acceptance remain required.

## Editable desktop composition (v0.1.27)

The Developer Console's Vehicle overview is now a persisted independent desktop composition rather than a hardcoded metric list. The Desktop layout workspace edits the actual shared renderer cards: add read-only entity cards, copy mobile cards without their actions, reorder, remove, rename, resize to quarter/third/half/two-thirds/full width, and edit validated card definitions. The renderer uses a responsive twelve-column grid. Desktop theme and per-card overrides inherit the mobile document's shared vehicle theme, with explicit clearing to restore inheritance. Preview uses read-only state, not the actual HA control object. Existing mobile appearance editor remains unchanged.

A separate native HA Store key `living_ui_publish.desktop` retains current/previous profile and revision, with admin-only `read_desktop_profile`, `save_desktop_profile` and `rollback_desktop_profile` services. Each profile contains a schema-v1 design (sparse theme and standard cards) plus a width map keyed by card ID. It uses the existing release validator, disallows navigation/actions and limits widths. Stale writes are rejected. Before the first save the default desktop is derived from the current mobile cards and configured power readings; restoring that initial state resumes inherited defaults, not a frozen snapshot. Subsequent saved versions restore the exact preceding saved profile. Desktop changes never rewrite the mobile document. No migration or new backend dependency. The desktop diagnostics and editor shell remain purpose-built workspaces. No arbitrary custom CSS/HTML, equipment execution or floor-plan geometry editing. Native installation/visual acceptance remains separate.
