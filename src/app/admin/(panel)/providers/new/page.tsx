import { Suspense } from "react";
import type { Metadata } from "next";
import { ProviderForm } from "@/src/components/admin/ProviderForm";
import { PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { getFormOptions } from "@/src/lib/admin/data";

export const metadata: Metadata = { title: "Add provider" };

export default function NewProviderPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <NewProviderPageContent />
    </Suspense>
  );
}

async function NewProviderPageContent() {
  const { categories } = await getFormOptions();
  return (
    <>
      <PageHeader title="Add provider" description="A registrar, host or VPN service you list coupons for." />
      <ProviderForm id={null} initial={{ isActive: "on", hue: "220", popularity: "50", categoryIds: [] }} categories={categories} />
    </>
  );
}
