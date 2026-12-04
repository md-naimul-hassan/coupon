"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/src/components/admin/buttons";
import { FormMessage, TextField } from "@/src/components/admin/fields";
import { login } from "@/src/lib/admin/actions/auth";
import type { FormState } from "@/src/lib/admin/validation";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, { ok: false });
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage message={state.message} ok={state.ok} />
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="username"
        required
        autoFocus
        defaultValue={String(state.values?.email ?? "")}
        errors={state.fieldErrors}
      />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" required errors={state.fieldErrors} />
      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
