import Link from "next/link";
import { HeaderSearch } from "@/src/components/HeaderSearch";
import { site } from "@/src/lib/site";

const NAV = [
  { href: "/coupons/domains", label: "Domains" },
  { href: "/coupons/hosting", label: "Hosting" },
  { href: "/coupons/vpn", label: "VPN" },
  { href: "/providers", label: "Providers" },
];

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {/* Solid background: a backdrop-filter here would trap the fixed mobile search overlay inside the header. */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 text-ink">
            <Logo />
            <span className="type-display text-2xl font-bold">{site.name}</span>
          </Link>
          <nav aria-label="Categories" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 font-medium text-ink hover:bg-paper">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-1 items-center justify-end">
            <HeaderSearch />
          </div>
        </div>
        <nav aria-label="Categories" className="flex gap-1 overflow-x-auto border-t border-line px-2 lg:hidden [scrollbar-width:none]">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 px-3 py-2.5 text-sm font-medium text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <div id="main" className="flex flex-1 flex-col">
        {children}
      </div>
      <footer className="mt-16 border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-ink-soft sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
          <div>
            <p className="font-semibold text-ink">{site.name}</p>
            <p className="mt-1 max-w-sm">{site.tagline}</p>
            <p className="mt-3">
              <a href={site.url} className="font-medium text-primary hover:underline">
                {site.domain}
              </a>
            </p>
            <p className="mt-3 max-w-sm">We may earn a commission when you use a deal. It never changes the order of coupons.</p>
          </div>
          <div>
            <p className="font-semibold text-ink">Coupons</p>
            <ul className="mt-2 space-y-1.5">
              {NAV.slice(0, 3).map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="hover:text-primary hover:underline">
                    {n.label} coupons
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-ink">Browse</p>
            <ul className="mt-2 space-y-1.5">
              <li>
                <Link href="/providers" className="hover:text-primary hover:underline">
                  All providers
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-primary hover:underline">
                  All coupons
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
      <rect x="3" y="7" width="26" height="18" rx="4" fill="var(--primary)" />
      <circle cx="12" cy="7" r="3" fill="var(--surface)" />
      <circle cx="12" cy="25" r="3" fill="var(--surface)" />
      <path d="M12 11v10" stroke="var(--on-primary)" strokeWidth="2" strokeDasharray="2 2.5" />
      <path d="M17 14h7M17 18h5" stroke="var(--on-primary)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
