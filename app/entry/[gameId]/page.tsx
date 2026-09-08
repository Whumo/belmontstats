import { notFound } from "next/navigation";
import { getEntryPageData } from "@/lib/db/entry-page-data";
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
    <main>
      <h1>Enter stats vs. {data.opponent}</h1>
      <p>{data.date}</p>
      <EntryForm gameId={data.gameId} shape={data.shape} roster={data.roster} />
    </main>
  );
}
