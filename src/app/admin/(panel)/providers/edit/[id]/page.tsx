import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/src/components/admin/buttons";
import { ProviderForm } from "@/src/components/admin/ProviderForm";
import { PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { deleteProvider } from "@/src/lib/admin/actions/catalog";
import { getFormOptions, getProviderForm } from "@/src/lib/admin/data";
import { plural } from "@/src/lib/format";

export const metadata: Metadata = { title: "Edit provider" };

export default function EditProviderPage(props: PageProps<"/admin/providers/edit/[id]">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <EditProviderPageContent {...props} />
    </Suspense>
  );
}

async function EditProviderPageContent({ params }: PageProps<"/admin/providers/edit/[id]">) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const [provider, { categories }] = await Promise.all([getProviderForm(id), getFormOptions()]);
  if (!provider) notFound();
  const { meta, values } = provider;
  return (
    <>
      <PageHeader
        title={`Edit ${meta.name}`}
        description={`${plural(meta.couponCount, "coupon")}. Changes to the name or slug update its public page address.`}
        actions={
          <DeleteButton
            action={deleteProvider.bind(null, meta.id)}
            confirmText={`Delete ${meta.name}${meta.couponCount ? ` and its ${plural(meta.couponCount, "coupon")}` : ""}? This can’t be undone.`}
          >
            Delete provider
          </DeleteButton>
        }
      />
      <ProviderForm id={meta.id} initial={values} categories={categories} />
    </>
  );
}
