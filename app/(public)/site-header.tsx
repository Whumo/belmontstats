import Link from "next/link";
import { Info, Search, Shield } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AdminLink } from "./admin-link";

/** Sticky nav per docs/1.1/v1-design.md "Header/nav" */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b-2 border-maroon bg-navy text-white shadow-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <Link href="/" className="text-white">
          <Logo size={36} />
        </Link>
        <nav className="font-display flex items-center gap-4 text-xs font-semibold tracking-widest uppercase md:gap-6">
          <Link
            href="/"
            className="py-1 text-gray-300 transition hover:text-maroon-light"
          >
            Home
          </Link>
          <Link
            href="/teams"
            className="flex items-center gap-1.5 py-1 text-gray-300 transition hover:text-maroon-light"
          >
            <Shield size={14} />
            Teams
          </Link>
          <Link
            href="/about"
            className="flex items-center gap-1.5 py-1 text-gray-300 transition hover:text-maroon-light"
          >
            <Info size={14} />
            About
          </Link>
          <Link
            href="/search"
            className="flex items-center gap-1.5 py-1 text-gray-300 transition hover:text-maroon-light"
          >
            <Search size={14} />
            Search
          </Link>
          <AdminLink />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
