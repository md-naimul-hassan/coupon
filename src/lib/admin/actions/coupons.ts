"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import type { CouponStatus, Prisma } from "@/src/generated/prisma/client";
import { requireUser } from "@/src/lib/auth/dal";
import { couponDerivedFields } from "@/src/lib/catalog/derive";
import { prisma } from "@/src/lib/db";
import { dbErrorState } from "../errors";
import { COUPON_FIELDS, COUPON_STATUSES, couponCrossFieldErrors, couponSchema, errorState, formToObject, idSchema, type CouponInput, type FormState } from "../validation";

/** Public pages read through "catalog"-tagged caches; expire them after every write. */
function afterWrite() {
  updateTag("catalog");
}

function couponData(input: CouponInput, previous?: { isVerified: boolean; verifiedAt: Date | null }) {
  // verifiedAt records when someone last confirmed the code works.
  const verifiedAt = input.isVerified ? (previous?.isVerified ? previous.verifiedAt : new Date()) : null;
  return {
    title: input.title,
    slug: input.slug,
    description: input.description,
    couponCode: input.couponCode,
    discountType: input.discountType,
    discountValue: input.discountType === "FREEBIE" ? null : input.discountValue,
    billingPeriod: input.billingPeriod,
    freebie: input.discountType === "FREEBIE" ? input.freebie : null,
    terms: input.terms,
    categoryId: input.categoryId,
    providerId: input.providerId,
    affiliateUrl: input.affiliateUrl,
    expirationDate: input.expirationDate,
    status: input.status,
    isVerified: input.isVerified,
    verifiedAt,
    isFeatured: input.isFeatured,
    isTrending: input.isTrending,
    ...couponDerivedFields(input),
  } satisfies Prisma.CouponUncheckedCreateInput;
}

const UNIQUE = {
  slug: "Another coupon already uses this URL slug.",
  couponCode: "This provider already has a coupon with this code.",
};

/** Create (id null) or update a coupon. Bound with the id in the form component. */
export async function saveCoupon(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = formToObject(formData, { fields: COUPON_FIELDS });
  const parsed = couponSchema.safeParse(values);
  if (!parsed.success) {
    const state = errorState(parsed.error, values);
    for (const [field, message] of Object.entries(couponCrossFieldErrors(values))) {
      state.fieldErrors![field] ??= [message];
    }
    return state;
  }

  try {
    if (id) {
      const existing = await prisma.coupon.findUnique({ where: { id: idSchema.parse(id) }, select: { isVerified: true, verifiedAt: true } });
      if (!existing) return { ok: false, message: "This coupon was deleted. Go back to the list.", values };
      await prisma.coupon.update({ where: { id }, data: couponData(parsed.data, existing) });
    } else {
      await prisma.coupon.create({ data: couponData(parsed.data) });
    }
  } catch (error) {
    return dbErrorState(error, values, UNIQUE);
  }
  afterWrite();
  redirect(`/admin/coupons?notice=${id ? "updated" : "created"}`);
}

export async function deleteCoupon(id: string) {
  await requireUser();
  await prisma.coupon.deleteMany({ where: { id: idSchema.parse(id) } });
  afterWrite();
  refresh();
}

export async function setCouponStatus(id: string, status: CouponStatus) {
  await requireUser();
  if (!COUPON_STATUSES.includes(status)) throw new Error("Unknown status.");
  await prisma.coupon.update({ where: { id: idSchema.parse(id) }, data: { status } });
  afterWrite();
  refresh();
}

type Flag = "isVerified" | "isFeatured" | "isTrending";
const FLAGS: Flag[] = ["isVerified", "isFeatured", "isTrending"];

export async function toggleCouponFlag(id: string, flag: Flag) {
  await requireUser();
  if (!FLAGS.includes(flag)) throw new Error("Unknown flag.");
  const coupon = await prisma.coupon.findUnique({ where: { id: idSchema.parse(id) }, select: { [flag]: true } });
  if (!coupon) return;
  const next = !coupon[flag];
  await prisma.coupon.update({
    where: { id },
    data: { [flag]: next, ...(flag === "isVerified" ? { verifiedAt: next ? new Date() : null } : {}) },
  });
  afterWrite();
  refresh();
}

const BULK = ["activate", "deactivate", "expire", "verify", "unverify", "feature", "unfeature", "delete"] as const;

/** Applies one action to every checked row in the coupons table. */
export async function bulkCoupons(formData: FormData) {
  await requireUser();
  const action = String(formData.get("bulk") ?? "");
  const ids = formData.getAll("ids").map(String).filter((v) => idSchema.safeParse(v).success).slice(0, 200);
  if (!ids.length || !BULK.includes(action as (typeof BULK)[number])) return;
  const where = { id: { in: ids } };
  switch (action as (typeof BULK)[number]) {
    case "activate":
      await prisma.coupon.updateMany({ where, data: { status: "ACTIVE" } });
      break;
    case "deactivate":
      await prisma.coupon.updateMany({ where, data: { status: "INACTIVE" } });
      break;
    case "expire":
      await prisma.coupon.updateMany({ where, data: { status: "EXPIRED" } });
      break;
    case "verify":
      await prisma.coupon.updateMany({ where: { ...where, isVerified: false }, data: { isVerified: true, verifiedAt: new Date() } });
      break;
    case "unverify":
      await prisma.coupon.updateMany({ where, data: { isVerified: false, verifiedAt: null } });
      break;
    case "feature":
      await prisma.coupon.updateMany({ where, data: { isFeatured: true } });
      break;
    case "unfeature":
      await prisma.coupon.updateMany({ where, data: { isFeatured: false } });
      break;
    case "delete":
      await prisma.coupon.deleteMany({ where });
      break;
  }
  afterWrite();
  refresh();
}

/** Marks every active coupon whose end date has passed as EXPIRED, so the table matches what visitors see. */
export async function expirePastDue() {
  await requireUser();
  await prisma.coupon.updateMany({
    where: { status: "ACTIVE", expirationDate: { lt: new Date(new Date().toISOString().slice(0, 10)) } },
    data: { status: "EXPIRED" },
  });
  afterWrite();
  refresh();
}
