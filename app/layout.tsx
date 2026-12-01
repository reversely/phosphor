import type { Metadata } from "next";
import { Fraunces, Geist_Mono, Outfit } from "next/font/google";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Phosphor — live LED circuit boards",
    template: "%s · Phosphor",
  },
  description:
    "Design circuit-board art that listens: a Toronto subway map, a weather board, a desk clock, or a bird. Drag the lamps, read the bill of materials, hand the files to your agent.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${fraunces.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#090b09] text-cream">
        <p className="bg-[#14110c] px-4 py-1.5 text-center text-[11px] tracking-wide text-copper/90">
          Sample studio. Trains are simulated. Prices are estimates. Orders are not manufactured.
        </p>
        <Suspense fallback={<div className="h-14 border-b border-copper/15" />}>
          <SiteHeader />
        </Suspense>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
