"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { FooterScene } from "@/components/footer/FooterScene";

const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/alexvarelo.raw" },
  { label: "Unsplash", href: "https://unsplash.com/@alexvarelo" },
];

export function SiteFooter() {
  const { t } = useLanguage();
  const pages = [
    { label: t.nav.journeys, href: "/collections" },
    { label: t.nav.gallery, href: "/gallery" },
    { label: t.nav.statistics, href: "/profile" },
  ];
  return (
    <footer className="ft">
      <div className="ft-info">
        <div className="ft-info__lead">
          <h2>{t.footerInfo.title}</h2>
          <p>{t.footerInfo.text}</p>
        </div>
        <div>
          <h3>{t.footerInfo.explore}</h3>
          <ul>
            {pages.map((p) => (
              <li key={p.href}>
                <Link href={p.href}>{p.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>{t.footerInfo.follow}</h3>
          <ul>
            {SOCIAL.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>{t.footerInfo.camera}</h3>
          <ul>
            <li>Fujifilm X&#8209;S10</li>
          </ul>
        </div>
      </div>
      <FooterScene />
      <p className="ft-legal">
        © {new Date().getFullYear()} Alexvarelo · {t.footer}
      </p>
    </footer>
  );
}
