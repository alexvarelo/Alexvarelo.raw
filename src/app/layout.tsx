import { archivo, jetbrains } from "./fonts";
import "./globals.css";
import "@/styles/avr.css";
import "@/styles/journal.css";
import "@/styles/footer.css";
import "@/styles/home.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ClientThemeWrapper from "@/contexts/CliehtThemeWrapper";
import { ImageNavigationProvider } from "@/contexts/ImageNavigationContext";
import { UserPhotoProvider } from "@/contexts/UserPhotoContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { APP_CONFIG } from "@/constants/app";
import { Analytics } from "@vercel/analytics/react";
import QueryProvider from "@/contexts/ReactQueryContext";
import { SiteHeader } from "@/components/ds/SiteHeader";
import { SiteFooter } from "@/components/ds/SiteFooter";
import { PageContainer } from "@/components/ds/PageContainer";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${archivo.variable} ${jetbrains.variable}`}>
      <head>
        <title>{APP_CONFIG.title}</title>
        <meta name="description" content={APP_CONFIG.description} />
        <link rel="icon" href={APP_CONFIG.avatar} />
      </head>
      <body>
        <QueryProvider>
          <UserPhotoProvider>
            <ThemeProvider>
              <LanguageProvider>
                <ClientThemeWrapper>
                  <ImageNavigationProvider>
                    <div className="avr-shell">
                      <SiteHeader />
                      <PageContainer>{children}</PageContainer>
                      <SiteFooter />
                    </div>
                  </ImageNavigationProvider>
                </ClientThemeWrapper>
              </LanguageProvider>
            </ThemeProvider>
          </UserPhotoProvider>
        </QueryProvider>
        <Analytics />
      </body>
    </html>
  );
}
