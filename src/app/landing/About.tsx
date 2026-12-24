"use client";

import Link from "next/link";
import { CSSProperties, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";

const TINTS = ["street", "video", "edit", "travel"] as const;

/**
 * Chosen by hand so the colours go together. Fixed, so they never spend Unsplash API requests
 * and can be asked for at the size they are shown at.
 */
const PRINTS = [
  { id: "TFSnmsGZgl4", file: "photo-1772989527278-962a91a55a36" },
  { id: "qWBgOzBNiXQ", file: "photo-1684357280116-83e04413d737" },
  { id: "tUjVYl10XHc", file: "photo-1738513421476-ec2ba46ea6ee" },
  { id: "OEhWh_xz_JM", file: "photo-1669651567608-6a5ceb13845b" },
  { id: "qvzrWorcGGs", file: "photo-1662743145930-07f8e41e52a3" },
];
const crop = (file: string, w: number, h: number) =>
  `https://images.unsplash.com/${file}?w=${w}&h=${h}&fit=crop&q=85&auto=format`;

/** Without a `before`, the left side is the same photo in black and white. */
const EDIT: { before?: string; after: string } = {
  after: crop("photo-1794258911724-e8009e4cb564", 1200, 1800),
};

type Stat = { value: string; label: string };

/** A small photo set into a line of text. */
function Chip({ src, tint }: { src?: string; tint: (typeof TINTS)[number] }) {
  const style = {
    "--chip": `var(--tint-${tint}-a)`,
    ...(src ? { backgroundImage: `url(${src})` } : null),
  } as CSSProperties;
  return <span className="avr-chip" style={style} aria-hidden="true" />;
}

/** Before and after of an edit, with a handle to drag between them. */
function Compare({ label }: { label: string }) {
  const [at, setAt] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const style = {
    "--split": `${at ?? 50}%`,
    "--after": `url(${EDIT.after})`,
    "--before": `url(${EDIT.before ?? EDIT.after})`,
  } as CSSProperties;
  return (
    <div
      ref={ref}
      className="avr-compare"
      style={style}
      // The handle moves a little by itself, until it's touched
      data-peek={(seen && at === null) || undefined}
    >
      <span
        className="avr-compare__before"
        data-mono={!EDIT.before || undefined}
        aria-hidden="true"
      />
      <span className="avr-compare__line" aria-hidden="true">
        <svg viewBox="0 0 48 20">
          <path d="M10 3 3 10l7 7M38 3l7 7-7 7" />
        </svg>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={at ?? 50}
        aria-label={label}
        onChange={(e) => setAt(Number(e.target.value))}
      />
    </div>
  );
}

/** A pile of prints that gets dealt when it comes into view. Each one opens its photo. */
function Prints() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  return (
    <div ref={ref} className="avr-prints" data-on={seen || undefined}>
      {PRINTS.map(({ id, file }) => (
        <Link key={id} href={`/image/${id}`} className="avr-print">
          <img src={crop(file, 480, 480)} alt="" loading="lazy" />
        </Link>
      ))}
    </div>
  );
}

/**
 * About: one big statement with photos set into it, the numbers, and three tall cards:
 * a pile of prints, the camera, and the before and after of an edit.
 */
export function About({
  stats,
  images,
}: {
  stats: Stat[];
  images: (string | undefined)[];
}) {
  const { t } = useLanguage();
  const a = t.about2;

  return (
    <section className="avr-about2 avr-section">
      <span className="avr-overline">{a.overline}</span>
      <p className="avr-about2__statement">
        {a.lead}
        <span className="avr-about2__place">{a.place}</span>
        {a.placeEnd}
        <Chip src={images[3]} tint="travel" />
        <span className="avr-about2__dim">{a.rest}</span>
        <Chip src={images[0]} tint="street" />
      </p>

      <dl className="avr-about2__stats">
        {stats.map((s) => (
          <div key={s.label}>
            <dd>{s.value}</dd>
            <dt>{s.label}</dt>
          </div>
        ))}
      </dl>

      <div className="avr-cards">
        <div className="avr-card avr-card--prints">
          <Prints />
          <h3>
            <Link href="/collections">{a.shoot}</Link>
          </h3>
        </div>

        <div className="avr-card avr-card--camera" id="camera">
          <h3>{t.gear.title}</h3>
          <p>{t.gear.lenses}</p>
          <img src="/gear/xs10.webp" alt={t.gear.alt} loading="lazy" />
        </div>

        <div className="avr-card avr-card--edit">
          <Compare label={t.gear.compare} />
          <h3>{t.gear.edit}</h3>
        </div>
      </div>
    </section>
  );
}
