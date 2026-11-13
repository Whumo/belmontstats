export default function AthleteLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading athlete profile"
      className="space-y-6 animate-pulse"
    >
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-8 w-56 rounded-xl bg-gray-200 dark:bg-slate-800" />
        <div className="mt-2 h-4 w-36 rounded bg-gray-100 dark:bg-slate-800/70" />
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-6 w-44 rounded-lg bg-gray-200 dark:bg-slate-800" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 w-full rounded-xl bg-gray-100 dark:bg-slate-800/75"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
