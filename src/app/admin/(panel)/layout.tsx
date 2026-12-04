import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, AdminNavFallback } from "@/src/components/admin/AdminNav";
import { logout } from "@/src/lib/admin/actions/auth";
import { requireUser } from "@/src/lib/auth/dal";
import { site } from "@/src/lib/site";

/**
 * Admin chrome. The shell is static; the signed-in user and each page stream in behind
 * Suspense because they read the session cookie.
 */
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col lg:flex-row">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 lg:block lg:px-5 lg:pt-6">
          <Link href="/admin" className="block">
            <span className="type-display text-2xl font-extrabold text-ink">{site.name}</span>
            <span className="ml-2 text-sm font-semibold text-ink-soft lg:ml-0 lg:block">Admin</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-semibold lg:hidden">
            <Link href="/" className="text-primary hover:underline">
              View site
            </Link>
            <form action={logout}>
              <button type="submit" className="text-ink-soft hover:text-danger hover:underline">
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="px-2 py-3 lg:mt-6 lg:px-3">
          <Suspense fallback={<AdminNavFallback />}>
            <AdminNav />
          </Suspense>
        </div>
        <div className="mt-auto hidden border-t border-line p-4 lg:block">
          <Link href="/" className="text-sm font-semibold text-primary hover:underline">
            View site
          </Link>
          <Suspense fallback={<div className="skeleton mt-4 h-10" />}>
            <CurrentUser />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">
        {children}
      </div>
    </div>
  );
}

async function CurrentUser() {
  const user = await requireUser();
  return (
    <div className="mt-4 text-sm">
      <p className="truncate font-semibold text-ink">{user.name}</p>
      <p className="truncate text-ink-soft">
        {user.email}, {user.role.toLowerCase()}
      </p>
      <form action={logout} className="mt-2">
        <button type="submit" className="font-semibold text-ink-soft hover:text-danger hover:underline">
          Sign out
        </button>
      </form>
    </div>
  );
}
