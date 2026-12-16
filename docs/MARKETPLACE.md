# Marketplace distribution — v0.1.1

The main living-ui repository remains the engineering source and original dashboard card distribution. Home Assistant Marketplace supports one item type per repository, so the beta publishing integration must use a separate public distribution repository, proposed name living-ui-ha. This avoids changing the existing card's update channel. No vehicle-specific data belongs in either public repository.

## Build and distribution
Run npm test, npm run build, and node src/build-marketplace.mjs. The dist/marketplace directory is the root of a self-contained integration repository. CI creates a living-ui-marketplace artifact. Copy its CONTENTS into the root of a dedicated public GitHub repository; do not put dist/marketplace itself in that repository. The distribution contains bundled frontend code and schema inside custom_components/living_ui_publish plus hacs.json and README.md. Use releases with manifest-matching versions for updates. No catalog submission required.

## Install
Add the distribution repository URL in Settings > Marketplace > Add from link as an integration. Install; restart HA when prompted while parked. In Settings > Devices & services add Living UI Beta. Setup automatically registers a separate administrator-only Living UI Beta sidebar panel, served from the local integration folder. No YAML or Lovelace resource edits. Existing dashboards and legacy custom element names remain untouched. Removing the config entry removes the sidebar and services but retains the local design store.

## Test and limitations
Follow the acceptance checklist in HA_BETA_PUBLISH.md, substituting automatic sidebar setup for the old manual card installation. Initial beta deliberately restricts read and publish access to administrators. CI checks the assembled package and local schema/rollback logic. Real HA setup, sidebar navigation, authenticated websocket, MCP admin action access, offline restart, and iPhone rendering require live acceptance. Do not use beta as the sole control interface. The renderer still receives live HA data, but private drafts and publishing snapshots remain separate from the generic code.
