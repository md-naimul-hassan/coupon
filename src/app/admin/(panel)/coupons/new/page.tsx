import { Suspense } from "react";
import type { Metadata } from "next";
import { CouponForm } from "@/src/components/admin/CouponForm";
import { PageHeader, PanelSkeleton } from "@/src/components/admin/ui";
import { getFormOptions } from "@/src/lib/admin/data";

export const metadata: Metadata = { title: "Add coupon" };

export default function NewCouponPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <NewCouponPageContent />
    </Suspense>
  );
}

async function NewCouponPageContent() {
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="Add coupon" description="Domain, hosting or VPN: pick the provider and category, then describe the discount." />
      <CouponForm id={null} initial={{ status: "ACTIVE", discountType: "PERCENTAGE" }} options={options} />
    </>
  );
}
