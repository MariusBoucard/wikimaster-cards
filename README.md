# WikiMasters card — CSS extraction

This folder reproduces the "Albert Einstein" **UR** card from
<https://www.wiki-masters.com/signup> with the site's own CSS, pruned down to
the rules that the card actually uses.

## Files

| File | Purpose |
| --- | --- |
| `demo.html` | The exact card markup (only image URLs made local) + page shell |
| `card.css` | Extracted styles: fonts, theme tokens, preflight, needed Tailwind utilities, `wm-belt` card animation |
| `assets/rarity/ultra_rare.webp` | UR card background frame |
| `assets/cards/albert-einstein.jpg` | Card portrait |
| `assets/fonts/outfit-latin.woff2` | Outfit (headings) |
| `assets/fonts/inter-latin.woff2` | Inter (body) |
| `raw/a.css`, `raw/b.css` | Original stylesheets downloaded from the site (unmodified) |
| `build-css.mjs` | Regenerates `card.css` from `raw/b.css` |
| `verify.mjs` | Checks that every class used in `demo.html` exists in `card.css` |

## How to reuse

1. Copy `card.css` and the `assets/` folder next to your page.
2. Paste the card markup from `demo.html` (keep the utility classes).
3. Link the stylesheet:

```html
<link rel="stylesheet" href="card.css" />
```

The page background is dark (`#0c0d0c`). The card itself is opaque (the rarity
artwork fills it), so it also works on other backgrounds; the outer shadow is
tuned for dark backgrounds.

## What was extracted

- **Theme tokens** (`@layer theme`): `--color-rarity-*`, `--font-heading`,
  `--font-body`, spacing scale, Tailwind palette (`red-800`, `blue-800`,
  `neutral-900`, …), breakpoints.
- **Preflight/base** (`@layer base`): the box-sizing/margin/img resets that the
  card relies on.
- **Utilities** (`@layer utilities`): only the classes present in the card
  markup, including the responsive widths:
  - base `w-[11rem]` → 176 px
  - `sm:w-[13rem]` (≥ 640 px) → 208 px
  - `lg:w-[14rem]` (≥ 1024 px) → 224 px
- **Custom rules** outside Tailwind layers: `@keyframes wm-belt`,
  `.wm-belt-card` hover lift/transition, reduced-motion handling, `@property`
  fallbacks.
- **Fonts**: the Latin `Outfit` + `Inter` `@font-face` rules, rewritten to the
  local files in `assets/fonts/`.

The page-only rules at the bottom of `card.css` (`html`, `body`,
`.wm-belt-preview`) are just for the demo; delete them to embed the card in an
existing page.

## Verifying fidelity

The computed styles of the demo card were compared one-by-one against the live
card at the same viewport (inner box, shadow, radius, badge position/glow,
typography, icon sizes, gradient, colors). All values match exactly.

`card.css` is ~25 KB vs. the site's ~239 KB full stylesheet, because every
unrelated utility was removed while keeping the original cascade/layer order.

To regenerate after a site update:

```powershell
# save the site's new CSS as raw/b.css, then:
node build-css.mjs
node verify.mjs
```
