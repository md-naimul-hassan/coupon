"use client";

import Link from "next/link";

export default function SearchError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-xl rounded-2xl border border-line bg-surface p-8">
        <h1 className="text-2xl font-bold text-ink">Search results didn’t load.</h1>
        <p className="mt-2 text-ink-soft">
          The search service didn’t respond. Try again, or browse a category from the menu.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={retry}
            className="h-11 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:bg-primary-strong"
          >
            Try again
          </button>
          <Link href="/" className="inline-flex h-11 items-center rounded-xl border border-line px-5 font-semibold text-ink hover:bg-paper">
            Go to the homepage
          </Link>
        </div>
        {digest && <p className="mt-6 text-xs text-ink-soft">Reference: {digest}</p>}
      </div>
    </main>
  );
}
