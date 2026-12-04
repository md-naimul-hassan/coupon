import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import { site } from "@/src/lib/site";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <p className="type-display text-3xl font-extrabold text-ink">{site.name}</p>
        <h1 className="mt-1 text-lg font-semibold text-ink-soft">Sign in to manage coupons</h1>
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
          <Suspense fallback={<div className="skeleton h-56" />}>
            <LoginFormWithNext searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function LoginFormWithNext({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const next = (await searchParams).next;
  return <LoginForm next={typeof next === "string" ? next : "/admin"} />;
}
