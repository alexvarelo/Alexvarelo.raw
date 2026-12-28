"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { HillScene } from "@/components/footer/HillScene";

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
      <div className="ft-body">
        <div className="ft-lead">
          <Link href="/" className="ft-name">
            Alexvarelo.raw
          </Link>
          <p>{t.footerInfo.text}</p>
        </div>
        <div className="ft-info">
          <nav aria-label={t.footerInfo.explore}>
            <h2>{t.footerInfo.explore}</h2>
            <ul>
              {pages.map((p) => (
                <li key={p.href}>
                  <Link href={p.href}>{p.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2>{t.footerInfo.follow}</h2>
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
            <h2>{t.footerInfo.camera}</h2>
            <ul>
              <li>
                <Link href="/#camera">Fujifilm X&#8209;S10</Link>
              </li>
            </ul>
          </div>
          <p className="ft-legal">
            © {new Date().getFullYear()} Alexvarelo. {t.footer}
          </p>
        </div>
      </div>
      <HillScene />
    </footer>
  );
}
