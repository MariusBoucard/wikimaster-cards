# WikiMasters Card Studio

A local card builder for the WikiMasters card: pick a rarity, upload a portrait,
edit the name, description, attack and defense, and export the card as a
high-resolution PNG. Everything runs in the browser — uploads never leave your
device.

The card markup and CSS are extracted from <https://www.wiki-masters.com>, so the
preview matches the real card.

## Quick start

```powershell
npm install
npm run dev
```

Open the printed local URL (usually <http://localhost:5173>).

Other scripts:

```powershell
npm test        # unit tests
npm run build   # production build in dist/
npm run preview # serve the production build
```

## Search and sharing

The page ships with a title, meta description, canonical URL, Open Graph and
Twitter tags, JSON-LD (`WebSite`, `WebApplication`, `WebPage`) and a visible
no-JavaScript fallback. `npm run build` also writes `dist/robots.txt` and
`dist/sitemap.xml`.

Absolute URLs come from `VITE_SITE_URL`. Copy `.env.example` to `.env` (or set
the variable in your host) and use the real HTTPS origin before deploying:

```powershell
VITE_SITE_URL=https://your-domain.example
npm run build
```

The build warns and falls back to `https://wikimasters-card-studio.example`
when the variable is missing. `demo.html` is deliberately `noindex`.

## Using the studio

- **Example belt** — click any card to load its rarity, portrait and stats into
  the editor.
- **Rarity** — C, PC, R, SR, UR or L. Switches the frame artwork, badge label and
  badge color.
- **Portrait** — click the dropzone or drag an image onto it. PNG, JPG and WebP
  up to 20 MB; the file stays in the browser as an object URL.
- **Framing** — drag the portrait on the card to reposition it, rotate it 90°
  left or right, and zoom from 1× to 4×. The portrait always covers its area, so
  no background shows through. Reset framing recenters it; loading a card or a
  new portrait also resets it.
- **Name / description / attack / defense** — the preview updates as you type.
  Empty name renders as "Untitled card"; an empty description is hidden.
- **Export PNG** — renders the inner 5:7 card frame at 5× device pixels, with
  transparent rounded corners. The filename is
  `wikimasters-<rarity>-<slug(name)>.png`.
- **Reset** — restores the default Albert Einstein UR card.

## Printing sheets

`wikimaster_sheets.py` tiles exported card PNGs onto A4 sheets for printing and
cutting. It fills each page with as many cards as fit at the size you choose, and
can produce a matching **back sheet** so the cards can be printed double-sided.

Requirements: Python 3.10+ and Pillow.

```powershell
pip install pillow
```

Basic usage — the card size is given in **millimetres**:

```powershell
python wikimaster_sheets.py -W 60 -H 84 -i "C:\path\to\cards" -o "C:\path\to\prints"
```

With a back image and print-ready PDFs:

```powershell
python wikimaster_sheets.py -W 60 -H 84 -i "C:\path\to\cards" -o "C:\path\to\prints" `
  --back "C:\Users\Marius\Downloads\Dos carte wikimaster.jpg" --pdf
```

If the back image is inside the input folder, `--back` can be omitted: a file
whose name contains `dos`, `back`, `verso`, `arriere` or `reverse` is detected
automatically. That file is never treated as a front.

The export is 5:7 (e.g. 1040×1455 px), so `-W 60 -H 84` matches it exactly.
Larger sheets or smaller cards hold more per page:

| Card size | Cards per A4 |
| --------- | ------------ |
| 60 × 84 mm | 9 (3 × 3) |
| 50 × 70 mm | 9 (3 × 3) |
| 45 × 63 mm | 16 (4 × 4) |

Useful options:

- `--page A4` — page size name (`A4`, `A3`, `A5`, `Letter`, `Legal`) or
  `WIDTHxHEIGHT` in mm. Default `A4`.
- `--dpi 300` — raster resolution of the sheets.
- `--margin 8` — page margin in mm.
- `--gap 4` — space between cards in mm.
- `--crop-marks` — draw corner ticks for cutting.
- `--pdf` — also write multi-page `fronts.pdf` and `backs.pdf`.
- `--flip-mode long|short|none` — how the back sheet is mirrored for manual
  duplex printing; use `long` for normal portrait duplex (default), `short` if
  your printer flips along the short edge, `none` for single-sided backgrounds.
- `--back-rotate 0|90|180|270` — rotate the back artwork counter-clockwise when
  the printer's output orientation turns the paper.
- `--reverse-backs` — write `backs_*.png` and `backs.pdf` in reverse page order
  for multi-sheet manual duplex.
- `--duplex-pdf` — write `duplex.pdf` with pages interleaved front/back for a
  printer's automatic duplex mode (backs are not mirrored).
- `--corner-radius 0.055` — rounded-corner fraction of the card's short side
  (`0` disables). The same mask is applied to fronts and backs, so the black
  corners in the back JPEG print as clean white.

Outputs are written to the output folder as `fronts_01.png`, `fronts_02.png`, …
and, when a back is used, `backs_01.png`, `backs_02.png`, … (without the numeric
suffix when there is a single page). The back sheet has a background in the same
slots as the fronts on that page, mirrored across the page so it lines up after
the sheet is flipped. Lost the options? Run:

```powershell
python wikimaster_sheets.py --help
```

### Double-sided printing

The default `backs_*.png` sheets are laid out for **manual duplex**:

1. Print the fronts at 100% / "actual size" (no scaling).
2. Take the printed sheets, flip them along the long edge, and put them back in
   the feed tray.
3. Print the back sheets.

With several sheets, flipping the stack also reverses page order. Add
`--reverse-backs` so `backs_*.png` and `backs.pdf` are written in reverse order
and can be printed in filename order.

For a printer with **automatic duplex**, use `--duplex-pdf` instead. It writes
one `duplex.pdf` with the pages interleaved (`front, back, front, back, …`; the
printer handles the flipping). Backs in `duplex.pdf` are deliberately not
mirrored, so don't print `backs_*.png` as a substitute for it.

If the back comes out upside down, add `--back-rotate 180`. If manual flipping
puts the cards in the wrong positions, use `--flip-mode short` instead of
`long` (or `none` for single-sided backgrounds). Always test with one sheet
first, and make sure the printer does not scale the pages.

## Project layout

```
index.html                    Vite entry, SEO/social head and no-JS fallback
package.json                  vue, html-to-image, vite, @vitejs/plugin-vue
vite.config.js                Vue plugin, SEO output plugin + jsdom test environment
.env.example                  Documented VITE_SITE_URL placeholder
.agent/skills/seo/SKILL.md    SEO rules used for this site
scripts/
  seo.mjs                     URL normalization, robots.txt and sitemap.xml
  seo.test.js                 Tests for the SEO helpers
public/
  card.css                    Extracted card styles (page chrome removed)
  og-image.png                1200x630 social preview image
  assets/fonts/*.woff2        Outfit + Inter
  assets/rarity/*.webp        Six rarity frames
  assets/cards/*              Example portraits
src/
  main.js
  App.vue                     Card state, uploads, export, layout
  ui.css                      App shell, form, gallery, toast, responsive rules
  rarities.js                 Rarity config and colors
  examples.js                 The eight example cards
  card-utils.js               Stat formatting, slugs, upload validation
  portrait.js                 Rotation / zoom / pan geometry for the portrait
  export.js                   Font/image waiting + html-to-image capture
  components/CardPreview.vue  Extracted card markup driven by props
  components/CardForm.vue     Inputs, dropzone, actions
  components/ExampleBelt.vue  Horizontally scrollable gallery
demo.html                     Standalone static card reference
wikimaster_sheets.py          A4 sheet/back-sheet layout for printing
docs/superpowers/             Design and implementation plan
raw/                          Original site stylesheets (regeneration source)
build-css.mjs                 Regenerates public/card.css from raw/b.css
verify.mjs                    Checks demo.html classes exist in the CSS
```

## The extracted card

- **Theme tokens** (`@layer theme`): `--color-rarity-*`, `--font-heading`,
  `--font-body`, spacing scale, the Tailwind palette used by the card, breakpoints.
- **Preflight/base** (`@layer base`): the box-sizing/margin/img resets the card
  relies on.
- **Utilities** (`@layer utilities`): only the classes present in the card
  markup, including the site's responsive widths (176 px base, 208 px ≥ 640 px,
  224 px ≥ 1024 px).
- **Custom rules**: `@keyframes wm-belt`, `.wm-belt-card` hover lift/transition,
  reduced-motion handling, `@property` fallbacks.
- **Fonts**: Latin `Outfit` + `Inter` `@font-face` rules, rewritten to
  `assets/fonts/`.

`public/card.css` is ~24 KB versus the site's ~239 KB full stylesheet because
every unrelated utility was removed while keeping the original cascade and layer
order. The page background and app chrome live in `src/ui.css`; the card itself is
unchanged.

## Verifying fidelity

The computed styles of the card were compared one-by-one against the live card at
the same viewport (inner box, shadow, radius, badge position/glow, typography,
icon sizes, gradient, colors). All values match exactly.

## Regenerating the extracted CSS

Save the site's updated stylesheet as `raw/b.css`, then:

```powershell
node build-css.mjs   # writes public/card.css
node verify.mjs      # checks every class used by demo.html
```

`demo.html` is kept as a standalone reference and is built into `dist/demo.html`
(served at `/demo.html` by both the dev server and `npm run preview`).
