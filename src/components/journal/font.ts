import localFont from "next/font/local";

export const bookFont = localFont({
  src: "../../app/fonts/eb-garamond-latin.woff2",
  weight: "400 500",
  variable: "--font-book",
  adjustFontFallback: "Times New Roman",
});
