import type { Metadata } from "next";
import { APP_CONFIG } from "@/constants/app";
import { getBookCover, getJournals } from "@/lib/journal";
import {
  JournalBook,
  JournalUnavailable,
} from "@/components/journal/JournalBook";

// Rendered per request, but Unsplash's answers come from the data cache (see lib/journal).
// That way a failed request is never baked into the page.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Journeys · ${APP_CONFIG.title}` };

export default async function CollectionsPage() {
  const [journals, cover] = await Promise.all([
    getJournals().catch((error) => {
      console.error(error);
      return [];
    }),
    getBookCover(),
  ]);
  return journals.length ? (
    <JournalBook journals={journals} cover={cover} />
  ) : (
    <JournalUnavailable />
  );
}
