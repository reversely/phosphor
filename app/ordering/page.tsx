import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Ordering from PCBWay",
  description: "How to turn a Phosphor zip into boards: upload it to PCBWay's instant quote and set the options the listing gives.",
};

const STEPS = [
  {
    title: "Download the zip",
    text: "It's in your library once you've bought a piece. Keep it zipped: PCBWay reads the archive as it is.",
  },
  {
    title: "Preview the layers",
    text: "PCBWay's online Gerber viewer shows each layer and the outline, so you can see the art before paying.",
    link: { href: "https://www.pcbway.com/project/OnlineGerberViewer.html", label: "Online Gerber viewer" },
  },
  {
    title: "Upload to the instant quote",
    text: "Open PCBWay's PCB instant quote and upload the zip. It accepts RS-274X Gerbers with Excellon drill files, which is what the zip holds.",
    link: { href: "https://www.pcbway.com/orderonline.aspx", label: "PCB instant quote" },
  },
  {
    title: "Set the options",
    text: "Every listing gives the exact values for each field, in PCBWay's own wording. The same list is in README-ORDER.txt inside the zip.",
  },
  {
    title: "Pay PCBWay and wait",
    text: "PCBWay sets the board price, the lead time and shipping at its checkout. Phosphor's price covers the files only.",
  },
];

const NOTES = [
  ["Five boards minimum", "PCBWay's quote form starts at a quantity of 5."],
  ["Some colours cost more", "PCBWay lists purple, matte black, matte green and transparent masks with an extra charge."],
  ["Keep the order number off", "PCBWay prints an order number on boards unless you set Remove product No. to Yes, which costs a little extra."],
  ["No circuit, on purpose", "If PCBWay's engineers ask about copper that connects to nothing, reply that the board is decorative."],
];

const SOURCES = [
  ["PCB instant quote form", "https://www.pcbway.com/orderonline.aspx"],
  ["Accepted file formats", "https://www.pcbway.com/helpcenter/shoppingcart/Can_I_upload_file_information_to_upload_non_gerber_format_.html"],
  ["Solder mask colours and charges", "https://www.pcbway.com/pcb_prototype/PCB_Solder_mask.html"],
  ["Capabilities", "https://www.pcbway.com/capabilities.html"],
];

export default function OrderingPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-12 sm:px-6">
      <h1 className="font-serif text-5xl leading-tight text-cream">Ordering from PCBWay</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-cream/75">
        A Phosphor purchase is a set of fabrication files. PCBWay turns them into boards.
      </p>
      <ol className="mt-12 space-y-10">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[3rem_1fr] gap-4">
            <span className="font-serif text-4xl text-cream/35">{i + 1}</span>
            <div>
              <h2 className="text-xl text-cream">{s.title}</h2>
              <p className="mt-2 text-[16px] leading-relaxed text-cream/75">{s.text}</p>
              {s.link ? (
                <a href={s.link.href} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[15px] text-cream underline underline-offset-4">
                  {s.link.label}
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <section className="mt-16 rounded-2xl border border-cream/12 p-6 sm:p-8">
        <h2 className="font-serif text-2xl text-cream">Worth knowing</h2>
        <dl className="mt-5 space-y-5">
          {NOTES.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[16px] text-cream">{k}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-cream/75">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-12">
        <h2 className="text-lg text-cream">Sources, read 1 December 2026</h2>
        <ul className="mt-3 space-y-1.5 text-[15px]">
          {SOURCES.map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className="text-cream/75 underline underline-offset-4 hover:text-cream">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-[15px] text-cream/65">
          Phosphor isn&apos;t affiliated with PCBWay. <Link href="/pieces" className="underline underline-offset-4">Back to pieces</Link>
        </p>
      </section>
    </main>
  );
}
