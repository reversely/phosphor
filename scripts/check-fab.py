"""
Checks exported Gerber and drill files with tools that share no code with Phosphor's writer.

  python -I scripts/check-fab.py PIECES_DIR [piece-id ...] [--crops DIR]

Needs: pygerber 2.4, pcb-tools, numpy, scipy (a throwaway venv is fine).
For each piece folder written by scripts/export-pieces.ts it:
  1. parses every Gerber layer with pygerber, failing on any parser error;
  2. checks every layer's extent sits inside the board outline;
  3. parses the drill files with pcb-tools' Excellon reader and checks every hole is on the board,
     at least 0.3 mm, and clear of every other hole;
  4. checks copper keeps EDGE_CLEARANCE from the outline, plated holes have a MIN_RING ring,
     unplated holes have NPTH_CLEARANCE of bare board, and no silkscreen sits on a hole;
  5. rasterises copper, mask and silkscreen at 40 px/mm and runs a design-rule check:
     no copper or silk narrower than MIN_FEATURE, no copper gap narrower than MIN_GAP.
Exit status is the number of pieces that failed.
"""

import io
import math
import sys
from pathlib import Path

import numpy as np
from gerber import excellon
from PIL import Image
from pygerber.common.rgba import RGBA
from pygerber.gerberx3.api.v2 import ColorScheme, GerberFile, ImageFormatEnum, OnParserErrorEnum
from scipy import ndimage

DPMM = 40
MIN_FEATURE = 0.175  # mm; PCBWay's 6/6 mil option is 0.152 mm, so this is stricter
MIN_GAP = 0.175
MIN_DRILL = 0.3
EDGE_CLEARANCE = 0.3  # mm of bare board between copper and the cut edge
MIN_RING = 0.15  # mm of annular ring around a plated hole
NPTH_CLEARANCE = 0.25  # mm of bare board around an unplated hole
SLACK_PX = 30  # isolated rasterisation specks smaller than this are not counted

BW = ColorScheme(
    background_color=RGBA.from_hex("#000000"),
    clear_color=RGBA.from_hex("#000000"),
    solid_color=RGBA.from_hex("#ffffff"),
    clear_region_color=RGBA.from_hex("#000000"),
    solid_region_color=RGBA.from_hex("#ffffff"),
)

LAYERS = {"GTL": "copper", "GBL": "copper", "GTS": "mask", "GBS": "mask", "GTO": "silk", "GBO": "silk", "GKO": "outline"}


def disk(radius_px):
    y, x = np.ogrid[-radius_px : radius_px + 1, -radius_px : radius_px + 1]
    return x * x + y * y <= radius_px * radius_px


def raster(parsed):
    buf = io.BytesIO()
    parsed.render_raster(buf, color_scheme=BW, dpmm=DPMM, image_format=ImageFormatEnum.PNG)
    buf.seek(0)
    return np.array(Image.open(buf).convert("L")) > 127


def violations(mask_px):
    labels, count = ndimage.label(mask_px)
    if count == 0:
        return 0, []
    sizes = ndimage.sum(mask_px, labels, range(1, count + 1))
    big = [i + 1 for i, s in enumerate(sizes) if s >= SLACK_PX]
    spots = [ndimage.center_of_mass(mask_px, labels, i) for i in big[:5]]
    return len(big), spots


def separate_gaps(img, r_gap):
    """Gaps narrower than the disc that separate two different copper islands.

    Closing also fills the narrow tip of every corner where art lines meet; those sit inside one
    island and are not a spacing problem for a board with no circuit, so they are not counted.
    """
    copper, _ = ndimage.label(img, structure=np.ones((3, 3)))
    gaps = ndimage.binary_closing(img, structure=disk(r_gap)) & ~img
    gap_labels, n = ndimage.label(gaps)
    found = []
    for i, sl in enumerate(ndimage.find_objects(gap_labels), start=1):
        if sl is None:
            continue
        y0, y1 = max(sl[0].start - 2, 0), sl[0].stop + 2
        x0, x1 = max(sl[1].start - 2, 0), sl[1].stop + 2
        blob = ndimage.binary_dilation(gap_labels[y0:y1, x0:x1] == i, iterations=2)
        touching = set(np.unique(copper[y0:y1, x0:x1][blob])) - {0}
        if len(touching) >= 2:
            found.append(((y0 + y1) / 2, (x0 + x1) / 2))
    return len(found), found[:5]


CROPS = None


def mm(spots, mx, my):
    return [(round(mx + c / DPMM, 1), round(my - r / DPMM, 1)) for r, c in spots]


