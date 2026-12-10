"use client";

import {
  CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import type { Photo as ApiPhoto } from "@/apis/generated/model";
import { useImageNavigation } from "@/contexts/ImageNavigationContext";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Journal, JournalPhoto } from "@/lib/journal";
import { bookFont } from "./font";
import { yearOf } from "./PageFace";
import { Photo } from "./Photo";
import { clamp, glideTo, prefersReducedMotion } from "./scroll";

const WIDE_QUERY = "(min-width: 1000px) and (min-height: 480px)";
const isomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const two = (n: number) => String(n).padStart(2, "0");

/** Plate height as a share of the window: tall pictures fill the wall, wide ones alternate. */
const plateHeight = (p: JournalPhoto, i: number) =>
  p.ratio < 1 ? (i % 4 === 3 ? 50 : 71) : i % 3 === 1 ? 34 : 54;

function MiniCover({ journal }: { journal: Journal }) {
  const photo = journal.cover ?? journal.photos[0];
  return (
    <div className="jb-cloth js-mini">
      <span>{photo && <Photo photo={photo} sizes="160px" alt="" />}</span>
    </div>
  );
}

/** One collection on a wall that slides sideways as the page is scrolled. */
export function Series({
  journal,
  next,
}: {
  journal: Journal;
  next: Journal | null;
}) {
  const { t } = useLanguage();
  const { setImageNavigation } = useImageNavigation();
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(-1);
  const { photos } = journal;

  isomorphicLayoutEffect(() => {
    const root = rootRef.current!;
    const track = trackRef.current!;
    const query = window.matchMedia(WIDE_QUERY);
    const reduced = prefersReducedMotion();
    let raf = 0;
    let before = 0;
    let x = -1;

    const place = () => {
      track.style.transform = query.matches ? `translateX(${-x}px)` : "";
      const middle = window.innerWidth * 0.6;
      let current = -1;
      plateRefs.current.forEach((el, i) => {
        if (el && el.offsetLeft - x < middle) current = i;
      });
      setActive(query.matches ? current : -1);
    };
    const goal = () =>
      clamp(
        window.scrollY - root.offsetTop,
        0,
        Math.max(0, track.scrollWidth - window.innerWidth),
      );
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      const to = goal();
      x += (to - x) * (1 - Math.exp(-dt * 10));
      if (reduced || Math.abs(to - x) < 0.3) x = to;
      place();
      if (x !== to) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf) return;
      before = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const measure = () => {
      root.style.height = query.matches
        ? `${track.scrollWidth - window.innerWidth + window.innerHeight}px`
        : "";
      x = goal();
      place();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("scroll", start, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", start);
      window.removeEventListener("resize", measure);
    };
  }, [journal]);

  const goTo = useCallback((i: number) => {
    const el = plateRefs.current[i];
    if (!el) return;
    const root = rootRef.current!;
    const wide = window.matchMedia(WIDE_QUERY).matches;
    const top = wide
      ? root.offsetTop +
        el.offsetLeft -
        (window.innerWidth - el.offsetWidth) / 2
      : el.getBoundingClientRect().top + window.scrollY - 90;
    glideTo(top, 1100);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      goTo(clamp(active + step, 0, photos.length - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, goTo, photos.length]);

  return (
    <div className={`jb-root ${bookFont.variable}`}>
      <div ref={rootRef} className="js">
        <div className="js-stage">
          <div ref={trackRef} className="js-track">
            <section className="js-intro">
              <h1>{journal.title}</h1>
              <p className="jb-dim">
                {t.journal.photos(journal.total)}
                <span>{yearOf(journal)}</span>
              </p>
              <MiniCover journal={journal} />
              {journal.description && (
                <p className="js-lead">{journal.description}</p>
              )}
              <dl>
                <dt>{t.journal.published}</dt>
                <dd>{t.journal.date(journal.published)}</dd>
                <dt>{t.journal.pictures}</dt>
                <dd>{journal.total}</dd>
                <dt>{t.journal.source}</dt>
                <dd>
                  <a
                    href={`https://unsplash.com/collections/${journal.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Unsplash
                  </a>
                </dd>
              </dl>
            </section>

            <section className="js-index">
              <h2>
                {t.journal.index} <span>{t.journal.hint}</span>
              </h2>
              <ol
                style={
                  {
                    "--cols": Math.max(3, Math.ceil(photos.length / 4)),
                  } as CSSProperties
                }
              >
                {photos.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => goTo(i)}>
                      <span
                        className="js-index__thumb"
                        style={{ aspectRatio: p.ratio }}
                      >
                        <Photo photo={p} sizes="140px" alt="" />
                      </span>
                      <span className="js-index__label">
                        <b>{two(i + 1)}</b>
                        <span>{p.caption || t.untitled}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            {photos.map((p, i) => (
              <figure
                key={p.id}
                ref={(el) => {
                  plateRefs.current[i] = el;
                }}
                className="js-plate"
                style={
                  {
                    "--ph": plateHeight(p, i),
                    "--ratio": p.ratio,
                  } as CSSProperties
                }
              >
                <Link
                  href={`/image/${p.id}`}
                  onClick={() => setImageNavigation(photos as ApiPhoto[])}
                >
                  <Photo
                    photo={p}
                    sizes="(min-width: 1000px) 55vw, 100vw"
                    priority={i === 0}
                  />
                </Link>
                <figcaption>
                  <b>{two(i + 1)}</b>
                  <span>{p.caption || t.untitled}</span>
                </figcaption>
              </figure>
            ))}

            <section className="js-next">
              {next && (
                <Link href={`/collections/${next.id}`}>
                  <MiniCover journal={next} />
                  <p className="jb-dim">{t.journal.nextSeries}</p>
                  <h2>{next.title}</h2>
                  <span className="jb-link">{t.journal.openSeries}</span>
                </Link>
              )}
              <Link
                href={`/collections#${journal.id}`}
                className="jb-link js-back"
              >
                {t.journal.backToBook}
              </Link>
            </section>
          </div>

          <div className="js-bar">
            <span>{journal.title}</span>
            <div className="js-strip">
              {photos.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`${two(i + 1)} ${p.caption}`}
                  aria-current={i === active}
                  style={{ aspectRatio: p.ratio }}
                  onClick={() => goTo(i)}
                >
                  <Photo photo={p} sizes="40px" alt="" />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => glideTo(0, 1100)}>
              {active < 0
                ? t.journal.index
                : t.journal.position(active + 1, photos.length)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
