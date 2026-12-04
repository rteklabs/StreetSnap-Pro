# StreetSnap Pro 0.1.6

Lightweight MV3 extension for desktop Opera/Chrome. Live URL-reported heading, share link, optional authorized native screenshot with best-effort DOM control hiding. No runtime dependencies, no remote services.

**Important:** Google prohibits ordinary Street View screenshots and offline copies, even with attribution. Use a Maps link or embed for normal property marketing. Capture is disabled until you confirm an independent permitted basis. This does not grant rights. The extension cannot guarantee removal of markers drawn inside the imagery renderer or verify every credit.

## Install
Extract or clone, open `opera://extensions` or `chrome://extensions`, enable Developer mode, Load unpacked, select `extension/`. Open Street View and click the toolbar icon. Use the floating gear to configure PNG/JPG, compass and permission acknowledgement. Click Snap when authorized. Files go to the browser download directory under `StreetSnap Pro/`. No custom installation or administrator access needed.

## Development
`node --test tests/*.test.cjs` runs pure and mocked worker tests. `tests/browser_test.py` is an optional synthetic Chromium test; real browser launch was not completed in the authoring environment. Live consumer Maps DOM and Opera compatibility remain unverified. See [AGENTS.md](AGENTS.md) for architecture, maintenance, storage paths, permissions, policy, limits and release checklist.

## Updates
Clone the public repository or download its source ZIP. For an existing clone, run `git pull --ff-only origin main`, reload the extension in the browser extensions page, refresh Google Maps and click the toolbar icon again. v0.1.2 supports variable numeric panorama URL tokens with POV fields (including observed `45a` and `46a`) and reports activation errors in the action tooltip and service worker console. A `!` badge indicates an activation error; pin and hover the icon for details. A `MAP` badge indicates the toolbar was injected on a non-panorama Maps page. Live capture remains unverified. No store release yet.

v0.1.3 moves the toolbar below Google Maps' top controls, adds conservative viewport-sized canvas recognition, and adds Settings > Copy diagnostics for scene/credit/control counts without location or imagery. Edge toolbar is confirmed by owner; capture and Opera activation still require live validation.

v0.1.4: actual Edge download confirmed but clean capture failed. Updated consumer Maps control selectors and added temporary visual-only Preview clean view. Collapse the native left Maps sidebar before capture; no save for split layouts or zero recognized removable controls. Attribution remains protected; inspect actual saved output and use diagnostics for remaining controls.

v0.1.5 refines generic Google Maps branding detection and adds per-element protection reasons and read-only overlay structure to Copy diagnostics. Actual clean capture remains unverified.

v0.1.6 adds actual consumer Maps container selectors from owner diagnostics for location card, minimap, right-side controls and imagery tray. Existing credit and canvas protection remains. Live clean-view results still require verification.

v0.1.7: Settings > Inspect marker lets you select a remaining overlay and copy a structural hit-test report. Escape cancels; no capture or automatic removal occurs. A canvas-only hit does not establish renderer-baked graphics.

v0.1.8 adds pointer-transparent geometry candidates to Inspect marker reports; no automatic marker removal.

v0.1.9: Snap allows a 3.5-second settling period before capture; move the pointer into browser chrome and keep the panorama stationary. Transient POI markers may disappear, but this is not guaranteed. No camera rotation is performed.
