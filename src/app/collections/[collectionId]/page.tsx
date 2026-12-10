import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { APP_CONFIG } from "@/constants/app";
import { getJournal } from "@/lib/journal";
import { JournalUnavailable } from "@/components/journal/JournalBook";
import { Series } from "@/components/journal/Series";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { collectionId: string };
}

// Shares its (memoised) requests with the page below.
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const result = await getJournal(params.collectionId).catch(() => null);
  return result
    ? { title: `${result.journal.title} · ${APP_CONFIG.title}` }
    : {};
}

export default async function CollectionPage({ params }: PageProps) {
  const result = await getJournal(params.collectionId).catch((error) => {
    console.error(error);
    return undefined;
  });
  if (result === null) notFound();
  if (!result) return <JournalUnavailable />;
  return (
    <Series
      key={result.journal.id}
      journal={result.journal}
      next={result.next}
    />
  );
}
