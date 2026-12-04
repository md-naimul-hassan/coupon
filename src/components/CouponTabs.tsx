"use client";

import { useRef, useState } from "react";

type Tab = { value: string; label: string; count: number };

/**
 * Tabs that filter server-rendered coupons by a data attribute (WAI-ARIA tabs pattern, arrow keys).
 * Children are elements with `data-tab="<value>"`. Without JavaScript every coupon stays visible.
 */
export function CouponTabs({ tabs, label, children }: { tabs: Tab[]; label: string; children: React.ReactNode }) {
  const all: Tab[] = [{ value: "all", label: "All", count: tabs.reduce((n, t) => n + t.count, 0) }, ...tabs];
  const [tab, setTab] = useState("all");
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % all.length;
    if (e.key === "ArrowLeft") next = (i - 1 + all.length) % all.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = all.length - 1;
    if (next >= 0) {
      e.preventDefault();
      setTab(all[next].value);
      refs.current[next]?.focus();
    }
  };

  return (
    <div className="min-w-0">
      {tabs.length > 1 && (
        <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--line)] [scrollbar-width:none]">
          {all.map((t, i) => {
            const selected = tab === t.value;
            return (
              <button
                key={t.value}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                id={`tab-${t.value}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls="coupon-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(t.value)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`shrink-0 border-b-[3px] px-4 py-2.5 font-semibold ${selected ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
              >
                {t.label} <span className="font-normal text-ink-soft tabular-nums">{t.count}</span>
              </button>
            );
          })}
        </div>
      )}
      <div
        id="coupon-panel"
        role={tabs.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={tabs.length > 1 ? `tab-${tab}` : undefined}
        className="mt-5 flex flex-col gap-4"
      >
        {tab === "all" ? children : <FilterChildren tab={tab}>{children}</FilterChildren>}
      </div>
    </div>
  );
}

/** Hides children whose data-tab doesn't match, via a scoped style rule (children stay server-rendered). */
function FilterChildren({ tab, children }: { tab: string; children: React.ReactNode }) {
  const safe = tab.replace(/[^a-z0-9-]/g, "");
  return (
    <>
      <style>{`#coupon-panel > [data-tab]:not([data-tab="${safe}"]) { display: none; }`}</style>
      {children}
    </>
  );
}