def crop(name, ext, kind, img, spots):
    if not CROPS:
        return
    CROPS.mkdir(parents=True, exist_ok=True)
    for i, (r, c) in enumerate(spots[:3]):
        r, c, h = int(r), int(c), 60
        part = img[max(r - h, 0) : r + h, max(c - h, 0) : c + h]
        Image.fromarray((part * 255).astype(np.uint8)).resize((part.shape[1] * 3, part.shape[0] * 3), Image.NEAREST).save(CROPS / f"{name}-{ext}-{kind}-{i}.png")


def check_piece(folder: Path):
    problems = []
    notes = []
    gerbers = {p.suffix.upper().lstrip("."): p for p in folder.iterdir() if p.suffix.upper().lstrip(".") in LAYERS}
    if "GKO" not in gerbers:
        return ["no outline (.GKO)"], notes
    parsed = {}
    for ext, path in sorted(gerbers.items()):
        try:
            parsed[ext] = GerberFile.from_file(path).parse(on_parser_error=OnParserErrorEnum.Raise)
        except Exception as e:  # noqa: BLE001
            problems.append(f"{path.name}: parse error: {e}")
    if problems:
        return problems, notes

    outline = parsed["GKO"].get_info()
    ox0, oy0, ox1, oy1 = (float(outline.min_x_mm), float(outline.min_y_mm), float(outline.max_x_mm), float(outline.max_y_mm))
    width, height = ox1 - ox0, oy1 - oy0
    notes.append(f"outline {width:.1f}×{height:.1f} mm")
    rasters = {}
    for ext, p in parsed.items():
        if ext == "GKO":
            continue
        info = p.get_info()
        if info.min_x_mm is None:
            continue
        img = raster(p)
        rasters[ext] = (img, float(info.min_x_mm), float(info.max_y_mm))
        ys, xs = np.nonzero(img)
        if len(xs) == 0:
            continue
        # Extents come from the drawn pixels: pygerber's own box also counts the current aperture
        # at region vertices, which adds nothing to the board.
        x0 = float(info.min_x_mm) + xs.min() / DPMM
        x1 = float(info.min_x_mm) + (xs.max() + 1) / DPMM
        y1 = float(info.max_y_mm) - ys.min() / DPMM
        y0 = float(info.max_y_mm) - (ys.max() + 1) / DPMM
        if x0 < ox0 - 0.05 or y0 < oy0 - 0.05 or x1 > ox1 + 0.05 or y1 > oy1 + 0.05:
            problems.append(f"{ext} material extends past the outline: ({x0:.2f},{y0:.2f})-({x1:.2f},{y1:.2f})")

    holes = []
    for drl in sorted(folder.glob("*.DRL")):
        text = drl.read_text()
        try:
            d = excellon.loads(text, str(drl))
        except Exception as e:  # noqa: BLE001
            problems.append(f"{drl.name}: drill parse error: {e}")
            continue
        if d.units != "metric":
            problems.append(f"{drl.name}: units {d.units}, expected metric")
        for h in d.hits:
            x, y = h.position
            holes.append((x, y, h.tool.diameter, drl.name))
    for x, y, dia, name in holes:
        if dia < MIN_DRILL - 1e-6:
            problems.append(f"{name}: {dia} mm hole is under {MIN_DRILL} mm")
        if not (ox0 + dia / 2 < x < ox1 - dia / 2 and oy0 + dia / 2 < y < oy1 - dia / 2):
            problems.append(f"{name}: hole at ({x:.2f},{y:.2f}) is off the board")
    for i in range(len(holes)):
        for j in range(i + 1, len(holes)):
            a, b = holes[i], holes[j]
            if math.hypot(a[0] - b[0], a[1] - b[1]) < (a[2] + b[2]) / 2 + 0.2:
                problems.append(f"holes at ({a[0]:.2f},{a[1]:.2f}) and ({b[0]:.2f},{b[1]:.2f}) overlap")
    notes.append(f"{len(holes)} holes")

    # Copper to edge, against the real outline shape (round boards included).
    ko = parsed["GKO"].get_info()
    ring_px = raster(parsed["GKO"])
    board_px = ndimage.binary_fill_holes(ring_px)
    # The filled outline reaches the outside of the outline stroke. Phosphor draws it 0.2 mm wide on the
    # true edge, so erode by half that too, to measure clearance from the edge itself.
    allowed = ndimage.binary_erosion(board_px, structure=disk(int((EDGE_CLEARANCE + 0.1) * DPMM)))
    for ext in ("GTL", "GBL"):
        if ext not in rasters:
            continue
        img, mx, my = rasters[ext]
        oy = int(round((float(ko.max_y_mm) - my) * DPMM))
        ox = int(round((mx - float(ko.min_x_mm)) * DPMM))
        h = min(img.shape[0], allowed.shape[0] - oy)
        w = min(img.shape[1], allowed.shape[1] - ox)
        near = img.copy()
        near[:h, :w] &= ~allowed[oy : oy + h, ox : ox + w]
        n_edge, spots = violations(near)
        if n_edge:
            problems.append(f"{ext}: copper within {EDGE_CLEARANCE} mm of the board edge, e.g. at mm {mm(spots, mx, my)}")

    # Holes: unplated ones need clear copper around them; plated ones need a whole ring.
    def disc_pixels(img, mx, my, x, y, r0, r1):
        """Pixels between radius r0 and r1 (mm) of a point, looking only at a window around it."""
        row, col = (my - y) * DPMM, (x - mx) * DPMM
        pad = int(r1 * DPMM) + 2
        y0, y1 = max(int(row) - pad, 0), min(int(row) + pad + 1, img.shape[0])
        x0, x1 = max(int(col) - pad, 0), min(int(col) + pad + 1, img.shape[1])
        if y0 >= y1 or x0 >= x1:
            return np.zeros(0, dtype=bool)
        rr, cc = np.ogrid[y0:y1, x0:x1]
        d = np.hypot(rr - row, cc - col) / DPMM
        return img[y0:y1, x0:x1][(d >= r0) & (d <= r1)]

    for x, y, dia, name in holes:
        plated = "NPTH" not in name.upper()
        for ext in ("GTL", "GBL", "GTO", "GBO"):
            if ext not in rasters:
                continue
            img, mx, my = rasters[ext]
            if ext in ("GTO", "GBO"):
                px = disc_pixels(img, mx, my, x, y, 0, dia / 2 + 0.1)
                if px.size and px.mean() > 0.01:
                    problems.append(f"{ext}: silkscreen over the hole at ({x:.2f},{y:.2f})")
            elif plated:
                px = disc_pixels(img, mx, my, x, y, dia / 2, dia / 2 + MIN_RING)
                if px.size == 0 or px.mean() < 0.97:
                    problems.append(f"{ext}: plated hole at ({x:.2f},{y:.2f}) lacks a {MIN_RING} mm ring")
            else:
                px = disc_pixels(img, mx, my, x, y, 0, dia / 2 + NPTH_CLEARANCE)
                if px.size and px.mean() > 0.005:
                    problems.append(f"{ext}: copper within {NPTH_CLEARANCE} mm of the unplated hole at ({x:.2f},{y:.2f})")

    # A disc of odd pixel diameter d spans d / DPMM mm, so radius (d - 1) / 2 matches the limit exactly.
    r_feat = int((MIN_FEATURE * DPMM - 1) // 2)
    r_gap = int((MIN_GAP * DPMM - 1) // 2)
    for ext in ("GTL", "GBL", "GTO", "GBO"):
        if ext not in rasters:
            continue
        img, mx, my = rasters[ext]
        thin = img & ~ndimage.binary_opening(img, structure=disk(r_feat))
        n_thin, spots = violations(ndimage.binary_opening(thin, structure=disk(1)))
        if n_thin:
            problems.append(f"{ext}: {n_thin} features under {MIN_FEATURE} mm, e.g. at mm {mm(spots, mx, my)}")
            crop(folder.name, ext, "thin", img, spots)
        if LAYERS[ext] == "copper":
            n_gap, spots = separate_gaps(img, r_gap)
            if n_gap:
                problems.append(f"{ext}: {n_gap} copper gaps under {MIN_GAP} mm, e.g. at mm {mm(spots, mx, my)}")
                crop(folder.name, ext, "gap", img, spots)
        notes.append(f"{ext} {img.mean() * 100:.0f}% filled")
    return problems, notes


def main():
    global CROPS
    args = sys.argv[1:]
    if "--crops" in args:
        i = args.index("--crops")
        CROPS = Path(args[i + 1])
        del args[i : i + 2]
    root = Path(args[0])
    only = set(args[1:])
    failed = 0
    for folder in sorted(p for p in root.iterdir() if p.is_dir()):
        if only and folder.name not in only:
            continue
        problems, notes = check_piece(folder)
        status = "PASS" if not problems else "FAIL"
        failed += bool(problems)
        print(f"{status} {folder.name}: " + ", ".join(notes))
        for p in problems:
            print(f"     - {p}")
    sys.exit(failed)


if __name__ == "__main__":
    main()
