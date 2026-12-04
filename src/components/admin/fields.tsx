import type { FieldErrors } from "@/src/lib/admin/validation";

/** Labelled inputs with hint and error text wired up through aria-describedby. */

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 text-ink placeholder:text-ink-soft/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary-wash aria-[invalid=true]:border-danger";

type Common = {
  name: string;
  label: string;
  hint?: string;
  errors?: FieldErrors;
  className?: string;
};

function describedBy(name: string, hint?: string, error?: string) {
  return [hint ? `${name}-hint` : "", error ? `${name}-error` : ""].filter(Boolean).join(" ") || undefined;
}

function Meta({ name, hint, error }: { name: string; hint?: string; error?: string }) {
  return (
    <>
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-[13px] text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </>
  );
}

export function TextField({
  name,
  label,
  hint,
  errors,
  className = "",
  defaultValue,
  ...rest
}: Common & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "defaultValue"> & { defaultValue?: string }) {
  const error = errors?.[name]?.[0];
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink">
        {label}
        {rest.required && <span className="text-danger"> *</span>}
      </label>
      <input
        id={name}
        name={name}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={`${inputCls} mt-1.5 h-10`}
        {...rest}
      />
      <Meta name={name} hint={hint} error={error} />
    </div>
  );
}

export function TextArea({
  name,
  label,
  hint,
  errors,
  className = "",
  defaultValue,
  rows = 3,
  maxLength,
}: Common & { defaultValue?: string; rows?: number; maxLength?: number }) {
  const error = errors?.[name]?.[0];
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        maxLength={maxLength}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={`${inputCls} mt-1.5 py-2`}
      />
      <Meta name={name} hint={hint} error={error} />
    </div>
  );
}

export function SelectField({
  name,
  label,
  hint,
  errors,
  className = "",
  defaultValue,
  options,
  placeholder,
  required,
  onChange,
}: Common & {
  defaultValue?: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  required?: boolean;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
}) {
  const error = errors?.[name]?.[0];
  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-semibold text-ink">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        required={required}
        onChange={onChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={`${inputCls} mt-1.5 h-10 pr-8`}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Meta name={name} hint={hint} error={error} />
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
  value = "on",
  id,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
  value?: string;
  id?: string;
}) {
  const inputId = id ?? name;
  return (
    <div className="flex items-start gap-3">
      <input
        id={inputId}
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        aria-describedby={hint ? `${inputId}-hint` : undefined}
        className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
      />
      <div>
        <label htmlFor={inputId} className="font-semibold text-ink">
          {label}
        </label>
        {hint && (
          <p id={`${inputId}-hint`} className="text-[13px] text-ink-soft">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

export function FormMessage({ message, ok }: { message?: string; ok?: boolean }) {
  if (!message) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-lg border px-4 py-3 text-sm font-medium ${ok ? "border-verified/40 bg-verified/10 text-verified" : "border-danger/40 bg-danger/10 text-danger"}`}
    >
      {message}
    </p>
  );
}

export function Fieldset({ legend, children, description }: { legend: string; description?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5">
      <legend className="px-1 text-base font-bold text-ink">{legend}</legend>
      {description && <p className="-mt-1 mb-4 text-sm text-ink-soft">{description}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
