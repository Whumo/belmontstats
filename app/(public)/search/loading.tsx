export default function SearchLoading() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Loading search"
      className="mx-auto grid max-w-[760px] gap-3"
    >
      <div className="h-[170px] rounded-[var(--r-panel)] bg-[var(--panel)]" />
      <div className="h-24 rounded-[var(--r-panel)] bg-[var(--panel)]" />
    </main>
  );
}
