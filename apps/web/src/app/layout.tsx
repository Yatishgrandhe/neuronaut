import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Schibsted_Grotesk, Source_Serif_4 } from "next/font/google";
import { Header } from "@/components/header";
import { ProgressProvider } from "@/components/progress";
import { RouteFade } from "@/components/route-fade";
import { RouteProgress } from "@/components/route-progress";
import { BootScreen } from "@/components/loader";
import { FooterGate } from "@/components/footer-gate";
import { PageEnd } from "@/components/page-end";
import { SiteFooter } from "@/components/site-footer";
import { preview } from "@/lib/preview";
import "./globals.css";
import "./site.css";
import "./chrome.css";
import "./v5.css";
import "./v6.css";
import "./nav.css";
import "./inner.css";
import "./motion.css";
import "./boot.css";

// Every page: Source Serif 4 for h1/h2, IBM Plex Sans for everything else. Both are variable in weight only (one small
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

// Schibsted Grotesk 800: the wordmark only. Its metric-matched fallback is declared in globals.css.
const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["800"],
  variable: "--font-schibsted",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Schibsted Fallback"],
});

// Runs before anything paints: mark a visitor who already agreed to Ask Pip so its consent screen is hidden until the chat replaces it.
const EARLY_SCRIPT = `try{var d=document.documentElement;localStorage.getItem("neuronaut.ai-consent")==="yes"&&d.setAttribute("data-pip-ok","")}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL("https://neuronaut-six.vercel.app"),
  title: {
    default: "Neuronaut: use AI well, and stay honest about it",
    template: "%s · Neuronaut",
  },
  description:
    "Free five-minute lessons for high schoolers: how AI works, how to prompt it, and how to use it for school without cheating. No account needed.",
  applicationName: "Neuronaut",
  ...preview("home", "Neuronaut: how AI works, and how to use it without cheating. Above it, word blocks reading Sun flowers make food from, joined by lines of orange light."),
};

export const viewport: Viewport = {
  themeColor: "#121633",
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sourceSerif.variable} ${plex.variable} ${schibsted.variable}`} suppressHydrationWarning>
      {/* Extensions sometimes add attributes to <body>; don't treat that as a mismatch. */}
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
        <BootScreen />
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
