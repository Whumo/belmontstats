export default function AboutLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading about page"
      className="space-y-6 animate-pulse"
    >
      <section className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-9 w-64 rounded-xl bg-gray-200 dark:bg-slate-800" />
        <div className="mt-4 space-y-2.5">
          <div className="h-4 w-full rounded bg-gray-100 dark:bg-slate-800/70" />
          <div className="h-4 w-5/6 rounded bg-gray-100 dark:bg-slate-800/70" />
          <div className="h-4 w-3/4 rounded bg-gray-100 dark:bg-slate-800/70" />
        </div>
      </section>
    </main>
  );
}
