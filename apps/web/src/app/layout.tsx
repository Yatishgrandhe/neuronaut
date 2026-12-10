import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Schibsted_Grotesk, Shantell_Sans } from "next/font/google";
import { Header } from "@/components/header";
import { ProgressProvider } from "@/components/progress";
import { RouteFade } from "@/components/route-fade";
import { RouteProgress } from "@/components/route-progress";
import { FooterGate } from "@/components/footer-gate";
import { PageEnd } from "@/components/page-end";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";
import "./site.css";
import "./chrome.css";
import "./v5.css";

// Four faces, only the weights DESIGN.md lists.
// Schibsted Grotesk: headings. Atkinson Hyperlegible Next: everything you read or press.
// Shantell Sans: handwritten notes and captions. Atkinson Hyperlegible Mono: numbers.
// Fallbacks: each face names a metric-matched local fallback declared in globals.css ("... Fallback").
// next/font has no metrics for the two Atkinson faces, and its one-size fallback for Schibsted and
// Shantell is measured at regular weight, so we size them ourselves per weight (no layout shift on swap).
const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-schibsted",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Schibsted Fallback"],
});
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-atkinson",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Atkinson Next Fallback"],
});
// Notes and numbers are never the first thing read, so they don't compete with the headline for bandwidth.
const shantell = Shantell_Sans({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-shantell",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["Shantell Fallback"],
});
const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: ["Atkinson Mono Fallback"],
});

export const metadata: Metadata = {
  title: {
    default: "Neuronaut: use AI well, and stay honest about it",
    template: "%s · Neuronaut",
  },
  description:
    "Free five-minute lessons for high schoolers: how AI works, how to prompt it, and how to use it for school without cheating. No account needed.",
  applicationName: "Neuronaut",
};

export const viewport: Viewport = {
  themeColor: "#f5f7fa",
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${schibsted.variable} ${atkinson.variable} ${shantell.variable} ${atkinsonMono.variable}`} suppressHydrationWarning>
      {/* Extensions sometimes add attributes to <body>; don't treat that as a mismatch. */}
      <body suppressHydrationWarning>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <ProgressProvider>
          <RouteProgress />
          <Header />
          <main id="main">
            <RouteFade>{children}</RouteFade>
          </main>
          <PageEnd />
          <FooterGate>
            <SiteFooter />
          </FooterGate>
        </ProgressProvider>
      </body>
    </html>
  );
}
