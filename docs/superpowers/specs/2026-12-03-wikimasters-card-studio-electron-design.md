# WikiMasters Card Studio — Electron desktop design

Date: 2026-12-03
Status: awaiting approval
Builds on: `2026-12-03-wikimasters-card-studio-design.md` (approved, implemented)

## Intent

Ship the finished card studio as a Windows desktop app with two artifacts:

- a standard installer (`WikiMasters-Card-Studio-Setup-1.0.0.exe`) with Start-menu
  and desktop shortcuts plus an uninstaller;
- a single-file portable (`WikiMasters-Card-Studio-1.0.0.exe`) that runs without
  installing.

The renderer, card CSS, assets, tests and export behaviour stay exactly as they
are today.

## Goals

- `npm run electron:dev` — Vite dev server + Electron window, with hot reload.
- `npm run electron` — build the web app and open it in Electron without packaging.
- `npm run dist` — build both Windows executables into `release/`.
- Clean desktop window: 1280×900, minimum 960×640, dark background, no menu bar.
- The card preview, uploads and PNG export work identically inside Electron.
- Secure defaults: no Node.js access in the renderer, no navigation to remote
  pages, no preload bridge.

## Non-goals

- Code signing / avoiding SmartScreen warnings.
- Auto-update, crash reporting, telemetry.
- macOS or Linux builds.
- Installer branding beyond the app name and icon.
- Changing the Vue app's behaviour or layout.

## Anti-goals

- Rewriting asset paths or introducing a router just to satisfy `file://`.
- Loading remote content or enabling `nodeIntegration` in the renderer.

## Constraints

- The built app references root-absolute URLs (`/card.css`, `/assets/...`), so
  `file://` loading would break. Serve `dist/` over loopback HTTP instead.
- `package.json` is ESM (`"type": "module"`), so Electron's main entry is
  `electron/main.mjs`.
- No new runtime dependencies: the static server uses only `node:http` and
  `node:fs`.
- Windows only; unsigned builds.

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| **electron-builder, NSIS + portable** *(chosen)* | One config produces both requested artifacts; converts the PNG icon; well-maintained. Adds a large dev-only toolchain. |
| electron-builder, portable only | Simpler output, but the user wants both, and the installer is the standard experience. |
| Electron Forge + Squirrel | Official-ish scaffolding, but Squirrel.Windows is legacy, has no portable target, and needs more config for the same result. |

The user chose **both artifacts**.

## Design

### Runtime shape

- `electron/main.mjs`
  - acquires a single-instance lock;
  - creates a `BrowserWindow` with `contextIsolation: true`, `sandbox: true`,
    `nodeIntegration: false`, no preload, `backgroundColor: '#0c0d0c'`;
  - in development (`VITE_DEV_SERVER_URL` set) loads that URL;
  - otherwise starts the loopback server against `dist/` and loads
    `http://127.0.0.1:<port>/`;
  - denies window-open and external navigation;
  - hides the application menu;
  - closes the server on `before-quit`.
- `electron/static-server.mjs`
  - a small static file server bound to `127.0.0.1` on an ephemeral port;
  - serves only files under the given root, with `index.html` for `/`;
  - maps `.html`, `.js`, `.css`, `.json`, `.png`, `.jpg`, `.jpeg`, `.webp`,
    `.svg`, `.woff2`, `.ico` to MIME types;
  - rejects traversal attempts (`..`, encoded or not) and unknown files with 404.
- `scripts/electron-dev.mjs`
  - spawns Vite on port 5173, polls until it responds, then spawns Electron with
    `VITE_DEV_SERVER_URL`;
  - kills both children when either exits or on Ctrl+C.

### Packaging

`electron-builder` config in `package.json`:

- `appId: com.local.wikimasters.cardstudio`
- `productName: WikiMasters Card Studio`
- `directories.output: release`
- `files: dist/**, electron/**, package.json`
- `win.target: [nsis, portable]`, `win.icon: build/icon.png`
- NSIS: assisted installer, choose install directory, artifact
  `WikiMasters-Card-Studio-Setup-${version}.${ext}`
- Portable: artifact `WikiMasters-Card-Studio-${version}.${ext}`

`build/icon.png` is generated once from `public/assets/logo.webp` at 512×512 with
transparent padding; generated file is committed. If electron-builder rejects the
PNG for Windows, also commit a multi-size `.ico`.

### Scripts and dependencies

```json
{
  "main": "electron/main.mjs",
  "scripts": {
    "electron:dev": "node scripts/electron-dev.mjs",
    "electron": "npm run build && electron .",
    "dist": "npm run build && electron-builder --win"
  }
}
```

Dev dependencies: `electron`, `electron-builder`. No runtime dependencies added.

### Testing

- Unit tests for `electron/static-server.mjs` in a Node-environment Vitest file:
  serves `index.html` at `/`, correct MIME types, serves nested assets, returns
  404 for missing files, and blocks `..` and `%2e%2e` traversal.
- Existing 46 web tests keep passing.
- `npm run build` still produces `dist/` including `demo.html`.
- `npm run dist` produces both executables in `release/`; verify names and
  non-trivial size.
- Manual smoke test: launch the portable exe, confirm the window opens on the
  Einstein card, switch an example, export a PNG, close the window. Also launch
  the installed build once.

## Verification

- `npm test` — all suites pass.
- `npm run dist` — NSIS + portable artifacts exist.
- Portable exe opens the studio at 1280×900 with the card rendered and fonts
  loaded; export writes a PNG.
- No renderer Node access, no remote navigation, server only on loopback.

## Builder calls (mine, not the user's)

- Loopback HTTP server instead of rewriting asset URLs.
- ESM main process to match the repo.
- No preload/IPC: the renderer needs nothing from the main process.
- Hide the menu; keep the default devtools shortcut available only in dev.
- Generate the icon from the existing logo rather than shipping the default
  Electron icon.
