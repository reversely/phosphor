"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-copper/15 bg-black/30">
      <div className="flex items-center justify-between gap-3 border-b border-white/6 px-3 py-2">
        <p className="text-xs text-cream/55">{label}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="overflow-auto p-3 font-mono text-[12px] leading-relaxed text-cream/80">{code}</pre>
    </div>
  );
}
