import type { Journal, JournalPhoto } from "@/lib/journal";

export type BookPage =
  | { kind: "cover"; photo: JournalPhoto | null }
  | { kind: "frontispiece"; photo: JournalPhoto | null }
  | { kind: "title" }
  | { kind: "index"; entries: IndexEntry[]; first: boolean }
  | { kind: "opener"; journal: Journal }
  | { kind: "bleed" | "plate" | "small"; journal: Journal; photo: JournalPhoto }
  | { kind: "pair" | "grid"; journal: Journal; photos: JournalPhoto[] }
  | {
      kind: "across";
      journal: Journal;
      photo: JournalPhoto;
      side: "l" | "r";
    }
  | { kind: "blank" }
  | { kind: "colophon" }
  | { kind: "back" };

export interface IndexEntry {
  journal: Journal;
  /** Position of the opener in the book. */
  page: number;
}

const INDEX_ROWS = 8;
const MAX_PLATE_PAGES = 7;

/**
 * Lays one collection out. `start` is the opener's position: odd pages fall on the left of a
 * spread, which is where a picture that crosses the fold has to begin.
 */
function composeJournal(journal: Journal, start: number): BookPage[] {
  const pages: BookPage[] = [{ kind: "opener", journal }];
  const queue = [...journal.photos];
  const wide = (p: JournalPhoto) => p.ratio > 1.25;
  const take = (test: typeof wide) => {
    const i = queue.findIndex(test);
    return i < 0 ? undefined : queue.splice(i, 1)[0];
  };
  const tall = (p: JournalPhoto) => p.ratio < 0.9;

  let crossed = false;
  let gridded = false;
  let turn = 0;

  while (queue.length && pages.length <= MAX_PLATE_PAGES) {
    const onLeft = (start + pages.length) % 2 === 1;

    if (onLeft && !crossed) {
      const photo = take(wide);
      if (photo) {
        pages.push(
          { kind: "across", journal, photo, side: "l" },
          { kind: "across", journal, photo, side: "r" },
        );
        crossed = true;
        continue;
      }
    }
    if (turn > 0 && !gridded && queue.length >= 5) {
      pages.push({ kind: "grid", journal, photos: queue.splice(0, 4) });
      gridded = true;
      turn++;
      continue;
    }
    if (turn % 3 === 2 && queue.filter(tall).length >= 2) {
      pages.push({
        kind: "pair",
        journal,
        photos: [take(tall)!, take(tall)!],
      });
      turn++;
      continue;
    }
    const photo = queue.shift()!;
    const kind = tall(photo)
      ? turn % 2 === 0
        ? "bleed"
        : "plate"
      : turn % 3 === 1
        ? "small"
        : "plate";
    pages.push({ kind, journal, photo });
    turn++;
  }
  return pages;
}

/** The whole book, in reading order: page 0 is the front cover and the last one the back cover. */
export function composeBook(
  journals: Journal[],
  cover: JournalPhoto | null,
): BookPage[] {
  const bySize = [...journals].sort((a, b) => b.total - a.total);
  const pages: BookPage[] = [
    { kind: "cover", photo: cover ?? bySize[0]?.cover ?? null },
    { kind: "frontispiece", photo: bySize[1]?.cover ?? null },
    { kind: "title" },
  ];

  const indexPages = Math.max(1, Math.ceil(journals.length / INDEX_ROWS));
  const indexes: IndexEntry[][] = Array.from({ length: indexPages }, () => []);
  indexes.forEach((entries, i) =>
    pages.push({ kind: "index", entries, first: i === 0 }),
  );

  journals.forEach((journal, i) => {
    indexes[Math.floor(i / INDEX_ROWS)].push({ journal, page: pages.length });
    pages.push(...composeJournal(journal, pages.length));
  });

  // The colophon is printed on the inside of the back board, so it has to fall on the right.
  if (pages.length % 2 === 1) pages.push({ kind: "blank" });
  pages.push({ kind: "colophon" }, { kind: "back" });
  return pages;
}

/** How many leaves have to be turned for a page to be on show. */
export const turnsToPage = (page: number) => Math.ceil(page / 2);
