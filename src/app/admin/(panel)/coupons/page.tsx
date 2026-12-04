import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BulkSubmit, ConfirmSubmit } from "@/src/components/admin/buttons";
import { btn } from "@/src/components/admin/styles";
import { Notice, PageHeader, PanelSkeleton, StatusPill } from "@/src/components/admin/ui";
import { bulkCoupons, deleteCoupon, setCouponStatus, toggleCouponFlag } from "@/src/lib/admin/actions/coupons";
import { getFormOptions, listCoupons, parseAdminCouponFilters, type AdminCouponFilters } from "@/src/lib/admin/data";
import { discountSummary, expiryLabel, plural } from "@/src/lib/format";

export const metadata: Metadata = { title: "Coupons" };

const STATUS_OPTIONS = [
  { value: "all", label: "Any status" },
  { value: "live", label: "Live on the site" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "expired", label: "Expired (incl. past end date)" },
  { value: "pastdue", label: "Active but past end date" },
];
const FLAG_OPTIONS = [
  { value: "", label: "Any" },
  { value: "verified", label: "Verified" },
  { value: "unverified", label: "Not verified" },
  { value: "featured", label: "Featured" },
  { value: "trending", label: "Trending" },
];
const SORT_OPTIONS = [
  { value: "updated", label: "Recently edited" },
  { value: "created", label: "Newest" },
  { value: "expiry", label: "End date" },
  { value: "clicks", label: "Most clicked" },
];

function hrefFor(f: AdminCouponFilters, patch: Partial<AdminCouponFilters>) {
  const next = { ...f, ...patch };
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.status !== "all") p.set("status", next.status);
  if (next.category) p.set("category", next.category);
  if (next.provider) p.set("provider", next.provider);
  if (next.flag) p.set("flag", next.flag);
  if (next.sort !== "updated") p.set("sort", next.sort);
  if (next.page > 1) p.set("page", String(next.page));
  const qs = p.toString();
  return qs ? `/admin/coupons?${qs}` : "/admin/coupons";
}

export default function CouponsPage(props: PageProps<"/admin/coupons">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <CouponsPageContent {...props} />
    </Suspense>
  );
}

