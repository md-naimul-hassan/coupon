"use client";

/** Closes the surrounding <details> filter drawer on phones. */
export function CloseDrawerButton({ total }: { total: number }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        const details = e.currentTarget.closest("details");
        if (details) {
          details.open = false;
          details.querySelector("summary")?.focus();
        }
      }}
      className="mt-4 h-11 w-full rounded-xl bg-primary font-semibold text-on-primary hover:bg-primary-strong"
    >
      Show {total.toLocaleString("en-US")} {total === 1 ? "coupon" : "coupons"}
    </button>
  );
}
