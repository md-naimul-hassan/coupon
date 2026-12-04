import type { Metadata } from "next";
import { site } from "@/src/lib/site";

export const metadata: Metadata = {
  title: { default: `${site.name} admin`, template: `%s | ${site.name} admin` },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-full flex-1 flex-col bg-paper">{children}</div>;
}
