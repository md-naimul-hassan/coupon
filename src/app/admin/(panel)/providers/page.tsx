import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/src/components/admin/buttons";
import { btn } from "@/src/components/admin/styles";
import { Notice, PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { ProviderMark } from "@/src/components/ProviderMark";
import { deleteProvider } from "@/src/lib/admin/actions/catalog";
import { listProviders } from "@/src/lib/admin/data";
import { plural } from "@/src/lib/format";

export const metadata: Metadata = { title: "Providers" };

export default function ProvidersPage(props: PageProps<"/admin/providers">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <ProvidersPageContent {...props} />
    </Suspense>
  );
}

async function ProvidersPageContent({ searchParams }: PageProps<"/admin/providers">) {
  const raw = await searchParams;
  const q = (typeof raw.q === "string" ? raw.q : "").trim().slice(0, 80);
  const providers = await listProviders(q);

  return (
    <>
      <PageHeader
        title="Providers"
        description="Registrars, hosts and VPN services. Deleting a provider deletes its coupons."
        actions={
          <Link href="/admin/providers/new" className={btn.primary}>
            Add provider
          </Link>
        }
      />
      <Notice code={raw.notice} subject="provider" />

      <form method="get" className="mt-6 flex max-w-md gap-2">
        <label htmlFor="pq" className="sr-only">
          Search providers
        </label>
        <input id="pq" name="q" type="search" defaultValue={q} placeholder="Search by name or website" className="h-10 flex-1 rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none" />
        <button type="submit" className={btn.secondary}>
          Search
        </button>
      </form>

      {providers.length ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b border-line bg-paper text-[13px] text-ink-soft">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">Provider</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Categories</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Coupons</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Popularity</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Status</th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {providers.map((p) => (
                <tr key={p.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProviderMark name={p.name} hue={p.hue} logoUrl={p.logoUrl} size="sm" />
                      <div className="min-w-0">
                        <Link href={`/admin/providers/edit/${p.id}`} className="font-semibold text-ink hover:text-primary hover:underline">
                          {p.name}
                        </Link>
                        <p className="truncate text-[13px] text-ink-soft">{p.websiteUrl.replace(/^https?:\/\//, "")}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink">{p.categories.join(", ") || <span className="text-ink-soft">None</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/admin/coupons?provider=${p.id}`} className="font-semibold text-primary hover:underline">
                      {p.liveCount} live
                    </Link>
                    <span className="text-ink-soft"> of {p.couponCount}</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink">{p.popularity}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${p.isActive ? "border-verified/30 bg-verified/12 text-verified" : "border-line bg-paper text-ink-soft"}`}>
                      {p.isActive ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-start justify-end gap-3 text-[13px] font-semibold">
                      <Link href={`/admin/providers/edit/${p.id}`} className="text-primary hover:underline">
                        Edit
                      </Link>
                      {p.isActive && (
                        <Link href={`/providers/${p.slug}`} target="_blank" className="text-ink hover:underline">
                          View
                        </Link>
                      )}
                      <DeleteButton
                        action={deleteProvider.bind(null, p.id)}
                        confirmText={`Delete ${p.name}${p.couponCount ? ` and its ${plural(p.couponCount, "coupon")}` : ""}? This can’t be undone.`}
                        className="text-danger hover:underline"
                      >
                        Delete
                      </DeleteButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-line bg-surface p-8 text-center">
          <p className="font-semibold text-ink">{q ? `No providers match “${q}”.` : "No providers yet."}</p>
          <Link href="/admin/providers/new" className="mt-1 inline-block text-sm font-semibold text-primary hover:underline">
            Add a provider
          </Link>
        </div>
      )}
    </>
  );
}
