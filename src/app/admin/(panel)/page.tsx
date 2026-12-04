import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmSubmit } from "@/src/components/admin/buttons";
import { btn } from "@/src/components/admin/styles";
import { PageHeader, PanelSkeleton, StatCard, StatusPill } from "@/src/components/admin/ui";
import { expirePastDue } from "@/src/lib/admin/actions/coupons";
import { getDashboard } from "@/src/lib/admin/data";
import { compactNumber, discountSummary, expiryLabel, formatDate } from "@/src/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <DashboardPageContent />
    </Suspense>
  );
}

async function DashboardPageContent() {
  const d = await getDashboard();
  const verifiedShare = d.live ? Math.round((d.verified / d.live) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What visitors can use today, and what needs attention."
        actions={
          <Link href="/admin/coupons/new" className={btn.primary}>
            Add coupon
          </Link>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Live coupons" value={d.live} detail={`of ${d.total} in total`} />
        <StatCard label="Verified" value={`${verifiedShare}%`} detail={`${d.verified} of the live coupons`} />
        <StatCard label="Expired" value={d.expired} detail={`${d.inactive} inactive`} />
        <StatCard label="Deal clicks" value={compactNumber(d.clicks)} detail={`${d.providers} providers, ${d.categories} categories`} />
      </div>

      {d.pastDue > 0 && (
        <form className="mt-4 flex flex-col gap-3 rounded-xl border border-danger/40 bg-danger/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">
            <span className="font-semibold text-danger">{d.pastDue} active coupons are past their end date.</span> Visitors already see them
            as expired.{" "}
            <Link href="/admin/coupons?status=pastdue" className="font-semibold text-primary hover:underline">
              Review them
            </Link>
          </p>
          <ConfirmSubmit formAction={expirePastDue} confirmText={`Mark ${d.pastDue} coupons as expired?`} className={btn.secondary}>
            Mark all as expired
          </ConfirmSubmit>
        </form>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Panel title="Ending in the next 7 days" link={{ href: "/admin/coupons?status=live&sort=expiry", label: "All by end date" }}>
          {d.endingSoon.length ? (
            <Rows
              rows={d.endingSoon.map((c) => ({
                id: c.id,
                title: c.title,
                sub: `${c.provider.name}, ${discountSummary(c.discount, c.billingPeriod)}`,
                right: <span className={c.daysLeft !== null && c.daysLeft <= 2 ? "font-semibold text-danger" : "text-ink-soft"}>{expiryLabel(c.expiresAt, c.daysLeft)}</span>,
              }))}
            />
          ) : (
            <Empty>Nothing ends this week.</Empty>
          )}
        </Panel>

        <Panel title="Most clicked" link={{ href: "/admin/coupons?sort=clicks", label: "All by clicks" }}>
          <Rows
            rows={d.top.map((c) => ({
              id: c.id,
              title: c.title,
              sub: c.provider.name,
              right: <span className="tabular-nums text-ink-soft">{c.clicks.toLocaleString("en-US")} clicks</span>,
            }))}
          />
        </Panel>

        <Panel title="Recently edited">
          <Rows
            rows={d.recent.map((c) => ({
              id: c.id,
              title: c.title,
              sub: `${c.provider.name}, edited ${formatDate(c.updatedAt)}`,
              right: <StatusPill status={c.status} coupon={c} />,
            }))}
          />
        </Panel>

        <Panel title="Live coupons by category" link={{ href: "/admin/categories", label: "Manage categories" }}>
          <ul className="divide-y divide-line">
            {d.perCategory.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-24 shrink-0 font-semibold text-ink">{c.name}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper" aria-hidden="true">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${d.live ? (c.live / d.live) * 100 : 0}%` }} />
                </span>
                <Link href={`/admin/coupons?category=${c.id}&status=live`} className="w-12 text-right text-sm font-semibold text-primary tabular-nums hover:underline">
                  {c.live}
                </Link>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-4 py-3 text-sm text-ink-soft">
            {d.featured} featured and {d.trending} trending coupons are live.{" "}
            <Link href="/admin/coupons?flag=featured" className="font-semibold text-primary hover:underline">
              Manage featured
            </Link>
          </p>
        </Panel>
      </div>
    </>
  );
}

function Panel({ title, link, children }: { title: string; link?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="font-bold text-ink">{title}</h2>
        {link && (
          <Link href={link.href} className="text-sm font-semibold text-primary hover:underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: Array<{ id: string; title: string; sub: string; right: React.ReactNode }> }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={`/admin/coupons/edit/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-ink">{r.title}</span>
              <span className="block truncate text-[13px] text-ink-soft">{r.sub}</span>
            </span>
            <span className="shrink-0 text-sm">{r.right}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-6 text-sm text-ink-soft">{children}</p>;
}
