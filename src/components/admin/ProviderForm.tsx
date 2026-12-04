"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProvider } from "@/src/lib/admin/actions/catalog";
import type { FormState } from "@/src/lib/admin/validation";
import { ProviderMark } from "../ProviderMark";
import { SubmitButton } from "./buttons";
import { CheckboxField, Fieldset, FormMessage, TextArea, TextField } from "./fields";
import { btn } from "./styles";
import { useFormVersion } from "./useFormVersion";

export function ProviderForm({
  id,
  initial,
  categories,
}: {
  id: string | null;
  initial: Record<string, string | string[]>;
  categories: Array<{ id: string; name: string }>;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveProvider.bind(null, id), { ok: false });
  const version = useFormVersion(state);
  const source = state.values ?? initial;
  const v = (key: string) => String(source[key] ?? "");
  const selected = new Set((source.categoryIds as string[] | undefined) ?? []);
  const active = state.values ? state.values.isActive === "on" : initial.isActive === "on";
  const errors = state.fieldErrors;

  const [name, setName] = useState(v("name"));
  const [hue, setHue] = useState(Number(v("hue") || 220));
  const [logo, setLogo] = useState(v("logoUrl"));

  return (
    <form key={version} action={action} className="mt-6 flex max-w-4xl flex-col gap-6" noValidate>
      <FormMessage message={state.message} ok={state.ok} />

      <Fieldset legend="Provider">
        <TextField name="name" label="Name" required defaultValue={v("name")} onChange={(e) => setName(e.target.value)} errors={errors} />
        <TextField name="slug" label="URL slug" defaultValue={v("slug")} errors={errors} hint="Optional. Made from the name when empty." spellCheck={false} />
        <TextField name="websiteUrl" label="Website" type="url" required defaultValue={v("websiteUrl")} errors={errors} placeholder="https://" />
        <TextField name="affiliateUrl" label="Default deal link" type="url" defaultValue={v("affiliateUrl")} errors={errors} placeholder="https://" hint="Used by coupons without their own link." />
        <TextArea name="description" label="Description" defaultValue={v("description")} errors={errors} className="sm:col-span-2" maxLength={1000} hint="One or two sentences shown on the provider page." />
        <TextField name="aliases" label="Other spellings" defaultValue={v("aliases")} errors={errors} className="sm:col-span-2" hint="Comma-separated. Helps search, e.g. “kiln, kiln host”." />
      </Fieldset>

      <fieldset className="rounded-2xl border border-line bg-surface p-5">
        <legend className="px-1 text-base font-bold text-ink">Categories</legend>
        <p className="-mt-1 mb-4 text-sm text-ink-soft">Where the provider is listed. Coupons can still use any category.</p>
        <div className="flex flex-wrap gap-6">
          {categories.map((c) => (
            <CheckboxField key={c.id} id={`cat-${c.id}`} name="categoryIds" value={c.id} label={c.name} defaultChecked={selected.has(c.id)} />
          ))}
        </div>
        {errors?.categoryIds?.[0] && <p className="mt-2 text-[13px] font-medium text-danger">{errors.categoryIds[0]}</p>}
      </fieldset>

      <Fieldset legend="Appearance and ranking">
        <TextField name="logoUrl" label="Logo URL" type="url" defaultValue={v("logoUrl")} onChange={(e) => setLogo(e.target.value)} errors={errors} placeholder="https://" hint="Square image on https. Without one, a coloured monogram is shown." />
        <div className="flex items-end gap-4">
          <TextField
            name="hue"
            label="Monogram colour (0–360)"
            type="number"
            min={0}
            max={360}
            defaultValue={v("hue") || "220"}
            onChange={(e) => setHue(Number(e.target.value))}
            errors={errors}
            className="flex-1"
          />
          <span className="pb-0.5" aria-hidden="true">
            <ProviderMark name={name || "?"} hue={Number.isFinite(hue) ? hue : 220} logoUrl={/^https:\/\//.test(logo) ? logo : null} />
          </span>
        </div>
        <TextField name="popularity" label="Popularity (0–1000)" type="number" min={0} max={1000} defaultValue={v("popularity") || "0"} errors={errors} hint="Higher shows first in lists and breaks search ties." />
        <div className="self-end pb-2">
          <CheckboxField name="isActive" label="Active" hint="Inactive providers and their coupons are hidden from the site." defaultChecked={active} />
        </div>
      </Fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingText="Saving…">{id ? "Save changes" : "Add provider"}</SubmitButton>
        <Link href="/admin/providers" className={btn.secondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
