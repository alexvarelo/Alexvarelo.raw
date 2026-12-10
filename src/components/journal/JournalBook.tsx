"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Journal, JournalPhoto } from "@/lib/journal";
import { Book } from "./Book";
import { bookFont } from "./font";
import { AUTHOR, IndexRow, yearOf, yearSpan } from "./PageFace";
import { Photo } from "./Photo";

/** Must match the media query in journal.css. */
const BOOK_QUERY = "(min-width: 1000px) and (min-height: 480px)";
const CLOTHS = ["ink", "charcoal", "ochre"];

interface BookProps {
  journals: Journal[];
  cover: JournalPhoto | null;
}

/** Small screens get the books laid out on the table, one under the other. */
function Stack({ journals, cover }: BookProps) {
  const { t } = useLanguage();
  const [from, to] = yearSpan(journals);
  const front =
    cover ?? [...journals].sort((a, b) => b.total - a.total)[0].cover;
  return (
    <div className="jb-stack">
      <div className="jb-cloth jb-stack__cover">
        <div className="jb-cloth__window">
          {front && <Photo photo={front} sizes="80vw" alt="" priority />}
        </div>
        <div className="jb-cloth__title">
          <span>{AUTHOR}</span>
          <small>{t.journal.span(from, to)}</small>
        </div>
      </div>
      <div className="jb-stack__text">
        <h1>{t.journal.heading}</h1>
        <p>{t.journal.intro}</p>
      </div>
      <div className="jb-stack__sheet">
        <h2 className="jb-caps">{t.journal.index}</h2>
        <div className="jb-rows">
          {journals.map((journal) => (
            <IndexRow
              key={journal.id}
              entry={{ journal, page: 0 }}
              href={`#${journal.id}`}
            />
          ))}
        </div>
      </div>
      {journals.map((journal, i) => {
        const href = `/collections/${journal.id}`;
        const photo = journal.cover ?? journal.photos[0];
        return (
          <section key={journal.id} id={journal.id}>
            <Link
              href={href}
              aria-label={journal.title}
              className={`jb-cloth jb-cloth--${CLOTHS[i % 3]} jb-copy`}
              style={{ rotate: `${[0.4, -0.4, 0.25][i % 3]}deg` }}
            >
              <span className="jb-copy__window">
                {photo && <Photo photo={photo} sizes="70vw" alt="" />}
              </span>
              <span className="jb-copy__title">
                <span>{journal.title}</span>
                <span>{yearOf(journal)}</span>
              </span>
            </Link>
            <div className="jb-stack__text">
              <h2>{journal.title}</h2>
              <p className="jb-dim">
                {t.journal.photos(journal.total)}
                <span>{t.journal.date(journal.published)}</span>
              </p>
              {journal.description && <p>{journal.description}</p>}
              <Link href={href} className="jb-link">
                {t.journal.whole}
              </Link>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function JournalBook({ journals, cover }: BookProps) {
  // Both are rendered on the server and CSS shows the right one; the other is dropped on mount.
  const [isBook, setIsBook] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia(BOOK_QUERY);
    const update = () => setIsBook(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <div className={`jb-root ${bookFont.variable}`}>
      {isBook !== false && <Book journals={journals} cover={cover} />}
      {isBook !== true && <Stack journals={journals} cover={cover} />}
    </div>
  );
}

export function JournalUnavailable() {
  const { t } = useLanguage();
  return (
    <div className={`jb-root ${bookFont.variable}`}>
      <p className="jb-empty">{t.journal.unavailable}</p>
    </div>
  );
}
