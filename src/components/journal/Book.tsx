"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Journal, JournalPhoto } from "@/lib/journal";
import { BookPage, composeBook, turnsToPage } from "./compose";
import { PageFace, yearSpan } from "./PageFace";
import { clamp, glideTo, prefersReducedMotion, smootherstep } from "./scroll";

/** Page size in design units; the whole book is scaled to fit the window. */
const PAGE_W = 560;
const PAGE_H = 683;
/** Share of the window height scrolled per leaf. Keep in sync with `.jb` height. */
const STEP = 0.9;

/** A turning leaf is drawn as hinged strips, narrow at the spine where paper bends the most. */
const STRIPS = [0.07, 0.09, 0.13, 0.17, 0.23, 0.31];
const BEND = [0, 0.07, 0.11, 0.17, 0.26, 0.39];
const MAX_BEND = 24;

const TURN_MS = 800;
const STAGGER_MS = 120;

const isomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

interface LeafNodes {
  flats: HTMLElement[];
  strips: HTMLElement[][];
}

interface Riffle {
  from: number;
  to: number;
  leaves: number[];
  start: number | null;
}

function Leaf({
  index,
  bend,
  render,
  register,
}: {
  index: number;
  bend: boolean;
  // eslint-disable-next-line no-unused-vars -- core rule misreads names in function types
  render: (page: number) => React.ReactNode;
  // eslint-disable-next-line no-unused-vars -- core rule misreads names in function types
  register: (index: number, nodes: LeafNodes | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  isomorphicLayoutEffect(() => {
    const root = ref.current!;
    const all = (s: string) =>
      Array.from(root.querySelectorAll<HTMLElement>(s));
    register(index, {
      flats: all(":scope > .jb-page--flat"),
      strips: [
        all(":scope > [data-strip='0']"),
        all(":scope > [data-strip='1']"),
      ],
    });
    return () => register(index, null);
  }, [index, bend, register]);

  return (
    <div ref={ref} className="jb-leaf">
      {[0, 1].map((side) => (
        <div key={side} className="jb-page jb-page--flat">
          {render(index * 2 + side)}
          <i className={`jb-shade jb-shade--${side ? "l" : "r"}`} />
        </div>
      ))}
      {bend &&
        [0, 1].map((side) =>
          STRIPS.map((_, i) => (
            <div
              key={`${side}${i}`}
              data-strip={side}
              className="jb-page jb-page--strip"
              aria-hidden="true"
            >
              {render(index * 2 + side)}
              <i className={`jb-bow jb-bow--${side ? "l" : "r"}`} />
            </div>
          )),
        )}
    </div>
  );
}

export function Book({
  journals,
  cover,
}: {
  journals: Journal[];
  cover: JournalPhoto | null;
}) {
  const { t } = useLanguage();
  const pages = useMemo<BookPage[]>(
    () => composeBook(journals, cover),
    [journals, cover],
  );
  const years = useMemo(() => yearSpan(journals), [journals]);
  const leafCount = pages.length / 2;
  const last = leafCount - 1;
  const indexPage = pages.findIndex((p) => p.kind === "index");

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<number, LeafNodes>());
  const pos = useRef(0);
  const riffle = useRef<Riffle | null>(null);
  const wake = useRef<() => void>(() => {});
  const cancelGlide = useRef<(() => void) | null>(null);
  const gliding = useRef(false);

  const [center, setCenter] = useState(0);
  const [extra, setExtra] = useState<number[]>([]);

  const register = useCallback((i: number, n: LeafNodes | null) => {
    if (n) nodes.current.set(i, n);
    else nodes.current.delete(i);
  }, []);

  /** Puts every mounted leaf where the current position says it should be. */
  const draw = useCallback(
    (now: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      const h = Math.max(
        200,
        Math.min(vh - 174, ((vw - 84) * PAGE_H) / (PAGE_W * 2), 940),
      );
      const k = h / PAGE_H;
      const w = PAGE_W * k;
      const y = vh / 2 - PAGE_H / 2;

      const rif = riffle.current;
      const angleOf = (i: number) => {
        if (rif && rif.start !== null) {
          const forward = rif.to > rif.from;
          const order = rif.leaves.indexOf(i);
          if (order >= 0) {
            const e = clamp((now - rif.start - order * STAGGER_MS) / TURN_MS);
            return 180 * (forward ? smootherstep(e) : 1 - smootherstep(e));
          }
          if (i < Math.min(rif.from, rif.to)) return 180;
          if (i >= Math.max(rif.from, rif.to)) return 0;
          const half = (rif.leaves.length * STAGGER_MS + TURN_MS) / 2;
          return now - rif.start > half === forward ? 180 : 0;
        }
        return 180 * smootherstep(clamp((pos.current - i - 0.1) / 0.8));
      };

      const opened = angleOf(0) / 180;
      const closed = angleOf(last) / 180;
      const x = vw / 2 - (w / 2) * (1 - opened) + (w / 2) * closed;

      let lowestTurning = Infinity;
      let highestTurning = -1;
      const angles = new Map<number, number>();
      nodes.current.forEach((_, i) => {
        const a = angleOf(i);
        angles.set(i, a);
        if (a > 0.01 && a < 179.99) {
          lowestTurning = Math.min(lowestTurning, i);
          highestTurning = Math.max(highestTurning, i);
        }
      });

      // Which leaf is the first one still lying on the right
      let firstUnturned = leafCount;
      angles.forEach((a, i) => {
        if (a < 90) firstUnturned = Math.min(firstUnturned, i);
      });

      const base = `translate(${x}px, ${y}px) perspective(${w * 3}px)`;
      const flip = `translateX(${w / 2}px) rotateY(180deg) translateX(${-w / 2}px)`;

      nodes.current.forEach(({ flats, strips }, i) => {
        const a = angles.get(i)!;
        const rad = (a * Math.PI) / 180;
        const turning = a > 0.01 && a < 179.99;
        const bending = turning && strips[0].length > 0;
        const z = turning
          ? leafCount * 2 + (a < 90 ? leafCount - i : i)
          : a < 90
            ? leafCount - i
            : i + 1;

        flats.forEach((el, side) => {
          const style = el.style;
          style.visibility = bending ? "hidden" : "visible";
          style.zIndex = String(z);
          style.transform = `${base} rotateY(${-a}deg) ${side ? flip : ""} scale(${k})`;
          el.inert =
            turning || (side ? i !== firstUnturned - 1 : i !== firstUnturned);

          // The leaf in the air darkens the page underneath it
          let shade = 0;
          let reach = 0;
          const over =
            !side && i === highestTurning + 1
              ? angles.get(highestTurning)
              : side && i === lowestTurning - 1
                ? angles.get(lowestTurning)
                : undefined;
          if (over !== undefined) {
            const cos = Math.cos((over * Math.PI) / 180) * (side ? -1 : 1);
            reach = Math.max(0, cos);
            shade = reach * Math.sin((over * Math.PI) / 180) + reach * 0.35;
          }
          style.setProperty("--shade", shade.toFixed(3));
          style.setProperty("--reach", `${(reach * 100).toFixed(1)}%`);
        });

        // The free edge leads when the leaf lifts and trails when it lands
        const bendDeg = bending
          ? -MAX_BEND * Math.cos(rad) * Math.min(1, Math.sin(rad) * 4)
          : 0;
        strips.forEach((faces, side) => {
          let chain = `${base} rotateY(${-a}deg)`;
          let offset = 0;
          faces.forEach((el, j) => {
            if (!bending) {
              el.style.visibility = "hidden";
              return;
            }
            if (j > 0) {
              chain += ` translateX(${STRIPS[j - 1] * w}px) rotateY(${BEND[j] * bendDeg}deg)`;
              offset += STRIPS[j - 1];
            }
            // A hair of overlap keeps the joints from showing
            const from = Math.max(0, offset - 0.002) * 100;
            const to = Math.max(0, 1 - offset - STRIPS[j] - 0.002) * 100;
            el.style.visibility = "visible";
            el.style.zIndex = String(z);
            el.style.transform = `${chain} translateX(${-offset * w}px) ${side ? flip : ""} scale(${k})`;
            el.style.clipPath = side
              ? `inset(0 ${from}% 0 ${to}%)`
              : `inset(0 ${to}% 0 ${from}%)`;
            el.style.setProperty("--bow", Math.sin(rad).toFixed(3));
          });
        });
      });

      const read = clamp(firstUnturned / leafCount);
      const s = stage.style;
      s.setProperty("--x", `${x}px`);
      s.setProperty("--w", `${w}px`);
      s.setProperty("--h", `${h}px`);
      s.setProperty("--h-unit", k.toFixed(4));
      s.setProperty("--spine", opened > 0.6 && closed < 0.4 ? "1" : "0");
      s.setProperty("--open-l", Math.max(0, opened * 2 - 1).toFixed(3));
      s.setProperty("--open-r", Math.max(0, 1 - closed * 2).toFixed(3));
      s.setProperty(
        "--thick-l",
        `${(opened === 1 ? read * 6 : 0).toFixed(1)}px`,
      );
      s.setProperty(
        "--thick-r",
        `${(closed === 0 && opened > 0 ? (1 - read) * 6 : 0).toFixed(1)}px`,
      );
      const lean = angles.get(lowestTurning);
      s.setProperty(
        "--sway",
        `${lean === undefined ? 0 : (Math.sin((lean * Math.PI) / 90) * 7).toFixed(2)}deg`,
      );
    },
    [last, leafCount],
  );

  // Newly mounted leaves must be in place before they are painted.
  isomorphicLayoutEffect(() => {
    const r = riffle.current;
    if (r && r.start === null && extra.length) {
      r.start = performance.now();
      wake.current();
    }
    draw(performance.now());
  }, [center, extra, draw]);

  const scrollTopOf = useCallback((turns: number) => {
    const root = rootRef.current!;
    const top = root.getBoundingClientRect().top + window.scrollY;
    return top + turns * STEP * stageRef.current!.clientHeight;
  }, []);

  const glide = useCallback((top: number, ms: number) => {
    cancelGlide.current?.();
    gliding.current = true;
    cancelGlide.current = glideTo(top, ms, () => {
      gliding.current = false;
      cancelGlide.current = null;
    });
  }, []);

  const goTo = useCallback(
    (turns: number, instant = false) => {
      const to = clamp(turns, 0, leafCount);
      const from = Math.round(pos.current);
      if (to === from && !instant) return;
      const top = scrollTopOf(to);
      if (instant || (Math.abs(to - from) > 1 && prefersReducedMotion())) {
        pos.current = to;
        setCenter(to);
        window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
        return;
      }
      if (Math.abs(to - from) === 1) {
        glide(top, 900);
        return;
      }
      // Far away: riffle a handful of leaves instead of turning every one in between
      const lo = Math.min(from, to);
      const hi = Math.max(from, to) - 1;
      const leaves = Array.from(new Set([lo, lo + 1, lo + 2, hi - 1, hi]))
        .filter((i) => i >= lo && i <= hi)
        .sort((a, b) => (to > from ? a - b : b - a));
      riffle.current = { from, to, leaves, start: null };
      setExtra([...leaves, from - 1, from, from + 1]);
      setCenter(to);
      window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
    },
    [glide, leafCount, scrollTopOf],
  );

  const openPage = useCallback(
    (page: number) => goTo(turnsToPage(page)),
    [goTo],
  );

  useEffect(() => {
    let raf = 0;
    let before = 0;
    let idle: ReturnType<typeof setTimeout>;
    let touching = false;
    const reduced = prefersReducedMotion();

    const target = () => {
      const top = rootRef.current!.getBoundingClientRect().top;
      return -top / (STEP * stageRef.current!.clientHeight);
    };

    const tick = (now: number) => {
      raf = 0;
      // A frame can still land between the book leaving the page and this effect's cleanup
      if (!rootRef.current || !stageRef.current) return;
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      let busy = false;
      const r = riffle.current;
      if (r) {
        busy = true;
        pos.current = r.to;
        const length = (r.leaves.length - 1) * STAGGER_MS + TURN_MS;
        if (r.start !== null && now - r.start >= length) {
          riffle.current = null;
          setExtra([]);
        }
      } else {
        const goal = clamp(target(), 0, leafCount);
        const aim = reduced ? Math.round(goal) : goal;
        pos.current += (aim - pos.current) * (1 - Math.exp(-dt * 11));
        if (reduced || Math.abs(aim - pos.current) < 0.0005) pos.current = aim;
        busy = pos.current !== aim;
        setCenter(Math.floor(pos.current + 0.001));
      }
      draw(now);
      if (busy) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf) return;
      before = performance.now();
      raf = requestAnimationFrame(tick);
    };
    wake.current = start;

    // Let go of the scroll halfway through a turn and the page falls to the nearest side
    const settle = () => {
      if (!rootRef.current || touching || gliding.current || riffle.current)
        return;
      const at = target();
      if (at <= 0 || at >= leafCount) return;
      const nearest = Math.round(at);
      if (Math.abs(at - nearest) * stageRef.current!.clientHeight > 2)
        glide(scrollTopOf(nearest), 650);
    };
    const onScroll = () => {
      start();
      clearTimeout(idle);
      idle = setTimeout(settle, 160);
    };
    const onTouch = (e: TouchEvent) => {
      touching = e.touches.length > 0;
      if (!touching) onScroll();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || riffle.current) return;
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      goTo(Math.round(pos.current) + step);
    };
    const onResize = () => draw(performance.now());

    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const page = pages.findIndex(
        (p) => p.kind === "opener" && p.journal.id === id,
      );
      if (page >= 0) goTo(turnsToPage(page), true);
      return page >= 0;
    };

    if (!fromHash()) {
      // Coming back through the history: open the book where it was left
      pos.current = clamp(target(), 0, leafCount);
      setCenter(Math.floor(pos.current));
    }
    start();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchend", onTouch, { passive: true });
    window.addEventListener("touchcancel", onTouch, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      cancelGlide.current?.();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchend", onTouch);
      window.removeEventListener("touchcancel", onTouch);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [draw, glide, goTo, leafCount, pages, scrollTopOf]);

  const render = useCallback(
    (page: number) => (
      <PageFace
        page={pages[page]}
        number={page + 1}
        years={years}
        onOpen={openPage}
        indexPage={indexPage}
      />
    ),
    [pages, years, openPage, indexPage],
  );

  // The two boards are always there; only the leaves around the open spread are.
  const mounted = new Set([0, last, ...extra]);
  for (let i = center - 2; i <= center + 2; i++) mounted.add(i);
  const bending = new Set([center - 1, center, center + 1, ...extra]);

  return (
    <div
      ref={rootRef}
      className="jb"
      style={{ "--leaves": leafCount } as React.CSSProperties}
    >
      <div ref={stageRef} className="jb-stage">
        <i className="jb-shadow jb-shadow--l" />
        <i className="jb-shadow jb-shadow--r" />
        <i className="jb-spine" />
        <i className="jb-ribbon" />
        {Array.from(mounted)
          .filter((i) => i >= 0 && i < leafCount)
          .sort((a, b) => a - b)
          .map((i) => (
            <Leaf
              key={i}
              index={i}
              bend={i > 0 && i < last && bending.has(i)}
              render={render}
              register={register}
            />
          ))}
        <button
          type="button"
          className="jb-turn jb-turn--l"
          aria-label={t.journal.prev}
          disabled={center === 0}
          onClick={() => goTo(Math.round(pos.current) - 1)}
        />
        <button
          type="button"
          className="jb-turn jb-turn--r"
          aria-label={t.journal.next}
          disabled={center >= leafCount}
          onClick={() => goTo(Math.round(pos.current) + 1)}
        />
      </div>
    </div>
  );
}
