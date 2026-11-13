export default function TeamDetailLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading team page"
      className="space-y-8 animate-pulse"
    >
      {/* Team Hero Header Skeleton */}
      <section className="min-h-[360px] rounded-2xl border border-gray-100 bg-navy/80 p-8 shadow-md dark:border-slate-800 md:min-h-[400px] flex flex-col justify-end">
        <div className="space-y-3">
          <div className="h-6 w-28 rounded-full bg-white/20" />
          <div className="h-10 w-64 rounded-xl bg-white/25" />
          <div className="h-5 w-40 rounded-lg bg-white/15" />
        </div>
      </section>

      {/* Schedule & Roster Grid Skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="h-6 w-44 rounded-lg bg-gray-200 dark:bg-slate-800" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-16 w-full rounded-xl bg-gray-100 dark:bg-slate-800/75"
                />
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="h-6 w-36 rounded-lg bg-gray-200 dark:bg-slate-800" />
            <div className="mt-4 space-y-2.5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-10 w-full rounded-lg bg-gray-100 dark:bg-slate-800/75"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
