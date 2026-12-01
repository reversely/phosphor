import type { Metadata } from "next";
import { Fraunces, Geist_Mono, Outfit } from "next/font/google";
import { Suspense } from "react";
import { MarketFooter } from "@/components/market/market-footer";
import { MarketHeader } from "@/components/market/market-header";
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
    default: "Phosphor: circuit boards made as art",
    template: "%s · Phosphor",
  },
  description:
    "A marketplace for PCB art. Buy a maker's Gerber files, send them to PCBWay, and the board ships to you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${fraunces.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#090b09] text-cream">
        <p className="bg-[#15130e] px-4 py-2 text-center text-[14px] text-cream/75">Sample marketplace. Checkout takes no payment.</p>
        <Suspense fallback={<div className="h-16 border-b border-cream/10" />}>
          <MarketHeader />
        </Suspense>
        {children}
        <MarketFooter />
      </body>
    </html>
  );
}
