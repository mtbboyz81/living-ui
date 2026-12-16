# Living UI — local beta publication bridge

Status: experimental beta. The publisher is installed in an owner HA instance and read-only status has confirmed a published local revision matching the hosted source revision (2026-12-16). Full acceptance remains pending. The manual installation procedure below is historical for chatgpt-first-v0.3; use the current [Marketplace integration instructions](MARKETPLACE.md) for new installations. Production release and physical-operation safety are separate.

## Design
ChatGPT reads and validates a draft with Living UI MCP. With explicit owner approval, ChatGPT reads the HA publisher status, then sends the exact approved snapshot to the HA admin-only action through the existing Sprinter HA Native connection. Home Assistant validates the envelope and generated schema, saves a versioned local copy via Store, and retains the immediately previous release. No Site-to-HA network link, cloud credential, public webhook or polling is required. Publication is data only; renderer code changes still require separate reviewed installation. No live vehicle data is copied to the Site.

The existing renderer is reused inside a single panel card, served locally. Its child components receive the real HA hass object and respect existing HA user permissions and controls. Publishing itself does not call any equipment service. The card requests the beta design through an authenticated WebSocket command; it refreshes on mount or by tapping Refresh design. It is deliberately not a push subscription in this first milestone. An existing renderer version mismatch fails safely. If refresh fails, the previously rendered layout remains until the page is closed. No remote assets or navigation actions accepted for this first beta. Existing production dashboard stays unchanged.

## Build
From this branch: npm test; npm run build; node src/build-ha-beta.mjs. Run python -m pip install jsonschema==4.25.1 and python -m unittest discover -s tests -p test_ha_beta.py. CI builds the installable artifact. The package includes generated design schema and bundled renderer; do not copy the source custom_components folder alone.

## One-time installation (after CI and backup)
1. Download the ha-beta artifact from the successful branch workflow. Extract and copy its custom_components/living_ui_publish folder to /config/custom_components/ and www/living-ui/living-ui-published.js to /config/www/living-ui/ using existing trusted local access. Never put design JSON, HA tokens or private mappings under www.
2. Add a top-level living_ui_publish: entry to configuration.yaml (merge without replacing existing content). Check configuration and take a backup. Restart Home Assistant only with owner approval while parked and not relying on HA for critical operation.
3. Add /local/living-ui/living-ui-published.js?v=0.1.0 as a JavaScript module in Settings > Dashboards > Resources. If a separate legacy Living UI renderer is already installed, ensure its version is 0.2.0-beta.1; an incompatible legacy resource may register the same custom element first. Do not upgrade the production resource without separate testing; if conflicting, stop and resolve before proceeding.
4. Create a new manual dashboard named Living UI Beta, distinct from the existing dashboard. Paste published-beta-dashboard.yaml into its raw configuration editor. Open in HA iPhone app. Initially it says no published design.
5. Discover living_ui_publish.status, publish_beta, rollback_beta using Sprinter HA Native MCP. Check whether its credential can invoke admin-only actions and pass the full JSON string unchanged. If not, test via HA Developer Tools > Actions; do not relax admin checks or expose a webhook.
6. Verify every entity binding on actual HA first. The hosted starter design has placeholder IDs. Prepare a private vehicle-specific draft or map bindings before publishing. Never upload real identifiers to this public repository. First publication expected_revision = empty; use actual installed revision from status thereafter.

## Action payload contract
living_ui_publish.status: no data; returns local revision, source revision and renderer version.
living_ui_publish.publish_beta: expected_revision is local status revision (not cloud source revision); release_json is JSON.stringify({source_revision: approved draft revision, renderer_version: "0.2.0-beta.1", design: approved validated design}).
living_ui_publish.rollback_beta: expected_revision is current local status revision. Reinstates previous local release and retains displaced release for recovery. Each local change receives a fresh revision.
Status response after write and independent status read must agree before claiming publication. A failure or missing response requires re-reading status, not blind retries.

## Acceptance
- Verify the integration starts on installed HA version; check admin-only actions and authenticated read, confirm unauthenticated access denied.
- Publish a validated draft with verified live bindings, open beta dashboard in HA phone app, compare revision and visual state.
- Make an obvious reversible visual-only change via Living UI MCP, preview, approve and publish; tap Refresh design and confirm visual difference on iPhone. Verify no production view changed.
- Reject stale local revision, bad JSON, invalid schema, wrong renderer version and remote assets; verify old release remains.
- Roll back and confirm restored appearance, restart HA with approval and verify stored release. Disable WAN while maintaining HA LAN access and confirm interface still works.
- Test all of the above before considering automatic refresh, production channel, or expanded profiles.
