import type { BillingPeriodValue, Discount } from "./catalog/types";

/** Display helpers shared by server and client components. All dates use UTC so both render the same text. */

export function money(n: number): string {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

const periodShort: Record<BillingPeriodValue, string> = { MONTH: "/mo", YEAR: "/yr", ONCE: "" };
const periodFirst: Record<BillingPeriodValue, string> = { MONTH: "a month", YEAR: "first year", ONCE: "one-time" };

export function perPeriod(n: number, period: BillingPeriodValue | null): string {
  return `${money(n)}${period ? periodShort[period] : ""}`;
}

/** Big figure plus small caption for the ticket stub, e.g. { figure: "82%", caption: "off" }. */
export function discountParts(d: Discount, period: BillingPeriodValue | null): { figure: string; caption: string } {
  switch (d.type) {
    case "PERCENTAGE":
      return { figure: `${trim(d.value)}%`, caption: "off" };
    case "FIXED_AMOUNT":
      return { figure: money(d.value), caption: "off" };
    case "SPECIAL_PRICE":
      return { figure: money(d.value), caption: period ? periodFirst[period] : "deal price" };
    case "FREE_MONTHS":
      return { figure: `${trim(d.value)}`, caption: d.value === 1 ? "month free" : "months free" };
    case "FREEBIE":
      return { figure: "Free", caption: d.label };
  }
}

/** One-line summary of a discount for tables and metadata, e.g. "82% off" or "$0.99 first year". */
export function discountSummary(d: Discount, period: BillingPeriodValue | null): string {
  const { figure, caption } = discountParts(d, period);
  return `${figure} ${caption}`;
}

function trim(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso));
}

/** Days from `today` to `iso` (both yyyy-mm-dd). Negative when in the past. */
export function daysUntil(iso: string, today: string): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** "Ends today", "Ends in 3 days", "Ends Dec 18", "Expired Nov 2" or "No end date". */
export function expiryLabel(iso: string | null, daysLeft: number | null): string {
  if (!iso || daysLeft === null) return "No end date";
  const date = shortFmt.format(new Date(`${iso}T00:00:00Z`));
  if (daysLeft < 0) return `Expired ${date}`;
  if (daysLeft === 0) return "Ends today";
  if (daysLeft === 1) return "Ends tomorrow";
  if (daysLeft <= 7) return `Ends in ${daysLeft} days`;
  return `Ends ${date}`;
}

export function compactNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}