async function CouponsPageContent({ searchParams }: PageProps<"/admin/coupons">) {
  const raw = await searchParams;
  const filters = parseAdminCouponFilters(raw);
  const [{ rows, total, page, totalPages }, options] = await Promise.all([listCoupons(filters), getFormOptions()]);
  const filtered = filters.q || filters.status !== "all" || filters.category || filters.provider || filters.flag;

  return (
    <>
      <PageHeader
        title="Coupons"
        description="Search, filter and update coupons. Changes go live immediately."
        actions={
          <Link href="/admin/coupons/new" className={btn.primary}>
            Add coupon
          </Link>
        }
      />
      <Notice code={raw.notice} subject="coupon" />

      <form method="get" action="/admin/coupons" className="mt-6 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[2fr_repeat(5,1fr)_auto]">
        <FilterInput label="Search" name="q" defaultValue={filters.q} placeholder="Title, code or provider" />
        <FilterSelect label="Status" name="status" value={filters.status} options={STATUS_OPTIONS} />
        <FilterSelect
          label="Category"
          name="category"
          value={filters.category}
          options={[{ value: "", label: "All" }, ...options.categories.map((c) => ({ value: c.id, label: c.name }))]}
        />
        <FilterSelect
          label="Provider"
          name="provider"
          value={filters.provider}
          options={[{ value: "", label: "All" }, ...options.providers.map((p) => ({ value: p.id, label: p.name }))]}
        />
        <FilterSelect label="Flag" name="flag" value={filters.flag} options={FLAG_OPTIONS} />
        <FilterSelect label="Sort" name="sort" value={filters.sort} options={SORT_OPTIONS} />
        <div className="flex items-end gap-2">
          <button type="submit" className={btn.secondary}>
            Apply
          </button>
          {filtered && (
            <Link href="/admin/coupons" className="inline-flex h-10 items-center px-2 text-sm font-semibold text-primary hover:underline">
              Reset
            </Link>
          )}
        </div>
      </form>

      <form action={bulkCoupons} className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft" aria-live="polite">
            {plural(total, "coupon")}
            {totalPages > 1 && `, page ${page} of ${totalPages}`}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="bulk" className="text-sm text-ink-soft">
              With selected
            </label>
            <select id="bulk" name="bulk" defaultValue="" className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink">
              <option value="" disabled>
                Choose an action
              </option>
              <option value="activate">Activate</option>
              <option value="deactivate">Deactivate</option>
              <option value="expire">Mark as expired</option>
              <option value="verify">Mark as verified</option>
              <option value="unverify">Remove verified</option>
              <option value="feature">Feature</option>
              <option value="unfeature">Stop featuring</option>
              <option value="delete">Delete</option>
            </select>
            <BulkSubmit />
          </div>
        </div>

        {rows.length ? (
          <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="border-b border-line bg-paper text-[13px] text-ink-soft">
                <tr>
                  <th scope="col" className="w-10 px-3 py-2.5">
                    <span className="sr-only">Select</span>
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Coupon</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Discount</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Ends</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Flags</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((c) => (
                  <tr key={c.id} className="align-top hover:bg-paper/60">
                    <td className="px-3 py-3">
                      <input type="checkbox" name="ids" value={c.id} aria-label={`Select ${c.title}`} className="size-4 accent-[var(--primary)]" />
                    </td>
                    <td className="max-w-md px-3 py-3">
                      <Link href={`/admin/coupons/edit/${c.id}`} className="font-semibold text-ink hover:text-primary hover:underline">
                        {c.title}
                      </Link>
                      <p className="mt-0.5 text-[13px] text-ink-soft">
                        {c.provider.name}, {c.category.name}
                        {c.code && (
                          <>
                            , code <span className="font-mono font-semibold text-ink">{c.code}</span>
                          </>
                        )}
                      </p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-ink">{discountSummary(c.discount, c.billingPeriod)}</td>
                    <td className={`px-3 py-3 whitespace-nowrap ${c.state === "expired" ? "text-ink-soft" : "text-ink"}`}>
                      {expiryLabel(c.expiresAt, c.daysLeft)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={c.status} coupon={c} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        <FlagToggle on={c.isVerified} label="Verified" action={toggleCouponFlag.bind(null, c.id, "isVerified")} title={c.title} />
                        <FlagToggle on={c.isFeatured} label="Featured" action={toggleCouponFlag.bind(null, c.id, "isFeatured")} title={c.title} />
                        <FlagToggle on={c.isTrending} label="Trending" action={toggleCouponFlag.bind(null, c.id, "isTrending")} title={c.title} />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-[13px] font-semibold">
                        <Link href={`/admin/coupons/edit/${c.id}`} className="text-primary hover:underline">
                          Edit
                        </Link>
                        {c.status !== "ACTIVE" && (
                          <button type="submit" formAction={setCouponStatus.bind(null, c.id, "ACTIVE")} formNoValidate className="text-ink hover:underline">
                            Activate
                          </button>
                        )}
                        {c.status === "ACTIVE" && (
                          <button type="submit" formAction={setCouponStatus.bind(null, c.id, "INACTIVE")} formNoValidate className="text-ink hover:underline">
                            Deactivate
                          </button>
                        )}
                        {c.status !== "EXPIRED" && (
                          <button type="submit" formAction={setCouponStatus.bind(null, c.id, "EXPIRED")} formNoValidate className="text-ink hover:underline">
                            Expire
                          </button>
                        )}
                        <ConfirmSubmit
                          formAction={deleteCoupon.bind(null, c.id)}
                          confirmText={`Delete “${c.title}”? This can’t be undone.`}
                          className="text-danger hover:underline"
                          label={`Delete ${c.title}`}
                        >
                          Delete
                        </ConfirmSubmit>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-line bg-surface p-8 text-center">
            <p className="font-semibold text-ink">{filtered ? "No coupons match these filters." : "No coupons yet."}</p>
            <p className="mt-1 text-sm text-ink-soft">
              {filtered ? (
                <Link href="/admin/coupons" className="font-semibold text-primary hover:underline">
                  Clear the filters
                </Link>
              ) : (
                <Link href="/admin/coupons/new" className="font-semibold text-primary hover:underline">
                  Add the first coupon
                </Link>
              )}
            </p>
          </div>
        )}
      </form>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm font-semibold">
          {page > 1 ? (
            <Link href={hrefFor(filters, { page: page - 1 })} className="text-primary hover:underline">
              Previous page
            </Link>
          ) : (
            <span />
          )}
          {page < totalPages && (
            <Link href={hrefFor(filters, { page: page + 1 })} className="text-primary hover:underline">
              Next page
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

function FlagToggle({ on, label, action, title }: { on: boolean; label: string; action: () => Promise<void>; title: string }) {
  return (
    <button
      type="submit"
      formAction={action}
      formNoValidate
      aria-pressed={on}
      aria-label={`${label}: ${on ? "on" : "off"} for ${title}`}
      className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line text-ink-soft hover:border-ink hover:text-ink"}`}
    >
      {label}
    </button>
  );
}

function FilterInput({ label, name, defaultValue, placeholder }: { label: string; name: string; defaultValue: string; placeholder?: string }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="block text-[13px] font-semibold text-ink-soft">
        {label}
      </label>
      <input
        id={`f-${name}`}
        name={name}
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
      />
    </div>
  );
}

function FilterSelect({ label, name, value, options }: { label: string; name: string; value: string; options: Array<{ value: string; label: string }> }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="block text-[13px] font-semibold text-ink-soft">
        {label}
      </label>
      <select
        id={`f-${name}`}
        name={name}
        defaultValue={value}
        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink focus:border-primary focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
