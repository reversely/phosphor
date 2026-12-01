import type { ReactNode } from "react";
import Link from "next/link";
import { BoardStage } from "@/components/board-stage";
import { TTC } from "@/lib/boards";

export const metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <p className="text-[11px] tracking-[0.18em] text-copper uppercase">From the feed to the lamp</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight">How a live board actually works</h1>
      <p className="mt-4 text-lg leading-relaxed text-cream/75">
        Phosphor is a studio for designing this kind of object. The objects people already buy
        are made by Traintrackr — circuit boards sold on their site and, for a few editions, at
        the MoMA Design Store. The notes below are from their public pages, fetched 1 December
        2026. Where two pages disagree, both are quoted.
      </p>

      <div className="my-8 overflow-hidden rounded-2xl border border-copper/20 bg-[#10140f] p-4">
        <BoardStage design={TTC} className="mx-auto h-auto max-h-[520px] w-full" />
        <p className="mt-2 text-center text-xs text-cream/45">
          Phosphor’s Toronto study, not a Traintrackr product. Their NYC board is 599 lamps.
        </p>
      </div>

      <Section title="What they sell">
        <p>
          The homepage describes them as wall art “alive with real train journeys, the
          ever-changing weather, and the flow of the roads,” designed in Tonbridge and
          Providence, shipping from the US and the UK. The product index that day listed, at
          full price, with a Black Friday code also showing a lower figure:
        </p>
        <ul className="mt-3 space-y-1.5 text-cream/80">
          <li>New York City Subway, green and a limited black edition — $219</li>
          <li>US Map Trackr (Color) — $299</li>
          <li>Boston MBTA — $199</li>
          <li>Washington Metro — $239</li>
          <li>Chicago ‘L’ — $279</li>
          <li>BART, San Francisco Bay Area — $219</li>
          <li>Timetrackr clock — $49</li>
          <li>London Underground Large was listed; the price was not in the snippet we kept</li>
        </ul>
        <p className="mt-3">
          Their status page was also reporting feeds for networks beyond that grid, including
          LA Metro and Thameslink, so this is not a full catalog. No Vienna product turned up
          on the product index. The ring-shaped Vienna board in Phosphor’s gallery is our
          schematic, prompted by a reference photo, not one of theirs.
        </p>
      </Section>

      <Section title="The New York board">
        <p>
          On traintrackr.io the current NYC Subway (mta3) is a 230 × 320 mm, 1.6 mm FR-4 board
          with 599 discrete 0805 LEDs in the line colours — red, green, blue, orange, yellow,
          white, and purple. It uses an ESP32 and the LED drivers ICN2038 and ICN2012. Power
          is listed as 500 mA at 5 V. Wi-Fi is 2.4 GHz, 802.11 b/g/n, WPA through WPA3. The
          board connects to Traintrackr’s server every minute, and the LEDs update every tenth
          of a second. Brightness is 16 steps. It ships with a power supply, cable, and a 6 mm
          MDF stand. Firmware can be flashed over USB or the FTDI pins from the Arduino IDE or
          MicroPython.
        </p>
        <p className="mt-3">
          The FAQ explains why you don’t see every train: there are more trains in service
          than lamps, so London and New York light a station when a train is there, instead of
          trying to show every vehicle at once. Boards with lamps between stations can show
          position along the track. Phosphor’s preview does the more theatrical thing — a
          bright pulse walks the line — and the firmware stub’s display mode is named so you
          can switch that later.
        </p>
        <p className="mt-3">
          An older NYC revision (mta2) used an ESP8266 (ESP-12E) and an HT16K33. The MoMA
          Design Store listing for the green 2.0 calls out designers Richard Hawthorn and
          Griffin van Horne, a 2023 design, USB-C, an embedded copper layer for the rivers,
          Baltic birch, and a size of 12.5 × 9 × 0.1 inches. Member price there was $197.10
          against $219. The black MoMA listing was unavailable when we looked. MoMA’s inch
          dimensions and Traintrackr’s millimetre dimensions don’t match to the millimetre;
          both figures are left as published.
        </p>
      </Section>

      <Section title="Weather, and the little clock">
        <p>
          The colour US Map Trackr is a different circuit from a subway board. Traintrackr
          lists 1,024 multicolour 3528 LEDs (3.5 × 2.8 mm), an ESP32, drivers ICN2028 and
          ICN2012, 400 × 260 mm, and 1,000 mA at 5 V. It shows precipitation, snow, wind,
          cloud, and sunshine, and can show temperature. The product page says the LEDs update
          every 15 minutes and the board still connects to their server every minute. MoMA’s
          Weather Trackr copy says the lamps “refresh every second.” We did not find a
          reconciliation, so Phosphor’s weather note mentions both.
        </p>
        <p className="mt-3">
          Their rain colours, from the product page and the blog: light rain runs from light
          blue through green and yellow toward red, purple, and white as it gets heavier; ice
          in pinks; snow in blues. Brightness follows how much of that lamp’s patch is actually
          wet. The FAQ names the Met Office, Weatherbit, and OpenWeatherMap as the
          environmental sources, processed on their servers. UK road maps use National
          Highways.
        </p>
        <p className="mt-3">
          Timetrackr is not a Wi-Fi map. It is a 70 × 60 mm black board, 95 white 0805 LEDs,
          an RP2040, an HT16K33, USB-C, a CR1220, and no network. Modes cover time,
          temperature, and the date. Brightness is still 1–16. Phosphor’s desk board is the
          networked cousin on purpose: notifications need a radio, so it uses an ESP32 and
          addressable lamps. It is not a copy of Timetrackr.
        </p>
      </Section>

      <Section title="Why the BOM picks one drive or the other">
        <p>
          Five hundred milliamps for 599 lamps only works if the lamps are scanned. They are
          not all fully on. Chipone’s ICN2038 is a 16-channel constant-current sink; the
          ICN2012 is an 8-channel row switch. Phosphor counts drivers from your lamp count with
          that arithmetic, and uses a 1.2 kΩ Rext as a starting point because the ICN2038
          datasheet’s examples sit near 1.23 kΩ for about 15 mA and 615 Ω for about 30 mA. Set
          the real resistor from the datasheet. Their colour US map names an ICN2028, which we
          do not specify, because we didn’t confirm that datasheet.
        </p>
        <p className="mt-3">
          Addressable WS2812B or SK6812 lamps are the other path, and the right one for the
          bird and the desk: each lamp changes colour, and there aren’t hundreds of them. A
          chain of 599 addressable lamps at full white would want a power supply the NYC board
          does not need. The estimate on each design says which side of that line you’re on.
          Current boards are USB-C; boards from before 2023 used mini-USB. The FAQ asks for at
          least 5 V at 1 A if you bring your own charger. Wi-Fi is 2.4 GHz only. There is no
          subscription — their data is included. Setup is SSID and password. A captive portal
          will not work, and the board is dark without Wi-Fi.
        </p>
      </Section>

      <Section title="What Phosphor adds, and what it refuses to fake">
        <p>
          You describe a board, the preview moves, you drag parts, and the bill of materials
          counts the lamps that are actually on the canvas. Export gives a JLCPCB-style CSV, a
          JSON spec with placement in millimetres, a firmware stub, and a note that says there
          are no Gerbers. Checkout is a demo quote. Nothing is fabricated, no feed is polled,
          and the prices are stale on purpose until you replace them.
        </p>
        <p className="mt-4">
          <Link href="/studio?design=ttc" className="text-copper hover:underline">
            Open the Toronto board
          </Link>
          {" · "}
          <Link href="/agents" className="text-copper hover:underline">
            Hand it to an agent
          </Link>
        </p>
      </Section>

      <section className="mt-12 border-t border-copper/20 pt-6 text-sm leading-relaxed text-cream/60">
        <h2 className="font-serif text-xl text-cream">Sources</h2>
        <ul className="mt-3 space-y-1.5">
          {sources.map((source) => (
            <li key={source.href}>
              <a href={source.href} className="hover:text-cream">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">{title}</h2>
      <div className="mt-3 text-[15px] leading-7 text-cream/78">{children}</div>
    </section>
  );
}

const sources = [
  { href: "https://www.traintrackr.io/", label: "Traintrackr homepage" },
  { href: "https://www.traintrackr.io/product", label: "Product index and list prices" },
  { href: "https://www.traintrackr.io/product/mta3", label: "NYC Subway, current (mta3)" },
  { href: "https://www.traintrackr.io/product/mta3b", label: "NYC Subway, black edition" },
  { href: "https://www.traintrackr.io/product/mta2", label: "NYC Subway, earlier ESP8266 revision" },
  { href: "https://www.traintrackr.io/product/us-map3", label: "US Map Trackr (Color)" },
  { href: "https://www.traintrackr.io/product/time1", label: "Timetrackr" },
  { href: "https://www.traintrackr.io/faq", label: "FAQ — data sources, Wi-Fi, power, brightness" },
  { href: "https://www.traintrackr.io/docs", label: "Docs index" },
  { href: "https://www.traintrackr.co.uk/docs/time1", label: "Timetrackr docs (UK)" },
  { href: "https://blog.traintrackr.io/", label: "Blog — rain colours and map layers" },
  {
    href: "https://store.moma.org/products/traintrackr-nyc-subway-circuit-board-2",
    label: "MoMA Design Store — NYC board, green",
  },
  {
    href: "https://store.moma.org/products/traintrackr-nyc-subway-circuit-board-2-0-black",
    label: "MoMA Design Store — NYC board, black",
  },
  {
    href: "https://store.moma.org/products/weather-trackr-us-map-circuit-board-from-traintrackr",
    label: "MoMA Design Store — Weather Trackr US map",
  },
];
