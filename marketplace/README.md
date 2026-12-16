# Living UI Beta

Experimental local Home Assistant publishing companion for Living UI. Requires Home Assistant 2026.12 or newer. The public code contains no private vehicle design, credentials or telemetry.

## Setup
In Home Assistant Marketplace choose Add from link and add the URL of this distribution repository as an integration. Install, restart when prompted, then add Living UI Beta under Devices & services. The administrator-only Living UI Beta sidebar page appears automatically. It is empty until an approved draft is published.

No YAML, Lovelace resource registration, or SSH is required. Existing dashboards are untouched. This is a beta, not a production deployment.

## Publication
Use the Living UI design service to read and validate an approved revision and the existing Home Assistant connection to call living_ui_publish.status, publish_beta, and rollback_beta. The design remains locally available without WAN connectivity. The sidebar Refresh design button loads the installed revision. Check entity bindings before publishing; design examples contain placeholder entity IDs.

Source and issues: https://github.com/mtbboyz81/living-ui/tree/marketplace-integration-v0.3
