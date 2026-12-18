#!/usr/bin/env python3
"""
wikimaster_sheets.py

Lay out Wikimaster cards (portrait cards) on A4 sheets so they can be printed
and cut.  It also produces a matching "backs" sheet, with one background per
card in the same position, so the cards can be printed double-sided.

Each A4 page is filled with as many cards as fit, using the requested card
size, margins and gap.  Fronts and backs are emitted as PNG sheets (and
optionally PDFs) at the requested DPI.

Examples
--------
    python wikimaster_sheets.py --width 60 --height 84 -i ./cards -o ./out

    python wikimaster_sheets.py --width 60 --height 84 -i ./cards -o ./out \
        --back "Dos carte wikimaster.jpg" --pdf

    # Same, but crop marks on and back sheets mirrored for duplex printing
    python wikimaster_sheets.py --width 60 --height 84 -i ./cards -o ./out \
        --back back.jpg --crop-marks --flip-mode long
"""

from __future__ import annotations

import argparse
import math
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

MM_PER_INCH = 25.4

PAGE_SIZES_MM = {
    "A4": (210.0, 297.0),
    "A3": (297.0, 420.0),
    "A5": (148.0, 210.0),
    "LETTER": (215.9, 279.4),
    "LEGAL": (215.9, 355.6),
}

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}

# Words that identify a card-back image in the input folder.
BACK_HINTS = ("dos", "back", "verso", "arriere", "arrière", "reverse")


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def mm_to_px(mm: float, dpi: float) -> int:
    return max(1, int(round(mm / MM_PER_INCH * dpi)))


def natural_key(path: Path):
    """Sort 'card2' before 'card10' instead of lexicographically."""
    return [
        int(part) if part.isdigit() else part.lower()
        for part in re.split(r"(\d+)", path.name)
    ]


def collect_images(input_dir: Path, exclusions: set[Path]) -> list[Path]:
    files = []
    for path in sorted(input_dir.iterdir(), key=natural_key):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue
        if path.resolve() in exclusions:
            continue
        files.append(path)
    return files


def find_back_image(input_dir: Path, exclusions: set[Path]) -> Path | None:
    """Return the first image whose filename looks like a card back."""
    for path in sorted(input_dir.iterdir(), key=natural_key):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue
        if path.resolve() in exclusions:
            continue
        name = path.stem.lower()
        if any(hint in name for hint in BACK_HINTS):
            return path
    return None


def rounded_mask(size: tuple[int, int], radius_ratio: float) -> Image.Image:
    """Antialiased rounded-rectangle mask, used to give every card the same
    cut shape on fronts and backs."""
    width, height = size
    radius = max(0, int(round(min(width, height) * radius_ratio)))
    scale = 4  # supersampling for smooth edges
    big = Image.new("L", (width * scale, height * scale), 0)
    ImageDraw.Draw(big).rounded_rectangle(
        (0, 0, width * scale - 1, height * scale - 1),
        radius=radius * scale,
        fill=255,
    )
    return big.resize((width, height), Image.LANCZOS)


