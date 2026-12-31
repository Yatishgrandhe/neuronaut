"use client";

import { usePathname } from "next/navigation";

/** Hides the site footer in focused modes: a lesson, setup (/start), the Ask Pip chat and the lab. */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  return p.startsWith("/lesson/") || p === "/start" || p === "/ask" || p.startsWith("/lab") ? null : <>{children}</>;
}
