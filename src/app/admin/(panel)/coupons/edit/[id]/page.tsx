import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteCouponButton } from "@/src/components/admin/DeleteCouponButton";
import { CouponForm } from "@/src/components/admin/CouponForm";
import { PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { getCouponForm, getFormOptions } from "@/src/lib/admin/data";
import { formatDate } from "@/src/lib/format";

export const metadata: Metadata = { title: "Edit coupon" };

export default function EditCouponPage(props: PageProps<"/admin/coupons/edit/[id]">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <EditCouponPageContent {...props} />
    </Suspense>
  );
}

async function EditCouponPageContent({ params }: PageProps<"/admin/coupons/edit/[id]">) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const [coupon, options] = await Promise.all([getCouponForm(id), getFormOptions()]);
  if (!coupon) notFound();
  const { meta, values } = coupon;

  return (
    <>
      <PageHeader
        title="Edit coupon"
        description={`Added ${formatDate(meta.createdAt)}, last edited ${formatDate(meta.updatedAt)}, ${meta.clicks.toLocaleString("en-US")} deal clicks.`}
        actions={
          <>
            {values.status !== "INACTIVE" && (
              <Link href={`/coupon/${meta.slug}`} target="_blank" className="inline-flex h-10 items-center px-2 text-sm font-semibold text-primary hover:underline">
                View on site
              </Link>
            )}
            <DeleteCouponButton id={meta.id} title={values.title} />
          </>
        }
      />
      <CouponForm id={meta.id} initial={values} options={options} />
    </>
  );
}
