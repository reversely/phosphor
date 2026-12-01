"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  source?: "rules" | "llm";
}

const suggestions = [
  "A live map of the Toronto TTC subway lines",
  "A weather board for Lisbon",
  "A US map that lights up with rain",
  "A desk clock with a notification",
  "A bird flying across the board",
  "Make the board black",
];

export function ChatPanel({
  messages,
  pending,
  onSend,
}: {
  messages: ChatMessage[];
  pending: boolean;
  onSend: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, pending]);

  return (
    <div className="flex h-full min-h-[420px] flex-col">
      <div className="border-b border-copper/15 px-4 py-3">
        <p className="text-[11px] tracking-[0.16em] text-copper uppercase">Design chat</p>
        <h2 className="mt-1 font-serif text-xl">Describe the board</h2>
        <p className="mt-1 text-xs text-cream/55">
          Works without an API key. A model is used only if you set one.
        </p>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-auto px-4 py-4">
        {messages.map((message, index) => (
          <div key={index} className={message.role === "user" ? "flex justify-end" : ""}>
            <div
              className={
                message.role === "user"
                  ? "max-w-[95%] rounded-2xl rounded-br-sm bg-copper px-3 py-2 text-sm text-[#1a1208]"
                  : "max-w-[95%] rounded-2xl rounded-bl-sm bg-white/6 px-3 py-2 text-sm leading-relaxed text-cream/90"
              }
            >
              {message.content}
              {message.source && (
                <p className="mt-1.5 text-[10px] tracking-wide uppercase opacity-60">
                  {message.source === "llm" ? "Model" : "Template guide"}
                </p>
              )}
            </div>
          </div>
        ))}
        {pending && <p className="text-sm text-cream/50">Sketching the board…</p>}
        {messages.length < 3 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSend(suggestion)}
                className="rounded-full border border-copper/25 px-2.5 py-1 text-left text-[11px] text-cream/75 hover:border-copper hover:text-cream"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
      <form
        className="flex gap-2 border-t border-copper/15 p-3"
        onSubmit={(event) => {
          event.preventDefault();
          const next = text.trim();
          if (!next) return;
          setText("");
          onSend(next);
        }}
      >
        <Input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="A weather board for my city"
          aria-label="Describe a board"
          className="h-10 bg-black/20"
          disabled={pending}
        />
        <Button type="submit" disabled={pending} className="h-10 px-4">
          Send
        </Button>
      </form>
    </div>
  );
}
