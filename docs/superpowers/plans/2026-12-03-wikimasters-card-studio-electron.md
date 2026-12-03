# WikiMasters Card Studio Desktop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wrap the finished Vue card studio in Electron and ship both a Windows NSIS installer and a portable `.exe`, without changing the renderer.

**Architecture:** Electron's ESM main process serves `dist/` from a loopback-only static server and loads it in a sandboxed window; in development it loads the Vite server instead. electron-builder packages both Windows targets with an icon generated from the existing logo.

**Tech Stack:** Electron, electron-builder, Vue/Vite (existing), Vitest, Node `http`/`fs`.

**Spec:** `docs/superpowers/specs/2026-12-03-wikimasters-card-studio-electron-design.md`

## Global Constraints

- Windows only; both `nsis` and `portable` targets.
- Renderer stays unchanged: no asset-path rewrites, no router, no preload bridge.
- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`; deny window-open and external navigation.
- Static server binds `127.0.0.1` only, serves only under `dist/`, and uses no runtime dependencies.
- Product name `WikiMasters Card Studio`, appId `com.local.wikimasters.cardstudio`, output `release/`.
- Artifact names: `WikiMasters-Card-Studio-Setup-${version}.${ext}` and `WikiMasters-Card-Studio-${version}.${ext}`.
- Unsigned builds; SmartScreen warnings are accepted and documented.

## File Structure

- `electron/static-server.mjs` — loopback static file server, returns `{ url, port, close }`.
- `electron/main.mjs` — app lifecycle, window, security policy, dev/prod loading.
- `electron/static-server.test.mjs` — Node-environment Vitest coverage.
- `scripts/electron-dev.mjs` — starts Vite, waits, starts Electron, cleans up.
- `scripts/make-icon.mjs` — generates `build/icon.png` and `build/icon.ico` from `public/assets/logo.webp`.
- `package.json` — `main`, scripts, electron/electron-builder/ sharp dev deps, builder config.

## Review Focus

- **Path traversal:** `/../package.json`, `/%2e%2e/...`, and null bytes must never leave `dist/`; return 404 without leaking file contents.
- **Packaged asset loading:** hashed JS/CSS, `card.css`, fonts, rarity frames and example portraits must load through the loopback server after packaging (manual exe smoke test).
- **Dev workflow failure:** if port 5173 is occupied or Vite dies, the dev script must kill Electron and exit non-zero rather than hang.
- **Window readiness:** the window appears once the page is ready, at the configured size, and a second launch focuses the first instance.
- **Stale assets:** server responses use `Cache-Control: no-store` and correct MIME types so an upgraded app does not render an old shell.
- **Unsigned build:** SmartScreen warning is documented; no signing secrets are introduced.

---

### Task 1: Loopback static file server

**Files:**
- Create: `electron/static-server.mjs`
- Test: `electron/static-server.test.mjs`

**Interfaces:**
- Produces: `startStaticServer({ root, host = "127.0.0.1", port = 0 }) => Promise<{ url: string, port: number, close: () => Promise<void> }>`
- Serving rules: `/` → `index.html`; files under `root` only; GET and HEAD; 404 for missing/blocked; `Cache-Control: no-store`.

- [ ] **Step 1: Write the failing tests**

```js
// @vitest-environment node
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startStaticServer } from "./static-server.mjs";

let root, server;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "wm-static-"));
  await mkdir(join(root, "assets"), { recursive: true });
  await writeFile(join(root, "index.html"), "<h1>card studio</h1>");
  await writeFile(join(root, "assets", "app.js"), "console.log('ok')");
  await writeFile(join(root, "assets", "icon.webp"), Buffer.from([1, 2, 3]));
  await writeFile(join(root, "..", "outside.txt"), "secret");
  server = await startStaticServer({ root });
});

afterAll(async () => {
  await server.close();
  await rm(root, { recursive: true, force: true });
});

it("serves index.html at /", async () => {
  const response = await fetch(`${server.url}/`);
  expect(response.status).toBe(200);
  expect(await response.text()).toContain("card studio");
  expect(response.headers.get("cache-control")).toBe("no-store");
});

it("serves nested assets with the right MIME type", async () => {
  const js = await fetch(`${server.url}/assets/app.js`);
  expect(js.headers.get("content-type")).toContain("text/javascript");
  const webp = await fetch(`${server.url}/assets/icon.webp`);
  expect(webp.headers.get("content-type")).toBe("image/webp");
});

it("returns 404 for missing files", async () => {
  expect((await fetch(`${server.url}/missing.png`)).status).toBe(404);
});

