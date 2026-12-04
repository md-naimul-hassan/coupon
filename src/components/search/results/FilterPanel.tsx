import { listingHref } from "@/src/lib/search/params";
import type { SearchResponse } from "@/src/lib/search/types";
import { FilterLink } from "./FilterLink";

/**
 * Facet groups. Each starts with an "Any" option and shows how many results it would leave.
 * On a category page (`base` is not /search) the category group is hidden: the route already picks it.
 */
export function FilterPanel({ base, result }: { base: string; result: SearchResponse }) {
  const { params: state, facets } = result;
  const href = (patch: Parameters<typeof listingHref>[2]) => listingHref(base, state, patch);
  return (
    <div className="flex flex-col gap-6">
      {base === "/search" && (
        <FilterGroup title="Category">
          <FilterLink href={href({ category: "" })} selected={!state.category} label="All categories" />
          {facets.category.map((f) => (
            <FilterLink
              key={f.value}
              href={href({ category: f.value })}
              selected={state.category === f.value}
              label={f.label}
              count={f.count}
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Provider">
        <FilterLink href={href({ provider: "" })} selected={!state.provider} label="All providers" />
        {facets.provider.map((f) => (
          <FilterLink
            key={f.value}
            href={href({ provider: f.value })}
            selected={state.provider === f.value}
            label={f.label}
            count={f.count}
          />
        ))}
      </FilterGroup>

      <FilterGroup title="Discount">
        {facets.min.map((f) => (
          <FilterLink key={f.value} href={href({ min: f.value })} selected={state.min === f.value} label={f.label} count={f.count} />
        ))}
      </FilterGroup>

      <FilterGroup title="Type">
        {facets.type.map((f) => (
          <FilterLink key={f.value} href={href({ type: f.value })} selected={state.type === f.value} label={f.label} count={f.count} />
        ))}
      </FilterGroup>

      <FilterGroup title="Verification">
        <FilterLink href={href({ verified: false })} selected={!state.verified} label="All coupons" />
        <FilterLink href={href({ verified: true })} selected={state.verified} label="Verified only" count={facets.verifiedCount} />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `filter-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-1.5 px-2 text-sm font-semibold text-ink-soft">
        {title}
      </h3>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}
