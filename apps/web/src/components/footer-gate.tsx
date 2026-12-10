"use client";

import { usePathname } from "next/navigation";

/** Hides the site footer in focused modes: a lesson, setup (/start) and the lab. */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  return p.startsWith("/lesson/") || p === "/start" || p.startsWith("/lab") ? null : <>{children}</>;
}
