"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteCoupon } from "@/src/lib/admin/actions/coupons";
import { btn } from "./styles";

export function DeleteCouponButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={btn.danger}
      onClick={() => {
        if (!window.confirm(`Delete “${title}”? This can’t be undone.`)) return;
        start(async () => {
          await deleteCoupon(id);
          router.push("/admin/coupons?notice=deleted");
        });
      }}
    >
      {pending ? "Deleting…" : "Delete coupon"}
    </button>
  );
}
