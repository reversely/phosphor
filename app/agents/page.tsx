import { CopyBlock } from "@/components/copy-block";

export const metadata = { title: "For agents" };

const catalog = `curl -s http://localhost:3847/api/v1/designs`;

const one = `curl -s http://localhost:3847/api/v1/designs/ttc`;

const bom = `curl -s http://localhost:3847/api/v1/designs/ttc/export?format=csv -o phosphor-ttc.csv`;

const chat = `curl -s http://localhost:3847/api/v1/chat \\
  -H 'content-type: application/json' \\
  -d '{"message":"a weather board for Lisbon","design":null}'`;

const ts = `const catalog = await fetch("/api/v1/designs").then((r) => r.json());
const ttc = catalog.designs.find((d) => d.id === "ttc");
const bom = await fetch("/api/v1/bom", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ design: ttc }),
}).then((r) => r.json());`;

export default function AgentsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <p className="text-[11px] tracking-[0.18em] text-copper uppercase">Machine-readable</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight">Files an agent can order from</h1>
      <p className="mt-4 text-lg leading-relaxed text-cream/75">
        The studio downloads the same JSON, CSV, and firmware stub this API returns. Placement
        is in millimetres from the top-left of the outline. Gerbers are explicitly null.
        Every payload is demo data.
      </p>
      <div className="mt-8 space-y-4">
        <CopyBlock label="Catalog" code={catalog} />
        <CopyBlock label="One design, with placement and BOM" code={one} />
        <CopyBlock label="JLCPCB-style BOM" code={bom} />
        <CopyBlock label="Ask the design chat" code={chat} />
        <CopyBlock label="From the browser" code={ts} />
      </div>
      <section className="mt-10 text-sm leading-relaxed text-cream/70">
        <h2 className="font-serif text-2xl text-cream">Endpoints</h2>
        <ul className="mt-3 space-y-2">
          <li>
            <code>GET /api/v1/designs</code> — sample catalog.
          </li>
          <li>
            <code>GET /api/v1/designs/:id</code> — one design, placement, and BOM.
          </li>
          <li>
            <code>GET /api/v1/designs/:id/export?format=csv|firmware|svg|gerber|json</code>
          </li>
          <li>
            <code>POST /api/v1/bom</code> — body <code>{`{ design }`}</code>, returns the estimate.
          </li>
          <li>
            <code>POST /api/v1/export</code> — body <code>{`{ design, format }`}</code>.
          </li>
          <li>
            <code>POST /api/v1/chat</code> — body <code>{`{ message, design }`}</code>. Rules always
            work. A model is called only when <code>PHOSPHOR_LLM_API_KEY</code> is set.
          </li>
          <li>
            <code>GET /api/v1/manifest</code> and <code>/llms.txt</code> describe the same surface.
          </li>
        </ul>
        <p className="mt-4">
          Replace <code>localhost:3847</code> with wherever the app is hosted. Responses send{" "}
          <code>Access-Control-Allow-Origin: *</code>.
        </p>
      </section>
    </main>
  );
}
