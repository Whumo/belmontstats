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
    <main>
      <p>
        We&apos;re having trouble loading this right now — please try again
        shortly.
      </p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
