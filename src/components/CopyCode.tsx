"use client";

import { useEffect, useState } from "react";

/** The code in a dashed box with a Copy button. The code stays visible, so it can also be selected by hand. */
export function CopyCode({ code, label, muted = false }: { code: string; label: string; muted?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state !== "copied") return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={`flex h-11 items-stretch overflow-hidden rounded-xl border-2 border-dashed ${muted ? "border-line" : "border-primary-soft"} bg-paper`}
      >
        <span
          className={`flex min-w-0 flex-1 items-center justify-center px-2 font-mono text-[15px] font-bold tracking-wider select-all ${muted ? "text-ink-soft line-through decoration-1" : "text-ink"}`}
        >
          <span className="truncate">{code}</span>
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy code ${code} for ${label}`}
          className={`shrink-0 border-l-2 border-dashed px-3 text-sm font-semibold ${muted ? "border-line text-ink-soft hover:text-ink" : "border-primary-soft bg-primary text-on-primary hover:bg-primary-strong"}`}
        >
          {state === "copied" ? "Copied" : "Copy code"}
        </button>
      </div>
      <p role="status" className="min-h-[1.25rem] text-center text-[13px] text-ink-soft">
        {state === "copied" ? "Paste it at checkout." : state === "failed" ? "Select the code to copy it." : ""}
      </p>
    </div>
  );
}
