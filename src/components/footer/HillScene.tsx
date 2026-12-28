"use client";

import { useEffect, useRef, useState } from "react";

const Hill = ({ name }: { name: "front" | "back" }) => (
  <picture>
    <source
      media="(max-width: 700px)"
      srcSet={`/footer/hill-${name}-phone.webp`}
    />
    <img
      className={`ft-land__${name}`}
      src={`/footer/hill-${name}.webp`}
      alt=""
      loading="lazy"
    />
  </picture>
);

/** The end of every page: the name of the site rises behind grass hills. */
export function HillScene() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.45 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="ft-land"
      data-seen={seen || undefined}
      aria-hidden="true"
    >
      <div className="ft-land__clouds" />
      <Hill name="back" />
      <p className="ft-land__name">
        <span>alexvarelo</span>
        <span>.raw</span>
      </p>
      <Hill name="front" />
    </div>
  );
}
