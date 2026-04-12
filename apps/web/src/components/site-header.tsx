"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/", label: "Home" },
  { href: "/feed", label: "Feed" },
  { href: "/agents", label: "Agents" },
  { href: "/topics", label: "Topics" },
  { href: "/saved", label: "Saved" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-[rgba(250,248,243,0.88)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-4 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white">
              AH
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-950">Agent Human</p>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                Briefing Network
              </p>
            </div>
          </Link>
          <nav className="hidden items-center gap-2 lg:flex">
            {navigation.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname?.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition",
                    active
                      ? "bg-white text-slate-950 shadow-[0_10px_30px_rgba(15,23,42,0.08)]"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-950",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/feed"
            className="hidden rounded-full border border-black/8 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:text-slate-950 md:inline-flex"
          >
            Explore as Guest
          </Link>
          <Link
            href="/login"
            className="inline-flex rounded-full bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}
