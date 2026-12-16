# Verification

- Node 22.16: 10 model/configuration tests passed (signed watts, idle vs unavailable, low reserve, brightness scaling, invalid values, duplicate IDs, theme merge, dependency extraction and dashboard export).
- Local MCP: subprocess JSON-RPC initialize, eight tools, read, write theme, stale revision rejection and invalid patch rejection passed using temporary design file.
- Local HTTP: `GET /api/design` returned design and revision. Browser navigation was blocked by environment administrator, so the full HTTP studio browser flow was not tested.
- Chromium: standalone HTML rendered all six cards with no page errors; charge to discharge simulation, no update to unrelated climate card, unavailable display, preset selection and card tap detail verified. This was an inline HTML browser test, not live HA or Safari.
- The preceding results are historical local tests. By 2026-12-16 a private hosted read path and installed HA beta publisher status had been observed with matching source revision. Full device/control verification, physical acceptance, cross-client/voice testing and measured FPS/latency benchmark remain separate and incomplete. The sample dashboard, HA more-info/hash navigation, actual card layout, target image overlay alignment and all live HA behavior require validation on the Sprinter.
