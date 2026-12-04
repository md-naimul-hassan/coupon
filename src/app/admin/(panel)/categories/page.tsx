import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGlyph } from "@/src/components/CategoryGlyph";
import { DeleteButton } from "@/src/components/admin/buttons";
import { btn } from "@/src/components/admin/styles";
import { Notice, PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { deleteCategory } from "@/src/lib/admin/actions/catalog";
import { listCategories } from "@/src/lib/admin/data";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage(props: PageProps<"/admin/categories">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <CategoriesPageContent {...props} />
    </Suspense>
  );
}

async function CategoriesPageContent({ searchParams }: PageProps<"/admin/categories">) {
  const raw = await searchParams;
  const categories = await listCategories();
  return (
    <>
      <PageHeader
        title="Categories"
        description="Each category has a public page at /coupons/<slug>. A category with coupons can’t be deleted."
        actions={
          <Link href="/admin/categories/new" className={btn.primary}>
            Add category
          </Link>
        }
      />
      <Notice code={raw.notice} subject="category" />
      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
            <CategoryGlyph slug={c.slug} className="size-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <Link href={`/admin/categories/edit/${c.id}`} className="font-semibold text-ink hover:text-primary hover:underline">
                {c.name}
              </Link>
              <p className="text-[13px] text-ink-soft">
                /coupons/{c.slug}, menu order {c.sortOrder}
              </p>
            </div>
            <p className="text-sm text-ink sm:w-56">
              <Link href={`/admin/coupons?category=${c.id}`} className="font-semibold text-primary hover:underline">
                {c.couponCount} coupons
              </Link>
              <span className="text-ink-soft">, {c.providerCount} providers</span>
            </p>
            <div className="flex items-start gap-3 text-[13px] font-semibold">
              <Link href={`/admin/categories/edit/${c.id}`} className="text-primary hover:underline">
                Edit
              </Link>
              <Link href={`/coupons/${c.slug}`} target="_blank" className="text-ink hover:underline">
                View
              </Link>
              <DeleteButton action={deleteCategory.bind(null, c.id)} confirmText={`Delete the ${c.name} category?`} className="text-danger hover:underline">
                Delete
              </DeleteButton>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
