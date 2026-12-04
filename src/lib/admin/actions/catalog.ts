"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { canDeleteCatalog, requireUser } from "@/src/lib/auth/dal";
import { providerSearchFields } from "@/src/lib/catalog/derive";
import { prisma } from "@/src/lib/db";
import { normalize } from "@/src/lib/search/text";
import { dbErrorState } from "../errors";
import { CATEGORY_FIELDS, PROVIDER_FIELDS, categorySchema, errorState, formToObject, idSchema, providerSchema, type FormState } from "../validation";

/* ---------- providers ---------- */

export async function saveProvider(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = formToObject(formData, { arrays: ["categoryIds"], fields: PROVIDER_FIELDS });
  const parsed = providerSchema.safeParse(values);
  if (!parsed.success) return errorState(parsed.error, values);
  const { categoryIds, ...p } = parsed.data;

  const data = { ...p, ...providerSearchFields(p.name, p.aliases) };
  const categories = categoryIds.map((cid) => ({ id: cid }));
  try {
    if (id) {
      await prisma.provider.update({ where: { id: idSchema.parse(id) }, data: { ...data, categories: { set: categories } } });
    } else {
      await prisma.provider.create({ data: { ...data, categories: { connect: categories } } });
    }
  } catch (error) {
    return dbErrorState(error, values, {
      slug: "Another provider already uses this URL slug.",
      name: "A provider with this name already exists.",
    });
  }
  updateTag("catalog");
  redirect(`/admin/providers?notice=${id ? "updated" : "created"}`);
}

export async function deleteProvider(id: string): Promise<FormState> {
  const user = await requireUser();
  if (!canDeleteCatalog(user)) return { ok: false, message: "Only admins can delete providers." };
  try {
    // Coupons are removed with the provider (ON DELETE CASCADE).
    await prisma.provider.delete({ where: { id: idSchema.parse(id) } });
  } catch (error) {
    return dbErrorState(error, {}, {});
  }
  updateTag("catalog");
  refresh();
  return { ok: true, message: "Provider deleted." };
}

/* ---------- categories ---------- */

export async function saveCategory(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = formToObject(formData, { fields: CATEGORY_FIELDS });
  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return errorState(parsed.error, values);
  const data = { ...parsed.data, searchName: normalize(parsed.data.name) };
  try {
    if (id) await prisma.category.update({ where: { id: idSchema.parse(id) }, data });
    else await prisma.category.create({ data });
  } catch (error) {
    return dbErrorState(error, values, {
      slug: "Another category already uses this URL slug.",
      name: "A category with this name already exists.",
    });
  }
  updateTag("catalog");
  redirect(`/admin/categories?notice=${id ? "updated" : "created"}`);
}

export async function deleteCategory(id: string): Promise<FormState> {
  const user = await requireUser();
  if (!canDeleteCatalog(user)) return { ok: false, message: "Only admins can delete categories." };
  const count = await prisma.coupon.count({ where: { categoryId: idSchema.parse(id) } });
  if (count > 0) {
    return { ok: false, message: `Move or delete this category’s ${count} coupons first.` };
  }
  try {
    await prisma.category.delete({ where: { id } });
  } catch (error) {
    return dbErrorState(error, {}, {});
  }
  updateTag("catalog");
  refresh();
  return { ok: true, message: "Category deleted." };
}