it("blocks plain and encoded traversal", async () => {
  for (const path of ["/../outside.txt", "/%2e%2e/outside.txt", "/assets/..%2f..%2foutside.txt"]) {
    const response = await fetch(`${server.url}${path}`);
    expect(response.status).toBe(404);
    expect(await response.text()).not.toContain("secret");
  }
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run electron/static-server.test.mjs`
Expected: FAIL — cannot resolve `./static-server.mjs`.

- [ ] **Step 3: Implement `startStaticServer` in `electron/static-server.mjs`**

Use `node:http`, `node:fs`, `node:path`. Resolve each request path against `root` with `path.resolve`, decode with `decodeURIComponent` (catch malformed → 404), reject null bytes, and require the result to be `root` or start with `root + path.sep`. Serve `index.html` for `/`. Map `.html .js .mjs .css .json .png .jpg .jpeg .webp .svg .ico .woff2`; default `application/octet-stream`. Set `Cache-Control: no-store`, stream GET bodies, return headers only for HEAD, and resolve `close()` when the server has stopped.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run electron/static-server.test.mjs`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add electron/static-server.mjs electron/static-server.test.mjs
git commit -m "feat: add loopback static server for the desktop shell"
```

---

### Task 2: Electron window and dev workflow

**Files:**
- Create: `electron/main.mjs`, `scripts/electron-dev.mjs`
- Modify: `package.json`, `package-lock.json`

**Interfaces:**
- Consumes: `startStaticServer` from Task 1.
- Produces: `npm run electron:dev` (Vite + Electron) and `npm run electron` (build + Electron), window at 1280×900.

- [ ] **Step 1: Install Electron and add scripts**

Run: `npm install -D electron` (large download; allow several minutes). Add:

```json
"main": "electron/main.mjs",
"scripts": {
  "electron:dev": "node scripts/electron-dev.mjs",
  "electron": "npm run build && electron ."
}
```

- [ ] **Step 2: Implement `electron/main.mjs`**

Modules: `electron`, `node:path`, `node:url`, `./static-server.mjs`. Use `fileURLToPath(import.meta.url)` for the app directory. Acquire `app.requestSingleInstanceLock()`; on `second-instance`, restore/focus the window. Create the window with `width: 1280, height: 900, minWidth: 960, minHeight: 640, backgroundColor: "#0c0d0c", show: false, autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }`. Show on `ready-to-show`; `Menu.setApplicationMenu(null)`. When `process.env.VITE_DEV_SERVER_URL` is set, `loadURL` it; otherwise `startStaticServer({ root: join(appDir, "dist") })` and load its `url`. Deny `setWindowOpenHandler`; prevent `will-navigate`. Quit on `window-all-closed`; close the server on `before-quit`. Use `join(appDir, "dist")` where `appDir` is the repo root in dev and the asar root when packaged (`app.getAppPath()`), and guard a missing `dist` with a dialog.

- [ ] **Step 3: Implement `scripts/electron-dev.mjs`**

Spawn Vite via `process.execPath` and `node_modules/vite/bin/vite.js --port 5173 --strictPort` with inherited stdio. Poll `http://127.0.0.1:5173/` until a response or a 30 s timeout. Then spawn the Electron binary (`import electronPath from "electron"`) with `"."` and `VITE_DEV_SERVER_URL=http://127.0.0.1:5173`. If Vite exits early or the wait times out, print the reason, kill both, and exit 1. When Electron exits, stop Vite and exit with Electron's code; on SIGINT/SIGTERM, stop both and exit 0.

- [ ] **Step 4: Verify the shell**

Run: `npm run electron:dev` in the background, wait for Electron to start, confirm the process is running and no console error appears, then stop it.
Expected: window process stays up; Vite and Electron both exit when stopped.

Run: `npm run electron`
Expected: production build succeeds and an Electron window opens the studio.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json electron/main.mjs scripts/electron-dev.mjs
git commit -m "feat: run the studio in an Electron window"
```

---

### Task 3: Icon, packaging, and artifacts

**Files:**
- Create: `build/icon.png`, `build/icon.ico`, `scripts/make-icon.mjs`
- Modify: `package.json`, `README.md`, `.gitignore`

**Interfaces:**
- Produces: `npm run dist` → `release/WikiMasters-Card-Studio-Setup-1.0.0.exe` and `release/WikiMasters-Card-Studio-1.0.0.exe`.

- [ ] **Step 1: Generate the icon**

Install `sharp` as a dev dependency. `scripts/make-icon.mjs` reads `public/assets/logo.webp`, resizes to fit 512×512 on a transparent canvas, writes `build/icon.png`, and writes a PNG-compressed 256×256 ICO (ICONDIR header + one entry + PNG bytes) to `build/icon.ico`. Run `node scripts/make-icon.mjs` and verify both files exist and `icon.png` is 512×512.

- [ ] **Step 2: Configure electron-builder**

Add to `package.json`: `description`, `author`, and:

```json
"build": {
  "appId": "com.local.wikimasters.cardstudio",
  "productName": "WikiMasters Card Studio",
  "directories": { "output": "release" },
  "files": ["dist/**/*", "electron/main.mjs", "electron/static-server.mjs", "package.json"],
  "win": { "target": ["nsis", "portable"], "icon": "build/icon.ico" },
  "nsis": {
    "oneClick": false,
    "allowToChangeInstallationDirectory": true,
    "artifactName": "WikiMasters-Card-Studio-Setup-${version}.${ext}"
  },
  "portable": { "artifactName": "WikiMasters-Card-Studio-${version}.${ext}" }
}
```

Add `release/` to `.gitignore`, and script `"dist": "npm run build && electron-builder --win"`.

- [ ] **Step 3: Build the executables**

Run: `npm run dist`
Expected: both artifacts exist in `release/`, each larger than ~50 MB.

- [ ] **Step 4: Smoke-test the portable exe**

Launch the portable exe, wait for the window, confirm the card renders (Einstein default), switch to Ada Lovelace, export a PNG, and close the window. Confirm the export filename matches the card. Launch the installer once and complete installation, then launch the installed app.

- [ ] **Step 5: Commit**

```bash
git add build/icon.png build/icon.ico scripts/make-icon.mjs package.json package-lock.json .gitignore
git commit -m "feat: package Windows installer and portable exe"
```

---

### Task 4: Documentation and final verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document desktop usage**

Add a Desktop section: `npm run electron:dev`, `npm run electron`, `npm run dist`, artifact paths, unsigned SmartScreen note, and the fact that the renderer is served over loopback for asset compatibility.

- [ ] **Step 2: Final checks**

Run `npm test` (all suites), `npm run build` (dist includes `demo.html`), and `npm run dist` (both artifacts). Re-check `git status` is clean.

- [ ] **Step 3: Commit and integrate**

```bash
git add README.md
git commit -m "docs: document the desktop builds"
git checkout main
git merge --ff-only feat/electron-desktop
```
