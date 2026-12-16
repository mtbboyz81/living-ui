# ChatGPT-first Living UI — approved development direction

## Product intent
ChatGPT on web, iOS and desktop is the primary conversational interface for designing and maintaining Living UI. No Codex, Mac process, browser site-tool registration, or separate IDE may be required for ordinary design work. Native voice interaction is an acceptance target, not a confirmed capability. Preserve the original Living UI palette, materials, typography and low-animation visual style; refine rather than replace them. Studio remains an optional visual companion.

## Architecture
- Retain the current dependency-free web renderer and collaborative Studio. Phone, dashboard and desktop share components; the ESP32 dial uses its existing LVGL/C++ renderer, local input and direct equipment adapters.
- Introduce shared semantic vehicle contracts, capability metadata, design tokens, assets and interface profiles incrementally. Existing schema v1 remains readable; migrate with tests, not wholesale replacement.
- Use a transport-neutral design service with typed tools; the hosted MCP adapter and local Studio eventually use the same service and durable revision store. Git remains the engineering source of truth; draft saves are distinct from reviewed releases.
- First target is a private account-accessible Sites-hosted MCP plugin. Hosting requires the Sites MCP server skill/backend and account connection; never expose the existing loopback Studio, credentials or HA administration to the internet. No duplicate local plugin as a workaround.
- Private vehicle mappings and telemetry stay private; the public framework contains only generic example data. Hosted design previews use simulations by default. The design service never operates equipment, flashes firmware or deploys to production.
- Home Assistant supervises vehicle policies and data; local controllers retain essential independent operation. Publishing requires separately authorized deployment, a tested artifact and rollback path.

## Milestone A: conversation-first connectivity
1. Implement reusable design tool service and test revision conflict, validation, restoration and simulation behavior.
2. Provision private hosted storage with atomic compare-and-swap, authenticated user isolation and durable revision history. Wire the service to the documented Sites MCP transport. Never use volatile memory as production storage.
3. Expose read_design, get_design_schema, patch_theme, set_card_layout, simulate_design, list_revisions, restore_revision and export_dashboard. Provide in-chat previews using the existing renderer when supported; otherwise return an explicit preview link and distinguish it from an in-chat app.
4. Verify same plugin and persisted design across ChatGPT web, iOS and desktop with Mac off. Verify actual voice tool invocation; do not infer it from text tool support.
5. Only after acceptance, expand to shared tokens/assets, full vehicle scenarios, four interface profiles and embedded asset builds.

## Acceptance script
- Read the initial draft and revision in web ChatGPT.
- On iOS, request a small reversible visual change to the battery component; validate and save using the observed revision.
- On desktop, read the same saved revision and show a simulated preview.
- Try a stale write from another session; it must be rejected without losing either user's draft.
- Restore the original design and verify a history entry remains. Compare the two revisions.
- Repeat a safe edit through voice where supported. Confirm no physical command, live HA write or production deployment occurred.
- Verify authentication, cross-account isolation, persistent storage after restart, no secrets in outputs and no dependency on Mac/Codex.

## Current boundary
The original branch implemented the transport-neutral foundation. Subsequent development has a working private hosted design read path and a local HA beta publisher; matching source-revision status was observed in one installation on 2026-12-16. This does not establish full current schema compatibility, cross-client/voice acceptance, durable history or security isolation. Verify actual hosted and local capabilities and revisions; a GitHub merge does not update either installed adapter automatically.

## Design revision first (2026-12-16)

The architecture is explicit in [ARCHITECTURE.md](ARCHITECTURE.md). The renderer must expose visual decisions as bounded editable parameters rather than require a software release for tuning. Engine releases add capabilities or fix defects; the Sprinter controller thread owns policy and equipment. The local beta supports revision-protected appearance patches without a restart after the new capability is installed. Hosted schema/renderer deployment and synchronization are separate from the GitHub merge; the current hosted adapter still needs upgrading. A successful design iteration changes only the design revision and preserves the installed engine version, device bindings and safety behavior.

## Interface identity and expansion

Living UI is the underlying shared system; Mobile Dashboard is the current phone interface. See [the interface portfolio](ARCHITECTURE.md#interface-portfolio-and-naming-2026-12-16) for Developer Console, Cabin Dashboard and Dial. Introduce explicit interface profiles and independent compositions over a single shared theme before adding new panels. Preserve current routes, revisions, permissions and local controller fallback. Desktop should reuse Studio and the renderer; embedded rendering remains a separate native adapter. No new interface or dial deployment is implied by the name change.
