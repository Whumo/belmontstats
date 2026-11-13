export default function TeamsLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading teams"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-8 w-48 rounded-xl bg-gray-200 dark:bg-slate-800" />
        <div className="h-4 w-80 rounded-lg bg-gray-100 dark:bg-slate-800/70" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 8 }).map((_, idx) => (
          <section
            key={idx}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="h-4 w-32 rounded bg-gray-200 dark:bg-slate-800" />
            <div className="mt-3 space-y-2">
              <div className="h-12 w-full rounded-xl bg-gray-100 dark:bg-slate-800/70" />
              <div className="h-12 w-full rounded-xl bg-gray-100 dark:bg-slate-800/70" />
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
