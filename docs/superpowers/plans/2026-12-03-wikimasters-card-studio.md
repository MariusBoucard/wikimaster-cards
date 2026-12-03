# WikiMasters Card Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local Vite + Vue 3 card studio that previews the extracted WikiMasters card with all six rarities, edits its fields from an upload, and exports the card frame as a PNG.

**Architecture:** Single-page Vue app. `App.vue` owns one reactive card object; `CardPreview` renders the exact extracted markup; `CardForm` edits it; `ExampleBelt` loads presets. `html-to-image` renders the inner 5:7 frame client-side. The extracted CSS and assets live in `public/` so they are served unchanged.

**Tech Stack:** Vue 3, Vite, Vitest + jsdom + @vue/test-utils, html-to-image, plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-03-wikimasters-card-studio-design.md`

## Global Constraints

- Keep the card markup/classes from wiki-masters.com; do not restyle the card itself.
- Six rarities with exact colors: `#b8f2d5`, `#b1cff2`, `#c6a7f2`, `#ed6fa3`, `#fa9931`, `#ffe144`.
- Portrait upload only; no remote URLs; ≤ 20 MB; images only.
- Export only the inner 5:7 frame at `pixelRatio: 5`.
- Static assets under `public/`; no server API.
- UI copy in English; sample card content in French.

## Review Focus

- **Corrupt / non-image upload:** show an inline error and keep the previous portrait.
- **Huge upload (> 20 MB):** reject with a clear message, no freeze.
- **Empty name / description / stats:** the card must still render without breaking the layout.
- **Export while fonts/images are still loading:** await fonts and `img.decode()` before capture.
- **Narrow viewport:** preview and form stack, and the example belt scrolls horizontally without page overflow.

---

