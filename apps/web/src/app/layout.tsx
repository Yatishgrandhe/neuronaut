import type { Metadata, Viewport } from "next";
import { Fredoka, Lexend } from "next/font/google";
import { Header } from "@/components/header";
import { ProgressProvider } from "@/components/progress";
import { RouteFade } from "@/components/route-fade";
import { RouteProgress } from "@/components/route-progress";
import { FooterGate } from "@/components/footer-gate";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";
import "./site.css";
import "./chrome.css";

// Fredoka (display): headings, buttons, chips, numbers. Lexend (text): everything you read. Both variable.
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });
const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap" });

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#131127" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fredoka.variable} ${lexend.variable}`} suppressHydrationWarning>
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
          <FooterGate>
            <SiteFooter />
          </FooterGate>
        </ProgressProvider>
      </body>
    </html>
  );
}
