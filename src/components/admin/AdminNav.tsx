"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/providers", label: "Providers" },
  { href: "/admin/categories", label: "Categories" },
];

export function AdminNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** Same links with no current page marked: the Suspense fallback while the URL is read. */
export function AdminNavFallback() {
  return <NavLinks pathname={null} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col [scrollbar-width:none]">
      {LINKS.map((l) => {
        const active = pathname !== null && (l.exact ? pathname === l.href : pathname.startsWith(l.href));
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-ink text-paper" : "text-ink hover:bg-paper"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
