import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/src/components/admin/buttons";
import { CategoryForm } from "@/src/components/admin/CategoryForm";
import { PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { deleteCategory } from "@/src/lib/admin/actions/catalog";
import { getCategoryForm } from "@/src/lib/admin/data";

export const metadata: Metadata = { title: "Edit category" };

export default function EditCategoryPage(props: PageProps<"/admin/categories/edit/[id]">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <EditCategoryPageContent {...props} />
    </Suspense>
  );
}

async function EditCategoryPageContent({ params }: PageProps<"/admin/categories/edit/[id]">) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const category = await getCategoryForm(id);
  if (!category) notFound();
  const { meta, values } = category;
  return (
    <>
      <PageHeader
        title={`Edit ${meta.name}`}
        description={`${meta.couponCount} coupons use this category.`}
        actions={
          <DeleteButton action={deleteCategory.bind(null, meta.id)} confirmText={`Delete the ${meta.name} category?`}>
            Delete category
          </DeleteButton>
        }
      />
      <CategoryForm id={meta.id} initial={values} />
    </>
  );
}
