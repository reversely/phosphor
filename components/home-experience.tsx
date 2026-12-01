"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { BoardStage } from "@/components/board-stage";
import { buttonVariants } from "@/components/ui/button";
import { samples, TTC } from "@/lib/boards";
import { cn } from "cn";

const featured = ["us-weather", "toronto-weather", "desk-hours", "night-crossing"]
  .map((id) => samples.find((design) => design.id === id))
  .filter((design) => design != null);

export function HomeExperience() {
  return (
    <main>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(228,181,106,0.14),transparent_46%),radial-gradient(ellipse_at_30%_80%,rgba(14,92,56,0.35),transparent_42%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:py-20">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-[11px] tracking-[0.22em] text-copper uppercase"
            >
              Toronto · sample studio
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05 }}
              className="mt-3 font-serif text-5xl leading-[0.95] tracking-tight text-cream sm:text-6xl"
            >
              Watch the subway move across a circuit board.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.12 }}
              className="mt-5 max-w-md text-lg leading-relaxed text-cream/72"
            >
              Phosphor is a bench for live LED boards. This one is the TTC: Line 1’s yellow U,
              the green Bloor line, the short purple Sheppard line. Describe another, drag the
              lamps, and leave with a bill of materials your agent can read.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18 }}
              className="mt-7 flex flex-wrap gap-3"
            >
              <Link href="/studio?design=ttc" className={cn(buttonVariants({ variant: "default" }), "h-11 px-5")}>
                Open the TTC board
              </Link>
              <Link href="/how-it-works" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-5")}>
                How the real ones work
              </Link>
            </motion.div>
          </div>
          <div className="relative [perspective:1400px]">
            <div className="hero-float">
              <div className="rounded-[28px] bg-[linear-gradient(180deg,#3a2c22,#1a140f_40%,#100e0c)] p-4 shadow-[0_40px_80px_rgba(0,0,0,0.45)] sm:p-6">
                <BoardStage design={TTC} className="h-auto w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]" />
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-cream/45">
              Schematic, not the official TTC map. Line colours follow the system’s yellow, green, and purple.
              Trains are simulated.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-8">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Feed", "A transit or weather API, polled about once a minute."],
            ["Board", "An ESP32 on 2.4 GHz Wi-Fi drives the lamps."],
            ["Light", "Station lamps, or a scanned matrix, or a short addressable chain."],
          ].map(([title, copy]) => (
            <div key={title} className="rounded-2xl border border-copper/15 bg-white/3 px-4 py-4">
              <p className="font-serif text-xl text-copper">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-cream/70">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-copper uppercase">Other boards</p>
            <h2 className="mt-1 font-serif text-3xl">Weather, a desk, a bird</h2>
          </div>
          <Link href="/gallery" className="text-sm text-cream/70 hover:text-cream">
            All samples
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((design) => (
            <Link
              key={design.id}
              href={`/studio?design=${design.id}`}
              className="group rounded-2xl border border-copper/15 bg-[#10130f] p-3 transition-colors hover:border-copper/50"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-black/40">
                <BoardStage design={design} className="h-full w-full" />
              </div>
              <p className="mt-3 font-serif text-lg">{design.title}</p>
              <p className="text-sm text-cream/55">{design.tagline}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
