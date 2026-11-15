import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntryPageData } from "@/lib/db/entry-page-data";
import { Logo } from "@/components/logo";
import { EntryForm } from "./entry-form";
import { formatDisplayDate } from "@/lib/game/format-date";

export default async function EntryPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const data = await getEntryPageData(gameId);
  if (!data) {
    notFound();
  }

  return (
    <>
      <header className="border-b-2 border-maroon bg-navy px-4 py-3 text-white">
        <Link
          href="/"
          aria-label="Return to Belmont Stats home"
          className="inline-flex transition hover:opacity-90"
        >
          <Logo size={32} />
        </Link>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h1 className="athletic-title text-xl font-bold text-navy">
            Enter stats vs. {data.opponent}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{formatDisplayDate(data.date)}</p>
        </div>
        <EntryForm
          gameId={data.gameId}
          shape={data.shape}
          sport={data.sport}
          roster={data.roster}
        />
      </main>
    </>
  );
}
