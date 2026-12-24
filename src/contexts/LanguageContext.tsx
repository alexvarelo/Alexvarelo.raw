"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

export type Lang = "en" | "es";

const COPY = {
  en: {
    langToggle: "ES",
    locale: "en-US",
    nav: { journeys: "Journeys", statistics: "Statistics", gallery: "Gallery" },
    toggleTheme: "Toggle theme",
    photos: "PHOTOS",
    tag: "Street, travel & video by a software engineer from Galicia.",
    about: "About me",
    bio1: "I'm a software engineer and one of my biggest passions is to travel. Based in Spain — my hometown, ",
    bio2: ", is one of the best places on earth. My camera comes everywhere, so I can make memories you can see here.",
    stats: {
      views: "Views on Unsplash",
      downloads: "Downloads",
      photos: "Photos published",
    },
    about2: {
      overline: "About me",
      lead: "I'm a software engineer, and travelling is one of my biggest passions. My hometown, ",
      place: "Galicia",
      placeEnd: ",",
      rest: " is one of the best places on earth. My camera comes everywhere, so I can make memories you can see here.",
      shoot: "Street, travel and video",
    },
    gear: {
      title: "Always with my Fujifilm X-S10",
      alt: "Fujifilm X-S10 camera on a dark background",
      lenses: "15–45 mm and 37 mm lenses",
      edit: "Every photo, edited by me",
      compare: "Compare black and white with colour",
    },
    disciplines: ["Street photography", "Videography", "Editing", "Travel"],
    featured: "Featured in",
    popular: "My popular gallery",
    showing: (n: number, total: number) => `Showing ${n} of ${total} photos`,
    loadMore: "Load more photos",
    gallery: {
      eyebrow: (n: number) => `Gallery · ${n} photos`,
      title: "Every photo, by colour",
      empty: "No photos in this colour yet.",
      all: "All",
    },
    journal: {
      index: "Index",
      heading: "Journeys, one picture to a page",
      intro:
        "Every collection is a chapter, laid out like a printed book. Turn the pages, or go straight to a chapter from the index.",
      span: (from: number, to: number) => `Photographs, ${from} to ${to}`,
      photos: (n: number) => (n === 1 ? "1 photo" : `${n} photos`),
      date: (iso: string) =>
        new Date(iso).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        }),
      whole: "See the whole series",
      seeAll: (n: number) => `See all ${n} photos`,
      backToIndex: "Back to the index",
      close: "Close the book",
      prev: "Previous page",
      next: "Next page",
      hint: "Open any picture by its number",
      nextSeries: "Next series",
      openSeries: "Open the series",
      backToBook: "Back to the book",
      published: "Published",
      pictures: "Pictures",
      source: "Source",
      position: (n: number, total: number) => `${n} of ${total}`,
      unavailable:
        "The journal can't be loaded right now. Please try again in a while.",
    },
    loading: "Loading…",
    footer: "All photos my own, via Unsplash.",
    footerShoot: "Take a photo",
    footerHint: ["Click me", "for a photo"],
    footerAgain: ["Another one?", "Click again"],
    footerInfo: {
      title: "Never without my camera",
      text: "Streets, trips and whatever turns up along the way.",
      explore: "Explore",
      follow: "Follow me",
      camera: "My camera",
    },
    footerOpen: "See this photo",
    back: "Back to gallery",
    of: "of",
    views: "views",
    downloads: "downloads",
    download: "Download",
    share: "Share",
    copied: "Link copied",
    more: "More photos",
    viewAll: "View all →",
    untitled: "Untitled",
    spec: {
      camera: "Camera",
      aperture: "Aperture",
      shutter: "Shutter",
      focal: "Focal length",
      iso: "ISO",
      published: "Published",
    },
  },
  es: {
    langToggle: "EN",
    locale: "es-ES",
    nav: { journeys: "Viajes", statistics: "Estadísticas", gallery: "Galería" },
    menu: "Menú",
    toggleTheme: "Cambiar tema",
    photos: "FOTOS",
    tag: "Calle, viajes y vídeo por un ingeniero de software gallego.",
    about: "Sobre mí",
    bio1: "Soy ingeniero de software y una de mis mayores pasiones es viajar. Vivo en España — mi tierra, ",
    bio2: ", es uno de los mejores lugares del mundo. Llevo la cámara a todas partes para crear recuerdos que puedes ver aquí.",
    stats: {
      views: "Visitas en Unsplash",
      downloads: "Descargas",
      photos: "Fotos publicadas",
    },
    about2: {
      overline: "Sobre mí",
      lead: "Soy ingeniero de software y viajar es una de mis mayores pasiones. Mi tierra, ",
      place: "Galicia",
      placeEnd: ",",
      rest: " es uno de los mejores lugares del mundo. Llevo la cámara a todas partes para crear recuerdos que puedes ver aquí.",
      shoot: "Calle, viajes y vídeo",
    },
    gear: {
      title: "Siempre con mi Fujifilm X-S10",
      alt: "Cámara Fujifilm X-S10 sobre fondo oscuro",
      lenses: "Objetivos de 15–45 mm y 37 mm",
      edit: "Cada foto, editada por mí",
      compare: "Comparar blanco y negro con color",
    },
    disciplines: ["Fotografía callejera", "Videografía", "Edición", "Viajes"],
    featured: "Publicado en",
    popular: "Mi galería popular",
    showing: (n: number, total: number) => `Mostrando ${n} de ${total} fotos`,
    loadMore: "Cargar más fotos",
    gallery: {
      eyebrow: (n: number) => `Galería · ${n} fotos`,
      title: "Cada foto, por color",
      empty: "Aún no hay fotos de este color.",
      all: "Todo",
    },
    journal: {
      index: "Índice",
      heading: "Viajes, una foto por página",
      intro:
        "Cada colección es un capítulo, maquetado como un libro impreso. Pasa las páginas o ve directo a un capítulo desde el índice.",
      span: (from: number, to: number) => `Fotografías, ${from} a ${to}`,
      photos: (n: number) => (n === 1 ? "1 foto" : `${n} fotos`),
      date: (iso: string) =>
        new Date(iso).toLocaleDateString("es-ES", {
          month: "long",
          year: "numeric",
        }),
      whole: "Ver la serie completa",
      seeAll: (n: number) => `Ver las ${n} fotos`,
      backToIndex: "Volver al índice",
      close: "Cerrar el libro",
      prev: "Página anterior",
      next: "Página siguiente",
      hint: "Abre cualquier foto por su número",
      nextSeries: "Siguiente serie",
      openSeries: "Abrir la serie",
      backToBook: "Volver al libro",
      published: "Publicada",
      pictures: "Fotos",
      source: "Fuente",
      position: (n: number, total: number) => `${n} de ${total}`,
      unavailable:
        "Ahora mismo no se puede cargar el diario. Inténtalo de nuevo en un rato.",
    },
    loading: "Cargando…",
    footer: "Todas las fotos son mías, vía Unsplash.",
    footerShoot: "Hacer una foto",
    footerHint: ["Haz clic en mí", "para una foto"],
    footerAgain: ["¿Otra?", "Haz clic otra vez"],
    footerInfo: {
      title: "Siempre con la cámara encima",
      text: "Calle, viajes y lo que me encuentre por el camino.",
      explore: "Explora",
      follow: "Sígueme",
      camera: "Mi cámara",
    },
    footerOpen: "Ver esta foto",
    back: "Volver a la galería",
    of: "de",
    views: "visitas",
    downloads: "descargas",
    download: "Descargar",
    share: "Compartir",
    copied: "Enlace copiado",
    more: "Más fotos",
    viewAll: "Ver todo →",
    untitled: "Sin título",
    spec: {
      camera: "Cámara",
      aperture: "Apertura",
      shutter: "Obturación",
      focal: "Distancia focal",
      iso: "ISO",
      published: "Publicada",
    },
  },
};

export type Copy = (typeof COPY)["en"];

interface LanguageContextType {
  lang: Lang;
  t: Copy;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

const STORAGE_KEY = "avr-lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "es") setLang(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
  }, [lang]);

  const toggleLang = () => setLang((l) => (l === "en" ? "es" : "en"));

  return (
    <LanguageContext.Provider value={{ lang, t: COPY[lang], toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

/** 4,212,345 → "4.2M" (UI numbers are abbreviated per the design system). */
export function formatCompact(value: number | undefined, locale = "en-US") {
  if (value === undefined) return "—";
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}
