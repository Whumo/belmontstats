export default function PublicLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading page content"
      className="space-y-8 pb-10 animate-pulse"
    >
      {/* Hero Skeleton */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-12 md:p-10">
        <div className="space-y-4 md:col-span-7">
          <div className="h-10 w-3/4 rounded-xl bg-gray-200 dark:bg-slate-800" />
          <div className="h-4 w-2/3 rounded-lg bg-gray-100 dark:bg-slate-800/70" />
          <div className="h-12 w-full max-w-xl rounded-xl bg-gray-100 dark:bg-slate-800" />
        </div>
        <div className="md:col-span-5">
          <div className="h-64 w-full rounded-2xl bg-gray-200 dark:bg-slate-800" />
        </div>
      </section>

      {/* Strip Skeleton */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-5 w-40 rounded-lg bg-gray-200 dark:bg-slate-800" />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-xl bg-gray-100 dark:bg-slate-800/80"
            />
          ))}
        </div>
      </section>

      {/* Active Teams Skeleton */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-5 w-36 rounded-lg bg-gray-200 dark:bg-slate-800" />
        <div className="mt-4 flex flex-wrap gap-2.5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-9 w-36 rounded-xl bg-gray-100 dark:bg-slate-800/80"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
