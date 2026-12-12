import type { Metadata, Viewport } from "next";
import { Inter, Newsreader } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Header, Footer } from "@/components/Chrome";
import { ScrollToTop } from "@/components/ScrollToTop";
import { SessionBanner } from "@/components/SessionBanner";
import { Feedback } from "@/components/Feedback";
import { SITE } from "@/lib/site";
import { THEME_SCRIPT } from "@/design/theme";
import { BRAND } from "@/design/brand";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Read Upstream: start a book club that swims against the current", template: "%s · Read Upstream" },
  description: SITE.mission,
  applicationName: SITE.name,
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
  // No description here: Next.js would show this one on every page that sets only its own (see src/lib/share.ts).
  openGraph: { siteName: SITE.name, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND.ink },
    { media: "(prefers-color-scheme: dark)", color: BRAND.nightPage },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-surface focus:p-2">
          Skip to content
        </a>
        <Header />
        <SessionBanner />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        <Feedback />
        <ScrollToTop />
        {/* Plausible: privacy-friendly analytics for readupstream.org, no cookies (Jordan, 12 Dec). */}
        <Script src="https://plausible.io/js/pa-SGQG3wS-GWSREBS523XwL.js" strategy="afterInteractive" />
        <Script id="plausible-init" strategy="afterInteractive">
          {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()`}
        </Script>
      </body>
    </html>
  );
}
