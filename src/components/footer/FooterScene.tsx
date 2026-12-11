"use client";

import Link from "next/link";
import { useContext, useEffect, useRef, useState } from "react";
import { ThemeContext } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { createMeadow, type Shade } from "./grass";

/** Photos that come out of the camera. Fixed, so the footer never spends Unsplash API requests. */
const SHOTS = [
  { id: "sXX4PhUGdyA", file: "photo-1700298173654-ce2203afdae2" },
  { id: "OEhWh_xz_JM", file: "photo-1669651567608-6a5ceb13845b" },
  { id: "-hnb1whgN0k", file: "photo-1767129446654-84aa6afd999d" },
  { id: "pkmEdKpFM4k", file: "photo-1739826155350-db63e78c098c" },
  { id: "7j1-L_F1ihc", file: "photo-1769018552719-3bf65711db7b" },
  { id: "dEPKvUvUq84", file: "photo-1672355271800-28b7dcb03cc7" },
];
const shotUrl = (file: string) =>
  `https://images.unsplash.com/${file}?w=360&h=360&fit=crop&q=75&auto=format`;

const POSES = ["alex-1", "alex-2", "alex-3"];
const TURBINES = ["a", "b", "c"];
const PINES = ["a", "b"];

const FEET = { x: 0.464, depth: 0.348 };
const SMALL = "(max-width: 700px)";
const SHADES: Shade[] = [
  { x: 0.07, depth: 0.03, size: 0.1 },
  { x: 0.27, depth: 0.03, size: 0.16 },
  { x: 0.74, depth: 0.04, size: 0.24 },
  { x: 0.155, depth: 0.04, size: 0.26 },
  { x: 0.212, depth: 0.04, size: 0.2 },
  { ...FEET, size: 0.15 },
];
/** On phones things are placed against the screen width (see footer.css), and so are shadows. */
const smallShades = (screen: number, hill: number): Shade[] => {
  const at = (cqw: number) => 0.5 + (cqw / 100) * (screen / hill);
  return [
    { x: at(-32), depth: 0.03, size: 0.18 },
    { x: at(32), depth: 0.04, size: 0.22 },
    { x: at(-16), depth: 0.04, size: 0.2 },
    { x: at(9), depth: 0.04, size: 0.14 },
    { ...FEET, size: 0.15 },
  ];
};

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function FooterScene() {
  const { theme } = useContext(ThemeContext);
  const { t } = useLanguage();
  const hillRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const busy = useRef(false);
  const next = useRef(0);
  const [pose, setPose] = useState(0);
  const [flash, setFlash] = useState(false);
  const [shot, setShot] = useState<number | null>(null);
  const [printed, setPrinted] = useState(false);
  const dark = theme === "business";
  const hint = shot === null ? t.footerHint : t.footerAgain;

  useEffect(() => {
    const hill = hillRef.current!;
    const back = backRef.current!;
    const front = frontRef.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia(SMALL);
    let draw: ReturnType<typeof createMeadow> | null = null;
    let raf = 0;
    let last = 0;
    let visible = false;
    let size = "";

    const tick = (time: number) => {
      raf = 0;
      // Grass doesn't need more than 30 frames a second
      if (draw && time - last > 30) {
        last = time;
        draw(time);
      }
      if (visible && !still.matches) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(tick);
    };
    const paint = () => {
      const now = `${hill.parentElement!.clientWidth}:${hill.clientWidth}x${hill.clientHeight}`;
      if (!visible || !hill.clientWidth || now === size) return;
      size = now;
      draw = createMeadow({
        back,
        front,
        feet: FEET,
        shades: small.matches
          ? smallShades(hill.parentElement!.clientWidth, hill.clientWidth)
          : SHADES,
        dark,
      });
      draw(performance.now());
      wake();
    };

    // Painted only once the footer is about to be seen
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        paint();
        wake();
      },
      { rootMargin: "300px" },
    );
    seen.observe(hill);
    const resized = new ResizeObserver(paint);
    resized.observe(hill);
    resized.observe(hill.parentElement!);
    still.addEventListener("change", wake);
    return () => {
      seen.disconnect();
      resized.disconnect();
      still.removeEventListener("change", wake);
      cancelAnimationFrame(raf);
    };
  }, [dark]);

  const shoot = async () => {
    if (busy.current) return;
    busy.current = true;
    const index = next.current;
    next.current = (index + 1) % SHOTS.length;
    const image = new Image();
    image.src = shotUrl(SHOTS[index].file);
    const loaded = image.decode().catch(() => undefined);

    setPrinted(false);
    setPose(1);
    await wait(220);
    setPose(2);
    await Promise.all([wait(550), Promise.race([loaded, wait(2500)])]);
    setFlash(true);
    setShot(index);
    await wait(350);
    setFlash(false);
    setPrinted(true);
    await wait(600);
    setPose(1);
    await wait(200);
    setPose(0);
    busy.current = false;
  };

  return (
    <div className="ft-scene">
      <div className="ft-hill" ref={hillRef}>
        <div aria-hidden="true">
          {TURBINES.map((name) => (
            <div key={name} className={`ft-turbine ft-turbine--${name}`}>
              <img src="/footer/tower.webp" alt="" loading="lazy" />
              <img
                className="ft-rotor"
                src="/footer/rotor.webp"
                alt=""
                width={1024}
                height={1024}
              />
            </div>
          ))}
          {PINES.map((name) => (
            <img
              key={name}
              className={`ft-pine ft-pine--${name}`}
              src="/footer/pine.webp"
              alt=""
              loading="lazy"
            />
          ))}
        </div>
        <canvas ref={backRef} className="ft-grass" aria-hidden="true" />
        <button
          type="button"
          className="ft-alex"
          aria-label={t.footerShoot}
          onClick={shoot}
        >
          {POSES.map((name, i) => (
            <img
              key={name}
              src={`/footer/${name}.webp`}
              alt=""
              draggable={false}
              style={{ opacity: pose === i ? 1 : 0 }}
            />
          ))}
          <span className="ft-flash" data-on={flash || undefined} />
          <span className="ft-hint" data-again={shot !== null || undefined}>
            {hint[0]}
            <br />
            {hint[1]}
            <svg viewBox="0 0 34 44" aria-hidden="true">
              <path d="M2 6C18 2 28 14 25 38M18 31l7 8 7-9" />
            </svg>
          </span>
        </button>
        <canvas
          ref={frontRef}
          className="ft-grass ft-grass--front"
          aria-hidden="true"
        />
        {shot !== null && (
          <Link
            href={`/image/${SHOTS[shot].id}`}
            className="ft-print"
            data-on={printed || undefined}
            aria-label={t.footerOpen}
            tabIndex={printed ? 0 : -1}
          >
            <img src={shotUrl(SHOTS[shot].file)} alt="" />
          </Link>
        )}
      </div>
    </div>
  );
}
