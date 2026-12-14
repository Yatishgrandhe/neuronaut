import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, IBM_Plex_Sans, Schibsted_Grotesk, Shantell_Sans, Source_Serif_4 } from "next/font/google";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { ProgressProvider } from "@/components/progress";
import { RouteFade } from "@/components/route-fade";
import { RouteProgress } from "@/components/route-progress";
import { Loader } from "@/components/loader";
import { FooterGate } from "@/components/footer-gate";
import { PageEnd } from "@/components/page-end";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";
import "./site.css";
import "./chrome.css";
import "./v5.css";
import "./v6.css";
import "./nav.css";
import "./inner.css";

// v6 (home, lessons, /styleguide, and the header and footer on every page): Source Serif 4 for the
// wordmark and h1/h2, IBM Plex Sans for everything else. Both are variable in weight only (one small
// file each; the serif's optical-size axis would triple its file). Their fallbacks are
// metric-matched per weight in v6.css.
const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Source Serif Fallback", "Georgia", "serif"],
});
const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Plex Sans Fallback", "Arial", "sans-serif"],
});

// The v4 notebook pages (learn, practice, review, ask, progress, about ...) keep their four faces,
// only the weights DESIGN.md lists.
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

// Runs before anything paints: skip the first-load screen after the first page of a visit, and mark a
// visitor who already agreed to Ask Pip so its consent screen is hidden until the chat replaces it.
const BOOT_SCRIPT = `try{var d=document.documentElement;sessionStorage.getItem("neuronaut.boot")?d.setAttribute("data-boot","skip"):sessionStorage.setItem("neuronaut.boot","1");localStorage.getItem("neuronaut.ai-consent")==="yes"&&d.setAttribute("data-pip-ok","")}catch(e){}`;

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
    <html lang="en" className={`${sourceSerif.variable} ${plex.variable} ${schibsted.variable} ${atkinson.variable} ${shantell.variable} ${atkinsonMono.variable}`} suppressHydrationWarning>
      {/* Extensions sometimes add attributes to <body>; don't treat that as a mismatch. */}
      <body suppressHydrationWarning>
        {/* First page of a visit: the N loader on midnight for a moment, then it fades (CSS timing).
            Shown once per tab session; the script decides before the first paint. */}
        <div className="boot" aria-hidden="true">
          <Loader label="Loading Neuronaut" />
        </div>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <ProgressProvider>
          <RouteProgress />
          <Header />
          <main id="main">
            <RouteFade>{children}</RouteFade>
          </main>
          {/* Its own hydration boundary (nothing suspends): the footer is hydrated apart from the page, in time-sliced steps. */}
          <Suspense>
            <PageEnd />
            <FooterGate>
              <SiteFooter />
            </FooterGate>
          </Suspense>
        </ProgressProvider>
      </body>
    </html>
  );
}