### Task 1: Scaffold the Vite app and move the card assets

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.js`, `src/App.vue`, `src/ui.css`
- Move: `assets/*` → `public/assets/*`; `card.css` → `public/card.css`
- Modify: `build-css.mjs` (output `public/card.css`, remove demo page chrome), `demo.html` (page chrome inline), `verify.mjs` (new paths)

**Interfaces:**
- Produces: a dev server at `/` mounting `#app`; `/card.css` and `/assets/*` served statically.

- [ ] **Step 1:** Create `package.json` with `dev`, `build`, `preview`, `test` scripts and dependencies `vue`, `html-to-image`; dev dependencies `vite`, `@vitejs/plugin-vue`, `vitest`, `jsdom`, `@vue/test-utils`. Run `npm install`.
- [ ] **Step 2:** Move assets and `card.css` into `public/`; update `build-css.mjs` to emit `public/card.css` without the demo-only `html`/`body`/`.wm-belt-preview` block; regenerate.
- [ ] **Step 3:** Add `vite.config.js` with the Vue plugin and Vitest `environment: 'jsdom'`.
- [ ] **Step 4:** Add `index.html` (`<div id="app">`, `<link rel="stylesheet" href="/card.css">`, module script), `src/main.js`, a placeholder `src/App.vue`, and `src/ui.css` with the dark shell.
- [ ] **Step 5:** Run `npm run dev`, open `/`, confirm the shell renders and `/card.css`, `/assets/fonts/outfit-latin.woff2`, `/assets/rarity/ultra_rare.webp` return 200.
- [ ] **Step 6:** Commit.

---

### Task 2: Rarity, example data, and card utilities

**Files:**
- Create: `src/rarities.js`, `src/examples.js`, `src/card-utils.js`
- Test: `src/card-utils.test.js`, `src/examples.test.js`

**Interfaces:**
- Produces:
  - `RARITIES: Array<{id,label,name,file,color}>`, `getRarity(id): Rarity`
  - `EXAMPLES: Array<{id,rarity,image,name,description,attack,defense}>`
  - `formatStat(n: number): string` (fr-FR grouping)
  - `slugify(s: string): string`
  - `exportFilename({rarity,name}): string`
  - `validateImageFile(file: File | null): string | null`
  - `MAX_UPLOAD_BYTES = 20 * 1024 * 1024`

- [ ] **Step 1:** Write failing tests: `slugify('Cléopâtre VII') === 'cleopatre-vii'`; `slugify('') === 'card'`; `exportFilename({rarity:'ur',name:'Albert Einstein'}) === 'wikimasters-ur-albert-einstein.png'`; `validateImageFile(null)` returns an error; a `text/plain` file returns an error; a 21 MB image returns an error; a 1 MB image returns `null`; `formatStat(7470)` contains the fr-FR grouping separator; every rarity id is unique and matches one of `c,pc,r,sr,ur,l`; every example's rarity resolves and has positive attack/defense.
- [ ] **Step 2:** Run `npm test` — expect failures for missing modules.
- [ ] **Step 3:** Implement the modules with the data from the spec (8 examples including both R and SR extras).
- [ ] **Step 4:** Run `npm test` — all pass.
- [ ] **Step 5:** Commit.

---

### Task 3: CardPreview component

**Files:**
- Create: `src/components/CardPreview.vue`
- Test: `src/components/CardPreview.test.js`

**Interfaces:**
- Consumes: `formatStat`, rarity object, card object.
- Produces: component props `card: Object`, `rarity: Object`; exposes `{ frame: HTMLElement }`; `data-testid` hooks: `frame`, `rarity-badge`, `card-name`, `card-description`, `attack`, `defense`, `portrait`.

- [ ] **Step 1:** Write failing mount test: given an Einstein-like card and UR rarity, `rarity-badge` text is `UR`, its inline background is `#fa9931`; name/description render; attack/defense show formatted numbers; `frame` has class `aspect-[5/7]`; portrait `src` matches the card image.
- [ ] **Step 2:** Run `npx vitest run src/components/CardPreview.test.js` — fail.
- [ ] **Step 3:** Implement the exact extracted markup with bindings and inline SVGs; expose the frame ref. Name falls back to `Untitled card`; description is optional.
- [ ] **Step 4:** Run the test — pass.
- [ ] **Step 5:** Commit.

---

### Task 4: CardForm and ExampleBelt

**Files:**
- Create: `src/components/CardForm.vue`, `src/components/ExampleBelt.vue`
- Test: `src/components/CardForm.test.js`, `src/components/ExampleBelt.test.js`

**Interfaces:**
- `CardForm` props: `card`, `rarityId`, `rarity`, `uploadError`, `exporting`; emits `update` (partial card), `rarity` (id), `upload` (File), `export`, `reset`.
- `ExampleBelt` props: `examples`, `activeId`; emits `select` (example object).
- Produces: rarity `<select>` with six options; file input; inputs for name/description/attack/defense; dropzone accepts drag/drop.

- [ ] **Step 1:** Write failing tests: selecting `sr` emits `rarity` with `'sr'`; typing in name emits `{ name: 'x' }`; choosing a file emits `upload` with that `File`; clicking export emits `export`; example belt renders one item per example and clicking the second emits it.
- [ ] **Step 2:** Run the tests — fail.
- [ ] **Step 3:** Implement both components, including dropzone `dragover.prevent` / `drop.prevent` and keyboard activation on belt items.
- [ ] **Step 4:** Run tests — pass.
- [ ] **Step 5:** Commit.

---

### Task 5: App state wiring

**Files:**
- Modify: `src/App.vue`, `src/ui.css`
- Test: `src/App.test.js`

**Interfaces:**
- Consumes: all previous modules/components.
- Produces: reactive `card`, `rarityId`, `rarity`, current preview selection, upload lifecycle, reset.

- [ ] **Step 1:** Write failing tests: app starts on the Einstein UR card; clicking Ada Lovelace in the belt updates name, rarity select, and badge; selecting rarity `l` updates the badge to `L`; selecting an example clears a previous upload error.
- [ ] **Step 2:** Run — fail.
- [ ] **Step 3:** Implement `App.vue`: object URL created/revoked in `handleUpload`, `applyExample`, reset, toast state, two-column layout.
- [ ] **Step 4:** Run — pass.
- [ ] **Step 5:** Commit.

---

### Task 6: PNG export

**Files:**
- Modify: `src/App.vue`, `src/ui.css`
- Test: `src/export.test.js` (mock `html-to-image`)

**Interfaces:**
- Produces: `exportCard({ element, card, rarityId }): Promise<string>` in `src/export.js`; awaits `document.fonts.ready`, decodes all `img` children, calls `toPng(element, { pixelRatio: 5, cacheBust: true })`.

- [ ] **Step 1:** Write a failing test with a fake element/images and a mocked `toPng`: resolves to a data URL, called with `pixelRatio: 5`, and export filename is `wikimasters-ur-albert-einstein.png`.
- [ ] **Step 2:** Run — fail.
- [ ] **Step 3:** Implement `src/export.js` and wire the export button: disable while exporting, trigger `<a download>`, show a success/error toast.
- [ ] **Step 4:** Run tests — pass.
- [ ] **Step 5:** In the browser: click Export, confirm a PNG downloads; inspect its dimensions (5:7, 4×–5× card size) and filename; verify no console errors.
- [ ] **Step 6:** Commit.

---

### Task 7: Final polish, build, and documentation

**Files:**
- Modify: `README.md`, `demo.html`, `src/ui.css`
- Test: full suite + production build

- [ ] **Step 1:** Update `README.md` with install/run/export instructions and the new project layout.
- [ ] **Step 2:** Ensure `demo.html` still renders from the dev server (page chrome moved inline).
- [ ] **Step 3:** Run `npm test` — all pass.
- [ ] **Step 4:** Run `npm run build` — success; `npm run preview` serves the app.
- [ ] **Step 5:** Browser check at 1280 px and 390 px: no horizontal page overflow, belt scrolls, form usable.
- [ ] **Step 6:** Commit.
