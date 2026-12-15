# Graphite seat climate preview

Open [preview.html](preview.html) directly in a browser. It starts in Overhead view and includes the shared renderer, validated theme and artwork. No server is needed.

If the browser restricts local files, run `node examples/graphite/serve.mjs` from the project root and open [the local preview](http://127.0.0.1:8766/) on this Mac. This serves only the preview and leaves the studio on port 8765 alone.

Edit `preview.template` and run `npm run build` from the repository root to regenerate the preview. For a separate copy, run `node examples/graphite/build.mjs Graphite.html`.

Tap a seat to try the dial's three ventilation levels, off and three heat levels. The ascending bars on the seat and in its controls show the selected level. The footer compares Flame, Sun and Waves without changing any levels. The sliders button opens camera options and simulated scenes, including a missing reading. Choose All active to see all three levels for both modes.

The static seat layers were rendered from the Elecrow Graphite V3 comfort seat model. Dial uses the 45° azimuth and 16° elevation from the climate screen. Cabin uses 31° and 34°, and Overhead looks down with the seat fronts toward the windshield. The seat positions stay fixed. The new four-place bench, dashboard and shortened cargo bay are visual references only.

This concept uses the same upholstery and simulated levels on all six seats. Verify the front and rear seat capabilities and entity bindings before integration. The example uses the existing Living UI overlay and preview events. The native read-only seat card shares the artwork, seating layout and indicators. Climate adjustments and design options exist only in the simulator. It does not change the saved vehicle card or communicate with Home Assistant.
