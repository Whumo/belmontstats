export default function SearchLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading AI search"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-9 w-48 rounded-xl bg-gray-200 dark:bg-slate-800" />
        <div className="h-4 w-80 rounded-lg bg-gray-100 dark:bg-slate-800/70" />
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-12 w-full rounded-xl bg-gray-100 dark:bg-slate-800" />
        <div className="mt-6 h-48 w-full rounded-xl bg-gray-50 dark:bg-slate-800/50" />
      </div>
    </main>
  );
}