def load_card(
    path: Path,
    box_px: tuple[int, int],
    radius_ratio: float,
    background_rgb: tuple[int, int, int],
    rotate: int = 0,
) -> Image.Image:
    """Load an image, fit it (contain) into the card box and give it the card's
    rounded silhouette.  Transparent padding is used outside the image."""
    box_w, box_h = box_px
    src = Image.open(path)
    src = ImageOps.exif_transpose(src)
    if rotate:
        # Positive angles are counter-clockwise, like PIL's rotate().
        src = src.rotate(rotate, expand=True)

    # Flatten onto white so JPEG/CMYK sources behave predictably.
    if src.mode in ("RGBA", "LA") or (src.mode == "P" and "transparency" in src.info):
        src = src.convert("RGBA")
    else:
        src = src.convert("RGB")

    scale = min(box_w / src.width, box_h / src.height)
    new_size = (max(1, int(round(src.width * scale))),
                max(1, int(round(src.height * scale))))
    src = src.resize(new_size, Image.LANCZOS)

    if src.mode == "RGBA":
        card = Image.new("RGBA", box_px, (*background_rgb, 0))
        card.alpha_composite(src, ((box_w - new_size[0]) // 2,
                                   (box_h - new_size[1]) // 2))
    else:
        card = Image.new("RGB", box_px, background_rgb)
        card.paste(src, ((box_w - new_size[0]) // 2,
                         (box_h - new_size[1]) // 2))

    if radius_ratio > 0:
        mask = rounded_mask(box_px, radius_ratio)
        if card.mode == "RGBA":
            alpha = card.getchannel("A").point(lambda a: a)
            alpha = Image.composite(alpha, Image.new("L", box_px, 0), mask)
            card.putalpha(alpha)
        else:
            rgba = card.convert("RGBA")
            rgba.putalpha(mask)
            card = rgba

    return card


def make_grid(
    page_w_px: int,
    page_h_px: int,
    card_w_px: int,
    card_h_px: int,
    margin_px: int,
    gap_px: int,
) -> tuple[int, int, float, float, float, float]:
    """Return (cols, rows, grid_w, grid_h, origin_x, origin_y) centered on page."""
    usable_w = page_w_px - 2 * margin_px
    usable_h = page_h_px - 2 * margin_px

    cols = max(1, math.floor((usable_w + gap_px) / (card_w_px + gap_px)))
    rows = max(1, math.floor((usable_h + gap_px) / (card_h_px + gap_px)))

    grid_w = cols * card_w_px + (cols - 1) * gap_px
    grid_h = rows * card_h_px + (rows - 1) * gap_px
    origin_x = (page_w_px - grid_w) / 2
    origin_y = (page_h_px - grid_h) / 2
    return cols, rows, grid_w, grid_h, origin_x, origin_y


def mirror_cell(row: int, col: int, cols: int, rows: int, flip_mode: str) -> tuple[int, int]:
    """Cell position on the back sheet for a given front cell."""
    if flip_mode == "long":
        return row, cols - 1 - col
    if flip_mode == "short":
        return rows - 1 - row, col
    return row, col


def draw_crop_marks(
    sheet: Image.Image,
    positions: list[tuple[int, int]],
    card_w_px: int,
    card_h_px: int,
    gap_px: int,
    origin_x: float,
    origin_y: float,
    dpi: float,
) -> None:
    """Short corner ticks around each card, drawn in the gap."""
    draw = ImageDraw.Draw(sheet)
    length = min(mm_to_px(2.5, dpi), max(2, int(gap_px * 0.45)))
    offset = max(2, min(mm_to_px(1.0, dpi), int(gap_px * 0.18)))
    width = max(1, mm_to_px(0.2, dpi))
    color = (130, 130, 130, 255)

    for row, col in positions:
        x0 = int(round(origin_x + col * (card_w_px + gap_px)))
        y0 = int(round(origin_y + row * (card_h_px + gap_px)))
        x1 = x0 + card_w_px
        y1 = y0 + card_h_px

        # Top-left
        draw.line([(x0 - offset - length, y0 - offset), (x0 - offset, y0 - offset)], fill=color, width=width)
        draw.line([(x0 - offset, y0 - offset - length), (x0 - offset, y0 - offset)], fill=color, width=width)
        # Top-right
        draw.line([(x1 + offset, y0 - offset), (x1 + offset + length, y0 - offset)], fill=color, width=width)
        draw.line([(x1 + offset, y0 - offset - length), (x1 + offset, y0 - offset)], fill=color, width=width)
        # Bottom-left
        draw.line([(x0 - offset - length, y1 + offset), (x0 - offset, y1 + offset)], fill=color, width=width)
        draw.line([(x0 - offset, y1 + offset), (x0 - offset, y1 + offset + length)], fill=color, width=width)
        # Bottom-right
        draw.line([(x1 + offset, y1 + offset), (x1 + offset + length, y1 + offset)], fill=color, width=width)
        draw.line([(x1 + offset, y1 + offset), (x1 + offset, y1 + offset + length)], fill=color, width=width)


def save_pdf(pages: list[Image.Image], path: Path, dpi: float) -> None:
    rgb_pages = []
    for page in pages:
        if page.mode == "RGBA":
            flat = Image.new("RGB", page.size, (255, 255, 255))
            flat.paste(page, mask=page.getchannel("A"))
            rgb_pages.append(flat)
        else:
            rgb_pages.append(page.convert("RGB"))
    rgb_pages[0].save(
        path,
        "PDF",
        resolution=dpi,
        save_all=True,
        append_images=rgb_pages[1:],
    )


# ---------------------------------------------------------------------------
# Main rendering
# ---------------------------------------------------------------------------

def build_sheets(args: argparse.Namespace) -> int:
    input_dir = Path(args.input).expanduser().resolve()
    output_dir = Path(args.output).expanduser().resolve()

    if not input_dir.is_dir():
        print(f"error: input directory not found: {input_dir}", file=sys.stderr)
        return 2
    output_dir.mkdir(parents=True, exist_ok=True)

    if args.page.upper() in PAGE_SIZES_MM:
        page_w_mm, page_h_mm = PAGE_SIZES_MM[args.page.upper()]
    else:
        page_w_mm, page_h_mm = (float(v) for v in args.page.lower().split("x"))

    page_w_px = mm_to_px(page_w_mm, args.dpi)
    page_h_px = mm_to_px(page_h_mm, args.dpi)
    card_w_px = mm_to_px(args.width, args.dpi)
    card_h_px = mm_to_px(args.height, args.dpi)
    margin_px = mm_to_px(args.margin, args.dpi)
    gap_px = mm_to_px(args.gap, args.dpi)

    exclusions = {output_dir.resolve()}

    back_path: Path | None = None
    if args.back:
        back_path = Path(args.back).expanduser().resolve()
        if not back_path.is_file():
            print(f"error: back image not found: {back_path}", file=sys.stderr)
            return 2
        exclusions.add(back_path)
    else:
        back_path = find_back_image(input_dir, exclusions)
        if back_path is not None:
            exclusions.add(back_path.resolve())
            print(f"Using back image: {back_path.name}")

    cards = collect_images(input_dir, exclusions)
    if not cards:
        print(f"error: no images found in {input_dir}", file=sys.stderr)
        return 2

    if (args.duplex_pdf or args.reverse_backs) and back_path is None:
        print("error: --duplex-pdf and --reverse-backs require a back image "
              "(use --back or put one in the input folder)", file=sys.stderr)
        return 2

    cols, rows, grid_w, grid_h, origin_x, origin_y = make_grid(
        page_w_px, page_h_px, card_w_px, card_h_px, margin_px, gap_px
    )
    per_page = cols * rows
    page_count = math.ceil(len(cards) / per_page)

    print(f"Page: {page_w_mm:g}x{page_h_mm:g} mm @ {args.dpi:g} dpi "
          f"({page_w_px}x{page_h_px} px)")
    print(f"Card: {args.width:g}x{args.height:g} mm ({card_w_px}x{card_h_px} px)")
    print(f"Grid: {cols} x {rows} = {per_page} cards/page -> "
          f"{len(cards)} cards on {page_count} sheet(s)")
    if back_path:
        print(f"Backs: {back_path.name}")

    white = (255, 255, 255)
    front_pages: list[Image.Image] = []
    back_pages: list[Image.Image] = []
    duplex_back_pages: list[Image.Image] = []
    card_counts: list[int] = []

    back_card = None
    if back_path is not None:
        back_card = load_card(back_path, (card_w_px, card_h_px),
                              args.corner_radius, white, args.back_rotate)

    for page_index in range(page_count):
        chunk = cards[page_index * per_page:(page_index + 1) * per_page]

        front = Image.new("RGBA", (page_w_px, page_h_px), (*white, 255))
        back = None
        if back_card is not None:
            back = Image.new("RGBA", (page_w_px, page_h_px), (*white, 255))

        duplex_back = None
        if args.duplex_pdf and back_card is not None:
            duplex_back = Image.new("RGBA", (page_w_px, page_h_px),
                                    (*white, 255))

        front_cells: list[tuple[int, int]] = []
        back_cells: list[tuple[int, int]] = []

        for slot, card_path in enumerate(chunk):
            row, col = divmod(slot, cols)
            front_cells.append((row, col))
            x = int(round(origin_x + col * (card_w_px + gap_px)))
            y = int(round(origin_y + row * (card_h_px + gap_px)))

            card = load_card(card_path, (card_w_px, card_h_px),
                             args.corner_radius, white)
            front.alpha_composite(card, (x, y))

            if back is not None:
                # Mirrored cell for manual duplex (long edge = columns,
                # short edge = rows).  The background itself stays upright.
                row_back, back_col = mirror_cell(row, col, cols, rows,
                                                 args.flip_mode)
                back_cells.append((row_back, back_col))
                bx = int(round(origin_x + back_col * (card_w_px + gap_px)))
                by = int(round(origin_y + row_back * (card_h_px + gap_px)))
                back.alpha_composite(back_card, (bx, by))

            if duplex_back is not None:
                # Automatic duplex: the printer does the flip, so back cells
                # stay in the same positions as the fronts.
                duplex_back.alpha_composite(back_card, (x, y))

        if args.crop_marks:
            draw_crop_marks(front, front_cells, card_w_px, card_h_px,
                            gap_px, origin_x, origin_y, args.dpi)
            if back is not None:
                draw_crop_marks(back, back_cells, card_w_px, card_h_px,
                                gap_px, origin_x, origin_y, args.dpi)
            if duplex_back is not None:
                draw_crop_marks(duplex_back, front_cells, card_w_px, card_h_px,
                                gap_px, origin_x, origin_y, args.dpi)

        front_pages.append(front)
        card_counts.append(len(chunk))
        if back is not None:
            back_pages.append(back)
        if duplex_back is not None:
            duplex_back_pages.append(duplex_back)

    if args.reverse_backs and len(back_pages) > 1:
        back_pages.reverse()
        print("Back pages are in reverse order for manual duplex printing.")

    for page_index, front in enumerate(front_pages):
        suffix = f"_{page_index + 1:02d}" if page_count > 1 else ""
        front_path = output_dir / f"fronts{suffix}.png"
        front.save(front_path, dpi=(args.dpi, args.dpi))
        print(f"  wrote {front_path.name}  ({card_counts[page_index]} cards)")

    for page_index, back in enumerate(back_pages):
        suffix = f"_{page_index + 1:02d}" if page_count > 1 else ""
        back_path_out = output_dir / f"backs{suffix}.png"
        back.save(back_path_out, dpi=(args.dpi, args.dpi))
        print(f"  wrote {back_path_out.name}")

    if args.pdf:
        front_pdf = output_dir / "fronts.pdf"
        save_pdf(front_pages, front_pdf, args.dpi)
        print(f"  wrote {front_pdf.name}")
        if back_pages:
            back_pdf = output_dir / "backs.pdf"
            save_pdf(back_pages, back_pdf, args.dpi)
            print(f"  wrote {back_pdf.name}")

    if args.duplex_pdf:
        duplex_pages: list[Image.Image] = []
        for front, back in zip(front_pages, duplex_back_pages):
            duplex_pages.extend((front, back))
        duplex_pdf = output_dir / "duplex.pdf"
        save_pdf(duplex_pages, duplex_pdf, args.dpi)
        print(f"  wrote {duplex_pdf.name}  "
              f"({len(duplex_pages)} pages, interleaved front/back)")

    return 0


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Lay Wikimaster cards out on A4 sheets, with matching back sheets.",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument("-i", "--input", required=True,
                        help="Directory containing the card images")
    parser.add_argument("-o", "--output", required=True,
                        help="Directory where the sheets are written")
    parser.add_argument("-W", "--width", type=float, required=True,
                        help="Card width in millimetres")
    parser.add_argument("-H", "--height", type=float, required=True,
                        help="Card height in millimetres")
    parser.add_argument("--back",
                        help="Background card image, for double-sided printing. "
                             "If omitted, a file whose name contains 'dos', "
                             "'back', 'verso', 'arriere'... is auto-detected.")
    parser.add_argument("--page", default="A4",
                        help="Page size name (A4, A3, A5, Letter, Legal) or "
                             "WIDTHxHEIGHT in millimetres")
    parser.add_argument("--dpi", type=float, default=300,
                        help="Raster resolution of the output sheets")
    parser.add_argument("--margin", type=float, default=8.0,
                        help="Page margin in millimetres")
    parser.add_argument("--gap", type=float, default=4.0,
                        help="Space between cards in millimetres")
    parser.add_argument("--corner-radius", type=float, default=0.055,
                        help="Card corner radius as a fraction of the card's "
                             "short side (0 disables rounded corners)")
    parser.add_argument("--crop-marks", action="store_true",
                        help="Draw corner crop marks in the gap")
    parser.add_argument("--flip-mode", choices=("long", "short", "none"),
                        default="long",
                        help="How the back sheet is mirrored for manual duplex "
                             "printing (long edge = columns, short edge = rows, "
                             "none = same positions; use none for automatic "
                             "duplex)")
    parser.add_argument("--back-rotate", type=int, choices=(0, 90, 180, 270),
                        default=0,
                        help="Rotate the back artwork counter-clockwise by this "
                             "many degrees (useful when the printer's output "
                             "orientation turns the paper)")
    parser.add_argument("--reverse-backs", action="store_true",
                        help="Write the back PNGs and backs.pdf in reverse page "
                             "order, for manual duplex of several sheets")
    parser.add_argument("--duplex-pdf", action="store_true",
                        help="Also write duplex.pdf with pages interleaved "
                             "front/back, for a printer's automatic duplex mode "
                             "(back cells are not mirrored)")
    parser.add_argument("--pdf", action="store_true",
                        help="Also write multi-page fronts.pdf and backs.pdf")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.width <= 0 or args.height <= 0:
        print("error: card width and height must be positive", file=sys.stderr)
        return 2
    if args.margin < 0 or args.gap < 0:
        print("error: margin and gap must be >= 0", file=sys.stderr)
        return 2
    try:
        return build_sheets(args)
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
