# Phosphor

A marketplace for art made on circuit boards. Makers bring their pieces; you buy the files and send them to PCBWay, which makes the board and ships it to you. The point is that the pieces themselves are beautiful.

This is a sample. The makers and listings are samples and checkout takes no payment. The files are real: every sample piece is a set of RS-274X Gerbers and Excellon drill files that passes an independent design-rule check, and every picture on the site is drawn from those same files.

## Run

```bash
npm install
npm run dev -- -p 3847
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847). `next.config.ts` allows that origin; other hosts work in production (`npm run build`, then `npm start`).

No database and no keys.

## What you can do

- **Pieces** (`/pieces`): eight sample boards, filterable by solder mask colour.
- **A piece** (`/pieces/:id`): the finished board, tilting toward the pointer, with a back you can turn over and a loupe for the copper. Price, licence, specs, the files in the zip, and the exact PCBWay order settings.
- **Buy files**: a demo checkout. The purchase is kept in this browser and unlocks the download.
- **Sell** (`/sell`): drop a Gerber zip. Phosphor finds each layer, says which ones PCBWay needs, measures the outline, and draws the finished board in any mask colour, silkscreen and finish. Publishing keeps the listing in this browser.
- **Ordering** (`/ordering`): from zip to PCBWay order, with PCBWay's field names and the pages they come from.
- **Library** (`/library`): purchases and your listings.

## How the art is made

The sample pieces are generated in `lib/market/art.ts`, deterministically from a seed, so the files a buyer downloads always match the picture. Each piece is drawn with five materials a board house already makes:

| Ink | Layers |
| --- | --- |
| Gold | Copper with the solder mask opened; the ENIG finish shows |
| Raised copper | Copper left under the mask |
| Bare substrate | Mask opened over no copper |
| Silkscreen | Ink on top of the mask |
| Holes | Plated holes with gold rings, or unplated mounting holes |

`lib/market/board.ts` turns inks into layers. Holes and label areas are planned first and every line routes around them with round ends, so nothing is cut afterwards. `lib/market/gerber.ts` writes the Gerber and drill files; `lib/market/render.ts` draws them with [pcb-stackup](https://github.com/tracespace/tracespace) and adds a metallic finish, raised copper edges and mask grain.

## Checking the files

```bash
npx tsx scripts/export-pieces.ts OUT                 # files, zips and renders for every piece
npx tsx scripts/make-controls.ts OUT                 # a board with planted defects and a clean board
python -I scripts/check-fab.py OUT                   # needs pygerber 2.4, pcb-tools, numpy, scipy
```

`check-fab.py` uses parsers that share no code with Phosphor (pygerber for Gerbers, pcb-tools for drill files) and fails a piece on: a parser error; material outside the outline; copper within 0.3 mm of the edge; a drill under 0.3 mm, off the board or overlapping another; a plated hole without a 0.15 mm ring; copper within 0.25 mm of an unplated hole; silkscreen on a hole; copper or silkscreen narrower than 0.175 mm; or a gap under 0.175 mm between separate pieces of copper. That is stricter than PCBWay's 6/6 mil option, which the order settings use. The bad control must fail on each planted defect and the good control must pass.

## API

| Method | Path | What |
| --- | --- | --- |
| GET | `/api/pieces` | All listings, with licence, render URLs, file URL and order settings |
| GET | `/api/pieces/:id` | One listing and the files in its zip |
| GET | `/api/pieces/:id/files` | The zip to upload to PCBWay |
| GET | `/api/pieces/:id/render/top` and `/bottom` | SVG of the finished board |
| POST | `/api/inspect?mask=&silk=&finish=` | Zip body. Layers found and missing, size, renders. Nothing is stored |

## Real and sample

**Real**: the Gerber and drill files, their renders, the layer check on uploads, and the PCBWay options, read from PCBWay's own pages on 1 December 2026: [instant quote form](https://www.pcbway.com/orderonline.aspx), [accepted formats](https://www.pcbway.com/helpcenter/shoppingcart/Can_I_upload_file_information_to_upload_non_gerber_format_.html), [solder mask colours](https://www.pcbway.com/pcb_prototype/PCB_Solder_mask.html), [capabilities](https://www.pcbway.com/capabilities.html).

**Sample**: makers, prices, licences, checkout, and listings and purchases, which live in the browser's storage. No board has been ordered from these files yet; PCBWay's acceptance is inferred from the formats and limits on its pages, not tested with an order.

**Not decided yet**: how payments work and how makers are paid, what a buyer's licence allows, where accounts, files and listings are stored, and how this relates to PCBWay's own Shared Projects, where makers earn 10% of each order and can hide their Gerbers.

The LED studio this branch replaced is still in the tree (`/studio`, `/gallery`, `/how-it-works`, `/order`, `/agents`, `/api/v1`), unlinked.

Phosphor is not affiliated with PCBWay.
