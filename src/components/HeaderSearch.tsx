"use client";

import { useEffect, useState } from "react";
import { SearchCombobox, SearchIcon } from "./search/SearchCombobox";

/**
 * Inline search on wider screens. On phones a Search button opens it as a
 * full-width overlay, the pattern CouponFollow and HostAdvice both use.
 */
export function HeaderSearch() {
  const [overlay, setOverlay] = useState(false);

  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => {
      // The combobox handles Escape first; a second Escape closes the overlay.
      if (e.key === "Escape" && !e.defaultPrevented) setOverlay(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay]);

  return (
    <>
      <div className="hidden w-full max-w-md md:block">
        <SearchCombobox variant="header" />
      </div>
      <button
        type="button"
        onClick={() => setOverlay(true)}
        aria-expanded={overlay}
        aria-controls="mobile-search"
        className="flex h-10 items-center gap-2 rounded-lg px-3 font-medium text-ink hover:bg-paper md:hidden"
      >
        <SearchIcon className="size-5" />
        <span>Search</span>
      </button>
      {overlay && (
        <div id="mobile-search" className="fixed inset-x-0 top-0 z-50 border-b border-line bg-surface p-3 shadow-lg md:hidden">
          <div className="flex items-center gap-2">
            <SearchCombobox variant="header" autoFocus onNavigate={() => setOverlay(false)} />
            <button
              type="button"
              onClick={() => setOverlay(false)}
              className="h-10 shrink-0 rounded-lg px-3 font-medium text-primary hover:bg-primary-wash"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {overlay && (
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-ink/30 md:hidden" onClick={() => setOverlay(false)} />
      )}
    </>
  );
}
