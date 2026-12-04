import { z } from "zod";
import { slugify } from "@/src/lib/catalog/derive";

/**
 * Validation for every admin form. Server Actions parse FormData through these schemas;
 * the database's CHECK constraints are the second line of defence.
 */

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ID_RE = /^[a-z0-9]{10,40}$/i;

export const idSchema = z.string().regex(ID_RE, "Unknown record.");

const optionalText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(v), "Enter a full link starting with https://");

const optionalUrl = z.union([z.literal(""), httpUrl]).transform((v) => v || null);

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .max(100, "Keep the URL slug under 100 characters.")
  .refine((v) => v === "" || SLUG_RE.test(v), "Use lowercase letters, numbers and single hyphens, like spring-sale.");

/** Empty input → null; otherwise a non-negative number with at most 2 decimals. */
const optionalMoney = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{1,7}(\.\d{1,2})?$/.test(v), "Enter a number like 12 or 12.99.")
  .transform((v) => (v === "" ? null : Number(v)));

const isoDate = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))), "Pick a valid date.")
  .transform((v) => (v === "" ? null : new Date(`${v}T00:00:00Z`)));

/** An unchecked checkbox sends nothing, so the key is optional. */
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true" || v === "1");

export const DISCOUNT_TYPES = ["PERCENTAGE", "FIXED_AMOUNT", "SPECIAL_PRICE", "FREE_MONTHS", "FREEBIE"] as const;
export const BILLING_PERIODS = ["MONTH", "YEAR", "ONCE"] as const;
export const COUPON_STATUSES = ["ACTIVE", "INACTIVE", "EXPIRED"] as const;

export const couponSchema = z
  .object({
    title: z.string().trim().min(3, "Add a title of at least 3 characters.").max(160, "Keep the title under 160 characters."),
    slug: slugField,
    description: optionalText(1000),
    couponCode: z
      .string()
      .trim()
      .max(40, "Codes are at most 40 characters.")
      .refine((v) => v === "" || /^[A-Za-z0-9_-]+$/.test(v), "Codes can contain letters, numbers, - and _ only.")
      .transform((v) => v || null),
    discountType: z.enum(DISCOUNT_TYPES, { error: "Choose a discount type." }),
    discountValue: optionalMoney,
    billingPeriod: z
      .union([z.literal(""), z.enum(BILLING_PERIODS)])
      .transform((v) => v || null),
    freebie: optionalText(60).transform((v) => v || null),
    terms: optionalText(2000),
    categoryId: z.string().regex(ID_RE, "Choose a category."),
    providerId: z.string().regex(ID_RE, "Choose a provider."),
    affiliateUrl: optionalUrl,
    expirationDate: isoDate,
    status: z.enum(COUPON_STATUSES, { error: "Choose a status." }),
    isVerified: checkbox,
    isFeatured: checkbox,
    isTrending: checkbox,
  })
  .superRefine((v, ctx) => {
    for (const [path, message] of Object.entries(couponCrossFieldErrors(v))) {
      ctx.addIssue({ code: "custom", path: [path], message });
    }
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.title) }));

export type CouponInput = z.infer<typeof couponSchema>;

/**
 * Rules that compare fields. Kept outside the schema too, because zod skips object-level
 * refinements while any single field is invalid; the action merges these in so every
 * problem shows on the first submit.
 */
export function couponCrossFieldErrors(v: {
  discountType?: unknown;
  discountValue?: unknown;
  billingPeriod?: unknown;
  freebie?: unknown;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const num = (x: unknown) => (x === null || x === undefined || x === "" ? null : Number(x));
  const value = num(v.discountValue);
  const freebie = typeof v.freebie === "string" ? v.freebie.trim() : "";
  if (v.discountType === "FREEBIE") {
    if (!freebie) errors.freebie = "Say what's free, for example “domain”.";
  } else if (value === null) {
    errors.discountValue = "Enter the discount amount.";
  }
  if (v.discountType === "PERCENTAGE" && value !== null && Number.isFinite(value) && (value < 1 || value > 100)) {
    errors.discountValue = "A percentage is between 1 and 100.";
  }
  if (v.discountType === "SPECIAL_PRICE" && !v.billingPeriod) {
    errors.billingPeriod = "Say whether the price is per month, per year or one-time.";
  }
  return errors;
}

export const providerSchema = z
  .object({
    name: z.string().trim().min(2, "Add the provider's name.").max(80, "Keep the name under 80 characters."),
    slug: slugField,
    aliases: z
      .string()
      .trim()
      .max(400)
      .transform((v) =>
        [...new Set(v.split(",").map((a) => a.trim()).filter(Boolean))].slice(0, 10),
      ),
    description: optionalText(1000),
    websiteUrl: httpUrl,
    affiliateUrl: optionalUrl,
    logoUrl: z
      .union([z.literal(""), httpUrl.refine((v) => v.toLowerCase().startsWith("https://"), "Logos must use https://")])
      .transform((v) => v || null),
    hue: z.coerce.number({ error: "Enter a number from 0 to 360." }).int().min(0).max(360),
    popularity: z.coerce.number({ error: "Enter a whole number." }).int().min(0).max(1000),
    isActive: checkbox,
    categoryIds: z.array(idSchema).max(20),
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.name) }));

export type ProviderInput = z.infer<typeof providerSchema>;

export const categorySchema = z
  .object({
    name: z.string().trim().min(2, "Add a name.").max(60, "Keep the name under 60 characters."),
    slug: slugField,
    headline: z.string().trim().min(3, "Add the page heading, for example “Domain coupons”.").max(80),
    description: optionalText(500),
    sortOrder: z.coerce.number({ error: "Enter a whole number." }).int().min(0).max(1000),
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.name) }));

export type CategoryInput = z.infer<typeof categorySchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the email you sign in with.").max(200),
  password: z.string().min(1, "Enter your password.").max(200),
});

/**
 * FormData → plain object for a schema. Fields a form didn't render (such as "What's free" for a
 * percentage coupon) are filled with "" so optional text fields parse; `arrays` are read with getAll.
 */
export function formToObject(form: FormData, { arrays = [], fields = [] }: { arrays?: string[]; fields?: readonly string[] } = {}) {
  const out: Record<string, unknown> = {};
  for (const key of fields) out[key] = "";
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    out[key] = arrays.includes(key) ? form.getAll(key).map(String) : String(form.get(key) ?? "");
  }
  for (const key of arrays) out[key] ??= [];
  return out;
}

export const COUPON_FIELDS = [
  "title", "slug", "description", "couponCode", "discountType", "discountValue", "billingPeriod",
  "freebie", "terms", "categoryId", "providerId", "affiliateUrl", "expirationDate", "status",
] as const;
export const PROVIDER_FIELDS = ["name", "slug", "aliases", "description", "websiteUrl", "affiliateUrl", "logoUrl", "hue", "popularity"] as const;
export const CATEGORY_FIELDS = ["name", "slug", "headline", "description", "sortOrder"] as const;
export const LOGIN_FIELDS = ["email", "password"] as const;

export type FieldErrors = Record<string, string[] | undefined>;

export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: FieldErrors;
  /** The submitted values, so the form can show them again after an error. */
  values?: Record<string, unknown>;
};

export function errorState(error: z.ZodError, values: Record<string, unknown>): FormState {
  return {
    ok: false,
    message: "Some fields need attention.",
    fieldErrors: z.flattenError(error).fieldErrors as FieldErrors,
    values,
  };
}
