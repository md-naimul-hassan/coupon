"use client";

import { useFormStatus } from "react-dom";
import { useState, useTransition } from "react";
import type { FormState } from "@/src/lib/admin/validation";
import { btn } from "./styles";


/** Submit button that shows progress while its form's action runs. */
export function SubmitButton({ children, pendingText, className = btn.primary }: { children: React.ReactNode; pendingText: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}

/**
 * A submit button for a server action passed as formAction, asking first. Used for row actions
 * inside the coupons table form, where the native confirm keeps it working without extra UI.
 */
export function ConfirmSubmit({
  formAction,
  confirmText,
  children,
  className,
  label,
}: {
  formAction: (formData: FormData) => void | Promise<void>;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="submit"
      formAction={formAction}
      formNoValidate
      aria-label={label}
      className={className}
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** Deletes after confirmation and shows the server's answer (for example, "move its coupons first"). */
export function DeleteButton({
  action,
  confirmText,
  children,
  className = btn.danger,
}: {
  action: () => Promise<FormState>;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormState | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() => {
          if (!window.confirm(confirmText)) return;
          start(async () => setResult(await action()));
        }}
      >
        {pending ? "Deleting…" : children}
      </button>
      {result && !result.ok && (
        <span role="alert" className="text-[13px] font-medium text-danger">
          {result.message}
        </span>
      )}
    </span>
  );
}

/** Bulk "Apply" for the coupons table: needs a selection, and asks before deleting. */
export function BulkSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={btn.secondary}
      onClick={(e) => {
        const form = e.currentTarget.form;
        if (!form) return;
        const count = form.querySelectorAll<HTMLInputElement>('input[name="ids"]:checked').length;
        const action = (form.elements.namedItem("bulk") as HTMLSelectElement | null)?.value;
        if (!count || !action) {
          e.preventDefault();
          window.alert(!count ? "Select at least one coupon first." : "Choose an action first.");
          return;
        }
        if (action === "delete" && !window.confirm(`Delete ${count} coupons? This can’t be undone.`)) e.preventDefault();
      }}
    >
      {pending ? "Applying…" : "Apply to selected"}
    </button>
  );
}
