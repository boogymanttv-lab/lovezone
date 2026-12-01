"use client";
import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(code);
        setCopied(true);
      }}
      className="mt-5 flex w-full items-center justify-between border border-dashed border-gold-soft px-4 py-3 font-mono text-lg tracking-widest"
    >
      {code}
      <span className="font-sans text-xs tracking-normal text-gold-soft" aria-live="polite">{copied ? "Копирано" : "Копирай"}</span>
    </button>
  );
}
