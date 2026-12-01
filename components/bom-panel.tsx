import { buildBom, ledCount } from "@/lib/bom";
import type { Design } from "@/lib/types";

const provenanceLabel = {
  authorized: "Authorized path",
  catalog: "Catalog house",
  commodity: "Check the reel",
} as const;

export function BomPanel({ design }: { design: Design }) {
  const bom = buildBom(design);
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-copper/15 px-4 py-3">
        <p className="text-[11px] tracking-[0.16em] text-copper uppercase">Estimate, not a quote</p>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-xl text-cream">Bill of materials</h2>
          <p className="text-sm text-cream/70">{ledCount(design)} lamps</p>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-cream/65">
          Parts ${bom.partsTotalUsd.toFixed(2)} · fab sketch ${bom.fabEstimateUsd.toFixed(0)} · ~
          {bom.estimatedDrawMa} mA
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#12140f] text-cream/45">
            <tr>
              <th className="px-3 py-2 font-medium">Part</th>
              <th className="px-2 py-2 font-medium">Qty</th>
              <th className="px-2 py-2 font-medium">Each</th>
            </tr>
          </thead>
          <tbody>
            {bom.lines.map((line) => (
              <tr key={line.designator + line.mpn} className="border-t border-white/6 align-top">
                <td className="px-3 py-2.5">
                  <p className="text-cream">{line.mpn}</p>
                  <p className="mt-0.5 text-cream/55">
                    {line.designator} · {line.manufacturer}
                  </p>
                  <p className="mt-1 text-cream/45">{line.description}</p>
                  <p className="mt-1 text-copper/80">{provenanceLabel[line.provenance]}</p>
                </td>
                <td className="px-2 py-2.5 text-cream/80">{line.qty}</td>
                <td className="px-2 py-2.5 text-cream/80">${line.unitPriceUsd.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-copper/15 px-4 py-3 text-[11px] leading-relaxed text-cream/50">
        {bom.supplyNote}
      </p>
    </div>
  );
}
