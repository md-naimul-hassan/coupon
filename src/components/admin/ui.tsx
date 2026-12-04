import type { CouponStatusValue, CouponView } from "@/src/lib/catalog/types";

/** Server-safe admin pieces: page header, notice banner, status pill. */

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="type-display text-3xl font-extrabold text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

type NoticeSubject = "coupon" | "provider" | "category";

const NOTICES: Record<NoticeSubject, Record<string, string>> = {
  coupon: {
    created: "Coupon added. It’s on the site now if its status is Active.",
    updated: "Coupon saved. Public pages now show the changes.",
    deleted: "Coupon deleted. It’s no longer on the site.",
  },
  provider: {
    created: "Provider added. Its page is live if it’s marked Active.",
    updated: "Provider saved. Public pages now show the changes.",
  },
  category: {
    created: "Category added. Its page is live at the slug you chose.",
    updated: "Category saved. Public pages now show the changes.",
  },
};

export function Notice({ code, subject }: { code?: string | string[]; subject: NoticeSubject }) {
  const key = Array.isArray(code) ? code[0] : code;
  const text = key ? NOTICES[subject][key] : undefined;
  if (!text) return null;
  return (
    <p role="status" className="mt-5 rounded-lg border border-verified/40 bg-verified/10 px-4 py-3 text-sm font-medium text-verified">
      {text}
    </p>
  );
}

/**
 * What visitors see, which can differ from the stored status: an ACTIVE coupon past its end date
 * is shown as expired, and is flagged so an editor can tidy it up.
 */
export function StatusPill({ status, coupon }: { status: CouponStatusValue; coupon: CouponView }) {
  const pastDue = status === "ACTIVE" && coupon.state === "expired";
  const styles: Record<string, string> = {
    live: "bg-verified/12 text-verified border-verified/30",
    inactive: "bg-paper text-ink-soft border-line",
    expired: "bg-line/60 text-ink-soft border-line",
    pastdue: "bg-danger/10 text-danger border-danger/30",
  };
  const kind = pastDue ? "pastdue" : status === "ACTIVE" ? "live" : status === "INACTIVE" ? "inactive" : "expired";
  const label = { live: "Active", inactive: "Inactive", expired: "Expired", pastdue: "Past end date" }[kind];
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${styles[kind]}`}>
      {label}
    </span>
  );
}

export function StatCard({ label, value, detail, tone }: { label: string; value: string | number; detail?: string; tone?: "warn" }) {
  return (
    <div className={`rounded-xl border bg-surface p-4 ${tone === "warn" ? "border-danger/40" : "border-line"}`}>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className={`type-display mt-1 text-3xl font-extrabold tabular-nums ${tone === "warn" ? "text-danger" : "text-ink"}`}>{value}</p>
      {detail && <p className="mt-0.5 text-[13px] text-ink-soft">{detail}</p>}
    </div>
  );
}

/** Placeholder while an admin page streams in. */
export function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-64" />
      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24 rounded-xl" />
        ))}
      </div>
      <div className="skeleton mt-6 h-80 rounded-xl" />
    </div>
  );
}
