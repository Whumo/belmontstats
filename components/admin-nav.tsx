"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

/**
 * Persistent admin nav bar (FR-040, FR-044, FR-045, T010): desktop shows
 * the full horizontal link row inline in the header; mobile collapses to
 * a hamburger toggle that opens the same links in a `<dialog>` — reusing
 * the native `<dialog>` element for its built-in focus-trap and
 * Escape-to-close behavior, the same pattern already established by
 * `EditGameButton`/`RevokePinButton`, rather than hand-rolling focus
 * management for FR-045's requirements.
 */
export interface AdminNavLink {
  href: string;
  label: string;
}

export function AdminNav({ links }: { links: AdminNavLink[] }) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function openMenu() {
    setOpen(true);
    dialogRef.current?.showModal();
  }

  function closeMenu() {
    setOpen(false);
    dialogRef.current?.close();
  }

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <>
      <nav className="font-display hidden items-center gap-6 text-xs font-semibold tracking-widest uppercase md:flex">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`border-b-2 py-1 transition ${
              isActive(link.href)
                ? "border-maroon text-white"
                : "border-transparent text-gray-300 hover:text-maroon-light"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <button
        type="button"
        onClick={openMenu}
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="admin-nav-menu"
        className="flex h-10 w-10 items-center justify-center rounded-lg text-white md:hidden"
      >
        <Menu size={22} />
      </button>

      <dialog
        id="admin-nav-menu"
        ref={dialogRef}
        onClose={() => setOpen(false)}
        className="m-0 mt-0 w-full max-w-none border-b-2 border-maroon bg-navy p-0 text-white backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-display text-xs font-semibold tracking-widest text-gray-300 uppercase">
            Menu
          </span>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-white"
          >
            <X size={22} />
          </button>
        </div>
        <nav className="font-display flex flex-col px-2 pb-2 text-sm font-semibold tracking-widest uppercase">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={closeMenu}
              className={`flex min-h-11 items-center rounded-lg px-3 transition ${
                isActive(link.href)
                  ? "bg-navy-light text-white"
                  : "text-gray-300 hover:bg-navy-light hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </dialog>
    </>
  );
}
