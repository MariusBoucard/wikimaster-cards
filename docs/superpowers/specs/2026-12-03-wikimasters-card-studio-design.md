# WikiMasters Card Studio — design

Date: 2026-12-03
Status: approved (implemented as planned; export raised to 5× during planning;
portrait framing added later)

## Intent

Turn the extracted WikiMasters card (currently a static HTML demo) into a small
local **Vite + Vue 3 card builder**: choose a rarity, upload a portrait, edit
name / description / attack / defense, preview the real card live, and export it
as a high-resolution PNG.

The card must keep using the site's extracted CSS so the result is visually
identical to wiki-masters.com.

## Goals

- Show a gallery of real example cards covering all six rarities
  (C, PC, R, SR, UR, L), including the four cards supplied by the user
  (Einstein, Ada Lovelace, Stonehenge, Machu Picchu).
- Live editor: rarity (`<select>`), portrait file upload, name, description,
  attack, defense.
- Card preview updates immediately; the frame, badge label and badge color follow
  the selected rarity.
- Export the **card frame only** as a PNG at 5× device pixels.
- Run locally with `npm install` and `npm run dev`.

## Non-goals

- Accounts, database, persistence, sharing, or a backend API.
- Remote image URLs (only local file uploads).
- Editing the rarity artwork or the card layout.
- Server-side rendering / server-side PNG generation.
- Batch export or multi-card projects.

## Anti-goals

- A pixel-different copy of the card.
- A heavy toolchain (no Puppeteer/Chromium download, no component library).

## Constraints

- Must reuse `card.css` and the six `/rarity/*.webp` frames from the site.
- Uploads stay in the browser as object URLs; nothing is uploaded to a server.
- The PNG export runs client-side.

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| **A. Express + vanilla JS + html-to-image** | Smallest setup, but manual DOM state and no component structure. |
| **B. Vite + Vue 3 + html-to-image** *(chosen)* | Component state fits the live editor; Vite handles assets; export stays client-side. Adds a build step. |
| **C. Express + Playwright screenshot** | Best rendering fidelity, but a large browser dependency and a server render path for a fully local tool. |

## What the user decided

- Node app wrapped around the render.
- File upload for the portrait.
- Vite + Vue + `html-to-image`.

## Design

### App shape

Single page, two columns on wide screens:

- **Left:** preview stage with the card (fixed 5:7 frame, hover lift retained).
- **Right:** editor panel — rarity select, portrait dropzone, text/number fields,
  export and reset buttons.
- **Above/below:** horizontally scrollable belt of example cards; clicking one
  loads it into the editor.

Below ~1024 px the editor stacks under the preview.

### Data model

```js
card = {
  rarity: 'ur',          // c | pc | r | sr | ur | l
  imageSrc: '/assets/cards/albert-einstein.jpg',
  imageName: 'albert-einstein.jpg',
  name: 'Albert Einstein',
  description: 'physicien helvético-américain d’origine allemande',
  attack: 7470,
  defense: 8000,
}
```

Rarity config:

```js
{
  c:  { label: 'C',  name: 'Commun',      file: 'commun.webp',      color: '#b8f2d5' },
  pc: { label: 'PC', name: 'Peu commun',  file: 'peu_commun.webp',  color: '#b1cff2' },
  r:  { label: 'R',  name: 'Rare',        file: 'rare.webp',        color: '#c6a7f2' },
  sr: { label: 'SR', name: 'Super rare',  file: 'super_rare.webp',  color: '#ed6fa3' },
  ur: { label: 'UR', name: 'Ultra rare',  file: 'ultra_rare.webp',  color: '#fa9931' },
  l:  { label: 'L',  name: 'Légendaire',  file: 'legendaire.webp',  color: '#ffe144' },
}
```

### Components

- `App.vue` — owns the reactive card, uploaded object URL lifecycle, export.
- `CardPreview.vue` — exact extracted markup, driven by props; exposes the card
  frame element for export.
- `CardForm.vue` — inputs + validation; emits updates.
- `ExampleBelt.vue` — example cards with rarity, click to load.
- `rarities.js`, `examples.js` — static data.

### Upload

`<input type="file" accept="image/*">` inside a dropzone. Validate MIME type and
size (≤ 20 MB), create an object URL, revoke the previous one when replaced or
when the component unmounts. Selecting an example clears the object URL.

