# Living UI agent instructions

- Treat `design.json` as the user's editable design, and inspect it before making changes. Use `get_design_schema` and `read_design`; validate and use exact revision for writes. Do not edit generated `dist/` manually. Preserve entity bindings, card IDs and safety semantics unless explicitly asked to change them.
- Design for the human's intent: calm default, proportional visual fill, meaningful edges, essential numbers only; no decorative continuous animations. Use the same semantic colors across dots, chips, surfaces and overlays. Never use color alone to express a warning or unavailable state.
- Use the shared renderer. Do not duplicate CSS across cards or generate arbitrary JS/CSS expressions from user configuration. Configuration is data, not executable code.
- Prefer minimal changes, validate before and after, simulate charge/discharge/idle/low/critical/unavailable, run tests, rebuild and report what changed. Do not overwrite another revision. Use preview first; production HA deployment requires explicit user approval.
- No device commands in the design MCP. Preserve local controller safety; do not embed hardware actions in a theme or arbitrary code in card configs. Never infer a missing measurement is zero. HA entity IDs must be verified on the actual server before deployment.
- Keep frontend lightweight: no polling, no continuous animation, static artwork independent of dynamic overlays, skip unrelated entity updates. Measure performance on target iPhone and HA before making claims.
