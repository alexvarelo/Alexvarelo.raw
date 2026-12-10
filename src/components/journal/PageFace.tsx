import Link from "next/link";
import type { Dispatch, MouseEventHandler } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Journal } from "@/lib/journal";
import type { BookPage, IndexEntry } from "./compose";
import { Photo } from "./Photo";

export const AUTHOR = "Alejandro Varela";
export const yearOf = (j: Journal) => new Date(j.published).getFullYear();

export function yearSpan(journals: Journal[]): [number, number] {
  const years = journals.map(yearOf);
  return [Math.min(...years), Math.max(...years)];
}

interface FaceProps {
  page: BookPage;
  number: number;
  years: [number, number];
  onOpen: Dispatch<number>;
  indexPage: number;
}

const PLATE_SIZES = "(min-width: 1000px) 42vw, 90vw";

export function IndexRow({
  entry,
  href,
  number,
  onClick,
}: {
  entry: IndexEntry;
  href: string;
  number?: number;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const { t } = useLanguage();
  const { journal } = entry;
  const thumb = journal.cover ?? journal.photos[0];
  return (
    <a href={href} className="jb-row" onClick={onClick}>
      <span className="jb-row__thumb">
        {thumb && <Photo photo={thumb} sizes="60px" alt="" />}
      </span>
      <span className="jb-row__title">{journal.title}</span>
      <span className="jb-row__meta">{t.journal.photos(journal.total)}</span>
      <span className="jb-row__meta">{yearOf(journal)}</span>
      {number !== undefined && <span className="jb-row__page">{number}</span>}
    </a>
  );
}

/** What is printed on one page. The same face is drawn again on every strip of a turning leaf. */
export function PageFace({
  page,
  number,
  years,
  onOpen,
  indexPage,
}: FaceProps) {
  const { t } = useLanguage();
  const side = number % 2 === 0 ? "l" : "r"; // `number` is 1-based
  const span = t.journal.span(years[0], years[1]);

  if (page.kind === "cover") {
    return (
      <div className="jb-face jb-cloth">
        <div className="jb-cloth__window">
          {page.photo && (
            <Photo photo={page.photo} sizes={PLATE_SIZES} alt="" priority />
          )}
        </div>
        <div className="jb-cloth__title">
          <span>{AUTHOR}</span>
          <small>{span}</small>
        </div>
      </div>
    );
  }
  if (page.kind === "back") {
    return (
      <div className="jb-face jb-cloth jb-cloth--back">
        <small>alexvarelo.raw</small>
      </div>
    );
  }

  const journal = "journal" in page ? page.journal : undefined;
  const folio = (
    <div className={`jb-folio jb-folio--${side}`}>
      <span>{number}</span>
      {page.kind === "index" && <span>{t.journal.index}</span>}
      {journal && page.kind !== "opener" && <span>{journal.title}</span>}
    </div>
  );
  const seriesHref = journal ? `/collections/${journal.id}` : "";
  const plateLink = journal && (
    <Link className="jb-plate-link" href={seriesHref}>
      <span>{t.journal.seeAll(journal.total)}</span>
    </Link>
  );

  let body = null;
  switch (page.kind) {
    case "frontispiece":
      body = page.photo && (
        <figure className="jb-figure jb-figure--low">
          <Photo photo={page.photo} sizes="30vw" />
          <figcaption>{page.photo.caption}</figcaption>
        </figure>
      );
      break;
    case "title":
      body = (
        <div className="jb-text">
          <p>{AUTHOR}</p>
          <p className="jb-dim">{span}</p>
          <div className="jb-grow" />
          <h1>{t.journal.heading}</h1>
          <p className="jb-measure">{t.journal.intro}</p>
          <div className="jb-links">
            <button
              type="button"
              className="jb-link"
              onClick={() => onOpen(indexPage)}
            >
              {t.journal.index}
            </button>
            <Link href="/gallery" className="jb-link">
              {t.nav.gallery}
            </Link>
          </div>
        </div>
      );
      break;
    case "index":
      body = (
        <div className="jb-text jb-text--index">
          {/* Second page of the index keeps the rows aligned with the first */}
          <h2 className="jb-caps" aria-hidden={!page.first}>
            {page.first ? t.nav.journeys : " "}
          </h2>
          <div className="jb-rows">
            {page.entries.map((entry) => (
              <IndexRow
                key={entry.journal.id}
                entry={entry}
                number={entry.page + 1}
                href={`#${entry.journal.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpen(entry.page);
                }}
              />
            ))}
          </div>
        </div>
      );
      break;
    case "opener":
      body = (
        <div className="jb-text jb-text--opener">
          <h2>{page.journal.title}</h2>
          <p className="jb-dim">
            {t.journal.photos(page.journal.total)}
            <span>{t.journal.date(page.journal.published)}</span>
          </p>
          <div className="jb-grow" />
          {page.journal.description && (
            <p className="jb-measure">{page.journal.description}</p>
          )}
          <div className="jb-links">
            <Link href={seriesHref} className="jb-link">
              {t.journal.whole}
            </Link>
          </div>
        </div>
      );
      break;
    case "bleed":
      body = (
        <div className="jb-bleed">
          <Photo photo={page.photo} sizes={PLATE_SIZES} />
          {plateLink}
        </div>
      );
      break;
    case "plate":
    case "small":
      body = (
        <figure
          className={`jb-figure jb-figure--${page.kind}`}
          style={{
            // Tall pictures are limited by the page height, wide ones by its width
            width:
              page.kind === "plate"
                ? Math.min(430, 500 * page.photo.ratio)
                : 270,
          }}
        >
          <Photo photo={page.photo} sizes={PLATE_SIZES} />
          <figcaption>{page.photo.caption}</figcaption>
          {plateLink}
        </figure>
      );
      break;
    case "pair":
    case "grid":
      body = (
        <div className={`jb-${page.kind}`}>
          {page.photos.map((p) => (
            <Photo key={p.id} photo={p} sizes="22vw" />
          ))}
          {plateLink}
        </div>
      );
      break;
    case "across":
      body = (
        <div
          className={`jb-across jb-across--${page.side}`}
          style={{ aspectRatio: page.photo.ratio / 2 }}
        >
          <Photo
            photo={page.photo}
            sizes="80vw"
            alt={page.side === "l" ? page.photo.caption : ""}
          />
          {page.side === "r" && <p>{page.photo.caption}</p>}
          {plateLink}
        </div>
      );
      break;
    case "colophon":
      body = (
        <div className="jb-text">
          <div className="jb-grow" />
          <p className="jb-measure">{t.footer}</p>
          <div className="jb-links">
            <button
              type="button"
              className="jb-link"
              onClick={() => onOpen(indexPage)}
            >
              {t.journal.backToIndex}
            </button>
            <button type="button" className="jb-link" onClick={() => onOpen(0)}>
              {t.journal.close}
            </button>
          </div>
        </div>
      );
      break;
  }

  const bare = page.kind === "bleed" || page.kind === "frontispiece";
  return (
    <div className={`jb-face jb-paper jb-paper--${side}`}>
      {!bare && page.kind !== "blank" && page.kind !== "title" && folio}
      {body}
    </div>
  );
}
