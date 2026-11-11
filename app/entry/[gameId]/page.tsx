import { notFound } from "next/navigation";
import { getEntryPageData } from "@/lib/db/entry-page-data";
import { Logo } from "@/components/logo";
import { EntryForm } from "./entry-form";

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
        <Logo size={32} />
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h1 className="athletic-title text-xl font-bold text-navy">
            Enter stats vs. {data.opponent}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{data.date}</p>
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
