import type { Metadata } from "next";

/** The card a chat or a social site draws when someone shares a link. Pictures: scripts/make-og.mjs. */
export function preview(name: string, alt: string): Pick<Metadata, "openGraph" | "twitter"> {
  const images = [{ url: `/og/${name}.jpg`, width: 1200, height: 630, alt }];
  return { openGraph: { type: "website", siteName: "Neuronaut", locale: "en_US", images }, twitter: { card: "summary_large_image", images } };
}
