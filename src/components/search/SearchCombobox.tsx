"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cleanQuery } from "@/src/lib/search/params";
import { normalize } from "@/src/lib/search/text";
import type { HighlightRanges, SuggestResponse } from "@/src/lib/search/types";
import { plural } from "@/src/lib/format";
import { ProviderMark } from "../ProviderMark";
import { Highlight } from "./Highlight";
import { useRecentSearches } from "./useRecentSearches";

const DEBOUNCE_MS = 200;

type Status = "idle" | "loading" | "ready" | "error";

interface Option {
  key: string;
  group: "recent" | "popular" | "providers" | "categories" | "coupons" | "all";
  href: string;
  /** Query saved to recent searches when this option is chosen. */
  remember?: string;
  render: React.ReactNode;
}

const GROUP_LABEL: Record<Option["group"], string> = {
  recent: "Recent searches",
  popular: "Popular providers",
  providers: "Providers",
  categories: "Categories",
  coupons: "Coupons",
  all: "",
};

export interface SearchComboboxProps {
  variant: "header" | "hero" | "page";
  defaultValue?: string;
  autoFocus?: boolean;
  /** Called after the combobox navigates (used to close the mobile overlay). */
  onNavigate?: () => void;
}

export function SearchCombobox({ variant, defaultValue = "", autoFocus, onNavigate }: SearchComboboxProps) {
  const router = useRouter();
  const uid = useId();
  const inputId = `${uid}-input`;
  const listId = `${uid}-list`;
  const optionId = (i: number) => `${uid}-opt-${i}`;

  const [query, setQuery] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [data, setData] = useState<SuggestResponse | null>(null);
  const [active, setActive] = useState(-1);
  const { recent, remember, clear: clearRecent } = useRecentSearches();

  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, SuggestResponse>());
  const latest = useRef("");

  const trimmed = cleanQuery(query);

  /* ---------- data ---------- */

  const load = useCallback((q: string) => {
    latest.current = q;
    const hit = cache.current.get(q);
    if (hit) {
      controller.current?.abort();
      setData(hit);
      setStatus("ready");
      return;
    }
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setStatus("loading");
    fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<SuggestResponse>;
      })
      .then((json) => {
        cache.current.set(q, json);
        // Ignore responses for queries the user has already typed past.
        if (latest.current !== q) return;
        setData(json);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (latest.current === q) setStatus("error");
      });
  }, []);

  const schedule = useCallback(
    (q: string) => {
      if (timer.current) clearTimeout(timer.current);
      if (!q || cache.current.has(q)) {
        load(q);
        return;
      }
      // Mark as loading right away so the previous results stay visible (dimmed) during the debounce.
      setStatus("loading");
      timer.current = setTimeout(() => load(q), DEBOUNCE_MS);
    },
    [load],
  );

  // Focus after mount (not via the autoFocus attribute) so onFocus runs and opens the panel.
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Only drop the pending debounce on unmount. In-flight requests are left to finish:
  // aborting here would also cancel the request an autoFocus fires during a Strict Mode remount.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  /* ---------- options ---------- */

  // Show data only if it belongs to what is in the box now (stale results stay dimmed while loading).
  const shown = data && (data.query === trimmed || status === "loading") ? data : null;
  const isStale = !!shown && shown.query !== trimmed;

  const options = useMemo<Option[]>(() => {
    const list: Option[] = [];
    if (!trimmed) {
      recent.forEach((r) =>
        list.push({
          key: `recent:${r}`,
          group: "recent",
          href: `/search?q=${encodeURIComponent(r)}`,
          remember: r,
          render: <OptionRow icon={<ClockIcon />} title={r} />,
        }),
      );
      if (shown && !shown.query) {
        shown.providers.forEach((s) =>
          list.push({
            key: `popular:${s.slug}`,
            group: "popular",
            href: `/providers/${s.slug}`,
            render: (
              <OptionRow
                icon={<ProviderMark name={s.name} hue={s.hue} logoUrl={s.logoUrl} size="sm" />}
                title={s.name}
                meta={plural(s.couponCount, "coupon")}
              />
            ),
          }),
        );
      }
      return list;
    }
    if (shown) {
      shown.providers.forEach((s) =>
        list.push({
          key: `provider:${s.slug}`,
          group: "providers",
          href: `/providers/${s.slug}`,
          remember: trimmed,
          render: (
            <OptionRow
              icon={<ProviderMark name={s.name} hue={s.hue} logoUrl={s.logoUrl} size="sm" />}
              title={s.name}
              ranges={s.highlight}
              meta={[s.categoryNames, plural(s.couponCount, "coupon")].filter(Boolean).join(", ")}
            />
          ),
        }),
      );
      shown.categories.forEach((c) =>
        list.push({
          key: `cat:${c.slug}`,
          group: "categories",
          href: `/coupons/${c.slug}`,
          remember: trimmed,
          render: (
            <OptionRow icon={<GridIcon />} title={`${c.name} coupons`} ranges={c.highlight} meta={plural(c.couponCount, "coupon")} />
          ),
        }),
      );
      shown.coupons.forEach((o) =>
        list.push({
          key: `coupon:${o.slug}`,
          group: "coupons",
          href: `/coupon/${o.slug}`,
          remember: trimmed,
          render: (
            <OptionRow
              icon={<TagIcon />}
              title={o.title}
              ranges={o.highlight}
              meta={o.providerName}
              badge={o.hasCode ? "Code" : "Deal"}
            />
          ),
        }),
      );
    }
    list.push({
      key: "all",
      group: "all",
      href: `/search?q=${encodeURIComponent(trimmed)}`,
      remember: trimmed,
      render: (
        <span className="flex items-center gap-3 px-3 py-2.5 font-medium text-primary">
          <SearchIcon className="size-4 shrink-0" />
          <span className="truncate">
            {shown && shown.query === trimmed && shown.totalCoupons > 0
              ? `See all ${shown.totalCoupons} results for “${trimmed}”`
              : `Search all coupons for “${trimmed}”`}
          </span>
        </span>
      ),
    });
    return list;
  }, [trimmed, shown, recent]);

  const hasResults = !!shown && shown.query === trimmed && options.length > 1;
  const noResults = !!trimmed && status === "ready" && !!shown && shown.query === trimmed && options.length === 1;
  const panelVisible = open && (trimmed ? true : options.length > 0);

  // Keep the active option in view and warm the route it points to.
  useEffect(() => {
    if (active < 0 || !panelVisible) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    const href = options[active]?.href;
    if (href) router.prefetch(href.split("#")[0]);
    // optionId is stable for this instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, panelVisible, options, router]);

  /* ---------- actions ---------- */

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const go = (href: string, rememberQuery?: string) => {
    if (rememberQuery) remember(rememberQuery);
    // The header box is a launcher; the results page shows the query in its own box.
    if (variant === "header") setQuery("");
    close();
    inputRef.current?.blur();
    onNavigate?.();
    router.push(href);
  };

  const submit = () => {
    if (!trimmed) {
      setOpen(true);
      load("");
      inputRef.current?.focus();
      return;
    }
    // A query that names a provider exactly goes straight to that provider's page.
    const exact = shown?.query === trimmed ? shown.providers.find((s) => normalize(s.name) === normalize(trimmed)) : undefined;
    go(exact ? `/providers/${exact.slug}` : `/search?q=${encodeURIComponent(trimmed)}`, trimmed);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const n = options.length;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!panelVisible) {
          setOpen(true);
          schedule(trimmed);
          return;
        }
        if (n) setActive((i) => (i + 1) % n);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!panelVisible) {
          setOpen(true);
          schedule(trimmed);
          return;
        }
        if (n) setActive((i) => (i <= 0 ? n - 1 : i - 1));
        break;
      case "Enter":
        if (panelVisible && active >= 0 && options[active]) {
          e.preventDefault();
          go(options[active].href, options[active].remember);
        }
        // Otherwise the form submits.
        break;
      case "Escape":
        if (panelVisible) {
          e.preventDefault();
          close();
        } else if (query) {
          e.preventDefault();
          setQuery("");
        }
        break;
      case "Tab":
        close();
        break;
    }
  };

  /* ---------- live region ---------- */

  let announcement = "";
  if (panelVisible) {
    if (status === "error") announcement = "Suggestions didn't load. Press Enter to search anyway.";
    else if (noResults) announcement = `No providers or coupons match ${trimmed}.`;
    else if (hasResults && status === "ready" && shown) {
      const parts = [
        shown.providers.length && plural(shown.providers.length, "provider"),
        shown.categories.length && plural(shown.categories.length, "category", "categories"),
        shown.coupons.length && plural(shown.coupons.length, "coupon"),
      ].filter(Boolean);
      announcement = `${parts.join(", ")}. Use up and down arrows to choose.`;
    }
  }

  /* ---------- styles per variant ---------- */

  const sizes = {
    header: { input: "h-10 text-[15px] pl-10 pr-9", icon: "left-3 size-4", button: false },
    hero: { input: "h-14 text-lg pl-12 pr-11 sm:pr-32", icon: "left-4 size-5", button: true },
    page: { input: "h-12 text-base pl-11 pr-10 sm:pr-28", icon: "left-4 size-[18px]", button: true },
  }[variant];

  return (
    <form
      role="search"
      action="/search"
      method="get"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        Search providers, categories and coupons
      </label>
      <div className="relative">
        <SearchIcon className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-soft ${sizes.icon}`} />
        <input
          ref={inputRef}
          id={inputId}
          name="q"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={panelVisible}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={panelVisible && active >= 0 ? optionId(active) : undefined}
          aria-busy={status === "loading"}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={80}
          placeholder={variant === "header" ? "Search providers or coupons" : "Try a provider, “.com”, “VPS” or a code"}
          value={query}
          onChange={(e) => {
            const v = e.target.value;
            setQuery(v);
            setOpen(true);
            setActive(-1);
            schedule(cleanQuery(v));
          }}
          onFocus={() => {
            setOpen(true);
            if (!cache.current.has(trimmed)) schedule(trimmed);
            else load(trimmed);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={`w-full rounded-xl border border-line bg-surface text-ink placeholder:text-ink-soft/80 shadow-[0_1px_0_var(--line)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:shadow-[0_0_0_4px_var(--primary-wash)] ${sizes.input}`}
        />
        <div className="absolute inset-y-0 right-1.5 flex items-center gap-1">
          {status === "loading" && trimmed ? (
            <SpinnerIcon className="spinner size-4 text-ink-soft" />
          ) : query ? (
            <button
              type="button"
              aria-label="Clear search"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQuery("");
                setActive(-1);
                schedule("");
                inputRef.current?.focus();
              }}
              className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-paper hover:text-ink"
            >
              <XIcon className="size-4" />
            </button>
          ) : null}
          {sizes.button && (
            <button
              type="submit"
              className={`hidden rounded-lg bg-primary px-5 font-semibold text-on-primary hover:bg-primary-strong sm:block ${variant === "hero" ? "h-11 text-base" : "h-9 text-sm"}`}
            >
              Search
            </button>
          )}
        </div>
      </div>

      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>

      {panelVisible && (
        <div
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-surface shadow-[0_18px_40px_-12px_var(--shadow)]"
          onMouseDown={(e) => e.preventDefault()}
        >
          {trimmed && !shown && status === "loading" && (
            <div className="space-y-2 p-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="skeleton size-8" />
                  <span className="skeleton h-3.5 flex-1" style={{ maxWidth: `${70 - i * 15}%` }} />
                </div>
              ))}
            </div>
          )}
          {noResults && (
            <p className="px-4 pt-4 pb-1 text-sm text-ink-soft">
              No providers or coupons start with “{trimmed}”. Check the spelling, or search all coupons.
            </p>
          )}
          {status === "error" && trimmed && (
            <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-1 text-sm">
              <span className="text-danger">Suggestions didn’t load.</span>
              <button
                type="button"
                onClick={() => {
                  cache.current.delete(trimmed);
                  load(trimmed);
                }}
                className="rounded-md px-2 py-1 font-semibold text-primary hover:bg-primary-wash"
              >
                Try again
              </button>
            </div>
          )}
          <div
            id={listId}
            role="listbox"
            aria-label="Search suggestions"
            className={`max-h-[min(70vh,28rem)] overflow-y-auto p-1.5 transition-opacity ${isStale ? "opacity-60" : ""}`}
          >
            {options.map((opt, i) => {
              const newGroup = i === 0 || options[i - 1].group !== opt.group;
              const header = newGroup && GROUP_LABEL[opt.group] ? GROUP_LABEL[opt.group] : null;
              const divider = opt.group === "all" && i > 0;
              return (
                <div key={opt.key} role="presentation">
                  {header && (
                    <div role="presentation" className="px-3 pt-2.5 pb-1 text-[13px] font-semibold text-ink-soft">
                      {header}
                    </div>
                  )}
                  {divider && <div role="presentation" className="mx-2 my-1 border-t border-line" />}
                  <div
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={() => go(opt.href, opt.remember)}
                    className={`cursor-pointer rounded-lg ${i === active ? "bg-primary-wash" : ""}`}
                  >
                    {opt.render}
                  </div>
                </div>
              );
            })}
          </div>
          {!trimmed && recent.length > 0 && (
            <div className="flex justify-end border-t border-line px-2 py-1.5">
              <button
                type="button"
                onClick={clearRecent}
                className="rounded-md px-2 py-1 text-[13px] font-medium text-ink-soft hover:bg-paper hover:text-ink"
              >
                Clear recent searches
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}

function OptionRow({
  icon,
  title,
  ranges = [],
  meta,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  ranges?: HighlightRanges;
  meta?: string;
  badge?: string;
}) {
  return (
    <span className="flex items-center gap-3 px-3 py-2">
      <span className="grid size-8 shrink-0 place-items-center text-ink-soft">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-ink">
          <Highlight text={title} ranges={ranges} />
        </span>
        {meta && <span className="block truncate text-[13px] text-ink-soft">{meta}</span>}
      </span>
      {badge && (
        <span className="shrink-0 rounded-md border border-line px-1.5 py-0.5 text-xs font-medium text-ink-soft">
          {badge}
        </span>
      )}
    </span>
  );
}

/* ---------- icons ---------- */

type IconProps = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function SearchIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} {...stroke}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
function XIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} {...stroke}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
function SpinnerIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} {...stroke}>
      <path d="M21 12a9 9 0 1 1-6.2-8.6" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" {...stroke}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" {...stroke}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  );
}
function TagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" {...stroke}>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6 6a1.5 1.5 0 0 1-2.1 0z" />
      <circle cx="8" cy="8" r="1.4" />
    </svg>
  );
}
