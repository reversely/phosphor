# Phosphor

A studio for **live LED circuit-board art**. Describe a Toronto subway map, a weather board, a desk clock, or a bird crossing the night. The board lights up, you drag the lamps, and you leave with a bill of materials and placement files an agent can order from.

It is a sample. Trains and weather in the preview are simulated. Prices are estimates. Checkout does not manufacture anything.

The category already exists. [Traintrackr](https://www.traintrackr.io/) sells Wi-Fi circuit boards — subway maps, weather maps, a small clock — including editions at the [MoMA Design Store](https://store.moma.org/products/traintrackr-nyc-subway-circuit-board-2). Phosphor is a bench for designing your own, not a storefront for theirs. Sources and the numbers we relied on are in the how-it-works page and below.

## Run

```bash
npm install
npm run dev -- -p 3847
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847).

```bash
npm run build
npm start
```

No database and no API key. The design chat uses a template guide unless you opt into a model.

```bash
cp .env.example .env.local
```

Set `PHOSPHOR_LLM_API_KEY` if you want an OpenAI-compatible model. Optional `PHOSPHOR_LLM_BASE_URL` (default `https://api.openai.com/v1`) and `PHOSPHOR_LLM_MODEL` (default `gpt-4o-mini`). The key stays on the server. If the call fails, the template guide answers instead.

## Deploy

The app is a Next.js App Router project and deploys to Vercel’s free tier without extra config. One step, after `npx vercel login` (or with `VERCEL_TOKEN` set):

```bash
npx vercel deploy --yes --prod
```

That prints a public `*.vercel.app` URL. Netlify’s Next.js runtime is the other free option: connect the repo, build command `npm run build`, and leave the publish directory to the Next runtime.

This environment had no Vercel or Netlify token, so a public URL was not created from here. `npx vercel deploy` uploads the local project; you do not need to mirror the repo to GitHub first.

## What you can do

- **Home** — the Toronto TTC board, animating. Line 1 yellow, Line 2 green, Line 4 purple. Schematic, not the official map.
- **Studio** (`/studio`) — chat, drag lamps and parts, live BOM, exports, demo order.
- **Gallery** — sample designs plus anything you save in this browser.
- **How it works** — the signal path, with citations.
- **Order** — a demo quote. No charge, no fab.
- **For agents** (`/agents`) — copy-paste calls.

Chat examples that work with no key: “a live map of the Toronto TTC subway lines”, “a weather board for Lisbon”, “a US map that lights up with rain”, “a desk clock”, “a bird flying across the board”, “make the board black”, “use addressable LEDs”, “more stations”.

## API

All responses are demo data. `Access-Control-Allow-Origin: *`.

| Method | Path | What |
| --- | --- | --- |
| GET | `/api/v1/designs` | Sample catalog, each with placement and BOM |
| GET | `/api/v1/designs/:id` | One design |
| GET | `/api/v1/designs/:id/export?format=csv\|firmware\|svg\|gerber\|json` | A file |
| POST | `/api/v1/bom` | `{ design }` → estimate |
| POST | `/api/v1/export` | `{ design, format }` |
| POST | `/api/v1/chat` | `{ message, design }` → `{ reply, design, source }` |
| GET | `/api/v1/manifest` | Tool list |
| GET | `/llms.txt` | Short brief for agents |

Placement is millimetres from the top-left of the outline. `gerbers` is `null`. The CSV columns are Designator, Comment, Footprint, Quantity, Manufacturer, MPN, Estimated Unit USD, Provenance, Distributor note.

`source` on a chat reply is `rules` or `llm`.

## Adding a board

Templates live in `lib/boards.ts` and are registered in `createByTemplate`. Kinds are `transit`, `weather`, `dashboard`, and `art`. Animation is `lampAt` in `lib/animate.ts`. The chat guide in `lib/chat/interpret.ts` maps phrases onto those factories. A new template is a factory, a `TemplateId`, and a phrase.

## Real vs mocked

**Real in this demo**

- The preview geometry, the drag editor, and the lamp animation.
- BOM quantities counted from the design (lamps, drivers, passives).
- Manufacturer part numbers named in `lib/bom.ts`: ESP32-WROOM-32E-N8, AP2112K-3.3TRG1, USB4105-GF-A, ICN2038, ICN2012, and the listed passives.
- The firmware stub’s constants (lamp count, poll interval, brightness 1–16, 2.4 GHz).
- Traintrackr facts in the how-it-works page, cited below.

**Mocked or estimated**

- Train motion and weather. No GTFS-realtime or forecast feed is called.
- Unit prices and the fab sketch. They are labelled estimates.
- Distributor notes. Confirm the SKU before ordering. Chipone drivers are treated as catalog-house parts, not franchise stock.
- Checkout, stock, lead time, and payouts.
- Gerbers, routing, and a flashable firmware image. The `.ino` file is a stub.
- “Save to gallery” stays in `localStorage`.

Driver counts assume an 8-row scan: columns = ceil(lamps / 8), times 3 for RGB, then one ICN2038 per 16 channels and one ICN2012 per 8 rows. The 1.2 kΩ Rext is a datasheet starting point (Chipone’s examples are about 1.23 kΩ for ~15 mA and 615 Ω for ~30 mA), not a finished value. Current draw is scaled from Traintrackr’s published 500 mA / 599 lamps and 1,000 mA / 1,024 RGB lamps, not measured.

## Sources

Fetched 1 December 2026.

- [Traintrackr](https://www.traintrackr.io/) — homepage. Designed in Tonbridge and Providence. Ships from the US and the UK.
- [Product index](https://www.traintrackr.io/product) — list prices that day: NYC Subway $219, US Map Trackr (Color) $299, Boston MBTA $199, Washington Metro $239, Chicago ‘L’ $279, BART $219, Timetrackr $49. A promotional code was also displayed. London Underground Large was listed; we did not keep a price.
- [NYC Subway mta3](https://www.traintrackr.io/product/mta3) — 599 × 0805 LEDs, 230 × 320 mm, 1.6 mm FR-4, ESP32, drivers ICN2038/ICN2012, 500 mA at 5 V, 2.4 GHz Wi-Fi, server poll every minute, LEDs every 1/10 s, brightness in 16 steps.
- [NYC black edition](https://www.traintrackr.io/product/mta3b) and the [earlier mta2](https://www.traintrackr.io/product/mta2) (ESP8266 + HT16K33).
- [US Map Trackr (Color)](https://www.traintrackr.io/product/us-map3) — 1,024 × 3528 RGB, 400 × 260 mm, ESP32, ICN2028/ICN2012, 1,000 mA at 5 V. Product page: LEDs update every 15 minutes, and the board connects every minute.
- [Timetrackr](https://www.traintrackr.io/product/time1) and [its docs](https://www.traintrackr.co.uk/docs/time1) — 95 white 0805s, RP2040, HT16K33, 70 × 60 mm, no Wi-Fi, $49.
- [FAQ](https://www.traintrackr.io/faq) — no subscription; USB-C (mini-USB before 2023); at least 5 V at 1 A if you supply the charger; 2.4 GHz only; station-only display on New York and London because there are more trains than lamps; weather from the Met Office, Weatherbit, and OpenWeatherMap; UK roads from National Highways.
- [Blog](https://blog.traintrackr.io/) — precipitation colour scale.
- [MoMA, NYC green](https://store.moma.org/products/traintrackr-nyc-subway-circuit-board-2) — $219 / member $197.10, designers Richard Hawthorn and Griffin van Horne, 2023. Their inch dimensions don’t match Traintrackr’s millimetres exactly; both are reported as published. [Black edition](https://store.moma.org/products/traintrackr-nyc-subway-circuit-board-2-0-black). [Weather Trackr](https://store.moma.org/products/weather-trackr-us-map-circuit-board-from-traintrackr) says the lamps refresh every second, which disagrees with the 15-minute line on Traintrackr’s own product page.
- Chipone ICN2038: 16-channel constant-current sink. ICN2012: 8-channel row switch.

Phosphor is not affiliated with Traintrackr, the TTC, the MTA, MoMA, Espressif, Chipone, or anyone else named here.
