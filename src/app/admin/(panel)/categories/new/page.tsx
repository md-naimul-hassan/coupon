import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoryForm } from "@/src/components/admin/CategoryForm";
import { PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { requireUser } from "@/src/lib/auth/dal";

export const metadata: Metadata = { title: "Add category" };

export default function NewCategoryPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <NewCategoryPageContent />
    </Suspense>
  );
}

async function NewCategoryPageContent() {
  await requireUser();
  return (
    <>
      <PageHeader title="Add category" />
      <CategoryForm id={null} initial={{ sortOrder: "10" }} />
    </>
  );
}
