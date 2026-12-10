export const clamp = (n: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, n));

export const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Glides the window to a position; any wheel, touch or key press hands control back. */
export function glideTo(top: number, duration: number, onEnd?: () => void) {
  const from = window.scrollY;
  const start = performance.now();
  let raf = 0;
  const events = ["wheel", "touchstart", "keydown"] as const;
  const stop = () => {
    cancelAnimationFrame(raf);
    events.forEach((e) => window.removeEventListener(e, stop));
    onEnd?.();
  };
  const jump = (y: number) =>
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  if (prefersReducedMotion()) {
    jump(top);
    onEnd?.();
    return () => {};
  }
  const step = (now: number) => {
    const t = clamp((now - start) / duration);
    jump(from + (top - from) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  raf = requestAnimationFrame(step);
  return stop;
}
