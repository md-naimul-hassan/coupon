/** Placeholder with the same layout as the results, shown while results stream in. */
export function SearchSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading results">
      <div className="skeleton h-10 w-72 max-w-full" />
      <div className="skeleton mt-3 h-4 w-40" />
      <div className="skeleton mt-6 h-12 w-full max-w-2xl rounded-xl" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_1fr]">
        <div className="hidden flex-col gap-3 lg:flex">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="skeleton h-5" style={{ width: `${85 - (i % 3) * 15}%` }} />
          ))}
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex h-32 overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="skeleton h-full w-28 rounded-none opacity-70" />
              <div className="flex flex-1 flex-col justify-center gap-2.5 p-5">
                <div className="skeleton h-3 w-32" />
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
