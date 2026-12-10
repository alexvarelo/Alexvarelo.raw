import localFont from "next/font/local";

// Latin variable fonts from Google Fonts (SIL Open Font License), kept in the repo: fetching them
// at build time fails whenever Google serves file URLs without an extension.

export const archivo = localFont({
  src: "./archivo-latin.woff2",
  weight: "400 900",
  variable: "--font-archivo",
});

export const jetbrains = localFont({
  src: "./jetbrains-mono-latin.woff2",
  weight: "400 500",
  variable: "--font-jetbrains",
});
