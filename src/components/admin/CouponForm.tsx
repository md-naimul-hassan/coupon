"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveCoupon } from "@/src/lib/admin/actions/coupons";
import type { FormState } from "@/src/lib/admin/validation";
import { discountSummary } from "@/src/lib/format";
import type { BillingPeriodValue, Discount, DiscountTypeValue } from "@/src/lib/catalog/types";
import { SubmitButton } from "./buttons";
import { CheckboxField, Fieldset, FormMessage, SelectField, TextArea, TextField } from "./fields";
import { btn } from "./styles";
import { useFormVersion } from "./useFormVersion";

type Options = {
  categories: Array<{ id: string; name: string }>;
  providers: Array<{ id: string; name: string; isActive: boolean; categoryIds: string[] }>;
};

const DISCOUNT_OPTIONS: Array<{ value: DiscountTypeValue; label: string }> = [
  { value: "PERCENTAGE", label: "Percent off" },
  { value: "FIXED_AMOUNT", label: "Amount off ($)" },
  { value: "SPECIAL_PRICE", label: "Special price ($)" },
  { value: "FREE_MONTHS", label: "Free months" },
  { value: "FREEBIE", label: "Something free" },
];

const VALUE_LABEL: Record<DiscountTypeValue, string> = {
  PERCENTAGE: "Percent off",
  FIXED_AMOUNT: "Amount off, in dollars",
  SPECIAL_PRICE: "Price you pay, in dollars",
  FREE_MONTHS: "Number of free months",
  FREEBIE: "",
};

export function CouponForm({ id, initial, options }: { id: string | null; initial: Record<string, string>; options: Options }) {
  const [state, action] = useActionState<FormState, FormData>(saveCoupon.bind(null, id), { ok: false });
  const version = useFormVersion(state);
  const v = (key: string) => String(state.values?.[key] ?? initial[key] ?? "");
  const checked = (key: string) => (state.values ? state.values[key] === "on" : initial[key] === "on");

  const [type, setType] = useState<DiscountTypeValue>((v("discountType") as DiscountTypeValue) || "PERCENTAGE");
  const [value, setValue] = useState(v("discountValue"));
  const [period, setPeriod] = useState(v("billingPeriod"));
  const [freebie, setFreebie] = useState(v("freebie"));
  const [providerId, setProviderId] = useState(v("providerId"));

  const provider = options.providers.find((p) => p.id === providerId);
  const preview = previewText(type, value, period, freebie);
  const errors = state.fieldErrors;

  return (
    <form key={version} action={action} className="mt-6 flex max-w-4xl flex-col gap-6" noValidate>
      <FormMessage message={state.message} ok={state.ok} />

      <Fieldset legend="Coupon">
        <TextField name="title" label="Title" required defaultValue={v("title")} errors={errors} className="sm:col-span-2" hint="What the visitor gets, e.g. “75% off shared hosting on 48-month plans”." />
        <SelectField
          name="providerId"
          label="Provider"
          required
          placeholder="Choose a provider"
          defaultValue={v("providerId")}
          onChange={(e) => setProviderId(e.target.value)}
          options={options.providers.map((p) => ({ value: p.id, label: p.isActive ? p.name : `${p.name} (inactive)` }))}
          errors={errors}
        />
        <SelectField
          name="categoryId"
          label="Category"
          required
          placeholder="Choose a category"
          defaultValue={v("categoryId")}
          options={options.categories.map((c) => ({
            value: c.id,
            label: provider && !provider.categoryIds.includes(c.id) ? `${c.name} (not listed for this provider)` : c.name,
          }))}
          errors={errors}
        />
        <TextArea name="description" label="Description" defaultValue={v("description")} errors={errors} className="sm:col-span-2" maxLength={1000} hint="One or two sentences on what's included and who it's for." />
        <TextField name="couponCode" label="Coupon code" defaultValue={v("couponCode")} errors={errors} hint="Leave empty for deals that apply through the link." autoComplete="off" spellCheck={false} className="[&_input]:font-mono" />
        <TextField name="affiliateUrl" label="Deal link" type="url" defaultValue={v("affiliateUrl")} errors={errors} hint="Optional. Falls back to the provider's link." placeholder="https://" />
        <TextField name="slug" label="URL slug" defaultValue={v("slug")} errors={errors} className="sm:col-span-2" hint="Optional. Made from the provider and title when left empty." spellCheck={false} />
      </Fieldset>

      <Fieldset legend="Discount" description={preview ? `Shown on the coupon as “${preview}”.` : undefined}>
        <SelectField
          name="discountType"
          label="Discount type"
          required
          defaultValue={type}
          onChange={(e) => setType(e.target.value as DiscountTypeValue)}
          options={DISCOUNT_OPTIONS}
          errors={errors}
        />
        {type === "FREEBIE" ? (
          <TextField name="freebie" label="What's free" required defaultValue={freebie} onChange={(e) => setFreebie(e.target.value)} errors={errors} hint="Shown under “Free”, e.g. “domain” or “WHOIS privacy”." maxLength={60} />
        ) : (
          <TextField name="discountValue" label={VALUE_LABEL[type]} required inputMode="decimal" defaultValue={value} onChange={(e) => setValue(e.target.value)} errors={errors} />
        )}
        <SelectField
          name="billingPeriod"
          label="Billing period"
          placeholder="Not applicable"
          defaultValue={period}
          onChange={(e) => setPeriod(e.target.value)}
          options={[
            { value: "MONTH", label: "Per month" },
            { value: "YEAR", label: "Per year" },
            { value: "ONCE", label: "One-time" },
          ]}
          errors={errors}
          hint="Needed for special prices, e.g. “$2.99 a month”."
        />
        <TextArea name="terms" label="Terms" defaultValue={v("terms")} errors={errors} className="sm:col-span-2" rows={2} maxLength={2000} hint="Conditions such as minimum term, new customers only, or regions." />
      </Fieldset>

      <Fieldset legend="Status and visibility">
        <SelectField
          name="status"
          label="Status"
          required
          defaultValue={v("status") || "ACTIVE"}
          options={[
            { value: "ACTIVE", label: "Active: shown on the site" },
            { value: "INACTIVE", label: "Inactive: hidden" },
            { value: "EXPIRED", label: "Expired: shown as expired" },
          ]}
          errors={errors}
        />
        <TextField name="expirationDate" label="End date" type="date" defaultValue={v("expirationDate")} errors={errors} hint="Leave empty if the coupon has no end date. It shows as expired the day after." />
        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:gap-8">
          <CheckboxField name="isVerified" label="Verified" hint="Someone confirmed the code works." defaultChecked={checked("isVerified")} />
          <CheckboxField name="isFeatured" label="Featured" hint="Shown on the homepage." defaultChecked={checked("isFeatured")} />
          <CheckboxField name="isTrending" label="Trending" hint="Listed under Trending this week." defaultChecked={checked("isTrending")} />
        </div>
      </Fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingText="Saving…">{id ? "Save changes" : "Add coupon"}</SubmitButton>
        <Link href="/admin/coupons" className={btn.secondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

function previewText(type: DiscountTypeValue, value: string, period: string, freebie: string) {
  const n = Number(value);
  let d: Discount;
  if (type === "FREEBIE") {
    if (!freebie.trim()) return "";
    d = { type, label: freebie.trim() };
  } else {
    if (!value.trim() || !Number.isFinite(n)) return "";
    d = { type, value: n };
  }
  return discountSummary(d, (period || null) as BillingPeriodValue | null);
}
