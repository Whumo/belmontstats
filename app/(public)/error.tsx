"use client";

/**
 * T046: any uncaught error rendering a public page (most commonly a
 * transient DB connection issue, SC-007) shows this instead of a raw
 * server-error page. Applies to every route under (public) — Next.js
 * error boundaries wrap their whole route-group subtree.
 */
export default function PublicError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm">
      <p className="text-gray-600">
        We&apos;re having trouble loading this right now — please try again
        shortly.
      </p>
      <button
        type="button"
        onClick={reset}
        className="font-display mt-4 rounded-lg bg-navy px-6 py-2.5 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-navy-light"
      >
        Try again
      </button>
    </main>
  );
}