### Rarity

The badge label and color come from the config. The frame image is
`/assets/rarity/<file>`. `--color-rarity` is set on the card root; the badge
inline style uses it (matching the site markup).

### Export

`toPng(cardFrameEl, { pixelRatio: 5, cacheBust: false })` from `html-to-image`,
after `document.fonts.ready` and all preview images have decoded. The exported
node is the inner 5:7 frame, so the PNG has the card's rounded-corner
transparency and no surrounding padding. Filename:
`wikimasters-<rarity>-<slug(name)>.png`. Export errors surface in a small toast.

### Portrait framing

The portrait can be rotated in 90° steps and framed inside its fixed area:

- Drag the portrait directly on the card to reposition it (arrow keys nudge when
  the area is focused).
- Buttons rotate the image 90° left or right; rotation recenters the image and
  keeps the current zoom.
- A zoom slider runs from 1× to 4×. Zoom 1× is the minimum that still covers the
  whole portrait area, so there is never a letterbox.
- Reset framing returns to 0° / 1× / centered. Loading an example or uploading a
  new portrait also resets the framing.

Framing state is `{ rotation, zoom, positionX, positionY }`, where the positions
use the CSS `object-position` convention (0 = left/top edge, 100 = right/bottom).
The image is laid out at its natural size, rotated, then scaled by
`max(frameWidth / footprintWidth, frameHeight / footprintHeight) * zoom`.
Quarter turns swap the footprint, so the same cover rule keeps the area filled.
Pointer deltas are converted from screen pixels through the stage scale, then
applied as position percentages clamped to 0–100. The transform lives on the
live DOM, so the PNG export captures the chosen framing.

### Styling

- `public/card.css` — the extracted card CSS, with the demo page chrome removed
  (fonts/images referenced from `/assets`).
- `src/ui.css` — app shell, form controls, gallery, toast, responsive layout;
  uses the site tokens (`--color-background`, `--color-surface`, `--color-border`,
  `--color-accent`, rarity colors).
- `demo.html` — kept as a standalone static reference; it gets its own small page
  style.

### Project layout

```
index.html                   Vite entry
package.json                 vue, html-to-image, vite, @vitejs/plugin-vue
vite.config.js
public/
  card.css
  assets/fonts/*.woff2
  assets/rarity/*.webp
  assets/cards/*.{jpg,png}
src/
  main.js
  App.vue
  ui.css
  rarities.js
  examples.js
  components/CardPreview.vue
  components/CardForm.vue
  components/ExampleBelt.vue
demo.html
docs/superpowers/specs/2026-12-03-wikimasters-card-studio-design.md
```

### Example cards

| Rarity | Card | Portrait | Attack | Defense |
| --- | --- | --- | --- | --- |
| C | Abeille | `abeille.jpg` | 2 070 | 8 260 |
| PC | Canis lupus | `canis-lupus.jpg` | 3 040 | 6 340 |
| R | Ada Lovelace | `ada-lovelace.png` | 5 090 | 7 780 |
| R | Stonehenge | `stonehenge.jpg` | 5 090 | 8 400 |
| SR | Frida Kahlo | `frida-kahlo.jpg` | 5 740 | 7 680 |
| SR | Machu Picchu | `machu-picchu.jpg` | 6 510 | 7 710 |
| UR | Albert Einstein | `albert-einstein.jpg` | 7 470 | 8 000 |
| L | Grande Muraille | `grande-muraille.jpg` | 8 970 | 6 120 |

## Verification

- `npm run build` succeeds; dev server starts cleanly.
- Preview card computed styles (frame, badge, typography, stats, gradient) match
  the live site card.
- Switching rarity updates frame + badge label/color.
- File upload updates the portrait without a page reload.
- Export produces a PNG with the expected 5:7 dimensions at 5× and a sensible
  filename.
- Example belt loads each card into the editor.

## Builders calls (mine, not the user's)

- JavaScript, not TypeScript, to keep the tool small.
- No state library; one `reactive` object in `App.vue`.
- English UI, French sample card content.
- `public/` for static assets so the CSS and images are served unchanged.
- Keep the old `demo.html` as a static reference rather than deleting it.
