import { APP_CONFIG } from "@/constants/app";
import type { Collection, Photo } from "@/apis/generated/model";

/**
 * Server-side data for the journeys journal. The Unsplash key allows very few requests per hour,
 * so every response is kept in Next's data cache and shared by all visitors.
 */
const REVALIDATE = 60 * 60 * 6;
/** Plates each collection gets inside the book; the series page shows all of them. */
const BOOK_PHOTOS = 10;

export interface JournalPhoto {
  id: string;
  /** Unsplash "raw" url; sizes are added with photoSrc(). */
  raw: string;
  ratio: number;
  color: string;
  caption: string;
}

export interface Journal {
  id: string;
  title: string;
  description: string;
  published: string;
  total: number;
  cover: JournalPhoto | null;
  photos: JournalPhoto[];
}

async function unsplash<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.unsplash.com${path}`, {
    headers: {
      Authorization: `Client-ID ${process.env.NEXT_PUBLIC_UNSPLASH_AUTH_KEY}`,
    },
    next: { revalidate: REVALIDATE },
  });
  if (!res.ok) throw new Error(`Unsplash ${res.status} on ${path}`);
  return res.json();
}

const toPhoto = (p: Photo): JournalPhoto => {
  const text = (p.description || p.alt_description || "").trim();
  return {
    id: p.id ?? "",
    raw: p.urls?.raw ?? "",
    ratio: p.width && p.height ? p.width / p.height : 2 / 3,
    color: p.color ?? "#b9b7b0",
    caption: text.charAt(0).toUpperCase() + text.slice(1),
  };
};

const EMOJI = new RegExp(
  "[\\p{Extended_Pictographic}\\u{FE0F}\\u{200D}]",
  "gu",
);

/** Titles are set in a book face, so the emoji some collections carry are left out. */
const cleanTitle = (title: string) =>
  title.replace(EMOJI, "").replace(/\s+/g, " ").trim() || title;

const toJournal = (c: Collection, photos: Photo[]): Journal => ({
  id: c.id,
  title: cleanTitle(c.title),
  description: c.description?.trim() ?? "",
  published: c.published_at,
  total: c.total_photos,
  cover: c.cover_photo ? toPhoto(c.cover_photo) : null,
  photos: photos.map(toPhoto).filter((p) => p.id && p.raw),
});

const listCollections = () =>
  unsplash<Collection[]>(
    `/users/${APP_CONFIG.unsplash.username}/collections?per_page=30`,
  );

/** Every collection with the photos the book prints. */
export async function getJournals(): Promise<Journal[]> {
  const collections = (await listCollections()).filter(
    (c) => c.total_photos > 0,
  );
  return Promise.all(
    collections.map(async (c) => {
      try {
        const photos = await unsplash<Photo[]>(
          `/collections/${c.id}/photos?per_page=${BOOK_PHOTOS}`,
        );
        return toJournal(c, photos);
      } catch (error) {
        // Out of requests: the list already carries a few previews, print those.
        console.error(error);
        return toJournal(c, c.preview_photos ?? []);
      }
    }),
  );
}

/** The photo chosen for the front of the book, or null to fall back to a collection's cover. */
export async function getBookCover(): Promise<JournalPhoto | null> {
  try {
    return toPhoto(
      await unsplash<Photo>(`/photos/${APP_CONFIG.unsplash.journalCover}`),
    );
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** One collection with all its photos, plus the one that follows it in the book. */
export async function getJournal(
  id: string,
): Promise<{ journal: Journal; next: Journal | null } | null> {
  const collections = await listCollections();
  const index = collections.findIndex((c) => c.id === id);
  if (index < 0) return null;

  const collection = collections[index];
  const pages = Math.ceil(collection.total_photos / 30);
  const photos = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      unsplash<Photo[]>(`/collections/${id}/photos?per_page=30&page=${i + 1}`),
    ),
  );
  const following = collections[(index + 1) % collections.length];
  return {
    journal: toJournal(collection, photos.flat()),
    next: following.id === id ? null : toJournal(following, []),
  };
}
