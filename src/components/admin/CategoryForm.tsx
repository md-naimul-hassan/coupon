"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveCategory } from "@/src/lib/admin/actions/catalog";
import type { FormState } from "@/src/lib/admin/validation";
import { SubmitButton } from "./buttons";
import { Fieldset, FormMessage, TextArea, TextField } from "./fields";
import { btn } from "./styles";
import { useFormVersion } from "./useFormVersion";

export function CategoryForm({ id, initial }: { id: string | null; initial: Record<string, string> }) {
  const [state, action] = useActionState<FormState, FormData>(saveCategory.bind(null, id), { ok: false });
  const version = useFormVersion(state);
  const v = (key: string) => String(state.values?.[key] ?? initial[key] ?? "");
  const errors = state.fieldErrors;
  return (
    <form key={version} action={action} className="mt-6 flex max-w-3xl flex-col gap-6" noValidate>
      <FormMessage message={state.message} ok={state.ok} />
      <Fieldset legend="Category">
        <TextField name="name" label="Name" required defaultValue={v("name")} errors={errors} hint="Short, used in menus: “Hosting”." />
        <TextField name="slug" label="URL slug" defaultValue={v("slug")} errors={errors} hint="The page lives at /coupons/<slug>." spellCheck={false} />
        <TextField name="headline" label="Page heading" required defaultValue={v("headline")} errors={errors} hint="“Web hosting coupons”." />
        <TextField name="sortOrder" label="Menu order" type="number" min={0} max={1000} defaultValue={v("sortOrder") || "0"} errors={errors} hint="Lower numbers come first." />
        <TextArea name="description" label="Description" defaultValue={v("description")} errors={errors} className="sm:col-span-2" maxLength={500} hint="Shown under the heading and used as the page's search description." />
      </Fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingText="Saving…">{id ? "Save changes" : "Add category"}</SubmitButton>
        <Link href="/admin/categories" className={btn.secondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
