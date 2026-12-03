# StreetSnap Pro 0.1.0

Lightweight MV3 extension for desktop Opera/Chrome. Live URL-reported heading, share link, optional authorized native screenshot with best-effort DOM control hiding. No runtime dependencies, no remote services.

**Important:** Google prohibits ordinary Street View screenshots and offline copies, even with attribution. Use a Maps link or embed for normal property marketing. Capture is disabled until you confirm an independent permitted basis. This does not grant rights. The extension cannot guarantee removal of markers drawn inside the imagery renderer or verify every credit.

## Install
Extract or clone, open `opera://extensions` or `chrome://extensions`, enable Developer mode, Load unpacked, select `extension/`. Open Street View and click the toolbar icon. Use the floating gear to configure PNG/JPG, compass and permission acknowledgement. Click Snap when authorized. Files go to the browser download directory under `StreetSnap Pro/`. No custom installation or administrator access needed.

## Development
`node --test tests/*.test.cjs` runs pure and mocked worker tests. `tests/browser_test.py` is an optional synthetic Chromium test; real browser launch was not completed in the authoring environment. Live consumer Maps DOM and Opera compatibility remain unverified. See [AGENTS.md](AGENTS.md) for architecture, maintenance, storage paths, permissions, policy, limits and release checklist.

## GitHub
After extracting, use a terminal in this directory. With GitHub CLI installed and authenticated:

```powershell
git init -b main
git add .
git commit -m "Initial StreetSnap Pro MVP"
gh repo create rteklabs/StreetSnap-Pro --private --source=. --remote=origin --push
```

If you prefer GitHub web, create an empty private repository named StreetSnap-Pro, then run `git remote add origin https://github.com/rteklabs/StreetSnap-Pro.git` and `git push -u origin main` after the commit. Do not overwrite an existing repository. The source package is not yet published.
