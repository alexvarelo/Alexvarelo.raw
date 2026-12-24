"use client";

import { useEffect, useRef } from "react";
import { createFlowers } from "./flowers";

/** The end of every page: flowers against the sky, moved by the wind and by the pointer. */
export function FlowerScene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const footer = canvas.closest("footer")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let flowers: ReturnType<typeof createFlowers> | null = null;
    let asked = false;
    let visible = false;
    let gone = false;
    let raf = 0;
    let moved = { x: 0, at: 0 };
    let scrolled = window.scrollY;

    const wake = () => {
      if (raf || !flowers || !visible || gone || still.matches) return;
      raf = requestAnimationFrame((time) => {
        raf = 0;
        flowers?.draw(time);
        wake();
      });
    };
    // The picture is only downloaded when the footer is about to be seen
    const load = () => {
      if (asked) return;
      asked = true;
      const atlas = new Image();
      atlas.onload = () => {
        if (gone) return;
        flowers = createFlowers(canvas, atlas);
        flowers.draw(performance.now());
        wake();
      };
      atlas.src = "/footer/flowers.webp";
    };
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) load();
        wake();
      },
      { rootMargin: "400px" },
    );
    seen.observe(canvas);
    const resized = new ResizeObserver(() => flowers?.draw(performance.now()));
    resized.observe(canvas);

    const move = (e: PointerEvent) => {
      const dt = Math.max(e.timeStamp - moved.at, 8) / 1000;
      const vx = dt < 0.2 ? (e.clientX - moved.x) / dt : 0;
      moved = { x: e.clientX, at: e.timeStamp };
      flowers?.touch(e.clientX, e.clientY, vx);
    };
    const leave = () => flowers?.leave();
    const scroll = () => {
      const by = window.scrollY - scrolled;
      scrolled = window.scrollY;
      if (visible) flowers?.blow(by * 0.012);
    };
    footer.addEventListener("pointermove", move);
    footer.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", scroll, { passive: true });
    still.addEventListener("change", wake);
    return () => {
      gone = true;
      seen.disconnect();
      resized.disconnect();
      footer.removeEventListener("pointermove", move);
      footer.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", scroll);
      still.removeEventListener("change", wake);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="ft-flowers" aria-hidden="true" />;
}
