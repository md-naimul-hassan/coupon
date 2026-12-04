import Link from "next/link";
import { SearchCombobox } from "@/src/components/search/SearchCombobox";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="type-display text-5xl font-extrabold text-ink">That page isn’t here.</h1>
      <p className="mt-3 max-w-xl text-lg text-ink-soft">
        The provider or coupon may have moved or expired. Search for it by name instead.
      </p>
      <div className="mt-6 max-w-2xl">
        <SearchCombobox variant="page" />
      </div>
      <Link href="/" className="mt-6 inline-block font-semibold text-primary hover:underline">
        Go to the homepage
      </Link>
    </main>
  );
}
